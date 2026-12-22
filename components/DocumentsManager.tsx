"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  Download,
  Eye,
  FileText,
  FileImage,
  FolderOpen,
  LoaderCircle,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type StaffDocument = {
  id: string;
  user_id: string;
  title: string;
  category: string;
  file_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
  signedUrl?: string | null;
};

const categories = [
  "شهادة",
  "شهادة عمل",
  "قرار إداري",
  "شهادة تكوين",
  "دبلوم",
  "وثيقة أخرى",
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

function formatSize(bytes: number | null) {
  if (!bytes) return "حجم غير متاح";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} كيلوبايت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميغابايت`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ar-DZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

export default function DocumentsManager({
  userId,
  initialDocuments,
}: {
  userId: string;
  initialDocuments: StaffDocument[];
}) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("الكل");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredDocuments = documents.filter((document) => {
    const matchesSearch = document.title
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());
    const matchesCategory =
      filterCategory === "الكل" || document.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setError("");
    setMessage("");

    if (!selected) {
      setFile(null);
      return;
    }

    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setError("نوع الملف غير مدعوم. اختر PDF أو صورة JPG أو PNG أو WEBP.");
      event.target.value = "";
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError("حجم الملف يتجاوز 10 ميغابايت. اختر ملفاً أصغر.");
      event.target.value = "";
      setFile(null);
      return;
    }

    setFile(selected);
  }

  async function uploadDocument() {
    setError("");
    setMessage("");

    if (!title.trim()) {
      setError("يرجى كتابة اسم الوثيقة.");
      return;
    }

    if (!file) {
      setError("يرجى اختيار ملف لرفعه.");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    let uploadedFilePath: string | null = null;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      console.log("UPLOAD AUTH CHECK:", {
        userIdFromPage: userId,
        authenticatedUserId: user?.id ?? null,
        authError: authError?.message ?? null,
      });

      if (authError || !user) {
        throw new Error("انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مجدداً.");
      }

      if (user.id !== userId) {
        throw new Error("حساب المستخدم غير متطابق. يرجى تسجيل الدخول مجدداً.");
      }

      const safeName = file.name
        .normalize("NFKC")
        .replace(/[^\p{L}\p{N}._-]+/gu, "_")
        .slice(-120);

      const filePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("staff-documents")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`فشل رفع الملف: ${uploadError.message}`);
      }

      uploadedFilePath = filePath;

      const { data, error: insertError } = await supabase
        .from("staff_documents")
        .insert({
          user_id: user.id,
          title: title.trim(),
          category,
          file_path: filePath,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type,
        })
        .select("*")
        .single();

      if (insertError) {
        throw new Error(`فشل حفظ بيانات الوثيقة: ${insertError.message}`);
      }

      setDocuments((current) => [data as StaffDocument, ...current]);
      setTitle("");
      setCategory(categories[0]);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";

      uploadedFilePath = null;
      setMessage("تم رفع الوثيقة وحفظها بنجاح.");
    } catch (err) {
      console.error("DOCUMENT UPLOAD ERROR:", err);

      if (uploadedFilePath) {
        const { error: cleanupError } = await supabase.storage
          .from("staff-documents")
          .remove([uploadedFilePath]);

        if (cleanupError) {
          console.error("DOCUMENT CLEANUP ERROR:", cleanupError);
        }
      }

      setError(
        err instanceof Error
          ? err.message
          : "تعذر رفع الوثيقة. حاول مرة أخرى."
      );
    } finally {
      setBusy(false);
    }
  }

  async function openDocument(document: StaffDocument, download = false) {
    setError("");
    setOpeningId(document.id);

    try {
      const supabase = createClient();
      const { data: signed, error: signedUrlError } =
        await supabase.storage
          .from("staff-documents")
          .createSignedUrl(
            document.file_path,
            60,
            download ? { download: document.file_name } : undefined
          );

      if (signedUrlError) throw signedUrlError;
      if (!signed?.signedUrl) {
        throw new Error("تعذر إنشاء رابط الوثيقة.");
      }

      window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر فتح الوثيقة.");
    } finally {
      setOpeningId(null);
    }
  }

  async function deleteDocument(document: StaffDocument) {
    const confirmed = window.confirm(
      `هل تريد حذف الوثيقة «${document.title}» نهائياً؟`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingId(document.id);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user || user.id !== userId) {
        throw new Error("انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مجدداً.");
      }

      const { error: databaseError } = await supabase
        .from("staff_documents")
        .delete()
        .eq("id", document.id)
        .eq("user_id", user.id);

      if (databaseError) throw databaseError;

      const { error: storageError } = await supabase.storage
        .from("staff-documents")
        .remove([document.file_path]);

      if (storageError) {
        console.error("DOCUMENT STORAGE DELETE ERROR:", storageError);
      }

      setDocuments((current) =>
        current.filter((item) => item.id !== document.id)
      );
      setMessage("تم حذف الوثيقة.");
    } catch (err) {
      console.error("DOCUMENT DELETE ERROR:", err);
      setError(err instanceof Error ? err.message : "تعذر حذف الوثيقة.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="documents-manager">
      <style jsx>{`
        .documents-manager {
          --doc-navy: #092f3b;
          --doc-teal: #079b91;
          --doc-muted: #71858a;
          direction: rtl;
          width: 100%;
          color: #243b46;
        }

        .doc-form {
          position: relative;
          overflow: hidden;
          margin-bottom: 28px;
          padding: 23px;
          border: 1px solid #e1eeec;
          border-radius: 18px;
          background: #fff;
          box-shadow: 0 5px 22px rgba(9,47,59,.045);
        }

        .section-heading {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 20px;
        }

        .heading-icon {
          display: grid;
          flex: 0 0 42px;
          width: 42px;
          height: 42px;
          place-items: center;
          border-radius: 13px;
          background: #e9f8f5;
          color: #07877f;
        }

        .section-heading h3,
        .list-heading h3 {
          margin: 0;
          color: var(--doc-navy);
          font-size: 16px;
          font-weight: 850;
        }

        .section-heading p,
        .list-heading p {
          margin: 5px 0 0;
          color: var(--doc-muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .doc-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .field {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 8px;
        }

        .field label {
          color: #31515a;
          font-size: 12px;
          font-weight: 750;
        }

        .field input,
        .field select {
          box-sizing: border-box;
          width: 100%;
          min-height: 45px;
          padding: 10px 13px;
          border: 1px solid #dce8e8;
          border-radius: 10px;
          outline: none;
          background: #fbfdfd;
          color: #243b46;
          font: inherit;
          font-size: 12px;
          transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
        }

        .field input:focus,
        .field select:focus {
          border-color: var(--doc-teal);
          background: #fff;
          box-shadow: 0 0 0 3px rgba(7,155,145,.10);
        }

        .field input::placeholder {
          color: #a2b1b4;
        }

        .file-picker {
          box-sizing: border-box;
          display: flex;
          min-height: 45px;
          align-items: center;
          gap: 10px;
          overflow: hidden;
          padding: 10px 13px;
          border: 1px dashed #8bcac2;
          border-radius: 10px;
          background: #f8fdfc;
          color: #087e77;
          cursor: pointer;
          font-size: 12px;
          transition: background .2s ease, border-color .2s ease;
        }

        .file-picker:hover {
          border-color: var(--doc-teal);
          background: #effaf8;
        }

        .file-picker span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .file-picker input {
          display: none;
        }

        .doc-help {
          margin-top: 1px;
          color: #87999d;
          font-size: 10px;
          line-height: 1.7;
        }

        .upload-button {
          display: inline-flex;
          min-height: 44px;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 19px;
          padding: 10px 20px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(135deg, #079b91, #08736f);
          color: #fff;
          cursor: pointer;
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          box-shadow: 0 5px 13px rgba(7,155,145,.17);
          transition: transform .2s ease, box-shadow .2s ease, opacity .2s ease;
        }

        .upload-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 17px rgba(7,155,145,.23);
        }

        .upload-button:disabled,
        .action-button:disabled {
          cursor: not-allowed;
          opacity: .55;
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .privacy-note {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-right: 13px;
          color: #829397;
          font-size: 10px;
        }

        .notice {
          display: flex;
          align-items: center;
          gap: 9px;
          margin: 0 0 15px;
          padding: 11px 14px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.8;
        }

        .notice.error {
          border: 1px solid #f2d8d3;
          background: #fff4f2;
          color: #a33e35;
        }

        .notice.success {
          border: 1px solid #ccebe4;
          background: #effaf7;
          color: #08766d;
        }

        .saved-documents {
          padding: 22px;
          border: 1px solid #e5eeee;
          border-radius: 18px;
          background: #fbfdfd;
        }

        .list-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
        }

        .list-heading-main {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .list-heading .heading-icon {
          background: #edf4f7;
          color: #245b68;
        }

        .doc-count {
          flex: 0 0 auto;
          padding: 7px 12px;
          border: 1px solid #d2eee8;
          border-radius: 30px;
          background: #e8f7f4;
          color: #087e77;
          font-size: 11px;
          font-weight: 850;
          white-space: nowrap;
        }

        .search-fields {
          grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
          margin-bottom: 16px;
          padding: 14px;
          border: 1px solid #e8f0ef;
          border-radius: 12px;
          background: #fff;
        }

        .search-wrap {
          position: relative;
        }

        .search-wrap > svg {
          position: absolute;
          top: 50%;
          right: 12px;
          color: #8ba0a3;
          transform: translateY(-50%);
          pointer-events: none;
        }

        .search-wrap input {
          padding-right: 37px;
        }

        .doc-list {
          display: grid;
          gap: 10px;
        }

        .doc-item {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 13px;
          padding: 14px;
          border: 1px solid #e6eeee;
          border-radius: 13px;
          background: #fff;
          transition: border-color .2s ease, box-shadow .2s ease, transform .2s ease;
        }

        .doc-item:hover {
          transform: translateY(-1px);
          border-color: #b9dfd9;
          box-shadow: 0 7px 18px rgba(9,47,59,.05);
        }

        .doc-icon {
          display: grid;
          flex: 0 0 45px;
          width: 45px;
          height: 45px;
          place-items: center;
          border-radius: 12px;
          background: #e9f8f5;
          color: #07877f;
        }

        .doc-icon.image {
          background: #eef4ff;
          color: #5275b8;
        }

        .doc-info {
          flex: 1;
          min-width: 0;
        }

        .doc-info h4 {
          overflow-wrap: anywhere;
          margin: 0 0 6px;
          color: #123d49;
          font-size: 12px;
          font-weight: 800;
        }

        .doc-meta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 5px 9px;
          color: #819398;
          font-size: 10px;
          line-height: 1.8;
        }

        .category-tag {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 20px;
          background: #f0f7f6;
          color: #28736d;
          font-size: 10px;
          font-weight: 750;
        }

        .doc-actions {
          display: flex;
          flex: 0 0 auto;
          gap: 6px;
        }

        .action-button {
          display: inline-flex;
          width: 35px;
          height: 35px;
          align-items: center;
          justify-content: center;
          border: 1px solid #dcebea;
          border-radius: 9px;
          background: #f8fcfb;
          color: #087e77;
          cursor: pointer;
          transition: background .2s ease, border-color .2s ease, transform .2s ease;
        }

        .action-button:hover:not(:disabled) {
          transform: translateY(-1px);
          border-color: #a8d9d1;
          background: #e8f7f4;
        }

        .action-button.delete {
          border-color: #f0dfdd;
          background: #fffafa;
          color: #b34d49;
        }

        .action-button.delete:hover:not(:disabled) {
          border-color: #e9c5c1;
          background: #fff0ee;
        }

        .empty {
          padding: 37px 18px;
          border: 1px dashed #cfe3e1;
          border-radius: 14px;
          background: linear-gradient(135deg, #fff, #f5fbfa);
          color: #84979a;
          text-align: center;
        }

        .empty-icon {
          display: grid;
          width: 55px;
          height: 55px;
          place-items: center;
          margin: 0 auto 12px;
          border-radius: 17px;
          background: #e8f7f4;
          color: #07877f;
        }

        .empty strong {
          display: block;
          margin-bottom: 7px;
          color: #31545b;
          font-size: 13px;
        }

        .empty span {
          font-size: 11px;
          line-height: 1.9;
        }

        @media (max-width: 650px) {
          .doc-form,
          .saved-documents {
            padding: 16px;
            border-radius: 15px;
          }

          .doc-fields,
          .search-fields {
            grid-template-columns: 1fr;
          }

          .privacy-note {
            display: flex;
            margin: 12px 0 0;
          }

          .doc-item {
            align-items: flex-start;
            flex-wrap: wrap;
            padding: 12px;
          }

          .doc-actions {
            width: 100%;
            justify-content: flex-start;
            padding-right: 58px;
          }

          .list-heading {
            align-items: flex-start;
          }

          .section-heading h3,
          .list-heading h3 {
            font-size: 14px;
          }
        }

        @media (max-width: 380px) {
          .doc-count {
            padding: 6px 8px;
            font-size: 10px;
          }
        }

        /* تحسينات التصميم البصري */
        .documents-manager {
          position: relative;
          padding: 4px 0 18px;
          color: #123b4b;
        }

        .doc-form {
          border: 1px solid #d9e9f0;
          border-radius: 22px;
          padding: 28px;
          background:
            radial-gradient(circle at 100% 0%, rgba(7,155,145,.08), transparent 32%),
            linear-gradient(145deg, #ffffff 0%, #f8fcff 100%);
          box-shadow: 0 12px 34px rgba(10, 55, 78, .075);
        }

        .section-heading {
          position: relative;
          align-items: center;
          margin: -28px -28px 24px;
          padding: 17px 24px;
          border-radius: 20px 20px 0 0;
          border-bottom: 1px solid #e3f0f2;
          background: linear-gradient(100deg, #087f83, #07506b);
        }

        .section-heading .heading-icon {
          background: rgba(255,255,255,.16);
          color: #fff;
          border: 1px solid rgba(255,255,255,.18);
        }

        .section-heading h3 {
          color: #fff;
          font-size: 17px;
        }

        .section-heading p {
          color: rgba(255,255,255,.78);
        }

        .doc-fields {
          gap: 18px;
        }

        .field label {
          color: #153e55;
          font-size: 13px;
        }

        .field input,
        .field select {
          min-height: 52px;
          border: 1px solid #d7e5ee;
          border-radius: 13px;
          background: #fff;
          font-size: 13px;
        }

        .field input:focus,
        .field select:focus {
          border-color: #0b9c98;
          box-shadow: 0 0 0 4px rgba(7,155,145,.10);
        }

        .file-picker {
          min-height: 94px;
          justify-content: center;
          flex-direction: column;
          gap: 8px;
          border: 2px dashed #a9d8d5;
          border-radius: 15px;
          background: linear-gradient(135deg, #f7fdfc, #f2f9ff);
          font-weight: 750;
        }

        .file-picker svg {
          width: 25px;
          height: 25px;
        }

        .doc-help {
          font-size: 11px;
        }

        .upload-button {
          min-height: 49px;
          min-width: 205px;
          border-radius: 13px;
          background: linear-gradient(110deg, #0aa69b, #087b83);
          font-size: 13px;
        }

        .privacy-note {
          color: #587b83;
          font-size: 11px;
        }

        .saved-documents {
          padding: 25px;
          border: 1px solid #dceaf1;
          border-radius: 22px;
          background:
            radial-gradient(circle at 0% 100%, rgba(7,155,145,.055), transparent 35%),
            linear-gradient(145deg, #ffffff, #f8fbff);
          box-shadow: 0 12px 32px rgba(10, 55, 78, .06);
        }

        .list-heading {
          margin: -25px -25px 20px;
          padding: 17px 23px;
          border-bottom: 1px solid #e1edf1;
          border-radius: 20px 20px 0 0;
          background: linear-gradient(100deg, #07506b, #087f83);
        }

        .list-heading .heading-icon {
          background: rgba(255,255,255,.15);
          color: #fff;
          border: 1px solid rgba(255,255,255,.15);
        }

        .list-heading h3 {
          color: #fff;
          font-size: 17px;
        }

        .list-heading p {
          color: rgba(255,255,255,.76);
        }

        .doc-count {
          padding: 9px 14px;
          border: 1px solid rgba(255,255,255,.28);
          background: rgba(255,255,255,.15);
          color: #fff;
          font-size: 12px;
        }

        .search-fields {
          grid-template-columns: minmax(0, 1.6fr) minmax(220px, .8fr);
          padding: 16px;
          border-color: #e2edf2;
          border-radius: 15px;
          background: rgba(255,255,255,.82);
        }

        .doc-list {
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 265px), 1fr));
          gap: 14px;
        }

        .doc-item {
          position: relative;
          min-height: 168px;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 12px;
          padding: 17px;
          border: 1px solid #e0ebf1;
          border-radius: 17px;
          background: linear-gradient(145deg, #fff, #f7fbff);
          box-shadow: 0 5px 16px rgba(9,47,59,.035);
        }

        .doc-item:hover {
          border-color: #9bd7d0;
          box-shadow: 0 12px 24px rgba(9,83,91,.09);
        }

        .doc-icon {
          flex: 0 0 54px;
          width: 54px;
          height: 54px;
          border-radius: 15px;
          background: linear-gradient(145deg, #d9f7f2, #eaf6ff);
          color: #07877f;
        }

        .doc-icon.image {
          background: linear-gradient(145deg, #e4edff, #edf6ff);
          color: #5275b8;
        }

        .doc-info {
          flex-basis: calc(100% - 70px);
          padding-top: 4px;
        }

        .doc-info h4 {
          color: #0b3d53;
          font-size: 14px;
          line-height: 1.8;
        }

        .doc-meta {
          gap: 7px;
          font-size: 11px;
        }

        .category-tag {
          padding: 5px 10px;
          background: #dcf7f2;
          color: #087b78;
          font-size: 10px;
        }

        .doc-actions {
          width: 100%;
          justify-content: flex-end;
          gap: 8px;
          margin-top: auto;
          padding-top: 12px;
          border-top: 1px solid #edf2f5;
        }

        .action-button {
          width: 39px;
          height: 39px;
          border-radius: 12px;
          background: #e7f7f4;
          border-color: #d1eee8;
          color: #087f79;
        }

        .action-button:hover:not(:disabled) {
          background: #d5f2ec;
        }

        .action-button.delete {
          background: #fff1f0;
          border-color: #f6ddda;
          color: #c34c50;
        }

        .action-button.delete:hover:not(:disabled) {
          background: #ffe5e2;
        }

        .empty {
          padding: 48px 18px;
          border: 1px dashed #b9dcd9;
          border-radius: 17px;
          background: linear-gradient(135deg, #fff, #f3fbfa);
        }

        .empty-icon {
          width: 64px;
          height: 64px;
          border-radius: 20px;
        }

        .notice {
          border-radius: 13px;
          padding: 13px 16px;
          box-shadow: 0 5px 14px rgba(9,47,59,.035);
        }

        @media (max-width: 650px) {
          .doc-form,
          .saved-documents {
            padding: 17px;
            border-radius: 17px;
          }

          .section-heading {
            margin: -17px -17px 20px;
            padding: 15px 16px;
            border-radius: 16px 16px 0 0;
          }

          .list-heading {
            margin: -17px -17px 17px;
            padding: 15px 16px;
            border-radius: 16px 16px 0 0;
          }

          .search-fields {
            grid-template-columns: 1fr;
          }

          .doc-item {
            min-height: 0;
          }

          .doc-actions {
            padding-right: 0;
          }

          .upload-button {
            width: 100%;
          }
        }

            `}</style>

      {error && (
        <div className="notice error" role="alert">
          <X size={17} />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="notice success" role="status">
          <ShieldCheck size={17} />
          <span>{message}</span>
        </div>
      )}

      <section className="doc-form">
        <div className="section-heading">
          <div className="heading-icon">
            <UploadCloud size={21} />
          </div>
          <div>
            <h3>إضافة وثيقة جديدة</h3>
            <p>أدخل بيانات الوثيقة ثم اختر الملف من جهازك.</p>
          </div>
        </div>

        <div className="doc-fields">
          <div className="field">
            <label htmlFor="document-title">اسم الوثيقة</label>
            <input
              id="document-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="مثال: شهادة عمل سنة 2025"
              maxLength={150}
            />
          </div>

          <div className="field">
            <label htmlFor="document-category">تصنيف الوثيقة</label>
            <select
              id="document-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="document-file">ملف الوثيقة</label>
            <label className="file-picker" htmlFor="document-file">
              <UploadCloud size={18} />
              <span>{file ? file.name : "اضغط لاختيار ملف من جهازك"}</span>
              <input
                id="document-file"
                ref={inputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={chooseFile}
              />
            </label>
            <span className="doc-help">
              الملفات المدعومة: PDF وJPG وPNG وWEBP — الحد الأقصى 10 ميغابايت.
            </span>
          </div>
        </div>

        <button
          className="upload-button"
          type="button"
          onClick={uploadDocument}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle size={17} className="spin" />
          ) : (
            <Plus size={17} />
          )}
          {busy ? "جارٍ رفع الوثيقة..." : "رفع الوثيقة وحفظها"}
        </button>

        <span className="privacy-note">
          <ShieldCheck size={13} />
          وثائقك خاصة ولا يمكن للمستخدمين الآخرين الاطلاع عليها.
        </span>
      </section>

      <section className="saved-documents">
        <div className="list-heading">
          <div className="list-heading-main">
            <div className="heading-icon">
              <FolderOpen size={20} />
            </div>
            <div>
              <h3>الوثائق المحفوظة</h3>
              <p>يمكنك البحث عن وثائقك وعرضها أو تنزيلها.</p>
            </div>
          </div>
          <span className="doc-count">{documents.length} وثيقة</span>
        </div>

        {documents.length > 0 && (
          <div className="doc-fields search-fields">
            <div className="field">
              <label htmlFor="document-search">البحث عن وثيقة</label>
              <div className="search-wrap">
                <Search size={16} />
                <input
                  id="document-search"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="اكتب اسم الوثيقة..."
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="document-filter">تصفية حسب التصنيف</label>
              <select
                id="document-filter"
                value={filterCategory}
                onChange={(event) => setFilterCategory(event.target.value)}
              >
                <option value="الكل">كل التصنيفات</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {documents.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">
              <FolderOpen size={27} />
            </div>
            <strong>لا توجد وثائق مضافة بعد</strong>
            <span>
              ابدأ بإضافة أول شهادة أو وثيقة مهنية باستخدام النموذج أعلاه.
            </span>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">
              <Search size={25} />
            </div>
            <strong>لم يتم العثور على وثائق</strong>
            <span>جرّب تغيير كلمة البحث أو التصنيف.</span>
          </div>
        ) : (
          <div className="doc-list">
            {filteredDocuments.map((document) => (
              <article className="doc-item" key={document.id}>
                <div
                  className={`doc-icon ${
                    document.mime_type?.startsWith("image/") ? "image" : ""
                  }`}
                >
                  {document.mime_type?.startsWith("image/") ? (
                    <FileImage size={22} />
                  ) : (
                    <FileText size={22} />
                  )}
                </div>

                <div className="doc-info">
                  <h4>{document.title}</h4>
                  <div className="doc-meta">
                    <span className="category-tag">{document.category}</span>
                    <span>{formatSize(document.file_size)}</span>
                    <span>{formatDate(document.created_at)}</span>
                  </div>
                </div>

                <div className="doc-actions">
                  <button
                    className="action-button"
                    type="button"
                    title="عرض الوثيقة"
                    aria-label={`عرض ${document.title}`}
                    onClick={() => openDocument(document)}
                    disabled={
                      openingId === document.id || deletingId === document.id
                    }
                  >
                    {openingId === document.id ? (
                      <LoaderCircle size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>

                  <button
                    className="action-button"
                    type="button"
                    title="تنزيل الوثيقة"
                    aria-label={`تنزيل ${document.title}`}
                    onClick={() => openDocument(document, true)}
                    disabled={
                      openingId === document.id || deletingId === document.id
                    }
                  >
                    <Download size={16} />
                  </button>

                  <button
                    className="action-button delete"
                    type="button"
                    title="حذف الوثيقة"
                    aria-label={`حذف ${document.title}`}
                    onClick={() => deleteDocument(document)}
                    disabled={
                      deletingId === document.id || openingId === document.id
                    }
                  >
                    {deletingId === document.id ? (
                      <LoaderCircle size={16} />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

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
  Trash2,
  UploadCloud,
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
const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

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
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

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
    const safeName = file.name
      .normalize("NFKC")
      .replace(/[^\p{L}\p{N}._-]+/gu, "_")
      .slice(-120);
    const filePath = `${userId}/${crypto.randomUUID()}-${safeName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from("staff-documents")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data, error: insertError } = await supabase
        .from("staff_documents")
        .insert({
          user_id: userId,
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
        await supabase.storage.from("staff-documents").remove([filePath]);
        throw insertError;
      }

      setDocuments((current) => [data as StaffDocument, ...current]);
      setTitle("");
      setCategory(categories[0]);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setMessage("تم رفع الوثيقة وحفظها بنجاح.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر رفع الوثيقة. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  async function openDocument(document: StaffDocument, download = false) {
    setError("");
    setOpeningId(document.id);
    try {
      const supabase = createClient();
      const { data, error: signedUrlError } = await supabase.storage
        .from("staff-documents")
        .createSignedUrl(
          document.file_path,
          60,
          download ? { download: document.file_name } : undefined
        );

      if (signedUrlError) throw signedUrlError;
      if (!data?.signedUrl) throw new Error("تعذر إنشاء رابط الوثيقة.");
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر فتح الوثيقة.");
    } finally {
      setOpeningId(null);
    }
  }

  async function deleteDocument(document: StaffDocument) {
    const confirmed = window.confirm(`هل تريد حذف الوثيقة «${document.title}» نهائياً؟`);
    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingId(document.id);

    try {
      const supabase = createClient();
      const { error: storageError } = await supabase.storage
        .from("staff-documents")
        .remove([document.file_path]);

      if (storageError) throw storageError;

      const { error: databaseError } = await supabase
        .from("staff_documents")
        .delete()
        .eq("id", document.id)
        .eq("user_id", userId);

      if (databaseError) throw databaseError;

      setDocuments((current) => current.filter((item) => item.id !== document.id));
      setMessage("تم حذف الوثيقة.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حذف الوثيقة.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="documents-manager">
      <style jsx>{`
        .documents-manager { color: #24352e; }
        .doc-form {
          background: #f8faf8; border: 1px solid #e8eee9;
          border-radius: 16px; padding: 20px; margin-bottom: 24px;
        }
        .doc-form h2, .doc-list-heading h2 { margin: 0; color: #10392d; font-size: 17px; font-weight: 800; }
        .doc-form p, .doc-list-heading p { margin: 7px 0 17px; color: #7c8982; font-size: 12px; line-height: 1.8; }
        .doc-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
        .field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
        .field label { font-size: 12px; font-weight: 700; color: #405449; }
        .field input, .field select {
          width: 100%; min-height: 44px; border: 1px solid #dfe8e1;
          border-radius: 10px; background: #fff; padding: 10px 12px;
          color: #24352e; font: inherit; font-size: 13px; outline: none;
        }
        .field input:focus, .field select:focus { border-color: #6a9b7c; box-shadow: 0 0 0 3px #eaf3ee; }
        .file-picker {
          border: 1px dashed #a9c4b1; background: #fff; border-radius: 11px;
          min-height: 44px; padding: 10px 12px; display: flex; align-items: center;
          gap: 9px; color: #42664e; font-size: 12px; cursor: pointer; overflow-wrap: anywhere;
        }
        .file-picker input { display: none; }
        .doc-help { color: #89958d; font-size: 11px; margin-top: 7px; }
        .upload-button {
          margin-top: 16px; border: 0; border-radius: 10px; background: #174c3b;
          color: #fff; padding: 12px 18px; display: inline-flex; align-items: center;
          justify-content: center; gap: 8px; font: inherit; font-size: 13px;
          font-weight: 700; cursor: pointer;
        }
        .upload-button:disabled, .action-button:disabled { opacity: .55; cursor: not-allowed; }
        .notice { border-radius: 10px; padding: 11px 13px; margin: 0 0 15px; font-size: 12px; line-height: 1.7; }
        .notice.error { background: #fff2f0; color: #a33e35; border: 1px solid #f1d4d0; }
        .notice.success { background: #eff8f0; color: #32633c; border: 1px solid #d7ead9; }
        .doc-list-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 13px; }
        .doc-count { color: #55734b; background: #eaf3ee; border-radius: 30px; padding: 6px 11px; font-size: 11px; font-weight: 800; white-space: nowrap; }
        .doc-list { display: grid; gap: 11px; }
        .doc-item {
          display: flex; align-items: center; gap: 13px; padding: 15px;
          background: #fff; border: 1px solid #e9eee9; border-radius: 13px; min-width: 0;
        }
        .doc-icon {
          width: 44px; height: 44px; border-radius: 12px; flex: 0 0 44px;
          display: flex; align-items: center; justify-content: center;
          background: #eaf3ee; color: #174c3b;
        }
        .doc-info { flex: 1; min-width: 0; }
        .doc-info h3 { margin: 0 0 5px; font-size: 13px; color: #203b2d; overflow-wrap: anywhere; }
        .doc-meta { color: #89958d; font-size: 11px; line-height: 1.8; }
        .doc-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .action-button {
          border: 1px solid #e2eae4; background: #fff; color: #42664e;
          border-radius: 9px; width: 36px; height: 36px; display: inline-flex;
          align-items: center; justify-content: center; cursor: pointer;
        }
        .action-button.delete { color: #a34d43; border-color: #f0e2df; }
        .empty {
          text-align: center; padding: 35px 15px; border: 1px dashed #dce7df;
          border-radius: 14px; color: #87948b; background: #fbfcfb;
        }
        .empty-icon {
          width: 54px; height: 54px; border-radius: 16px; background: #eaf3ee;
          color: #477456; display: flex; align-items: center; justify-content: center;
          margin: 0 auto 12px;
        }
        .empty strong { display: block; color: #42604a; font-size: 13px; margin-bottom: 6px; }
        .empty span { font-size: 11px; line-height: 1.8; }
        @media (max-width: 600px) {
          .doc-form { padding: 15px; }
          .doc-fields { grid-template-columns: 1fr; }
          .doc-item { align-items: flex-start; flex-wrap: wrap; }
          .doc-actions { width: 100%; padding-right: 57px; }
          .doc-list-heading h2 { font-size: 15px; }
        }
      `}</style>

      {error && <div className="notice error" role="alert">{error}</div>}
      {message && <div className="notice success" role="status">{message}</div>}

      <section className="doc-form">
        <h2>إضافة وثيقة جديدة</h2>
        <p>ارفع شهادة أو وثيقة مهنية للاحتفاظ بها في حسابك الخاص.</p>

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
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div className="field">
            <label>الملف</label>
            <label className="file-picker">
              <UploadCloud size={18} />
              <span>{file ? file.name : "اختر ملفاً من جهازك"}</span>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={chooseFile}
              />
            </label>
            <span className="doc-help">PDF أو JPG أو PNG أو WEBP — الحد الأقصى 10 ميغابايت.</span>
          </div>
        </div>

        <button className="upload-button" type="button" onClick={uploadDocument} disabled={busy}>
          {busy ? <LoaderCircle size={17} className="spin" /> : <Plus size={17} />}
          {busy ? "جارٍ رفع الوثيقة..." : "رفع الوثيقة"}
        </button>
      </section>

      <section>
        <div className="doc-list-heading">
          <div>
            <h2>وثائقي المحفوظة</h2>
            <p>الوثائق المضافة إلى حسابك الشخصي.</p>
          </div>
          <span className="doc-count">{documents.length} وثيقة</span>
        </div>

        {documents.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><FolderOpen size={27} /></div>
            <strong>لا توجد وثائق مضافة بعد</strong>
            <span>ابدأ بإضافة أول شهادة أو وثيقة مهنية باستخدام النموذج أعلاه.</span>
          </div>
        ) : (
          <div className="doc-list">
            {documents.map((document) => (
              <article className="doc-item" key={document.id}>
                <div className="doc-icon">
                  {document.mime_type?.startsWith("image/") ? <FileImage size={22} /> : <FileText size={22} />}
                </div>
                <div className="doc-info">
                  <h3>{document.title}</h3>
                  <div className="doc-meta">
                    {document.category} · {formatSize(document.file_size)} · {formatDate(document.created_at)}
                  </div>
                </div>
                <div className="doc-actions">
                  <button
                    className="action-button"
                    type="button"
                    title="عرض الوثيقة"
                    aria-label={`عرض ${document.title}`}
                    onClick={() => openDocument(document)}
                    disabled={openingId === document.id || deletingId === document.id}
                  >
                    {openingId === document.id ? <LoaderCircle size={16} /> : <Eye size={16} />}
                  </button>
                  <button
                    className="action-button"
                    type="button"
                    title="تنزيل الوثيقة"
                    aria-label={`تنزيل ${document.title}`}
                    onClick={() => openDocument(document, true)}
                    disabled={openingId === document.id || deletingId === document.id}
                  >
                    <Download size={16} />
                  </button>
                  <button
                    className="action-button delete"
                    type="button"
                    title="حذف الوثيقة"
                    aria-label={`حذف ${document.title}`}
                    onClick={() => deleteDocument(document)}
                    disabled={deletingId === document.id || openingId === document.id}
                  >
                    {deletingId === document.id ? <LoaderCircle size={16} /> : <Trash2 size={16} />}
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

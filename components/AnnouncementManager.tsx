
"use client";

import { useEffect, useState } from "react";
import {
  ImagePlus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Plus,
  X,
  Megaphone,
  LoaderCircle,
  Home,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Announcement = {
  id: string;
  title: string;
  content: string;
  is_published: boolean;
  show_on_homepage: boolean;
  image_path: string | null;
  published_at: string | null;
  created_at: string;
};

export default function AnnouncementManager() {
  const supabase = createClient();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [showOnHomepage, setShowOnHomepage] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImagePath, setCurrentImagePath] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const imageUrl = (path: string) =>
    supabase.storage.from("announcement-images").getPublicUrl(path).data
      .publicUrl;

  useEffect(() => {
    loadAnnouncements();
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  async function loadAnnouncements() {
    setLoadingList(true);

    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError("تعذر تحميل الإعلانات: " + error.message);
    } else {
      setAnnouncements((data || []) as Announcement[]);
    }

    setLoadingList(false);
  }

  function resetForm() {
    setTitle("");
    setContent("");
    setShowOnHomepage(false);
    setEditingId(null);
    setImageFile(null);
    setCurrentImagePath(null);
    setRemoveImage(false);
    setPreviewUrl(null);
    setMessage("");
    setError("");
  }

  function handleImageChange(file: File | null) {
    setError("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة يجب ألا يتجاوز 5 ميغابايت.");
      return;
    }

    setImageFile(file);
    setRemoveImage(false);
  }

  async function uploadImage(file: File, userId: string) {
    const safeName = file.name
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .toLowerCase();

    const path = `${userId}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabase.storage
      .from("announcement-images")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (error) throw error;

    return path;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!title.trim() || !content.trim()) {
      setError("يرجى إدخال عنوان الإعلان ومحتواه.");
      return;
    }

    setLoading(true);

    let uploadedPath: string | null = null;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("يجب تسجيل الدخول أولاً.");
      }

      let nextImagePath = currentImagePath;

      if (imageFile) {
        uploadedPath = await uploadImage(imageFile, user.id);
        nextImagePath = uploadedPath;
      } else if (removeImage) {
        nextImagePath = null;
      }

      if (editingId) {
        const { error: updateError } = await supabase
          .from("announcements")
          .update({
            title: title.trim(),
            content: content.trim(),
            show_on_homepage: showOnHomepage,
            image_path: nextImagePath,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId);

        if (updateError) throw updateError;

        if (currentImagePath && currentImagePath !== nextImagePath) {
          await supabase.storage
            .from("announcement-images")
            .remove([currentImagePath]);
        }

        setMessage("تم تحديث الإعلان بنجاح.");
      } else {
        const { error: insertError } = await supabase
          .from("announcements")
          .insert({
            title: title.trim(),
            content: content.trim(),
            created_by: user.id,
            is_published: false,
            show_on_homepage: showOnHomepage,
            image_path: nextImagePath,
          });

        if (insertError) throw insertError;

        setMessage("تم إنشاء الإعلان بنجاح.");
      }

      resetForm();
      await loadAnnouncements();
    } catch (err) {
      if (uploadedPath) {
        await supabase.storage
          .from("announcement-images")
          .remove([uploadedPath]);
      }

      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء حفظ الإعلان."
      );
    } finally {
      setLoading(false);
    }
  }

  function editAnnouncement(item: Announcement) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setShowOnHomepage(item.show_on_homepage ?? false);
    setCurrentImagePath(item.image_path);
    setImageFile(null);
    setRemoveImage(false);
    setPreviewUrl(null);
    setMessage("");
    setError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function togglePublish(item: Announcement) {
    setError("");
    setMessage("");

    const nextStatus = !item.is_published;

    const { error } = await supabase
      .from("announcements")
      .update({
        is_published: nextStatus,
        published_at: nextStatus ? new Date().toISOString() : null,
      })
      .eq("id", item.id);

    if (error) {
      setError("تعذر تغيير حالة الإعلان: " + error.message);
      return;
    }

    setMessage(
      nextStatus
        ? "تم نشر الإعلان بنجاح."
        : "تم إلغاء نشر الإعلان."
    );

    await loadAnnouncements();
  }

  async function deleteAnnouncement(item: Announcement) {
    const confirmed = window.confirm(
      "هل أنت متأكد من حذف هذا الإعلان؟"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", item.id);

    if (error) {
      setError("تعذر حذف الإعلان: " + error.message);
      return;
    }

    if (item.image_path) {
      await supabase.storage
        .from("announcement-images")
        .remove([item.image_path]);
    }

    setMessage("تم حذف الإعلان بنجاح.");
    await loadAnnouncements();
  }

  const selectedImage =
    previewUrl ||
    (!removeImage && currentImagePath
      ? imageUrl(currentImagePath)
      : null);

  return (
    <section className="announcement-manager" dir="rtl">
      <style jsx>{`
        .announcement-manager {
          color: #183b43;
        }

        .am-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 22px;
        }

        .am-heading-icon {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          background: #e6f5f3;
          color: #079b91;
        }

        .am-heading h2 {
          margin: 0;
          font-size: 21px;
          font-weight: 800;
        }

        .am-heading p {
          margin: 5px 0 0;
          color: #71858a;
          font-size: 13px;
        }

        .am-form {
          background: #fff;
          border: 1px solid #e4edee;
          border-radius: 18px;
          padding: 22px;
          margin-bottom: 26px;
        }

        .am-form h3 {
          margin: 0 0 20px;
          font-size: 17px;
          font-weight: 800;
        }

        .am-field {
          margin-bottom: 17px;
        }

        .am-field label {
          display: block;
          margin-bottom: 8px;
          font-size: 13px;
          font-weight: 700;
        }

        .am-field input,
        .am-field textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #dce7e8;
          border-radius: 11px;
          padding: 12px 14px;
          font: inherit;
          font-size: 14px;
          outline: none;
          background: #fbfdfd;
        }

        .am-field input:focus,
        .am-field textarea:focus {
          border-color: #079b91;
          box-shadow: 0 0 0 3px #079b9118;
        }

        .am-field textarea {
          min-height: 125px;
          resize: vertical;
          line-height: 1.8;
        }

        .am-image-box {
          border: 1px dashed #b9cecf;
          border-radius: 14px;
          padding: 16px;
          background: #f9fcfc;
        }

        .am-image-preview {
          display: block;
          width: 100%;
          max-height: 260px;
          object-fit: contain;
          border-radius: 11px;
          margin-bottom: 12px;
          background: #edf3f0;
        }

        .am-image-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          align-items: center;
        }

        .am-file-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #e7f5f3;
          color: #087d76;
          padding: 10px 14px;
          border-radius: 10px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 700;
        }

        .am-file-label input {
          display: none;
        }

        .am-remove-image {
          border: 0;
          background: #fff0f0;
          color: #c24141;
          padding: 10px 13px;
          border-radius: 10px;
          cursor: pointer;
          font: inherit;
          font-size: 13px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .am-check {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px;
          border-radius: 11px;
          background: #f3f8f8;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .am-check input {
          width: 17px;
          height: 17px;
          accent-color: #079b91;
        }

        .am-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 20px;
        }

        .am-primary,
        .am-cancel {
          border: 0;
          border-radius: 10px;
          padding: 12px 19px;
          font: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .am-primary {
          background: #079b91;
          color: white;
        }

        .am-primary:disabled {
          opacity: .6;
          cursor: wait;
        }

        .am-cancel {
          background: #edf2f3;
          color: #52686c;
        }

        .am-message {
          padding: 12px 14px;
          border-radius: 10px;
          margin-bottom: 14px;
          font-size: 13px;
        }

        .am-success {
          background: #eaf8f0;
          color: #167044;
        }

        .am-error {
          background: #fff0f0;
          color: #b42323;
        }

        .am-list-title {
          font-size: 17px;
          font-weight: 800;
          margin: 0 0 15px;
        }

        .am-list {
          display: grid;
          gap: 14px;
        }

        .am-card {
          background: white;
          border: 1px solid #e5eded;
          border-radius: 15px;
          overflow: hidden;
        }

        .am-card-image-link {
          display: block;
          padding: 10px;
          background: #f5f8f8;
        }

        .am-card-image {
          width: 100%;
          height: 210px;
          object-fit: contain;
          display: block;
          border-radius: 10px;
          background: #edf3f0;
          cursor: zoom-in;
        }

        .am-image-hint {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          color: #71858a;
          font-size: 11px;
          margin-top: 7px;
        }

        .am-card-body {
          padding: 17px;
        }

        .am-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }

        .am-card h4 {
          margin: 0 0 8px;
          font-size: 16px;
          font-weight: 800;
        }

        .am-card p {
          margin: 0;
          color: #6e8185;
          font-size: 13px;
          line-height: 1.8;
          white-space: pre-wrap;
        }

        .am-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 13px;
        }

        .am-badge {
          border-radius: 20px;
          padding: 5px 10px;
          font-size: 11px;
          font-weight: 700;
          background: #eef2f3;
          color: #53676b;
        }

        .am-badge.published {
          background: #e7f7ed;
          color: #16804a;
        }

        .am-badge.home {
          background: #e7f4fb;
          color: #176b98;
        }

        .am-card-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 16px;
          padding-top: 13px;
          border-top: 1px solid #edf1f1;
        }

        .am-small-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 0;
          border-radius: 8px;
          padding: 8px 11px;
          font: inherit;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          background: #eef5f5;
          color: #31575b;
        }

        .am-small-btn.publish {
          background: #e8f7ef;
          color: #16804a;
        }

        .am-small-btn.delete {
          background: #fff0f0;
          color: #c24141;
        }

        .am-empty {
          padding: 35px 15px;
          text-align: center;
          color: #819397;
          background: #f8fbfb;
          border-radius: 14px;
          font-size: 14px;
        }

        @media (max-width: 600px) {
          .am-form {
            padding: 15px;
          }

          .am-card-top {
            flex-direction: column;
          }

          .am-card-image {
            height: 180px;
          }
        }
      `}</style>

      <div className="am-heading">
        <div className="am-heading-icon">
          <Megaphone size={23} />
        </div>
        <div>
          <h2>إدارة الإعلانات</h2>
          <p>إنشاء الإعلانات ونشرها والتحكم في ظهورها.</p>
        </div>
      </div>

      {message && (
        <div className="am-message am-success">{message}</div>
      )}

      {error && (
        <div className="am-message am-error">{error}</div>
      )}

      <form className="am-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "تعديل الإعلان" : "إنشاء إعلان جديد"}</h3>

        <div className="am-field">
          <label>عنوان الإعلان</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="أدخل عنوان الإعلان"
            required
          />
        </div>

        <div className="am-field">
          <label>محتوى الإعلان</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="اكتب تفاصيل الإعلان هنا..."
            required
          />
        </div>

        <div className="am-field">
          <label>صورة الإعلان</label>

          <div className="am-image-box">
            {selectedImage && (
              <img
                src={selectedImage}
                alt="معاينة صورة الإعلان"
                className="am-image-preview"
              />
            )}

            <div className="am-image-actions">
              <label className="am-file-label">
                <ImagePlus size={17} />
                {selectedImage ? "اختيار صورة أخرى" : "إضافة صورة"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    handleImageChange(e.target.files?.[0] || null)
                  }
                />
              </label>

              {selectedImage && (
                <button
                  type="button"
                  className="am-remove-image"
                  onClick={() => {
                    setImageFile(null);
                    setRemoveImage(true);
                    setCurrentImagePath(null);
                    setPreviewUrl(null);
                  }}
                >
                  <X size={15} />
                  إزالة الصورة
                </button>
              )}
            </div>

            <p style={{ marginTop: 10, fontSize: 12, color: "#829396" }}>
              الصيغ المقبولة: JPG وPNG وWEBP، بحد أقصى 5 ميغابايت.
            </p>
          </div>
        </div>

        <label className="am-check">
          <input
            type="checkbox"
            checked={showOnHomepage}
            onChange={(e) => setShowOnHomepage(e.target.checked)}
          />
          <Home size={17} />
          إظهار هذا الإعلان في الصفحة الرئيسية قبل تسجيل الدخول
        </label>

        <div className="am-actions">
          <button
            type="submit"
            className="am-primary"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : editingId ? (
              <Pencil size={17} />
            ) : (
              <Plus size={18} />
            )}

            {loading
              ? "جارٍ الحفظ..."
              : editingId
                ? "حفظ التعديلات"
                : "إنشاء الإعلان"}
          </button>

          {editingId && (
            <button
              type="button"
              className="am-cancel"
              onClick={resetForm}
            >
              إلغاء التعديل
            </button>
          )}
        </div>
      </form>

      <h3 className="am-list-title">الإعلانات المسجلة</h3>

      {loadingList ? (
        <div className="am-empty">
          <LoaderCircle size={22} className="animate-spin" />
          <p>جارٍ تحميل الإعلانات...</p>
        </div>
      ) : announcements.length === 0 ? (
        <div className="am-empty">لا توجد إعلانات حتى الآن.</div>
      ) : (
        <div className="am-list">
          {announcements.map((item) => (
            <article className="am-card" key={item.id}>
              {item.image_path && (
                <a
                  href={imageUrl(item.image_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="am-card-image-link"
                  title="فتح الصورة بالحجم الكامل"
                >
                  <img
                    src={imageUrl(item.image_path)}
                    alt={item.title}
                    className="am-card-image"
                    loading="lazy"
                  />
                  <span className="am-image-hint">
                    <ExternalLink size={13} />
                    اضغط لعرض الصورة بالحجم الكامل
                  </span>
                </a>
              )}

              <div className="am-card-body">
                <div className="am-card-top">
                  <div>
                    <h4>{item.title}</h4>
                    <p>{item.content}</p>
                  </div>
                </div>

                <div className="am-badges">
                  <span
                    className={`am-badge ${
                      item.is_published ? "published" : ""
                    }`}
                  >
                    {item.is_published ? "منشور" : "مسودة"}
                  </span>

                  {item.show_on_homepage && (
                    <span className="am-badge home">
                      يظهر في الصفحة الرئيسية
                    </span>
                  )}
                </div>

                <div className="am-card-actions">
                  <button
                    type="button"
                    className="am-small-btn"
                    onClick={() => editAnnouncement(item)}
                  >
                    <Pencil size={14} />
                    تعديل
                  </button>

                  <button
                    type="button"
                    className="am-small-btn publish"
                    onClick={() => togglePublish(item)}
                  >
                    {item.is_published ? (
                      <>
                        <EyeOff size={14} />
                        إلغاء النشر
                      </>
                    ) : (
                      <>
                        <Eye size={14} />
                        نشر الإعلان
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="am-small-btn delete"
                    onClick={() => deleteAnnouncement(item)}
                  >
                    <Trash2 size={14} />
                    حذف
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

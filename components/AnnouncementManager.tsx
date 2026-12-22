
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Send,
  FileEdit,
  LoaderCircle,
  X,
  CalendarDays,
  Home,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Announcement = {
  id: string;
  title: string;
  content: string;
  is_published: boolean;
  show_on_homepage: boolean;
  published_at: string | null;
  created_at: string;
};

export default function AnnouncementManager() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [showOnHomepage, setShowOnHomepage] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const supabase = createClient();

  async function loadAnnouncements() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError("تعذر تحميل الإعلانات: " + error.message);
    } else {
      setAnnouncements((data || []) as Announcement[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadAnnouncements();
  }, []);

  function resetForm() {
    setTitle("");
    setContent("");
    setShowOnHomepage(false);
    setEditingId(null);
  }

  function startEditing(item: Announcement) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setShowOnHomepage(item.show_on_homepage ?? false);
    setMessage("");
    setError("");

    document
      .getElementById("announcement-form")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("يرجى إدخال عنوان الإعلان ومحتواه.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    if (editingId) {
      const { error } = await supabase
        .from("announcements")
        .update({
          title: title.trim(),
          content: content.trim(),
          show_on_homepage: showOnHomepage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingId);

      if (error) {
        setError("تعذر تعديل الإعلان: " + error.message);
      } else {
        resetForm();
        setMessage("تم حفظ تعديلات الإعلان بنجاح.");
        await loadAnnouncements();
      }
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مجدداً.");
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("announcements")
        .insert({
          title: title.trim(),
          content: content.trim(),
          created_by: user.id,
          is_published: false,
          show_on_homepage: showOnHomepage,
        });

      if (error) {
        setError("تعذر إنشاء الإعلان: " + error.message);
      } else {
        resetForm();
        setMessage("تم إنشاء الإعلان وحفظه كمسودة.");
        await loadAnnouncements();
      }
    }

    setSaving(false);
  }

  async function togglePublish(item: Announcement) {
    const nextPublished = !item.is_published;

    const { error } = await supabase
      .from("announcements")
      .update({
        is_published: nextPublished,
        published_at: nextPublished
          ? new Date().toISOString()
          : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.id);

    if (error) {
      setError("تعذر تغيير حالة الإعلان: " + error.message);
      return;
    }

    setMessage(
      nextPublished
        ? "تم نشر الإعلان بنجاح."
        : "تم إلغاء نشر الإعلان وإعادته إلى المسودات."
    );

    await loadAnnouncements();
  }

  async function deleteAnnouncement(id: string) {
    const confirmed = window.confirm(
      "هل أنت متأكد من حذف هذا الإعلان نهائياً؟"
    );

    if (!confirmed) return;

    setDeleting(id);
    setError("");
    setMessage("");

    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id);

    if (error) {
      setError("تعذر حذف الإعلان: " + error.message);
    } else {
      setMessage("تم حذف الإعلان بنجاح.");
      setAnnouncements((current) =>
        current.filter((item) => item.id !== id)
      );

      if (editingId === id) resetForm();
    }

    setDeleting(null);
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat("ar-DZ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(date));
  }

  return (
    <section className="announcement-manager" dir="rtl">
      <style>{`
        .announcement-manager {
          color: #24352e;
          font-family: inherit;
        }

        .announcement-manager * {
          box-sizing: border-box;
        }

        .announcement-manager .announcement-form {
          background: #f8faf8;
          border: 1px solid #e9eee9;
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 25px;
        }

        .announcement-manager .form-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #174c3b;
          margin-bottom: 18px;
          font-weight: 800;
          font-size: 16px;
        }

        .announcement-manager .form-group {
          margin-bottom: 15px;
        }

        .announcement-manager label {
          display: block;
          font-size: 13px;
          font-weight: 700;
          color: #405348;
          margin-bottom: 8px;
        }

        .announcement-manager input:not([type="checkbox"]),
        .announcement-manager textarea {
          width: 100%;
          border: 1px solid #dfe8e0;
          background: #fff;
          border-radius: 10px;
          padding: 12px 14px;
          font: inherit;
          font-size: 13px;
          color: #24352e;
          outline: none;
          transition: border-color .2s, box-shadow .2s;
        }

        .announcement-manager input:focus,
        .announcement-manager textarea:focus {
          border-color: #279477;
          box-shadow: 0 0 0 3px rgba(39,148,119,.09);
        }

        .announcement-manager textarea {
          min-height: 140px;
          resize: vertical;
          line-height: 1.9;
        }

        .announcement-manager .homepage-option {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          padding: 14px;
          margin: 5px 0 18px;
          border: 1px solid #dcebe2;
          background: #f0f8f3;
          border-radius: 12px;
          cursor: pointer;
        }

        .announcement-manager .homepage-option input {
          width: 18px;
          height: 18px;
          margin: 2px 0 0;
          accent-color: #16805c;
          cursor: pointer;
          flex-shrink: 0;
        }

        .announcement-manager .homepage-option label {
          margin: 0;
          cursor: pointer;
          color: #174c3b;
          font-size: 13px;
          font-weight: 800;
        }

        .announcement-manager .homepage-option small {
          display: block;
          color: #718078;
          font-size: 11px;
          font-weight: 400;
          line-height: 1.8;
          margin-top: 5px;
        }

        .announcement-manager .form-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          align-items: center;
        }

        .announcement-manager button {
          font-family: inherit;
          cursor: pointer;
        }

        .announcement-manager button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .announcement-manager .save-button {
          border: 0;
          border-radius: 10px;
          padding: 11px 18px;
          background: #174c3b;
          color: white;
          font-size: 13px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .announcement-manager .save-button:hover {
          background: #10392d;
        }

        .announcement-manager .cancel-button {
          border: 1px solid #e2e8e2;
          border-radius: 10px;
          padding: 10px 15px;
          background: white;
          color: #64746a;
          font-size: 13px;
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }

        .announcement-manager .announcement-list {
          display: grid;
          gap: 13px;
        }

        .announcement-manager .announcement-item {
          border: 1px solid #e9eee9;
          background: white;
          border-radius: 14px;
          padding: 17px;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 15px;
        }

        .announcement-manager .announcement-info {
          min-width: 0;
          flex: 1;
        }

        .announcement-manager .announcement-info h3 {
          color: #174c3b;
          font-size: 15px;
          font-weight: 800;
          margin: 0 0 9px;
          line-height: 1.7;
        }

        .announcement-manager .announcement-info p {
          color: #748078;
          font-size: 12px;
          line-height: 1.9;
          margin: 0 0 12px;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .announcement-manager .announcement-meta {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #929c94;
          font-size: 11px;
          flex-wrap: wrap;
        }

        .announcement-manager .status-badge {
          display: inline-flex;
          align-items: center;
          border-radius: 20px;
          padding: 5px 10px;
          font-size: 10px;
          font-weight: 800;
          margin-bottom: 10px;
          margin-left: 5px;
        }

        .announcement-manager .published {
          color: #18734d;
          background: #eaf6ef;
        }

        .announcement-manager .draft {
          color: #8b713a;
          background: #f8f2e5;
        }

        .announcement-manager .homepage-badge {
          color: #176b53;
          background: #e8f5ef;
        }

        .announcement-manager .hidden-homepage-badge {
          color: #777f79;
          background: #f0f2f0;
        }

        .announcement-manager .item-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-end;
          gap: 7px;
          flex-shrink: 0;
        }

        .announcement-manager .action-button {
          border: 1px solid #e7ece7;
          background: #fff;
          color: #53665a;
          border-radius: 9px;
          padding: 8px 10px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 700;
        }

        .announcement-manager .publish-button {
          color: #18734d;
          border-color: #d7ebdd;
          background: #f3faf5;
        }

        .announcement-manager .delete-button {
          color: #a34d43;
          border-color: #f0dfdc;
          background: #fff8f7;
        }

        .announcement-manager .notice {
          padding: 11px 14px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.8;
          margin-bottom: 15px;
        }

        .announcement-manager .success-notice {
          background: #edf8f0;
          color: #23734a;
        }

        .announcement-manager .error-notice {
          background: #fff1ef;
          color: #a34d43;
        }

        .announcement-manager .empty-state {
          text-align: center;
          color: #89968d;
          padding: 30px 15px;
          background: #f8faf8;
          border: 1px dashed #dce6dd;
          border-radius: 13px;
          font-size: 13px;
        }

        .announcement-manager .empty-state svg {
          margin-bottom: 10px;
          color: #91aa98;
        }

        .announcement-manager .loading-state {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: #718078;
          padding: 25px;
          font-size: 13px;
        }

        @media (max-width: 650px) {
          .announcement-manager .announcement-item {
            flex-direction: column;
          }

          .announcement-manager .item-actions {
            justify-content: flex-start;
            width: 100%;
          }

          .announcement-manager .action-button {
            flex: 1;
            justify-content: center;
          }
        }
      `}</style>

      <div id="announcement-form" className="announcement-form">
        <div className="form-heading">
          {editingId ? <Pencil size={19} /> : <Plus size={20} />}
          {editingId ? "تعديل الإعلان" : "إنشاء إعلان جديد"}
        </div>

        {message && (
          <div className="notice success-notice">{message}</div>
        )}

        {error && (
          <div className="notice error-notice">{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="announcement-title">عنوان الإعلان</label>
            <input
              id="announcement-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="أدخل عنوان الإعلان..."
              maxLength={200}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="announcement-content">محتوى الإعلان</label>
            <textarea
              id="announcement-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="اكتب تفاصيل الإعلان هنا..."
              required
            />
          </div>

          <div className="homepage-option">
            <input
              id="show-on-homepage"
              type="checkbox"
              checked={showOnHomepage}
              onChange={(e) => setShowOnHomepage(e.target.checked)}
            />

            <label htmlFor="show-on-homepage">
              <span>
                <Home
                  size={15}
                  style={{
                    display: "inline",
                    verticalAlign: "middle",
                    marginLeft: "5px",
                  }}
                />
                عرض الإعلان في الصفحة الرئيسية
              </span>

              <small>
                عند تفعيل هذا الخيار ونشر الإعلان، سيظهر للزوار قبل تسجيل الدخول.
              </small>
            </label>
          </div>

          <div className="form-actions">
            <button
              className="save-button"
              type="submit"
              disabled={saving}
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : editingId ? (
                <FileEdit size={16} />
              ) : (
                <Plus size={17} />
              )}

              {saving
                ? "جارٍ الحفظ..."
                : editingId
                  ? "حفظ التعديلات"
                  : "حفظ كمسودة"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel-button"
                onClick={resetForm}
              >
                <X size={15} />
                إلغاء التعديل
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="form-heading">
        <Megaphone size={20} />
        قائمة الإعلانات ({announcements.length})
      </div>

      {loading ? (
        <div className="loading-state">
          <LoaderCircle size={19} />
          جارٍ تحميل الإعلانات...
        </div>
      ) : announcements.length === 0 ? (
        <div className="empty-state">
          <Megaphone size={30} />
          <div>لا توجد إعلانات حالياً.</div>
          <small>أنشئ إعلانك الأول من النموذج أعلاه.</small>
        </div>
      ) : (
        <div className="announcement-list">
          {announcements.map((item) => (
            <article className="announcement-item" key={item.id}>
              <div className="announcement-info">
                <span
                  className={`status-badge ${
                    item.is_published ? "published" : "draft"
                  }`}
                >
                  {item.is_published ? "منشور" : "مسودة"}
                </span>

                <span
                  className={`status-badge ${
                    item.show_on_homepage
                      ? "homepage-badge"
                      : "hidden-homepage-badge"
                  }`}
                >
                  <Home
                    size={11}
                    style={{
                      display: "inline",
                      verticalAlign: "middle",
                      marginLeft: "4px",
                    }}
                  />
                  {item.show_on_homepage
                    ? "مخصص للرئيسية"
                    : "غير معروض في الرئيسية"}
                </span>

                <h3>{item.title}</h3>
                <p>{item.content}</p>

                <div className="announcement-meta">
                  <CalendarDays size={13} />
                  {formatDate(item.created_at)}
                </div>
              </div>

              <div className="item-actions">
                <button
                  type="button"
                  className="action-button"
                  onClick={() => startEditing(item)}
                >
                  <Pencil size={14} />
                  تعديل
                </button>

                <button
                  type="button"
                  className="action-button publish-button"
                  onClick={() => togglePublish(item)}
                >
                  <Send size={14} />
                  {item.is_published ? "إلغاء النشر" : "نشر"}
                </button>

                <button
                  type="button"
                  className="action-button delete-button"
                  disabled={deleting === item.id}
                  onClick={() => deleteAnnouncement(item.id)}
                >
                  {deleting === item.id ? (
                    <LoaderCircle size={14} />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  حذف
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

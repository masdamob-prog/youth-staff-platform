
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Clock,
  FileText,
  ImagePlus,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const statusNames: Record<string, string> = {
  draft: "مسودة",
  pending: "قيد المراجعة",
  published: "منشور",
  rejected: "مرفوض",
};

const statusColors: Record<string, string> = {
  draft: "draft",
  pending: "pending",
  published: "published",
  rejected: "rejected",
};

export default async function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, status")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "active") {
    redirect("/login");
  }

  const isAdmin = profile.role === "platform_admin";

  const { data: permission } = await supabase
    .from("activity_permissions")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!isAdmin && !permission) {
    redirect("/dashboard");
  }

  const { data: activities } = await supabase
    .from("activities")
    .select("*")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false });

  async function createActivity(formData: FormData) {
    "use server";

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect("/login");

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, status")
      .eq("id", user.id)
      .single();

    if (!profile || profile.status !== "active") {
      redirect("/login");
    }

    const { data: permission } = await supabase
      .from("activity_permissions")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile.role !== "platform_admin" && !permission) {
      redirect("/dashboard");
    }

    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const objectives = String(formData.get("objectives") || "").trim();
    const location = String(formData.get("location") || "").trim();
    const startDate = String(formData.get("start_date") || "");
    const endDate = String(formData.get("end_date") || "");

    if (!title || !description) {
      redirect("/dashboard/activities?error=missing");
    }

    if (startDate && endDate && endDate < startDate) {
      redirect("/dashboard/activities?error=dates");
    }

    let coverImagePath: string | null = null;
    const image = formData.get("cover_image");

    if (image instanceof File && image.size > 0) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!allowedTypes.includes(image.type) || image.size > 5 * 1024 * 1024) {
        redirect("/dashboard/activities?error=image");
      }

      const extension =
        image.type === "image/png"
          ? "png"
          : image.type === "image/webp"
            ? "webp"
            : "jpg";

      coverImagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("activity-images")
        .upload(coverImagePath, image, {
          contentType: image.type,
          upsert: false,
        });

      if (uploadError) {
        redirect("/dashboard/activities?error=upload");
      }
    }

    const { error } = await supabase.from("activities").insert({
      title,
      description,
      objectives: objectives || null,
      location: location || null,
      start_date: startDate || null,
      end_date: endDate || null,
      cover_image_path: coverImagePath,
      created_by: user.id,
      status: "pending",
    });

    if (error) {
      if (coverImagePath) {
        await supabase.storage
          .from("activity-images")
          .remove([coverImagePath]);
      }

      redirect("/dashboard/activities?error=save");
    }

    revalidatePath("/dashboard/activities");
    revalidatePath("/dashboard");

    redirect("/dashboard/activities?success=created");
  }

  return (
    <main className="activities-page" dir="rtl">
      <style>{`
        .activities-page {
          min-height: 100vh;
          background: #f4f7f5;
          color: #263b35;
          padding: 30px 18px 60px;
        }

        .activities-container {
          max-width: 1100px;
          margin: auto;
        }

        .activities-top {
          margin-bottom: 25px;
        }

        .activities-back {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: #55766b;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 20px;
        }

        .activities-back:hover {
          color: #087f70;
        }

        .activities-hero {
          padding: 32px;
          border-radius: 22px;
          color: white;
          background: linear-gradient(120deg, #103b35, #087f70, #079b91);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          box-shadow: 0 12px 30px rgba(12, 85, 68, .12);
        }

        .activities-hero h1 {
          font-size: 27px;
          font-weight: 850;
          margin: 0 0 10px;
        }

        .activities-hero p {
          color: #d8eee7;
          font-size: 13px;
          line-height: 2;
          margin: 0;
        }

        .activities-hero-icon {
          width: 76px;
          height: 76px;
          border-radius: 22px;
          background: rgba(255,255,255,.14);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .activities-card {
          background: white;
          border: 1px solid #e5eee8;
          border-radius: 19px;
          padding: 25px;
          margin-top: 25px;
          box-shadow: 0 5px 22px rgba(26, 65, 46, .035);
        }

        .activities-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 22px;
        }

        .activities-heading-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 13px;
          background: #e8f4ed;
          color: #087f70;
        }

        .activities-heading h2 {
          font-size: 18px;
          font-weight: 850;
          color: #123c36;
          margin: 0 0 5px;
        }

        .activities-heading p {
          font-size: 12px;
          color: #81918a;
          margin: 0;
        }

        .activities-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .activities-field {
          min-width: 0;
        }

        .activities-field.full {
          grid-column: 1 / -1;
        }

        .activities-field label {
          display: block;
          color: #38564a;
          font-size: 12px;
          font-weight: 800;
          margin-bottom: 9px;
        }

        .activities-field input,
        .activities-field textarea {
          width: 100%;
          border: 1px solid #dfeae3;
          border-radius: 11px;
          background: #fbfdfb;
          color: #263b35;
          padding: 12px 14px;
          font: inherit;
          font-size: 13px;
          outline: none;
          transition: border-color .2s, box-shadow .2s;
        }

        .activities-field input:focus,
        .activities-field textarea:focus {
          border-color: #079b91;
          box-shadow: 0 0 0 3px rgba(7,155,145,.09);
        }

        .activities-field textarea {
          min-height: 115px;
          resize: vertical;
          line-height: 1.9;
        }

        .activities-field input[type="file"] {
          background: #f7faf8;
          padding: 11px;
        }

        .activities-hint {
          display: block;
          color: #94a29a;
          font-size: 10px;
          margin-top: 7px;
        }

        .activities-submit {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 0;
          border-radius: 11px;
          background: #087f70;
          color: white;
          padding: 13px 22px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          margin-top: 22px;
        }

        .activities-submit:hover {
          background: #09695e;
        }

        .activities-notice {
          padding: 13px 15px;
          border-radius: 11px;
          font-size: 12px;
          line-height: 1.8;
          margin-bottom: 20px;
        }

        .activities-notice.error {
          background: #fff0ef;
          color: #a53b36;
          border: 1px solid #f5d7d4;
        }

        .activities-notice.success {
          background: #edf8f0;
          color: #247449;
          border: 1px solid #d6ecdc;
        }

        .activities-list {
          display: grid;
          gap: 13px;
        }

        .activity-item {
          padding: 17px;
          border: 1px solid #e8efeb;
          border-radius: 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          background: #fcfdfc;
        }

        .activity-item h3 {
          color: #123c36;
          font-size: 14px;
          font-weight: 850;
          margin: 0 0 8px;
        }

        .activity-item p {
          color: #81918a;
          font-size: 11px;
          line-height: 1.8;
          margin: 0;
        }

        .activity-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 9px;
          color: #87958e;
          font-size: 11px;
        }

        .activity-meta span {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .activity-status {
          display: inline-block;
          white-space: nowrap;
          padding: 7px 11px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 800;
        }

        .activity-status.pending {
          color: #956515;
          background: #fff5df;
        }

        .activity-status.published {
          color: #23774d;
          background: #e8f6ed;
        }

        .activity-status.rejected {
          color: #a43c38;
          background: #fff0ef;
        }

        .activity-status.draft {
          color: #65736c;
          background: #edf1ee;
        }

        .activity-reason {
          color: #a43c38 !important;
          margin-top: 8px !important;
        }

        .activities-empty {
          padding: 35px 15px;
          text-align: center;
          color: #89978f;
          background: #f9fbf9;
          border: 1px dashed #dce8df;
          border-radius: 13px;
          font-size: 13px;
          line-height: 2;
        }

        .activities-empty svg {
          display: block;
          margin: 0 auto 12px;
          color: #9bb9a8;
        }

        .activities-footer-note {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 14px;
          margin-top: 20px;
          border-radius: 12px;
          background: #f0f7f1;
          color: #557461;
          font-size: 11px;
          line-height: 1.9;
        }

        @media (max-width: 650px) {
          .activities-page {
            padding: 18px 12px 40px;
          }

          .activities-hero {
            padding: 23px 18px;
          }

          .activities-hero h1 {
            font-size: 21px;
          }

          .activities-hero-icon {
            width: 55px;
            height: 55px;
          }

          .activities-card {
            padding: 18px 14px;
          }

          .activities-form-grid {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .activities-field.full {
            grid-column: auto;
          }

          .activity-item {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>

      <div className="activities-container">
        <div className="activities-top">
          <Link href="/dashboard" className="activities-back">
            <ArrowRight size={17} />
            العودة إلى لوحة التحكم
          </Link>

          <section className="activities-hero">
            <div>
              <h1>الأنشطة والبرامج الشبابية</h1>
              <p>
                فضاء إعداد وتوثيق الأنشطة والبرامج الشبابية
                وإرسالها إلى مسؤول المنصة للمراجعة والنشر.
              </p>
            </div>

            <div className="activities-hero-icon">
              <CalendarDays size={38} />
            </div>
          </section>
        </div>

        {params.error && (
          <div className="activities-notice error">
            {params.error === "missing" &&
              "يرجى إدخال عنوان النشاط ووصفه."}
            {params.error === "dates" &&
              "تاريخ نهاية النشاط يجب ألا يسبق تاريخ بدايته."}
            {params.error === "image" &&
              "الصورة يجب أن تكون JPG أو PNG أو WEBP وألا تتجاوز 5 ميغابايت."}
            {params.error === "upload" &&
              "تعذر رفع الصورة. تحقق من صلاحيات التخزين."}
            {params.error === "save" &&
              "تعذر حفظ النشاط. يرجى المحاولة مرة أخرى."}
          </div>
        )}

        {params.success === "created" && (
          <div className="activities-notice success">
            تم إرسال النشاط بنجاح إلى مسؤول المنصة للمراجعة.
          </div>
        )}

        <section className="activities-card">
          <div className="activities-heading">
            <div className="activities-heading-icon">
              <Plus size={22} />
            </div>
            <div>
              <h2>إضافة نشاط أو برنامج جديد</h2>
              <p>املأ المعلومات التالية ثم أرسل النشاط للمراجعة.</p>
            </div>
          </div>

          <form action={createActivity}>
            <div className="activities-form-grid">
              <div className="activities-field full">
                <label htmlFor="title">عنوان النشاط أو البرنامج *</label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  placeholder="مثال: برنامج تنشيطي لفائدة الشباب"
                  required
                  maxLength={180}
                />
              </div>

              <div className="activities-field full">
                <label htmlFor="description">وصف النشاط *</label>
                <textarea
                  id="description"
                  name="description"
                  placeholder="اكتب وصفاً واضحاً للنشاط ومراحله..."
                  required
                />
              </div>

              <div className="activities-field full">
                <label htmlFor="objectives">أهداف النشاط</label>
                <textarea
                  id="objectives"
                  name="objectives"
                  placeholder="ما الأهداف التي يسعى النشاط إلى تحقيقها؟"
                />
              </div>

              <div className="activities-field">
                <label htmlFor="location">مكان إقامة النشاط</label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  placeholder="المؤسسة أو مكان النشاط"
                />
              </div>

              <div className="activities-field">
                <label htmlFor="start_date">تاريخ بداية النشاط</label>
                <input
                  id="start_date"
                  name="start_date"
                  type="date"
                />
              </div>

              <div className="activities-field">
                <label htmlFor="end_date">تاريخ نهاية النشاط</label>
                <input
                  id="end_date"
                  name="end_date"
                  type="date"
                />
              </div>

              <div className="activities-field">
                <label htmlFor="cover_image">صورة النشاط</label>
                <input
                  id="cover_image"
                  name="cover_image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                />
                <small className="activities-hint">
                  JPG أو PNG أو WEBP، بحد أقصى 5 ميغابايت.
                </small>
              </div>
            </div>

            <div className="activities-footer-note">
              <ShieldCheck size={19} />
              بعد الإرسال سيصبح النشاط قيد المراجعة، ولن يظهر
              لبقية الإطارات إلا بعد موافقة مسؤول المنصة.
            </div>

            <button type="submit" className="activities-submit">
              <Plus size={18} />
              إرسال النشاط للمراجعة
            </button>
          </form>
        </section>

        <section className="activities-card">
          <div className="activities-heading">
            <div className="activities-heading-icon">
              <ClipboardList size={22} />
            </div>
            <div>
              <h2>أنشطتي وبرامجي</h2>
              <p>متابعة الأنشطة التي قمت بإضافتها.</p>
            </div>
          </div>

          {activities && activities.length > 0 ? (
            <div className="activities-list">
              {activities.map((activity) => (
                <article className="activity-item" key={activity.id}>
                  <div>
                    <h3>{activity.title}</h3>
                    <p>{activity.description}</p>

                    <div className="activity-meta">
                      {activity.location && (
                        <span>
                          <MapPin size={13} />
                          {activity.location}
                        </span>
                      )}

                      {activity.start_date && (
                        <span>
                          <Clock size={13} />
                          {activity.start_date}
                        </span>
                      )}
                    </div>

                    {activity.status === "rejected" &&
                      activity.rejection_reason && (
                        <p className="activity-reason">
                          سبب الرفض: {activity.rejection_reason}
                        </p>
                      )}
                  </div>

                  <span
                    className={`activity-status ${
                      statusColors[activity.status] || "draft"
                    }`}
                  >
                    {statusNames[activity.status] || "غير محدد"}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <div className="activities-empty">
              <FileText size={34} />
              لم تقم بإضافة أي نشاط أو برنامج بعد.
              <br />
              يمكنك البدء بإضافة نشاطك الأول من النموذج أعلاه.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

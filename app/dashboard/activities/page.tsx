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
  MapPin,
  Plus,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Users,
  ChevronDown,
  Pencil,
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

  const activitiesQuery = supabase
    .from("activities")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: activities } = isAdmin
    ? await activitiesQuery
    : await activitiesQuery.eq("created_by", user.id);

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

    if (!profile || profile.status !== "active") redirect("/login");
    if (profile.role === "platform_admin") redirect("/dashboard/activities");

    const { data: permission } = await supabase
      .from("activity_permissions")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!permission) redirect("/dashboard");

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
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

      if (
        !allowedTypes.includes(image.type) ||
        image.size > 5 * 1024 * 1024
      ) {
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
        await supabase.storage.from("activity-images").remove([coverImagePath]);
      }
      redirect("/dashboard/activities?error=save");
    }

    revalidatePath("/dashboard/activities");
    revalidatePath("/dashboard");
    redirect("/dashboard/activities?success=created");
  }

  // تعديل النشاط من طرف صاحبه فقط.
  async function editActivity(formData: FormData) {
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

    if (!profile || profile.status !== "active") redirect("/login");
    if (profile.role === "platform_admin") redirect("/dashboard/activities");

    const { data: permission } = await supabase
      .from("activity_permissions")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!permission) redirect("/dashboard");

    const activityId = String(formData.get("activity_id") || "");
    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const objectives = String(formData.get("objectives") || "").trim();
    const location = String(formData.get("location") || "").trim();
    const startDate = String(formData.get("start_date") || "");
    const endDate = String(formData.get("end_date") || "");

    if (!activityId || !title || !description) {
      redirect("/dashboard/activities?error=missing");
    }

    if (startDate && endDate && endDate < startDate) {
      redirect("/dashboard/activities?error=dates");
    }

    // التأكد من أن النشاط يخص المستخدم وأن حالته تسمح بالتعديل.
    const { data: existingActivity, error: fetchError } = await supabase
      .from("activities")
      .select("id, created_by, status, cover_image_path")
      .eq("id", activityId)
      .eq("created_by", user.id)
      .single();

    if (
      fetchError ||
      !existingActivity ||
      !["draft", "pending", "rejected", "published"].includes(
        existingActivity.status
      )
    ) {
      redirect("/dashboard/activities?error=edit");
    }

    let newCoverImagePath: string | null = null;
    const image = formData.get("cover_image");

    if (image instanceof File && image.size > 0) {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

      if (
        !allowedTypes.includes(image.type) ||
        image.size > 5 * 1024 * 1024
      ) {
        redirect("/dashboard/activities?error=image");
      }

      const extension =
        image.type === "image/png"
          ? "png"
          : image.type === "image/webp"
            ? "webp"
            : "jpg";

      newCoverImagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("activity-images")
        .upload(newCoverImagePath, image, {
          contentType: image.type,
          upsert: false,
        });

      if (uploadError) {
        redirect("/dashboard/activities?error=upload");
      }
    }

    const updateData: Record<string, unknown> = {
      title,
      description,
      objectives: objectives || null,
      location: location || null,
      start_date: startDate || null,
      end_date: endDate || null,
      status: "pending",
      rejection_reason: null,
      published_at: null,
      updated_at: new Date().toISOString(),
    };

    // لا نستبدل الصورة القديمة إلا إذا اختار المستخدم صورة جديدة.
    if (newCoverImagePath) {
      updateData.cover_image_path = newCoverImagePath;
    }

    const { error: updateError } = await supabase
      .from("activities")
      .update(updateData)
      .eq("id", activityId)
      .eq("created_by", user.id)
      .in("status", ["draft", "pending", "rejected", "published"]);

    if (updateError) {
      if (newCoverImagePath) {
        await supabase.storage
          .from("activity-images")
          .remove([newCoverImagePath]);
      }
      redirect("/dashboard/activities?error=edit");
    }

    // حذف الصورة السابقة بعد نجاح حفظ التعديل.
    if (
      newCoverImagePath &&
      existingActivity.cover_image_path &&
      existingActivity.cover_image_path !== newCoverImagePath
    ) {
      await supabase.storage
        .from("activity-images")
        .remove([existingActivity.cover_image_path]);
    }

    revalidatePath("/dashboard/activities");
    revalidatePath("/dashboard");
    redirect("/dashboard/activities?success=updated");
  }

  async function reviewActivity(formData: FormData) {
    "use server";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect("/login");

    const { data: adminProfile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .single();

    if (
      !adminProfile ||
      adminProfile.role !== "platform_admin" ||
      adminProfile.status !== "active"
    ) {
      redirect("/dashboard");
    }

    const activityId = String(formData.get("activity_id") || "");
    const decision = String(formData.get("decision") || "");
    const rejectionReason = String(
      formData.get("rejection_reason") || ""
    ).trim();

    if (!activityId || !["publish", "reject"].includes(decision)) {
      redirect("/dashboard/activities?error=review");
    }

    if (decision === "reject" && !rejectionReason) {
      redirect("/dashboard/activities?error=reason");
    }

    const { data: activity, error: fetchError } = await supabase
      .from("activities")
      .select("id, status")
      .eq("id", activityId)
      .single();

    if (fetchError || !activity || activity.status !== "pending") {
      redirect("/dashboard/activities?error=review");
    }

    const updateData =
      decision === "publish"
        ? {
            status: "published",
            rejection_reason: null,
            published_at: new Date().toISOString(),
          }
        : {
            status: "rejected",
            rejection_reason: rejectionReason,
            published_at: null,
          };

    const { error: updateError } = await supabase
      .from("activities")
      .update(updateData)
      .eq("id", activityId)
      .eq("status", "pending");

    if (updateError) {
      redirect("/dashboard/activities?error=review");
    }

    revalidatePath("/dashboard/activities");
    revalidatePath("/dashboard");

    redirect(
      decision === "publish"
        ? "/dashboard/activities?success=published"
        : "/dashboard/activities?success=rejected"
    );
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
        .activities-container { max-width: 1100px; margin: auto; }
        .activities-top { margin-bottom: 25px; }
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
        .activities-back:hover { color: #087f70; }
        .activities-hero {
          padding: 32px;
          border-radius: 22px;
          color: white;
          background: linear-gradient(120deg, #103b35, #087f70, #079b91);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          box-shadow: 0 12px 30px rgba(12,85,68,.12);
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
          box-shadow: 0 5px 22px rgba(26,65,46,.035);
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
          flex-shrink: 0;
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
        .activities-collapsible {
          padding: 0;
          overflow: hidden;
        }
        .activities-collapsible summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 22px 25px;
          cursor: pointer;
          list-style: none;
          user-select: none;
        }
        .activities-collapsible summary::-webkit-details-marker {
          display: none;
        }
        .activities-collapsible summary .activities-heading { margin: 0; }
        .activities-collapse-control {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #087f70;
          font-size: 12px;
          font-weight: 800;
          flex-shrink: 0;
        }
        .activities-collapse-control svg { transition: transform .2s ease; }
        .activities-collapsible[open] .activities-collapse-control svg {
          transform: rotate(180deg);
        }
        .activities-collapse-body {
          padding: 0 25px 25px;
          border-top: 1px solid #edf2ee;
        }
        .activities-form-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 18px;
          padding-top: 22px;
        }
        .activities-field { min-width: 0; }
        .activities-field.full { grid-column: 1/-1; }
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
        .activities-submit,
        .review-button,
        .edit-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 0;
          border-radius: 10px;
          color: white;
          padding: 11px 17px;
          font-family: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          margin-top: 12px;
        }
        .activities-submit { background: #087f70; }
        .activities-submit:hover { background: #09695e; }
        .edit-button { background: #286d83; }
        .edit-button:hover { background: #20596b; }
        .review-button.publish { background: #168052; }
        .review-button.reject { background: #b94b45; }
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
        .activities-list { display: grid; gap: 13px; }
        .activity-item {
          padding: 18px;
          border: 1px solid #e8efeb;
          border-radius: 14px;
          background: #fcfdfc;
        }
        .activity-item-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
        }
        .activity-item h3 {
          color: #123c36;
          font-size: 15px;
          font-weight: 850;
          margin: 0 0 8px;
        }
        .activity-item p {
          color: #718279;
          font-size: 12px;
          line-height: 1.9;
          margin: 0;
          white-space: pre-wrap;
        }
        .activity-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 10px;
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
        .activity-status.pending { color: #956515; background: #fff5df; }
        .activity-status.published { color: #23774d; background: #e8f6ed; }
        .activity-status.rejected { color: #a43c38; background: #fff0ef; }
        .activity-status.draft { color: #65736c; background: #edf1ee; }
        .activity-reason {
          color: #a43c38 !important;
          margin-top: 10px !important;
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
        .review-form {
          border-top: 1px solid #e8efeb;
          margin-top: 16px;
          padding-top: 14px;
        }
        .review-form textarea {
          width: 100%;
          min-height: 75px;
          border: 1px solid #e2eae4;
          border-radius: 10px;
          padding: 11px;
          font: inherit;
          font-size: 12px;
          resize: vertical;
          background: white;
        }
        .review-actions {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
        }
        .activity-owner {
          margin-top: 8px !important;
          color: #87958e !important;
          font-size: 10px !important;
        }
        .activity-edit {
          border-top: 1px solid #e8efeb;
          margin-top: 16px;
          padding-top: 14px;
        }
        .activity-edit summary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #286d83;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          list-style: none;
        }
        .activity-edit summary::-webkit-details-marker { display: none; }
        .activity-edit[open] summary { margin-bottom: 15px; }
        .activity-edit .activities-form-grid { padding-top: 5px; }
        @media (max-width:650px) {
          .activities-page { padding: 18px 12px 40px; }
          .activities-hero { padding: 23px 18px; }
          .activities-hero h1 { font-size: 21px; }
          .activities-hero-icon { width: 55px; height: 55px; }
          .activities-card { padding: 18px 14px; }
          .activities-collapsible { padding: 0; }
          .activities-collapsible summary { padding: 18px 14px; }
          .activities-collapse-body { padding: 0 14px 18px; }
          .activities-form-grid { grid-template-columns: 1fr; gap: 14px; }
          .activities-field.full { grid-column: auto; }
          .activity-item-top { flex-direction: column; }
          .activities-collapse-control span { display: none; }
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
                {isAdmin
                  ? "إدارة ومراجعة الأنشطة والبرامج الشبابية المقدمة من الإطارات."
                  : "فضاء إعداد وتوثيق الأنشطة والبرامج الشبابية وإرسالها للمراجعة."}
              </p>
            </div>
            <div className="activities-hero-icon">
              {isAdmin ? <ShieldCheck size={38} /> : <CalendarDays size={38} />}
            </div>
          </section>
        </div>

        {params.error && (
          <div className="activities-notice error">
            {params.error === "missing" && "يرجى إدخال عنوان النشاط ووصفه."}
            {params.error === "dates" && "تاريخ نهاية النشاط يجب ألا يسبق تاريخ بدايته."}
            {params.error === "image" && "الصورة يجب أن تكون JPG أو PNG أو WEBP وألا تتجاوز 5 ميغابايت."}
            {params.error === "upload" && "تعذر رفع الصورة. تحقق من صلاحيات التخزين."}
            {params.error === "save" && "تعذر حفظ النشاط. يرجى المحاولة مرة أخرى."}
            {params.error === "reason" && "يرجى كتابة سبب الرفض قبل تأكيد القرار."}
            {params.error === "review" && "تعذرت مراجعة النشاط. ربما تمت مراجعته من قبل أو لا تملك الصلاحية."}
            {params.error === "edit" && "تعذر تعديل النشاط. تحقق من الصلاحيات أو حاول مرة أخرى."}
          </div>
        )}

        {params.success && (
          <div className="activities-notice success">
            {params.success === "created" && "تم إرسال النشاط بنجاح إلى مسؤول المنصة للمراجعة."}
            {params.success === "updated" && "تم حفظ التعديلات وإعادة إرسال النشاط إلى مسؤول المنصة للمراجعة."}
            {params.success === "published" && "تمت الموافقة على النشاط ونشره بنجاح."}
            {params.success === "rejected" && "تم رفض النشاط وحفظ سبب الرفض."}
          </div>
        )}

        {!isAdmin && (
          <details className="activities-card activities-collapsible">
            <summary>
              <div className="activities-heading">
                <div className="activities-heading-icon">
                  <Plus size={22} />
                </div>
                <div>
                  <h2>إضافة نشاط أو برنامج جديد</h2>
                  <p>اضغط هنا لفتح نموذج إضافة نشاط جديد.</p>
                </div>
              </div>

              <div className="activities-collapse-control">
                <span>فتح النموذج</span>
                <ChevronDown size={21} />
              </div>
            </summary>

            <div className="activities-collapse-body">
              <form action={createActivity}>
                <div className="activities-form-grid">
                  <div className="activities-field full">
                    <label htmlFor="title">عنوان النشاط أو البرنامج *</label>
                    <input id="title" name="title" type="text" required maxLength={180}
                      placeholder="مثال: برنامج تنشيطي لفائدة الشباب" />
                  </div>

                  <div className="activities-field full">
                    <label htmlFor="description">وصف النشاط *</label>
                    <textarea id="description" name="description" required
                      placeholder="اكتب وصفاً واضحاً للنشاط ومراحله..." />
                  </div>

                  <div className="activities-field full">
                    <label htmlFor="objectives">أهداف النشاط</label>
                    <textarea id="objectives" name="objectives"
                      placeholder="ما الأهداف التي يسعى النشاط إلى تحقيقها؟" />
                  </div>

                  <div className="activities-field">
                    <label htmlFor="location">مكان إقامة النشاط</label>
                    <input id="location" name="location" type="text"
                      placeholder="المؤسسة أو مكان النشاط" />
                  </div>

                  <div className="activities-field">
                    <label htmlFor="start_date">تاريخ بداية النشاط</label>
                    <input id="start_date" name="start_date" type="date" />
                  </div>

                  <div className="activities-field">
                    <label htmlFor="end_date">تاريخ نهاية النشاط</label>
                    <input id="end_date" name="end_date" type="date" />
                  </div>

                  <div className="activities-field">
                    <label htmlFor="cover_image">صورة النشاط</label>
                    <input id="cover_image" name="cover_image" type="file"
                      accept="image/jpeg,image/png,image/webp" />
                    <small className="activities-hint">JPG أو PNG أو WEBP، بحد أقصى 5 ميغابايت.</small>
                  </div>
                </div>

                <div className="activities-footer-note">
                  <ShieldCheck size={19} />
                  بعد الإرسال سيصبح النشاط قيد المراجعة، ولن يظهر لبقية الإطارات إلا بعد موافقة مسؤول المنصة.
                </div>

                <button type="submit" className="activities-submit">
                  <Plus size={18} />
                  إرسال النشاط للمراجعة
                </button>
              </form>
            </div>
          </details>
        )}

        <section className="activities-card">
          <div className="activities-heading">
            <div className="activities-heading-icon">
              {isAdmin ? <Users size={22} /> : <ClipboardList size={22} />}
            </div>
            <div>
              <h2>{isAdmin ? "الأنشطة المقدمة للمراجعة" : "أنشطتي وبرامجي"}</h2>
              <p>
                {isAdmin
                  ? "راجع الأنشطة واتخذ قرار النشر أو الرفض."
                  : "متابعة الأنشطة التي قمت بإضافتها."}
              </p>
            </div>
          </div>

          {activities && activities.length > 0 ? (
            <div className="activities-list">
              {activities.map((activity) => (
                <article className="activity-item" key={activity.id}>
                  <div className="activity-item-top">
                    <div>
                      <h3>{activity.title}</h3>
                      <p>{activity.description}</p>

                      {isAdmin && (
                        <p className="activity-owner">
                          معرّف صاحب النشاط: {activity.created_by}
                        </p>
                      )}

                      <div className="activity-meta">
                        {activity.location && (
                          <span><MapPin size={13} />{activity.location}</span>
                        )}
                        {activity.start_date && (
                          <span><Clock size={13} />البداية: {activity.start_date}</span>
                        )}
                        {activity.end_date && (
                          <span><CalendarDays size={13} />النهاية: {activity.end_date}</span>
                        )}
                      </div>

                      {activity.objectives && (
                        <p style={{ marginTop: 10 }}>
                          **الأهداف:** {activity.objectives}
                        </p>
                      )}

                      {activity.status === "rejected" && activity.rejection_reason && (
                        <p className="activity-reason">
                          سبب الرفض: {activity.rejection_reason}
                        </p>
                      )}
                    </div>

                    <span className={`activity-status ${statusColors[activity.status] || "draft"}`}>
                      {statusNames[activity.status] || "غير محدد"}
                    </span>
                  </div>

                  {!isAdmin && (
                    <details className="activity-edit">
                      <summary>
                        <Pencil size={15} />
                        تعديل النشاط وإعادة إرساله
                      </summary>

                      <form action={editActivity}>
                        <input type="hidden" name="activity_id" value={activity.id} />

                        <div className="activities-form-grid">
                          <div className="activities-field full">
                            <label htmlFor={`edit-title-${activity.id}`}>عنوان النشاط *</label>
                            <input
                              id={`edit-title-${activity.id}`}
                              name="title"
                              type="text"
                              required
                              maxLength={180}
                              defaultValue={activity.title}
                            />
                          </div>

                          <div className="activities-field full">
                            <label htmlFor={`edit-description-${activity.id}`}>وصف النشاط *</label>
                            <textarea
                              id={`edit-description-${activity.id}`}
                              name="description"
                              required
                              defaultValue={activity.description}
                            />
                          </div>

                          <div className="activities-field full">
                            <label htmlFor={`edit-objectives-${activity.id}`}>أهداف النشاط</label>
                            <textarea
                              id={`edit-objectives-${activity.id}`}
                              name="objectives"
                              defaultValue={activity.objectives || ""}
                            />
                          </div>

                          <div className="activities-field">
                            <label htmlFor={`edit-location-${activity.id}`}>مكان إقامة النشاط</label>
                            <input
                              id={`edit-location-${activity.id}`}
                              name="location"
                              type="text"
                              defaultValue={activity.location || ""}
                            />
                          </div>

                          <div className="activities-field">
                            <label htmlFor={`edit-start-${activity.id}`}>تاريخ البداية</label>
                            <input
                              id={`edit-start-${activity.id}`}
                              name="start_date"
                              type="date"
                              defaultValue={activity.start_date || ""}
                            />
                          </div>

                          <div className="activities-field">
                            <label htmlFor={`edit-end-${activity.id}`}>تاريخ النهاية</label>
                            <input
                              id={`edit-end-${activity.id}`}
                              name="end_date"
                              type="date"
                              defaultValue={activity.end_date || ""}
                            />
                          </div>

                          <div className="activities-field">
                            <label htmlFor={`edit-image-${activity.id}`}>استبدال صورة النشاط</label>
                            <input
                              id={`edit-image-${activity.id}`}
                              name="cover_image"
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                            />
                            <small className="activities-hint">
                              اترك الحقل فارغاً للاحتفاظ بالصورة الحالية.
                            </small>
                          </div>
                        </div>

                        <div className="activities-footer-note">
                          <ShieldCheck size={19} />
                          بعد حفظ التعديلات سيعود النشاط إلى حالة قيد المراجعة، حتى لو كان منشوراً سابقاً.
                        </div>

                        <button type="submit" className="edit-button">
                          <Pencil size={16} />
                          حفظ التعديلات وإعادة الإرسال
                        </button>
                      </form>
                    </details>
                  )}

                  {isAdmin && activity.status === "pending" && (
                    <form action={reviewActivity} className="review-form">
                      <input type="hidden" name="activity_id" value={activity.id} />

                      <div className="activities-field">
                        <label htmlFor={`reason-${activity.id}`}>
                          سبب الرفض (يُطلب عند اختيار الرفض)
                        </label>
                        <textarea
                          id={`reason-${activity.id}`}
                          name="rejection_reason"
                          placeholder="اكتب سبب الرفض وملاحظاتك للإطار..."
                        />
                      </div>

                      <div className="review-actions">
                        <button className="review-button publish" type="submit"
                          name="decision" value="publish">
                          <CheckCircle2 size={16} />
                          الموافقة والنشر
                        </button>

                        <button className="review-button reject" type="submit"
                          name="decision" value="reject">
                          <XCircle size={16} />
                          رفض النشاط
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="activities-empty">
              <FileText size={34} />
              {isAdmin
                ? "لا توجد أنشطة مقدمة للمراجعة حالياً."
                : "لم تقم بإضافة أي نشاط أو برنامج بعد."}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
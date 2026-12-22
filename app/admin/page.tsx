
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  createStaffAccount,
  reviewRegistration,
  updateStaffAccount,
} from "@/actions/admin";
import Link from "next/link";
import AnnouncementManager from "@/components/AnnouncementManager";
import {
  ArrowRight,
  UserPlus,
  Users,
  ClipboardCheck,
  UserCog,
  Megaphone,
  ChevronDown,
  ShieldCheck,
  ShieldX,
} from "lucide-react";

const roles = [
  ["educator", "مربي"],
  ["senior_educator", "مربي رئيسي"],
  ["counselor", "مستشار"],
  ["senior_counselor", "مستشار رئيسي"],
] as const;

const statuses = [
  ["active", "مفعل"],
  ["suspended", "موقوف"],
  ["rejected", "مرفوض"],
] as const;

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  console.log("ADMIN PAGE SESSION:", {
    userId: user?.id,
    error: authError?.message,
  });

  if (!user) redirect("/login");

  const { data: me, error: meError } = await supabase
    .from("profiles")
    .select("role,status")
    .eq("id", user.id)
    .single();

  console.log("ADMIN PROFILE:", me);
  console.log("ADMIN PROFILE ERROR:", meError);

  if (!me) {
    return <div>لم يتم العثور على بيانات الحساب.</div>;
  }

  if (me.role !== "platform_admin") {
    return <div>الرتبة المقروءة: {me.role}</div>;
  }

  if (me.status !== "active") {
    return <div>حالة الحساب: {me.status}</div>;
  }

  const { data: pending } = await supabase
    .from("profiles")
    .select("id,full_name,email,phone,job_title,created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  const { data: staff, error: staffError } = await supabase
    .from("profiles")
    .select("id,full_name,email,phone,role,status,created_at")
    .neq("role", "platform_admin")
    .order("created_at", { ascending: false });

  console.log("STAFF DATA:", staff);
  console.log("STAFF ERROR:", staffError);

  const { count } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("status", "active");

  const { data: activityPermissions, error: permissionsError } =
    await supabase
      .from("activity_permissions")
      .select("user_id");

  console.log("ACTIVITY PERMISSIONS:", activityPermissions);
  console.log("PERMISSIONS ERROR:", permissionsError);

  async function grantActivityPermission(formData: FormData) {
    "use server";

    const adminSupabase = await createClient();

    const {
      data: { user: adminUser },
    } = await adminSupabase.auth.getUser();

    if (!adminUser) redirect("/login");

    const { data: adminProfile } = await adminSupabase
      .from("profiles")
      .select("role,status")
      .eq("id", adminUser.id)
      .single();

    if (
      adminProfile?.role !== "platform_admin" ||
      adminProfile?.status !== "active"
    ) {
      throw new Error("غير مصرح لك بتنفيذ هذا الإجراء.");
    }

    const targetId = String(formData.get("user_id") || "");

    if (!targetId) {
      throw new Error("معرف الإطار غير صالح.");
    }

    const { data: target } = await adminSupabase
      .from("profiles")
      .select("id,role,status")
      .eq("id", targetId)
      .single();

    if (
      !target ||
      target.role === "platform_admin" ||
      target.status !== "active"
    ) {
      throw new Error("يمكن منح الصلاحية للإطارات النشطة فقط.");
    }

    const { error } = await adminSupabase
      .from("activity_permissions")
      .insert({
        user_id: targetId,
        granted_by: adminUser.id,
      });

    if (error && error.code !== "23505") {
      throw new Error("تعذر منح الصلاحية: " + error.message);
    }

    revalidatePath("/admin");
    revalidatePath("/dashboard");
  }

  async function revokeActivityPermission(formData: FormData) {
    "use server";

    const adminSupabase = await createClient();

    const {
      data: { user: adminUser },
    } = await adminSupabase.auth.getUser();

    if (!adminUser) redirect("/login");

    const { data: adminProfile } = await adminSupabase
      .from("profiles")
      .select("role,status")
      .eq("id", adminUser.id)
      .single();

    if (
      adminProfile?.role !== "platform_admin" ||
      adminProfile?.status !== "active"
    ) {
      throw new Error("غير مصرح لك بتنفيذ هذا الإجراء.");
    }

    const targetId = String(formData.get("user_id") || "");

    if (!targetId) {
      throw new Error("معرف الإطار غير صالح.");
    }

    const { error } = await adminSupabase
      .from("activity_permissions")
      .delete()
      .eq("user_id", targetId);

    if (error) {
      throw new Error("تعذر سحب الصلاحية: " + error.message);
    }

    revalidatePath("/admin");
    revalidatePath("/dashboard");
  }

  const permittedCount = activityPermissions?.length ?? 0;

  return (
    <main className="dashboard-page">
      <header className="dash-top">
        <Link href="/dashboard" className="back-link">
          <ArrowRight size={17} /> فضائي
        </Link>
        <b>لوحة مسؤول المنصة</b>
      </header>

      <section className="dash-wrap">
        <div className="dash-welcome">
          <span>الإدارة المركزية</span>
          <h1>إدارة الإطارات والحسابات</h1>
          <p>
            مراجعة طلبات التسجيل وإنشاء وإدارة حسابات الإطارات.
          </p>
        </div>

        <div className="admin-stats">
          <div>
            <Users />
            <strong>{count ?? 0}</strong>
            <span>حساب مفعل</span>
          </div>

          <div>
            <ClipboardCheck />
            <strong>{pending?.length ?? 0}</strong>
            <span>طلب قيد المراجعة</span>
          </div>

          <div>
            <UserCog />
            <strong>{staff?.length ?? 0}</strong>
            <span>إطار مسجل</span>
          </div>
        </div>

        <section className="admin-box">
          <h2>
            <UserPlus /> إنشاء حساب إطار مباشرة
          </h2>

          <form action={createStaffAccount} className="admin-create">
            <label>
              الاسم الكامل
              <input name="full_name" required />
            </label>

            <label>
              البريد الإلكتروني
              <input name="email" type="email" required />
            </label>

            <label>
              كلمة مرور مؤقتة
              <input
                name="password"
                type="password"
                minLength={8}
                required
              />
            </label>

            <label>
              رقم الهاتف
              <input name="phone" />
            </label>

            <label>
              الرتبة
              <select name="role" required>
                {roles.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <button className="btn-primary">
              إنشاء الحساب
            </button>
          </form>

          <p className="muted tiny">
            الحسابات التي ينشئها المسؤول تُفعّل مباشرة.
            لا تشارك كلمة المرور المؤقتة إلا مع صاحب الحساب عبر قناة آمنة.
          </p>
        </section>

        <section className="admin-box">
          <h2>
            <ClipboardCheck /> طلبات التسجيل الجديدة
          </h2>

          {!pending?.length ? (
            <p className="empty">
              لا توجد طلبات معلقة حالياً.
            </p>
          ) : (
            <div className="request-list">
              {pending.map((p) => (
                <article className="request" key={p.id}>
                  <div>
                    <b>{p.full_name || "اسم غير متوفر"}</b>
                    <span>{p.email}</span>
                    <small>
                      الهاتف: {p.phone || "غير متوفر"} · الرتبة المطلوبة:{" "}
                      {p.job_title || "غير محددة"}
                    </small>
                  </div>

                  <div className="request-actions">
                    <form action={reviewRegistration}>
                      <input type="hidden" name="id" value={p.id} />

                      <select name="role" aria-label="الرتبة النهائية">
                        {roles.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="hidden"
                        name="decision"
                        value="approve"
                      />

                      <button className="approve">قبول</button>
                    </form>

                    <form action={reviewRegistration}>
                      <input type="hidden" name="id" value={p.id} />
                      <input
                        type="hidden"
                        name="decision"
                        value="reject"
                      />
                      <button className="reject">رفض</button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* صلاحيات الأنشطة والبرامج - قابل للطي */}
        <details className="admin-box staff-collapsible activity-collapsible">
          <summary
            style={{
              cursor: "pointer",
              listStyle: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <h2 style={{ margin: 0 }}>
              <ShieldCheck />
              صلاحيات إضافة الأنشطة والبرامج
              <span
                style={{
                  fontSize: "12px",
                  color: "#079b91",
                  marginRight: "8px",
                }}
              >
                ({permittedCount})
              </span>
            </h2>

            <ChevronDown
              size={22}
              className="staff-chevron"
              style={{
                color: "#079b91",
                flexShrink: 0,
              }}
            />
          </summary>

          <p className="muted tiny">
            حدد الإطارات التي تسمح لها بإضافة الأنشطة والبرامج
            وإرسالها إلى مسؤول المنصة للمراجعة والموافقة قبل النشر.
          </p>

          <div className="activity-permission-summary">
            <ShieldCheck size={21} />
            <span>عدد الإطارات المصرح لها بالإضافة:</span>
            <strong>{permittedCount}</strong>
          </div>

          {permissionsError ? (
            <p className="empty">
              تعذر تحميل صلاحيات الأنشطة. تحقق من إعدادات قاعدة البيانات.
            </p>
          ) : !staff?.length ? (
            <p className="empty">
              لا توجد إطارات مسجلة حالياً.
            </p>
          ) : (
            <div className="request-list">
              {staff.map((p) => {
                const hasPermission =
                  activityPermissions?.some(
                    (permission) => permission.user_id === p.id
                  ) ?? false;

                const isActive = p.status === "active";

                return (
                  <article className="request" key={p.id}>
                    <div>
                      <b>{p.full_name || "اسم غير متوفر"}</b>

                      <span>
                        {p.email || "لا يوجد بريد إلكتروني"}
                      </span>

                      <small>
                        الرتبة:{" "}
                        {roles.find(
                          ([value]) => value === p.role
                        )?.[1] || p.role}
                      </small>

                      <small>
                        {hasPermission
                          ? "يملك صلاحية إضافة الأنشطة"
                          : "لا يملك صلاحية إضافة الأنشطة"}
                      </small>
                    </div>

                    <div className="request-actions">
                      {hasPermission ? (
                        <form action={revokeActivityPermission}>
                          <input
                            type="hidden"
                            name="user_id"
                            value={p.id}
                          />

                          <button type="submit" className="reject">
                            <ShieldX size={16} />
                            سحب الصلاحية
                          </button>
                        </form>
                      ) : (
                        <form action={grantActivityPermission}>
                          <input
                            type="hidden"
                            name="user_id"
                            value={p.id}
                          />

                          <button
                            type="submit"
                            className="approve"
                            disabled={!isActive}
                          >
                            <ShieldCheck size={16} />
                            {isActive
                              ? "منح صلاحية الإضافة"
                              : "الحساب غير مفعل"}
                          </button>
                        </form>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </details>

        {/* جميع الإطارات */}
        <details className="admin-box staff-collapsible">
          <summary
            style={{
              cursor: "pointer",
              listStyle: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <h2 style={{ margin: 0 }}>
              <Users /> جميع الإطارات
              <span
                style={{
                  fontSize: "12px",
                  color: "#079b91",
                  marginRight: "8px",
                }}
              >
                ({staff?.length ?? 0})
              </span>
            </h2>

            <ChevronDown
              size={22}
              className="staff-chevron"
              style={{
                color: "#079b91",
                flexShrink: 0,
              }}
            />
          </summary>

          {!staff?.length ? (
            <p className="empty">
              لا توجد حسابات إطارات حالياً.
            </p>
          ) : (
            <div className="request-list">
              {staff.map((p) => (
                <article className="request" key={p.id}>
                  <div>
                    <b>{p.full_name || "اسم غير متوفر"}</b>

                    <span>
                      {p.email || "لا يوجد بريد إلكتروني"}
                    </span>

                    <small>
                      الهاتف: {p.phone || "غير متوفر"}
                    </small>

                    <small>
                      الحالة:{" "}
                      {statuses.find(
                        ([value]) => value === p.status
                      )?.[1] || p.status}
                    </small>
                  </div>

                  <div className="request-actions">
                    <form action={updateStaffAccount}>
                      <input
                        type="hidden"
                        name="id"
                        value={p.id}
                      />

                      <label>
                        الرتبة
                        <select
                          name="role"
                          defaultValue={p.role}
                        >
                          {roles.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        حالة الحساب
                        <select
                          name="status"
                          defaultValue={p.status}
                        >
                          {statuses.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button className="btn-primary">
                        حفظ التعديلات
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </details>

        {/* إدارة الإعلانات */}
        <section className="admin-box">
          <h2>
            <Megaphone /> إدارة الإعلانات
          </h2>

          <p className="muted tiny">
            إنشاء الإعلانات وتعديلها ونشرها وإدارة المسودات.
          </p>

          <AnnouncementManager />
        </section>

        <style>{`
          .staff-collapsible {
            overflow: hidden;
          }

          .staff-collapsible > summary {
            outline: none;
          }

          .staff-collapsible > summary::-webkit-details-marker {
            display: none;
          }

          .staff-collapsible[open] > summary {
            padding-bottom: 20px;
            border-bottom: 1px solid #e8efeb;
            margin-bottom: 18px;
          }

          .staff-collapsible .staff-chevron {
            transition: transform .2s ease;
          }

          .staff-collapsible[open] .staff-chevron {
            transform: rotate(180deg);
          }

          .activity-permission-summary {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 14px 16px;
            margin: 18px 0;
            border-radius: 12px;
            background: #effaf8;
            color: #087e75;
          }

          .activity-permission-summary strong {
            margin-right: auto;
            font-size: 20px;
          }

          .request-actions button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
          }

          .request-actions button:disabled {
            opacity: .5;
            cursor: not-allowed;
          }
        `}</style>
      </section>
    </main>
  );
}

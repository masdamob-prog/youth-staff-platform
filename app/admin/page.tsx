
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createStaffAccount,
  reviewRegistration,
  updateStaffAccount,
} from "@/actions/admin";
import Link from "next/link";
import {
  ArrowRight,
  UserPlus,
  Users,
  ClipboardCheck,
  UserCog,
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

  // التحقق من جلسة المستخدم
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  console.log("ADMIN PAGE SESSION:", {
    userId: user?.id,
    error: authError?.message,
  });

  if (!user) redirect("/login");

  // التحقق من صلاحيات مسؤول المنصة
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

  // جلب طلبات التسجيل المعلقة
  const { data: pending } = await supabase
    .from("profiles")
    .select("id,full_name,email,phone,job_title,created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  // جلب جميع الإطارات
  const { data: staff, error: staffError } = await supabase
    .from("profiles")
    .select("id,full_name,email,phone,role,status,created_at")
    .neq("role", "platform_admin")
    .order("created_at", { ascending: false });

  console.log("STAFF DATA:", staff);
  console.log("STAFF ERROR:", staffError);

  // حساب الحسابات المفعلة
  const { count } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("status", "active");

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
          <p>مراجعة طلبات التسجيل وإنشاء وإدارة حسابات الإطارات.</p>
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

        {/* إنشاء حساب إطار */}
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

        {/* طلبات التسجيل الجديدة */}
        <section className="admin-box">
          <h2>
            <ClipboardCheck /> طلبات التسجيل الجديدة
          </h2>

          {!pending?.length ? (
            <p className="empty">لا توجد طلبات معلقة حالياً.</p>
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
                      <input
                        type="hidden"
                        name="id"
                        value={p.id}
                      />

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

<button className="approve">
  قبول
</button>
                    </form>

                    <form action={reviewRegistration}>
                      <input
                        type="hidden"
                        name="id"
                        value={p.id}
                      />

                      <input
  type="hidden"
  name="decision"
  value="reject"
/>

<button className="reject">
  رفض
</button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* جميع الإطارات */}
        <section className="admin-box">
          <h2>
            <Users /> جميع الإطارات
          </h2>

          {!staff?.length ? (
            <p className="empty">لا توجد حسابات إطارات حالياً.</p>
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
        </section>
      </section>
    </main>
  );
}

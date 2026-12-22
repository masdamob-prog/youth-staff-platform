
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LockKeyhole, ArrowRight, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const router = useRouter();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    const supabase = createClient();

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError) {
      console.error("LOGIN ERROR:", loginError.message);
      setError("تعذر تسجيل الدخول. تحقق من البريد الإلكتروني وكلمة المرور.");
      setBusy(false);
      return;
    }

    // فحص حفظ جلسة تسجيل الدخول
    const { data: sessionCheck, error: sessionCheckError } =
      await supabase.auth.getSession();

    console.log("LOGIN SESSION CHECK:", {
      hasSession: !!sessionCheck.session,
      sessionUserId: sessionCheck.session?.user?.id ?? null,
      error: sessionCheckError?.message ?? null,
    });

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("status, role")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      console.error("Profile lookup failed:", profileError);
      console.error("Signed in user ID:", data.user.id);

      await supabase.auth.signOut();

      setError(
        "تعذر قراءة بيانات حسابك. يرجى مراجعة مسؤول المنصة أو التحقق من إعدادات قاعدة البيانات."
      );

      setBusy(false);
      return;
    }

    if (profile.status === "pending") {
      await supabase.auth.signOut();
      setError("طلبك قيد المراجعة. ستتمكن من الدخول بعد موافقة مسؤول المنصة.");
      setBusy(false);
      return;
    }

    if (profile.status === "rejected") {
      await supabase.auth.signOut();
      setError("لم تتم الموافقة على طلب التسجيل. يرجى التواصل مع مسؤول المنصة.");
      setBusy(false);
      return;
    }

    if (profile.status !== "active") {
      await supabase.auth.signOut();
      setError("الحساب غير مفعل. يرجى مراجعة مسؤول المنصة.");
      setBusy(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="auth-page">
      <div className="auth-panel">
        <Link href="/" className="back-link">
          <ArrowRight size={17} /> العودة للرئيسية
        </Link>

        <div className="auth-symbol">
          <img src="/logo-ministere.png" alt="شعار وزارة الشباب" />
        </div>

        <h1>مرحباً بعودتك</h1>
        <p className="muted">
          سجل الدخول للوصول إلى فضائك المهني
        </p>

        <form onSubmit={submit} className="auth-form">
          <label>البريد الإلكتروني</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />

          <label>كلمة المرور</label>

          <div className="password-field">
            <input
              type={show ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة المرور"
            />

            <button
              type="button"
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && <div className="error-box">{error}</div>}

          <button className="btn-primary full" disabled={busy}>
            {busy ? "جارٍ التحقق..." : "تسجيل الدخول"}
          </button>
        </form>

        <p className="auth-bottom">
          ليس لديك حساب؟ <Link href="/register">قدّم طلب تسجيل جديد</Link>
        </p>
      </div>
    </main>
  );
}

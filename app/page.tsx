import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, ShieldCheck, Users, UserRound, ClipboardList } from "lucide-react";

export default function Home() {
  return (
    <main>
      <header className="topbar">
        <Link href="/" className="brand"><span className="brand-logo"><img src="/logo-ministere.png" alt="شعار وزارة الشباب"/></span><span><b>فضاء إطارات الشباب</b><small>فضاء مهني رقمي موحد</small></span></Link>
        <nav><a href="#about">عن المنصة</a><a href="#roles">الفئات المهنية</a><a href="#services">الخدمات</a></nav>
        <Link className="nav-login" href="/login">تسجيل الدخول <ArrowLeft size={16}/></Link>
      </header>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">بوابتكم الرقمية لقطاع الشباب</span>
          <h1>منصة إطارات الشباب<br/><em>معاً نحو عمل مهني أكثر تنظيماً</em></h1>
          <p>فضاء رقمي يجمع إطارات قطاع الشباب، ويوفر لكل إطار ملفاً مهنياً خاصاً لإدارة معلوماته الشخصية والمهنية ومتابعة فضائه بكل سهولة.</p>
          <div className="hero-actions"><Link href="/register" className="btn-primary">طلب إنشاء حساب <ArrowLeft size={18}/></Link><Link href="/login" className="btn-outline">الدخول إلى حسابي</Link></div>
          <div className="trust-row"><span><ShieldCheck size={17}/> حسابات محمية</span><span><Users size={17}/> فضاء موحد</span><span><UserRound size={17}/> ملف شخصي</span></div>
        </div>
        <div className="hero-art">
          <div className="art-orbit orbit-a"/><div className="art-orbit orbit-b"/>
          <div className="art-card"><div className="art-icon"><Users size={38}/></div><b>إطارات الشباب</b><span>تواصل · تنظيم · متابعة</span><div className="art-stat"><div><strong>5</strong><small>رتب مهنية</small></div><div><strong>1</strong><small>فضاء موحد</small></div></div></div>
          <div className="floating-chip chip-top"><ShieldCheck size={17}/> صلاحيات منظمة</div><div className="floating-chip chip-bottom"><ClipboardList size={17}/> ملفات شخصية</div>
        </div>
      </section>
      <section className="section" id="roles"><div className="section-heading"><span>الفئات المهنية</span><h2>فضاء لكل إطار</h2><p>تُحدد الرتبة المهنية من طرف مسؤول المنصة أو بعد مراجعة طلب التسجيل.</p></div>
        <div className="role-grid">
          {["مربي","مربي رئيسي","مستشار","مستشار رئيسي","مسؤول المنصة"].map((role,i)=><article className="role-card" key={role}><div className="role-number">0{i+1}</div><h3>{role}</h3><p>{i===4?"إدارة الحسابات وطلبات التسجيل والصلاحيات.":"ملف شخصي مهني وخدمات بحسب الصلاحيات المعتمدة."}</p></article>)}
        </div>
      </section>
      <section className="services" id="services"><div className="section-heading"><span>خدمات المنصة</span><h2>كل معلوماتك في فضاء واحد</h2></div><div className="service-grid">
        <div><UserRound/><b>ملف شخصي</b><p>صورة شخصية ومعلومات شخصية ومهنية قابلة للتحديث.</p></div>
        <div><ShieldCheck/><b>حسابات آمنة</b><p>تسجيل دخول مع مراجعة طلبات الحسابات وتحديد الصلاحيات.</p></div>
        <div><Users/><b>إدارة الإطارات</b><p>إدارة مركزية للحسابات حسب الرتب المهنية.</p></div>
      </div></section>
      <footer><b>فضاء إطارات الشباب</b><span>© 2026 جميع الحقوق محفوظة</span></footer>
    </main>
  );
}

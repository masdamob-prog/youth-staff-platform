
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  Users,
  UserRound,
  ClipboardList,
  Megaphone,
  CalendarDays,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();

  const { data: announcements } = await supabase
    .from("announcements")
    .select("id,title,content,image_path,published_at,created_at")
    .eq("is_published", true)
    .eq("show_on_homepage", true)
    .order("published_at", { ascending: false });

  return (
    <main>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-logo">
            <img src="/logo-ministere.png" alt="شعار وزارة الشباب" />
          </span>
          <span>
            <b>فضاء إطارات الشباب</b>
            <small>فضاء مهني رقمي موحد</small>
          </span>
        </Link>

        <nav>
          <a href="#about">عن المنصة</a>
          <a href="#roles">الفئات المهنية</a>
          <a href="#services">الخدمات</a>
        </nav>

        <Link className="nav-login" href="/login">
          تسجيل الدخول <ArrowLeft size={16} />
        </Link>
      </header>

      <section className="hero" id="about">
        <div className="hero-content">
          <span className="eyebrow">بوابتكم الرقمية لقطاع الشباب</span>

          <h1>
            منصة إطارات الشباب
            <br />
            <em>معاً نحو عمل مهني أكثر تنظيماً</em>
          </h1>

          <p>
            فضاء رقمي يجمع إطارات قطاع الشباب، ويوفر لكل إطار ملفاً مهنياً
            خاصاً لإدارة معلوماته الشخصية والمهنية ومتابعة فضائه بكل سهولة.
          </p>

          <div className="hero-actions">
            <Link href="/register" className="btn-primary">
              طلب إنشاء حساب <ArrowLeft size={18} />
            </Link>

            <Link href="/login" className="btn-outline">
              الدخول إلى حسابي
            </Link>
          </div>

          <div className="trust-row">
            <span><ShieldCheck size={17} /> حسابات محمية</span>
            <span><Users size={17} /> فضاء موحد</span>
            <span><UserRound size={17} /> ملف شخصي</span>
          </div>
        </div>

        <div className="hero-art">
          <div className="art-orbit orbit-a" />
          <div className="art-orbit orbit-b" />

          <div className="art-card">
            <div className="art-icon">
              <Users size={38} />
            </div>
            <b>إطارات الشباب</b>
            <span>تواصل · تنظيم · متابعة</span>

            <div className="art-stat">
              <div>
                <strong>5</strong>
                <small>رتب مهنية</small>
              </div>
              <div>
                <strong>1</strong>
                <small>فضاء موحد</small>
              </div>
            </div>
          </div>

          <div className="floating-chip chip-top">
            <ShieldCheck size={17} /> صلاحيات منظمة
          </div>

          <div className="floating-chip chip-bottom">
            <ClipboardList size={17} /> ملفات شخصية
          </div>
        </div>
      </section>

      {/* إعلانات الصفحة الرئيسية */}
      {announcements && announcements.length > 0 && (
        <section
          id="announcements"
          style={{
            padding: "65px 6%",
            background: "#f5f9f7",
          }}
        >
          <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "30px" }}>
              <span
                style={{
                  color: "#079b91",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                آخر المستجدات
              </span>

              <h2
                style={{
                  color: "#092f3b",
                  fontSize: "28px",
                  margin: "10px 0",
                }}
              >
                <Megaphone
                  size={27}
                  style={{
                    display: "inline",
                    verticalAlign: "middle",
                    marginLeft: "8px",
                  }}
                />
                إعلانات المنصة
              </h2>

              <p style={{ color: "#718078", fontSize: "14px" }}>
                تابع آخر الإعلانات والمستجدات الخاصة بقطاع الشباب.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
                gap: "18px",
                alignItems: "start",
              }}
            >
              {announcements.map((announcement) => {
                const imageUrl = announcement.image_path
                  ? supabase.storage
                      .from("announcement-images")
                      .getPublicUrl(announcement.image_path).data.publicUrl
                  : null;

                return (
                  <article
                    key={announcement.id}
                    style={{
                      background: "#fff",
                      border: "1px solid #e4eee8",
                      borderRadius: "16px",
                      overflow: "hidden",
                      boxShadow: "0 5px 20px rgba(9,47,59,0.04)",
                    }}
                  >
                    {imageUrl && (
                      <a
                        href={imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="فتح الصورة بالحجم الكامل"
                        style={{
                          display: "block",
                          padding: "10px",
                          background: "#f5f8f8",
                          textDecoration: "none",
                        }}
                      >
                        <img
                          src={imageUrl}
                          alt={announcement.title}
                          loading="lazy"
                          decoding="async"
                          style={{
                            display: "block",
                            width: "100%",
                            height: "auto",
                            maxHeight: "none",
                            objectFit: "contain",
                            borderRadius: "10px",
                            background: "#fff",
                            cursor: "zoom-in",
                          }}
                        />

                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "5px",
                            color: "#71858a",
                            fontSize: "11px",
                            marginTop: "7px",
                          }}
                        >
                          <ExternalLink size={13} />
                          اضغط لعرض الصورة بالحجم الكامل
                        </span>
                      </a>
                    )}

                    <div style={{ padding: "24px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          marginBottom: "17px",
                        }}
                      >
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "12px",
                            background: "#e9f6f2",
                            color: "#079b91",
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Megaphone size={22} />
                        </div>

                        <div>
                          <span
                            style={{
                              color: "#079b91",
                              fontSize: "11px",
                              fontWeight: 800,
                            }}
                          >
                            إعلان رسمي
                          </span>

                          <div
                            style={{
                              color: "#84928a",
                              fontSize: "11px",
                              marginTop: "4px",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            <CalendarDays size={12} />

                            {announcement.published_at
                              ? new Date(
                                  announcement.published_at
                                ).toLocaleDateString("ar-DZ", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })
                              : "إعلان جديد"}
                          </div>
                        </div>
                      </div>

                      <h3
                        style={{
                          color: "#092f3b",
                          fontSize: "17px",
                          fontWeight: 800,
                          margin: "0 0 12px",
                          lineHeight: 1.8,
                        }}
                      >
                        {announcement.title}
                      </h3>

                      <p
                        style={{
                          color: "#64746c",
                          fontSize: "13px",
                          lineHeight: 2,
                          whiteSpace: "pre-wrap",
                          overflowWrap: "anywhere",
                          margin: 0,
                        }}
                      >
                        {announcement.content}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section className="section" id="roles">
        <div className="section-heading">
          <span>الفئات المهنية</span>
          <h2>فضاء لكل إطار</h2>
          <p>
            تُحدد الرتبة المهنية من طرف مسؤول المنصة أو بعد مراجعة طلب التسجيل.
          </p>
        </div>

        <div className="role-grid">
          {["مربي", "مربي رئيسي", "مستشار", "مستشار رئيسي", "مسؤول المنصة"].map(
            (role, i) => (
              <article className="role-card" key={role}>
                <div className="role-number">0{i + 1}</div>
                <h3>{role}</h3>
                <p>
                  {i === 4
                    ? "إدارة الحسابات وطلبات التسجيل والصلاحيات."
                    : "ملف شخصي مهني وخدمات بحسب الصلاحيات المعتمدة."}
                </p>
              </article>
            )
          )}
        </div>
      </section>

      <section className="services" id="services">
        <div className="section-heading">
          <span>خدمات المنصة</span>
          <h2>كل معلوماتك في فضاء واحد</h2>
        </div>

        <div className="service-grid">
          <div>
            <UserRound />
            <b>ملف شخصي</b>
            <p>صورة شخصية ومعلومات شخصية ومهنية قابلة للتحديث.</p>
          </div>

          <div>
            <ShieldCheck />
            <b>حسابات آمنة</b>
            <p>تسجيل دخول مع مراجعة طلبات الحسابات وتحديد الصلاحيات.</p>
          </div>

          <div>
            <Users />
            <b>إدارة الإطارات</b>
            <p>إدارة مركزية للحسابات حسب الرتب المهنية.</p>
          </div>
        </div>
      </section>

      <footer>
        <b>فضاء إطارات الشباب</b>
        <span>© 2026 جميع الحقوق محفوظة</span>
      </footer>
    </main>
  );
}

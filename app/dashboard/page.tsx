
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  LogOut,
  UserRound,
  ShieldCheck,
  BriefcaseBusiness,
  FolderOpen,
  CalendarDays,
  Megaphone,
  MessagesSquare,
  Bell,
  Settings,
  ChevronLeft,
  FileText,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

import ProfileEditor from "@/components/ProfileEditor";
import { signOut } from "./signout";

const roleNames: Record<string, string> = {
  educator: "مربي",
  senior_educator: "مربي رئيسي",
  counselor: "مستشار",
  senior_counselor: "مستشار رئيسي",
  platform_admin: "مسؤول المنصة",
};

const sections = [
  {
    title: "ملفي المهني",
    description: "معلوماتي الشخصية ومساري المهني",
    icon: BriefcaseBusiness,
    number: "01",
  },
  {
    title: "وثائقي",
    description: "الشهادات والوثائق المهنية",
    icon: FolderOpen,
    number: "02",
  },
  {
    title: "الأنشطة والبرامج",
    description: "متابعة الأنشطة والبرامج الشبابية",
    icon: CalendarDays,
    number: "03",
  },
  {
    title: "الإعلانات",
    description: "آخر إعلانات ومستجدات القطاع",
    icon: Megaphone,
    number: "04",
  },
  {
    title: "المراسلات",
    description: "التواصل مع إدارة المنصة",
    icon: MessagesSquare,
    number: "05",
  },
  {
    title: "الإشعارات",
    description: "متابعة التنبيهات والإشعارات",
    icon: Bell,
    number: "06",
  },
];

export default async function Dashboard() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "active") {
    redirect("/login");
  }

  const { data: photo } = profile.avatar_path
    ? await supabase.storage
        .from("staff-photos")
        .createSignedUrl(profile.avatar_path, 3600)
    : { data: null };

  const profileData = [
    ["البريد الإلكتروني", profile.email, "mail"],
    ["رقم الهاتف", profile.phone, "phone"],
    ["الولاية", profile.wilaya, "map"],
    ["البلدية", profile.municipality, "map"],
    ["المؤسسة", profile.institution, "building"],
    ["تاريخ الميلاد", profile.birth_date, "calendar"],
    ["تاريخ التوظيف", profile.hire_date, "calendar"],
  ];

  return (
    <main className="new-dashboard" dir="rtl">
      <style>{`
        .new-dashboard {
          --green: #174c3b;
          --green-dark: #10392d;
          --green-light: #eaf3ee;
          --gold: #c9a45c;
          --text: #24352e;
          --muted: #7c8982;
          --border: #e9eee9;
          background: #f5f7f5;
          min-height: 100vh;
          color: var(--text);
          font-family: inherit;
        }

        .new-dashboard * {
          box-sizing: border-box;
        }

        .new-topbar {
          background: #fff;
          border-bottom: 1px solid var(--border);
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .new-topbar-inner {
          max-width: 1200px;
          margin: auto;
          min-height: 78px;
          padding: 12px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
        }

        .new-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--green-dark);
          text-decoration: none;
          font-size: 17px;
          font-weight: 800;
        }

        .new-brand-logo {
          width: 48px;
          height: 48px;
          border-radius: 13px;
          background: #f4f7f4;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 5px;
        }

        .new-brand-logo img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .new-brand small {
          display: block;
          color: var(--muted);
          font-size: 11px;
          font-weight: 400;
          margin-top: 4px;
        }

        .new-logout {
          border: 1px solid #eee5e2;
          background: #fff;
          color: #a34d43;
          border-radius: 11px;
          padding: 10px 15px;
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          transition: .2s;
        }

        .new-logout:hover {
          background: #fff5f3;
          border-color: #e8c5bf;
        }

        .new-container {
          max-width: 1200px;
          margin: auto;
          padding: 32px 24px 60px;
        }

        .new-hero {
          background: linear-gradient(120deg, #10392d, #22634a);
          border-radius: 22px;
          padding: 34px;
          color: #fff;
          position: relative;
          overflow: hidden;
          margin-bottom: 28px;
        }

        .new-hero:before {
          content: "";
          position: absolute;
          width: 280px;
          height: 280px;
          border: 1px solid rgba(255,255,255,.10);
          border-radius: 50%;
          left: -85px;
          top: -150px;
        }

        .new-hero:after {
          content: "";
          position: absolute;
          width: 190px;
          height: 190px;
          border: 1px solid rgba(255,255,255,.10);
          border-radius: 50%;
          left: 10px;
          top: -105px;
        }

        .new-hero-content {
          position: relative;
          z-index: 1;
        }

        .new-hero-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #e6d4a9;
          font-size: 12px;
          margin-bottom: 13px;
        }

        .new-hero h1 {
          font-size: clamp(23px, 4vw, 32px);
          margin: 0 0 12px;
          font-weight: 800;
          line-height: 1.5;
        }

        .new-hero p {
          color: #d6e5dc;
          font-size: 14px;
          line-height: 1.9;
          margin: 0;
          max-width: 650px;
        }

        .new-section-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
        }

        .new-section-title h2 {
          color: var(--green-dark);
          font-size: 20px;
          margin: 0 0 6px;
          font-weight: 800;
        }

        .new-section-title p {
          color: var(--muted);
          font-size: 13px;
          margin: 0;
          line-height: 1.8;
        }

        .new-title-icon {
          width: 43px;
          height: 43px;
          border-radius: 13px;
          background: var(--green-light);
          color: var(--green);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .new-profile-card {
          background: #fff;
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 25px;
          margin-bottom: 35px;
          box-shadow: 0 5px 20px rgba(30, 60, 40, .035);
        }

        .new-profile-head {
          display: flex;
          align-items: center;
          gap: 16px;
          padding-bottom: 23px;
          border-bottom: 1px solid var(--border);
        }

        .new-avatar {
          width: 76px;
          height: 76px;
          border-radius: 20px;
          object-fit: cover;
          border: 3px solid #e7f0e9;
        }

        .new-avatar-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--green-light);
          color: var(--green);
        }

        .new-profile-head h2 {
          font-size: 20px;
          margin: 0 0 9px;
          color: var(--green-dark);
          font-weight: 800;
        }

        .new-role {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f4f7ef;
          color: #55734b;
          border: 1px solid #e4ebd9;
          padding: 6px 12px;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 700;
        }

        .new-data-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          padding: 23px 0;
        }

        .new-data-item {
          background: #f8faf8;
          border: 1px solid #eff2ef;
          border-radius: 12px;
          padding: 13px 15px;
          min-width: 0;
        }

        .new-data-item small {
          display: block;
          color: var(--muted);
          font-size: 11px;
          margin-bottom: 8px;
        }

        .new-data-item strong {
          display: block;
          color: #31473b;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .new-profile-note {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #6b806f;
          background: #f3f8f3;
          border-radius: 10px;
          padding: 12px 14px;
          font-size: 12px;
          line-height: 1.8;
          margin: 0 0 20px;
        }

        .new-profile-card .profile-edit-form {
          border-top: 1px solid var(--border);
          padding-top: 20px;
          margin-top: 20px;
        }

        .new-profile-card .profile-editor-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .new-profile-card .btn-primary {
          border-radius: 11px;
          font-family: inherit;
        }

        .new-services {
          margin-top: 36px;
        }

        .new-services-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .new-service-card {
          background: #fff;
          border: 1px solid var(--border);
          border-radius: 17px;
          padding: 21px;
          display: flex;
          align-items: flex-start;
          gap: 14px;
          min-height: 145px;
          transition: transform .2s, box-shadow .2s, border-color .2s;
        }

        .new-service-card:hover {
          transform: translateY(-3px);
          border-color: #cbded0;
          box-shadow: 0 10px 25px rgba(25, 70, 45, .07);
        }

        .new-service-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: var(--green-light);
          color: var(--green);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .new-service-content {
          min-width: 0;
          flex: 1;
        }

        .new-service-content h3 {
          color: var(--green-dark);
          font-size: 15px;
          font-weight: 800;
          margin: 2px 0 8px;
        }

        .new-service-content p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          margin: 0 0 13px;
        }

        .new-service-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .new-service-status {
          display: inline-block;
          background: #f5f5f2;
          color: #858579;
          border-radius: 20px;
          padding: 5px 10px;
          font-size: 10px;
          font-weight: 700;
        }

        .new-service-number {
          color: #b7c7bb;
          font-size: 11px;
          font-weight: 700;
        }

        .new-settings {
          background: #fff;
          border: 1px solid var(--border);
          border-radius: 17px;
          padding: 21px;
          margin-top: 28px;
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .new-settings-icon {
          width: 46px;
          height: 46px;
          background: #f5f3e9;
          color: #a48642;
          border-radius: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .new-settings h3 {
          color: var(--green-dark);
          font-size: 14px;
          margin: 0 0 6px;
        }

        .new-settings p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          margin: 0;
        }

        .new-admin-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          background: var(--green);
          color: #fff;
          border-radius: 11px;
          padding: 12px 17px;
          font-size: 13px;
          font-weight: 700;
          margin-top: 18px;
          transition: .2s;
        }

        .new-admin-link:hover {
          background: var(--green-dark);
        }

        .new-footer {
          text-align: center;
          color: #99a59d;
          font-size: 11px;
          padding: 30px 10px 0;
        }

        @media (max-width: 800px) {
          .new-services-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .new-data-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .new-topbar-inner {
            padding: 11px 14px;
            min-height: 68px;
          }

          .new-brand {
            font-size: 13px;
            gap: 8px;
          }

          .new-brand-logo {
            width: 41px;
            height: 41px;
          }

          .new-logout {
            padding: 9px;
            font-size: 11px;
          }

          .new-container {
            padding: 20px 13px 40px;
          }

          .new-hero {
            padding: 25px 20px;
            border-radius: 17px;
          }

          .new-profile-card {
            padding: 17px 14px;
            border-radius: 16px;
          }

          .new-profile-head h2 {
            font-size: 17px;
          }

          .new-avatar {
            width: 65px;
            height: 65px;
            border-radius: 16px;
          }

          .new-data-grid {
            gap: 8px;
          }

          .new-data-item {
            padding: 11px;
          }

          .new-data-item strong {
            font-size: 12px;
          }

          .new-services-grid {
            grid-template-columns: 1fr;
            gap: 11px;
          }

          .new-service-card {
            min-height: 120px;
            padding: 17px;
          }

          .new-section-title h2 {
            font-size: 18px;
          }

          .new-settings {
            padding: 16px;
          }
        }
      `}</style>

      {/* الشريط العلوي */}
      <header className="new-topbar">
        <div className="new-topbar-inner">
          <Link href="/" className="new-brand">
            <span className="new-brand-logo">
              <img
                src="/logo-ministere.png"
                alt="شعار وزارة الشباب"
              />
            </span>
            <span>
              فضاء إطارات الشباب
              <small>المنصة المهنية الرقمية</small>
            </span>
          </Link>

          <form action={signOut}>
            <button className="new-logout">
              <LogOut size={16} />
              تسجيل الخروج
            </button>
          </form>
        </div>
      </header>

      <div className="new-container">

        {/* الترحيب */}
        <section className="new-hero">
          <div className="new-hero-content">
            <div className="new-hero-label">
              <Sparkles size={15} />
              مرحباً بك في فضائك المهني
            </div>

            <h1>
              أهلاً وسهلاً، {profile.full_name || "إطارنا العزيز"}
            </h1>

            <p>
              فضاؤك المهني الخاص لمتابعة مسارك الوظيفي،
              والاطلاع على الوثائق والأنشطة والإعلانات
              وكل ما يتعلق بقطاع الشباب.
            </p>
          </div>
        </section>

        {/* الملف المهني */}
        <section>
          <div className="new-section-title">
            <div>
              <h2>ملفي المهني</h2>
              <p>معلوماتك الشخصية والمهنية في مكان واحد</p>
            </div>

            <div className="new-title-icon">
              <UserRound size={23} />
            </div>
          </div>

          <div className="new-profile-card">
            <div className="new-profile-head">
              {photo?.signedUrl ? (
                <img
                  src={photo.signedUrl}
                  alt="الصورة الشخصية"
                  className="new-avatar"
                />
              ) : (
                <div className="new-avatar new-avatar-placeholder">
                  <UserRound size={34} />
                </div>
              )}

              <div>
                <h2>{profile.full_name || "الإطار"}</h2>

                <span className="new-role">
                  <ShieldCheck size={14} />
                  {roleNames[profile.role] || "إطار"}
                </span>
              </div>
            </div>

            <div className="new-data-grid">
              {profileData.map(([key, value]) => (
                <div className="new-data-item" key={key}>
                  <small>{key}</small>
                  <strong>{value || "غير مضاف"}</strong>
                </div>
              ))}
            </div>

            <p className="new-profile-note">
              <ShieldCheck size={17} />
              تُدار الرتبة والصلاحيات من طرف مسؤول المنصة
              لضمان حماية بيانات الحساب.
            </p>

            <ProfileEditor
              profile={profile}
              userId={user.id}
            />

            {profile.role === "platform_admin" && (
              <Link href="/admin" className="new-admin-link">
                <Settings size={17} />
                فتح لوحة مسؤول المنصة
                <ArrowLeft size={16} />
              </Link>
            )}
          </div>
        </section>

        {/* الخدمات */}
        <section className="new-services">
          <div className="new-section-title">
            <div>
              <h2>فضائي المهني</h2>
              <p>
                اكتشف الخدمات والأقسام المهنية المتاحة ضمن المنصة
              </p>
            </div>

            <div className="new-title-icon">
              <BriefcaseBusiness size={23} />
            </div>
          </div>

          <div className="new-services-grid">
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <article
                  className="new-service-card"
                  key={section.title}
                >
                  <div className="new-service-icon">
                    <Icon size={23} />
                  </div>

                  <div className="new-service-content">
                    <h3>{section.title}</h3>

                    <p>{section.description}</p>

                    <div className="new-service-footer">
                      <span className="new-service-status">
                        قريباً
                      </span>

                      <span className="new-service-number">
                        {section.number}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* إعدادات الحساب */}
        <section className="new-settings">
          <div className="new-settings-icon">
            <Settings size={22} />
          </div>

          <div>
            <h3>إعدادات الحساب</h3>
            <p>
              يمكنك تحديث معلوماتك الشخصية والمهنية
              وصورتك من خلال قسم ملفي المهني.
            </p>
          </div>
        </section>

        <footer className="new-footer">
          فضاء إطارات الشباب © جميع الحقوق محفوظة
        </footer>
      </div>
    </main>
  );
}

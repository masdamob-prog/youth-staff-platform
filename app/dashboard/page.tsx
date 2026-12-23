
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  UserRound,
  ShieldCheck,
  BriefcaseBusiness,
  FolderOpen,
  CalendarDays,
  Megaphone,
  MessagesSquare,
  Bell,
  Settings,
  ArrowLeft,
  Sparkles,
  ChevronDown,
  FileText,
  Users,
  Building2,
  CircleUserRound,
  CreditCard,
} from "lucide-react";
import ProfileEditor from "@/components/ProfileEditor";
import ProfessionalCard from "@/components/ProfessionalCard";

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
    href: "/dashboard/profile",
    color: "green",
  },
  {
    title: "وثائقي",
    description: "الشهادات والوثائق المهنية والإدارية",
    icon: FolderOpen,
    number: "02",
    href: "/dashboard/documents",
    color: "blue",
  },
  {
    title: "الأنشطة والبرامج",
    description: "إضافة ومتابعة الأنشطة والبرامج الشبابية",
    icon: CalendarDays,
    number: "03",
    color: "orange",
  },
  {
    title: "الإعلانات",
    description: "آخر إعلانات ومستجدات قطاع الشباب",
    icon: Megaphone,
    number: "04",
    href: "/dashboard/announcements",
    color: "purple",
  },
  {
    title: "المراسلات",
    description: "التواصل مع إدارة المنصة",
    icon: MessagesSquare,
    number: "05",
    color: "cyan",
  },
  {
    title: "الإشعارات",
    description: "متابعة التنبيهات والإشعارات",
    icon: Bell,
    number: "06",
    color: "gold",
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

  // التحقق من صلاحية إضافة الأنشطة والبرامج
  const { data: activityPermission } = await supabase
    .from("activity_permissions")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const hasActivityPermission =
    profile.role === "platform_admin" || !!activityPermission;

  // جلب الصورة الشخصية
  const { data: photo } = profile.avatar_path
    ? await supabase.storage
        .from("staff-photos")
        .createSignedUrl(profile.avatar_path, 3600)
    : { data: null };

  const profileData = [
    ["البريد الإلكتروني", profile.email || user.email],
    ["رقم الهاتف", profile.phone],
    ["الولاية", profile.wilaya],
    ["البلدية", profile.municipality],
    ["المؤسسة", profile.institution],
    ["المنصب الوظيفي", profile.job_title],
    ["تاريخ الميلاد", profile.birth_date],
    ["تاريخ التوظيف", profile.hire_date],
    ["الجنس", profile.gender],
  ];

  return (
    <main className="youth-dashboard" dir="rtl">
      <style>{`
        .youth-dashboard {
          --navy: #123c36;
          --green: #087f70;
          --teal: #079b91;
          --muted: #7b8985;
          --border: #e8efeb;
          min-height: 100vh;
          background: #f4f7f5;
          color: #263b35;
          font-family: inherit;
        }

        .youth-dashboard * {
          box-sizing: border-box;
        }

        .yd-container {
          width: 100%;
          max-width: 1240px;
          margin: auto;
          padding: 30px 25px 55px;
        }

        .yd-hero {
          position: relative;
          overflow: hidden;
          min-height: 245px;
          border-radius: 25px;
          padding: 38px 40px;
          margin-bottom: 30px;
          color: white;
          background:
            radial-gradient(circle at 8% 15%, rgba(255,255,255,.12), transparent 23%),
            linear-gradient(115deg, #103b35 0%, #087d70 65%, #0a9b8d 100%);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          box-shadow: 0 13px 30px rgba(12, 85, 68, .12);
        }

        .yd-hero::before {
          content: "";
          position: absolute;
          width: 310px;
          height: 310px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 50%;
          left: -100px;
          top: -170px;
        }

        .yd-hero::after {
          content: "";
          position: absolute;
          width: 230px;
          height: 230px;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 50%;
          left: 15px;
          bottom: -170px;
        }

        .yd-hero-content {
          position: relative;
          z-index: 2;
          max-width: 690px;
        }

        .yd-welcome-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 13px;
          border: 1px solid rgba(255,255,255,.22);
          border-radius: 30px;
          background: rgba(255,255,255,.09);
          color: #e4f7e9;
          font-size: 12px;
          margin-bottom: 17px;
        }

        .yd-hero h1 {
          font-size: clamp(24px, 4vw, 34px);
          line-height: 1.5;
          font-weight: 850;
          margin: 0 0 12px;
        }

        .yd-hero p {
          color: #d9eee7;
          font-size: 14px;
          line-height: 2;
          max-width: 620px;
          margin: 0;
        }

        .yd-hero-visual {
          position: relative;
          z-index: 1;
          width: 185px;
          height: 165px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .yd-visual-circle {
          width: 145px;
          height: 145px;
          border-radius: 42px;
          transform: rotate(-8deg);
          background: rgba(255,255,255,.12);
          border: 1px solid rgba(255,255,255,.23);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 15px 35px rgba(0,0,0,.09);
        }

        .yd-visual-inner {
          width: 105px;
          height: 105px;
          border-radius: 32px;
          transform: rotate(8deg);
          background: rgba(255,255,255,.16);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .yd-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 17px;
        }

        .yd-heading-text h2 {
          color: var(--navy);
          font-size: 20px;
          font-weight: 850;
          margin: 0 0 6px;
        }

        .yd-heading-text p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          margin: 0;
        }

        .yd-heading-icon {
          width: 45px;
          height: 45px;
          flex-shrink: 0;
          border-radius: 14px;
          background: #e5f3ed;
          color: var(--green);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .yd-profile-card {
          background: white;
          border: 1px solid var(--border);
          border-radius: 21px;
          padding: 23px;
          margin-bottom: 34px;
          box-shadow: 0 5px 22px rgba(26, 65, 46, .035);
        }

        .yd-profile-head {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .yd-avatar {
          width: 76px;
          height: 76px;
          flex-shrink: 0;
          object-fit: cover;
          border-radius: 21px;
          border: 3px solid #e6f2eb;
        }

        .yd-avatar-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eaf4ee;
          color: var(--green);
        }

        .yd-profile-name {
          color: var(--navy);
          font-size: 20px;
          font-weight: 850;
          margin: 0 0 9px;
        }

        .yd-role {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 30px;
          background: #eaf5ef;
          border: 1px solid #dcece1;
          color: #28734e;
          font-size: 12px;
          font-weight: 750;
        }

        .yd-profile-details {
          margin-top: 21px;
          border: 1px solid var(--border);
          border-radius: 14px;
          overflow: hidden;
        }

        .yd-profile-details summary {
          list-style: none;
          cursor: pointer;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 16px 18px;
          color: var(--navy);
          background: #f8faf8;
          font-size: 13px;
          font-weight: 800;
        }

        .yd-profile-details summary::-webkit-details-marker {
          display: none;
        }

        .yd-profile-details summary:hover {
          background: #eff7f1;
        }

        .yd-summary-label {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .yd-details-arrow {
          color: var(--teal);
          transition: transform .25s ease;
          flex-shrink: 0;
        }

        .yd-profile-details[open] .yd-details-arrow {
          transform: rotate(180deg);
        }

        .yd-profile-details[open] summary {
          border-bottom: 1px solid var(--border);
        }

        .yd-profile-details-content {
          padding: 0 17px 19px;
        }

        .yd-data-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 11px;
          padding: 19px 0;
        }

        .yd-data-item {
          min-width: 0;
          padding: 13px 14px;
          border: 1px solid #edf1ee;
          border-radius: 12px;
          background: #f8faf8;
        }

        .yd-data-item small {
          display: block;
          color: var(--muted);
          font-size: 11px;
          margin-bottom: 8px;
        }

        .yd-data-item strong {
          display: block;
          color: #30483e;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .yd-profile-note {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px 14px;
          margin: 0 0 20px;
          border-radius: 11px;
          background: #f0f7f1;
          color: #58745f;
          font-size: 12px;
          line-height: 1.8;
        }

        .yd-profile-card .profile-edit-form {
          border-top: 1px solid var(--border);
          padding-top: 20px;
          margin-top: 20px;
        }

        .yd-profile-card .profile-editor-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .yd-profile-card .btn-primary {
          border-radius: 11px;
          font-family: inherit;
        }

        .yd-admin-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 17px;
          padding: 12px 17px;
          border-radius: 11px;
          background: var(--navy);
          color: white;
          text-decoration: none;
          font-size: 13px;
          font-weight: 750;
        }

        .yd-admin-link:hover {
          background: #087f70;
        }

        /* البطاقة الإلكترونية القابلة للطي */
        .yd-electronic-card {
          margin: 0 0 30px;
          border: 1px solid #dcebe5;
          border-radius: 16px;
          background: white;
          overflow: hidden;
          box-shadow: 0 5px 20px rgba(26, 65, 46, .035);
        }

        .yd-electronic-card summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 17px 20px;
          cursor: pointer;
          list-style: none;
          background: #edf7f2;
          color: #123c36;
          font-size: 14px;
          font-weight: 850;
        }

        .yd-electronic-card summary::-webkit-details-marker {
          display: none;
        }

        .yd-electronic-card summary > span:first-child {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .yd-electronic-arrow {
          color: #087f70;
          transition: transform .25s ease;
          flex-shrink: 0;
        }

        .yd-electronic-card[open] .yd-electronic-arrow {
          transform: rotate(180deg);
        }

        .yd-electronic-card-content {
          padding: 8px 14px 14px;
          overflow: hidden;
        }

        .yd-services {
          margin-top: 30px;
        }

        .yd-services-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .yd-service-card {
          min-width: 0;
          min-height: 145px;
          padding: 21px;
          display: flex;
          align-items: flex-start;
          gap: 14px;
          background: white;
          border: 1px solid var(--border);
          border-radius: 17px;
          transition: transform .2s, box-shadow .2s, border-color .2s;
        }

        .yd-service-link {
          color: inherit;
          text-decoration: none;
          cursor: pointer;
        }

        .yd-service-card:hover {
          transform: translateY(-3px);
          border-color: #c6dfd1;
          box-shadow: 0 10px 25px rgba(25, 70, 45, .07);
        }

        .yd-service-icon {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 14px;
        }

        .yd-service-icon.green { background: #e7f4ec; color: #16805b; }
        .yd-service-icon.blue { background: #eaf1fb; color: #4779bd; }
        .yd-service-icon.orange { background: #fff2e5; color: #d68b36; }
        .yd-service-icon.purple { background: #f1edfb; color: #8665bd; }
        .yd-service-icon.cyan { background: #e7f6f7; color: #3296a0; }
        .yd-service-icon.gold { background: #fbf4df; color: #b18c34; }

        .yd-service-content {
          flex: 1;
          min-width: 0;
        }

        .yd-service-content h3 {
          color: var(--navy);
          font-size: 15px;
          font-weight: 850;
          margin: 2px 0 8px;
        }

        .yd-service-content p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          margin: 0 0 13px;
        }

        .yd-service-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 7px;
        }

        .yd-service-status {
          display: inline-block;
          padding: 5px 10px;
          border-radius: 20px;
          background: #eff7f1;
          color: #31805c;
          font-size: 10px;
          font-weight: 750;
        }

        .yd-service-status.soon {
          background: #f5f5f2;
          color: #858579;
        }

        .yd-service-number {
          color: #b7c7bb;
          font-size: 11px;
          font-weight: 750;
        }

        .yd-info-strip {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 13px;
          margin-top: 27px;
        }

        .yd-info-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: white;
          border: 1px solid var(--border);
          border-radius: 14px;
        }

        .yd-info-icon {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 12px;
          background: #edf5ef;
          color: var(--green);
        }

        .yd-info-item strong {
          display: block;
          color: var(--navy);
          font-size: 12px;
          margin-bottom: 4px;
        }

        .yd-info-item span {
          display: block;
          color: var(--muted);
          font-size: 10px;
          line-height: 1.6;
        }

        .yd-settings {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 20px;
          margin-top: 26px;
          background: white;
          border: 1px solid var(--border);
          border-radius: 16px;
        }

        .yd-settings-icon {
          width: 45px;
          height: 45px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 13px;
          background: #f6f2e7;
          color: #a48642;
        }

        .yd-settings h3 {
          color: var(--navy);
          font-size: 14px;
          margin: 0 0 6px;
        }

        .yd-settings p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          margin: 0;
        }

        .yd-footer {
          text-align: center;
          color: #9aa7a0;
          font-size: 11px;
          padding: 28px 10px 0;
        }

        @media (max-width: 850px) {
          .yd-services-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .yd-data-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .yd-hero-visual {
            width: 135px;
          }

          .yd-visual-circle {
            width: 115px;
            height: 115px;
          }

          .yd-visual-inner {
            width: 85px;
            height: 85px;
          }
        }

        @media (max-width: 560px) {
          .yd-container {
            padding: 19px 13px 38px;
          }

          .yd-hero {
            min-height: auto;
            padding: 26px 20px;
            border-radius: 18px;
          }

          .yd-hero-visual {
            display: none;
          }

          .yd-hero h1 {
            font-size: 24px;
          }

          .yd-hero p {
            font-size: 12px;
          }

          .yd-profile-card {
            padding: 17px 14px;
          }

          .yd-profile-name {
            font-size: 17px;
          }

          .yd-avatar {
            width: 65px;
            height: 65px;
            border-radius: 17px;
          }

          .yd-data-grid {
            gap: 8px;
          }

          .yd-data-item {
            padding: 11px;
          }

          .yd-data-item strong {
            font-size: 12px;
          }

          .yd-services-grid {
            grid-template-columns: 1fr;
            gap: 11px;
          }

          .yd-service-card {
            min-height: 120px;
            padding: 17px;
          }

          .yd-info-strip {
            grid-template-columns: 1fr;
          }

          .yd-section-heading h2 {
            font-size: 18px;
          }

          .yd-settings {
            padding: 16px;
          }

          .yd-electronic-card summary {
            padding: 14px;
          }

          .yd-electronic-card-content {
            padding: 5px 7px 10px;
          }
        }
      `}</style>

      <div className="yd-container">
        <section className="yd-hero">
          <div className="yd-hero-content">
            <div className="yd-welcome-label">
              <Sparkles size={15} />
              مرحباً بك في فضائك المهني
            </div>

            <h1>
              أهلاً وسهلاً، {profile.full_name || "إطارنا العزيز"}
            </h1>

            <p>
              فضاء إطارات الشباب منصتك المهنية الرقمية الموحدة.
              تابع مسارك الوظيفي، واطلع على وثائقك وإعلاناتك،
              واستفد من الخدمات المتاحة في مكان واحد.
            </p>
          </div>

          <div className="yd-hero-visual" aria-hidden="true">
            <div className="yd-visual-circle">
              <div className="yd-visual-inner">
                <Users size={53} strokeWidth={1.4} />
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="yd-section-heading">
            <div className="yd-heading-text">
              <h2>حسابي المهني</h2>
              <p>بيانات حسابك الشخصي والمهني</p>
            </div>
            <div className="yd-heading-icon">
              <UserRound size={23} />
            </div>
          </div>

          <div className="yd-profile-card">
            <div className="yd-profile-head">
              {photo?.signedUrl ? (
                <img
                  src={photo.signedUrl}
                  alt="الصورة الشخصية"
                  className="yd-avatar"
                />
              ) : (
                <div className="yd-avatar yd-avatar-placeholder">
                  <CircleUserRound size={35} />
                </div>
              )}

              <div>
                <h2 className="yd-profile-name">
                  {profile.full_name || "الإطار"}
                </h2>
                <span className="yd-role">
                  <ShieldCheck size={14} />
                  {roleNames[profile.role] || "إطار"}
                </span>
              </div>
            </div>

            <details className="yd-profile-details">
              <summary>
                <span className="yd-summary-label">
                  <UserRound size={19} />
                  عرض وتعديل المعلومات الشخصية والمهنية
                </span>
                <ChevronDown size={21} className="yd-details-arrow" />
              </summary>

              <div className="yd-profile-details-content">
                <div className="yd-data-grid">
                  {profileData.map(([key, value]) => (
                    <div className="yd-data-item" key={key}>
                      <small>{key}</small>
                      <strong>{value || "غير مضاف"}</strong>
                    </div>
                  ))}
                </div>

                <p className="yd-profile-note">
                  <ShieldCheck size={17} />
                  تُدار الرتبة والصلاحيات من طرف مسؤول المنصة حفاظاً على
                  تنظيم الحسابات وحماية بياناتها.
                </p>

                <ProfileEditor profile={profile} userId={user.id} />

                {profile.role === "platform_admin" && (
                  <Link href="/admin" className="yd-admin-link">
                    <Settings size={17} />
                    فتح لوحة مسؤول المنصة
                    <ArrowLeft size={16} />
                  </Link>
                )}
              </div>
            </details>

            {profile.role === "platform_admin" && (
              <Link href="/admin" className="yd-admin-link">
                <Settings size={17} />
                إدارة مسؤول المنصة
                <ArrowLeft size={16} />
              </Link>
            )}
          </div>
        </section>

        {/* البطاقة الإلكترونية القابلة للطي */}
        {profile.role !== "platform_admin" && (
          <details className="yd-electronic-card">
            <summary>
              <span>
                <CreditCard size={19} />
                البطاقة الإلكترونية
              </span>
              <ChevronDown
                size={21}
                className="yd-electronic-arrow"
              />
            </summary>

            <div className="yd-electronic-card-content">
              <ProfessionalCard
                profile={profile}
                photoUrl={photo?.signedUrl || null}
              />
            </div>
          </details>
        )}

        <section className="yd-services">
          <div className="yd-section-heading">
            <div className="yd-heading-text">
              <h2>فضائي المهني</h2>
              <p>جميع الخدمات والأقسام المهنية الخاصة بك</p>
            </div>
            <div className="yd-heading-icon">
              <BriefcaseBusiness size={23} />
            </div>
          </div>

          <div className="yd-services-grid">
            {sections.map((section) => {
              const Icon = section.icon;

              const sectionHref =
                section.title === "الأنشطة والبرامج"
                  ? hasActivityPermission
                    ? "/dashboard/activities"
                    : undefined
                  : section.href;

              const content = (
                <>
                  <div className={`yd-service-icon ${section.color}`}>
                    <Icon size={23} />
                  </div>

                  <div className="yd-service-content">
                    <h3>{section.title}</h3>
                    <p>{section.description}</p>

                    <div className="yd-service-footer">
                      <span
                        className={`yd-service-status ${
                          sectionHref ? "" : "soon"
                        }`}
                      >
                        {sectionHref
                          ? "الدخول إلى القسم"
                          : section.title === "الأنشطة والبرامج"
                            ? "غير متاح حالياً"
                            : "قريباً"}
                      </span>
                      <span className="yd-service-number">
                        {section.number}
                      </span>
                    </div>
                  </div>
                </>
              );

              return sectionHref ? (
                <Link
                  href={sectionHref}
                  className="yd-service-card yd-service-link"
                  key={section.title}
                >
                  {content}
                </Link>
              ) : (
                <article className="yd-service-card" key={section.title}>
                  {content}
                </article>
              );
            })}
          </div>
        </section>

        <section className="yd-info-strip">
          <div className="yd-info-item">
            <div className="yd-info-icon">
              <ShieldCheck size={21} />
            </div>
            <div>
              <strong>فضاء مهني آمن</strong>
              <span>حماية وتنظيم بيانات الحساب</span>
            </div>
          </div>

          <div className="yd-info-item">
            <div className="yd-info-icon">
              <Building2 size={21} />
            </div>
            <div>
              <strong>قطاع الشباب</strong>
              <span>خدمات رقمية موحدة للإطارات</span>
            </div>
          </div>

          <div className="yd-info-item">
            <div className="yd-info-icon">
              <FileText size={21} />
            </div>
            <div>
              <strong>ملفك المهني</strong>
              <span>وثائقك ومعلوماتك في مكان واحد</span>
            </div>
          </div>
        </section>

        <section className="yd-settings">
          <div className="yd-settings-icon">
            <Settings size={22} />
          </div>
          <div>
            <h3>إعدادات الحساب</h3>
            <p>
              يمكنك تحديث معلوماتك الشخصية والمهنية وصورتك من خلال
              قسم حسابي المهني.
            </p>
          </div>
        </section>

        <footer className="yd-footer">
          فضاء إطارات الشباب © جميع الحقوق محفوظة
        </footer>
      </div>
    </main>
  );
}

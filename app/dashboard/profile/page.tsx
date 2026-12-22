
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ProfileEditor from "@/components/ProfileEditor";

const roleNames: Record<string, string> = {
  educator: "مربي",
  senior_educator: "مربي رئيسي",
  counselor: "مستشار",
  senior_counselor: "مستشار رئيسي",
  platform_admin: "مسؤول المنصة",
};

export default async function ProfessionalProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile || profile.status !== "active") {
    redirect("/login");
  }

  const { data: photo } = profile.avatar_path
    ? await supabase.storage
        .from("staff-photos")
        .createSignedUrl(profile.avatar_path, 3600)
    : { data: null };

  const profileData = [
    {
      label: "البريد الإلكتروني",
      value: profile.email || user.email,
      icon: Mail,
    },
    {
      label: "رقم الهاتف",
      value: profile.phone,
      icon: Phone,
    },
    {
      label: "الولاية",
      value: profile.wilaya,
      icon: MapPin,
    },
    {
      label: "البلدية",
      value: profile.municipality,
      icon: MapPin,
    },
    {
      label: "المؤسسة",
      value: profile.institution,
      icon: BriefcaseBusiness,
    },
    {
      label: "المنصب الوظيفي",
      value: profile.job_title,
      icon: BriefcaseBusiness,
    },
    {
      label: "تاريخ الميلاد",
      value: profile.birth_date,
      icon: CalendarDays,
    },
    {
      label: "تاريخ التوظيف",
      value: profile.hire_date,
      icon: CalendarDays,
    },
    {
      label: "الجنس",
      value: profile.gender,
      icon: UserRound,
    },
  ];

  return (
    <main className="professional-page" dir="rtl">
      <style>{`
        .professional-page {
          --green: #174c3b;
          --green-dark: #10392d;
          --green-light: #eaf3ee;
          --text: #24352e;
          --muted: #7c8982;
          --border: #e9eee9;

          min-height: 100vh;
          padding: 28px 18px 55px;
          background: #f5f7f5;
          color: var(--text);
          font-family: inherit;
        }

        .professional-page * {
          box-sizing: border-box;
        }

        .professional-wrap {
          width: min(100%, 1050px);
          margin: 0 auto;
        }

        .professional-back {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--green);
          text-decoration: none;
          font-weight: 700;
          font-size: 14px;
          margin-bottom: 22px;
        }

        .professional-hero {
          border-radius: 20px;
          padding: 27px 30px;
          color: white;
          background: linear-gradient(120deg, #10392d, #22634a);
          margin-bottom: 23px;
        }

        .professional-hero h1 {
          margin: 0 0 8px;
          font-size: 27px;
        }

        .professional-hero p {
          margin: 0;
          color: #d6e5dc;
          line-height: 1.9;
          font-size: 14px;
        }

        .professional-card {
          background: white;
          border: 1px solid var(--border);
          border-radius: 18px;
          padding: 24px;
          box-shadow: 0 5px 20px rgba(30,60,40,.035);
        }

        .professional-head {
          display: flex;
          align-items: center;
          gap: 15px;
          padding-bottom: 21px;
          border-bottom: 1px solid var(--border);
        }

        .professional-avatar {
          width: 76px;
          height: 76px;
          border-radius: 19px;
          object-fit: cover;
          border: 3px solid #e7f0e9;
          flex-shrink: 0;
        }

        .professional-avatar-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--green-light);
          color: var(--green);
        }

        .professional-head h2 {
          margin: 0 0 9px;
          color: var(--green-dark);
          font-size: 20px;
        }

        .professional-role {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 1px solid #e4ebd9;
          background: #f4f7ef;
          color: #55734b;
          padding: 6px 11px;
          border-radius: 25px;
          font-size: 12px;
          font-weight: 700;
        }

        .professional-details {
          margin-top: 22px;
          border: 1px solid var(--border);
          border-radius: 14px;
          overflow: hidden;
        }

        .professional-details summary {
          padding: 17px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          cursor: pointer;
          background: #f8faf8;
          color: var(--green-dark);
          font-weight: 800;
          font-size: 14px;
          list-style: none;
          outline: none;
        }

        .professional-details summary::-webkit-details-marker {
          display: none;
        }

        .professional-details summary span:first-child {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .professional-details summary:hover {
          background: #f0f6f1;
        }

        .professional-details[open] summary {
          border-bottom: 1px solid var(--border);
        }

        .professional-details .details-arrow {
          color: #079b91;
          transition: transform .2s ease;
          flex-shrink: 0;
        }

        .professional-details[open] .details-arrow {
          transform: rotate(180deg);
        }

        .professional-section-title {
          color: var(--green-dark);
          font-size: 16px;
          font-weight: 800;
          margin: 23px 17px 13px;
        }

        .professional-grid {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 11px;
          margin: 0 17px;
        }

        .professional-item {
          min-width: 0;
          padding: 13px;
          border-radius: 12px;
          background: #f8faf8;
          border: 1px solid #eff2ef;
        }

        .professional-item-top {
          display: flex;
          align-items: center;
          gap: 7px;
          color: var(--muted);
          font-size: 11px;
          margin-bottom: 8px;
        }

        .professional-item strong {
          display: block;
          color: #31473b;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .professional-bio {
          margin: 12px 17px 0;
          padding: 14px;
          border-radius: 12px;
          background: #f8faf8;
          border: 1px solid #eff2ef;
        }

        .professional-bio small {
          display: block;
          color: var(--muted);
          margin-bottom: 7px;
        }

        .professional-bio p {
          margin: 0;
          font-size: 13px;
          line-height: 1.9;
          white-space: pre-wrap;
        }

        .professional-note {
          margin: 20px 17px 0;
          padding: 12px 14px;
          border-radius: 10px;
          background: #f3f8f3;
          color: #6b806f;
          font-size: 12px;
          line-height: 1.8;
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .professional-editor {
          margin: 20px 17px 18px;
        }

        @media (max-width: 700px) {
          .professional-grid {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .professional-card {
            padding: 17px 14px;
          }

          .professional-hero {
            padding: 23px 19px;
          }

          .professional-hero h1 {
            font-size: 22px;
          }
        }

        @media (max-width: 420px) {
          .professional-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="professional-wrap">
        <Link href="/dashboard" className="professional-back">
          <ArrowRight size={18} />
          العودة إلى لوحة التحكم
        </Link>

        <section className="professional-hero">
          <h1>ملفي المهني</h1>
          <p>
            فضاؤك الخاص للاطلاع على معلوماتك الشخصية والمهنية ومسارك الوظيفي.
          </p>
        </section>

        <section className="professional-card">
          {/* رأس الملف الشخصي */}
          <div className="professional-head">
            {photo?.signedUrl ? (
              <img
                src={photo.signedUrl}
                alt="الصورة الشخصية"
                className="professional-avatar"
              />
            ) : (
              <div className="professional-avatar professional-avatar-empty">
                <UserRound size={34} />
              </div>
            )}

            <div>
              <h2>{profile.full_name || "الإطار"}</h2>

              <span className="professional-role">
                <ShieldCheck size={14} />
                {roleNames[profile.role] || "إطار"}
              </span>
            </div>
          </div>

          {/* المعلومات الشخصية والمهنية القابلة للطي */}
          <details className="professional-details">
            <summary>
              <span>
                <UserRound size={18} />
                المعلومات الشخصية والمهنية
              </span>

              <ChevronDown size={21} className="details-arrow" />
            </summary>

            <h3 className="professional-section-title">
              بياناتي الشخصية والمهنية
            </h3>

            <div className="professional-grid">
              {profileData.map(({ label, value, icon: Icon }) => (
                <div className="professional-item" key={label}>
                  <div className="professional-item-top">
                    <Icon size={14} />
                    {label}
                  </div>

                  <strong>{value || "غير مضاف"}</strong>
                </div>
              ))}
            </div>

            <div className="professional-bio">
              <small>نبذة مهنية</small>
              <p>
                {profile.bio || "لم تتم إضافة نبذة مهنية بعد."}
              </p>
            </div>

            <p className="professional-note">
              <ShieldCheck size={17} />
              الرتبة والصلاحيات تُداران من طرف مسؤول المنصة ولا يمكن تعديلهما من هذا القسم.
            </p>

            <div className="professional-editor">
              <ProfileEditor profile={profile} userId={user.id} />
            </div>
          </details>
        </section>
      </div>
    </main>
  );
}

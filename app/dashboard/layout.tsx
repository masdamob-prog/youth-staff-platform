
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  LogOut,
  UserRound,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./signout";

const roleNames: Record<string, string> = {
  educator: "مربي",
  senior_educator: "مربي رئيسي",
  counselor: "مستشار",
  senior_counselor: "مستشار رئيسي",
  platform_admin: "مسؤول المنصة",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role, status, avatar_path")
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

  return (
    <div dir="rtl" className="dashboard-layout">
      <style>{`
        .unified-topbar {
          position: sticky;
          top: 0;
          z-index: 100;
          background: #fff;
          border-bottom: 1px solid #e8eeea;
        }

        .unified-topbar-inner {
          max-width: 1250px;
          min-height: 76px;
          margin: auto;
          padding: 10px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
        }

        .unified-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          color: #10392d;
          text-decoration: none;
          font-size: 16px;
          font-weight: 850;
        }

        .unified-brand-logo {
          width: 47px;
          height: 47px;
          padding: 5px;
          border-radius: 13px;
          background: #f3f7f3;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .unified-brand-logo img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .unified-brand small {
          display: block;
          color: #8a978e;
          font-size: 10px;
          font-weight: 500;
          margin-top: 4px;
        }

        .unified-account {
          position: relative;
        }

        .unified-account summary {
          list-style: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 5px 8px;
          border-radius: 13px;
          transition: background .2s;
        }

        .unified-account summary::-webkit-details-marker {
          display: none;
        }

        .unified-account summary:hover,
        .unified-account[open] summary {
          background: #f4f8f5;
        }

        .unified-avatar {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          object-fit: cover;
          border: 2px solid #e6eee8;
          flex-shrink: 0;
        }

        .unified-avatar-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eaf3ee;
          color: #174c3b;
        }

        .unified-account-name {
          display: block;
          color: #10392d;
          font-size: 13px;
          font-weight: 850;
          margin-bottom: 5px;
        }

        .unified-account-role {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #718477;
          font-size: 10px;
          font-weight: 700;
        }

        .unified-chevron {
          color: #839187;
          transition: transform .2s;
        }

        .unified-account[open] .unified-chevron {
          transform: rotate(180deg);
        }

        .unified-dropdown {
          position: absolute;
          top: calc(100% + 10px);
          left: 0;
          width: 190px;
          padding: 7px;
          background: #fff;
          border: 1px solid #e8eee9;
          border-radius: 13px;
          box-shadow: 0 12px 30px rgba(20, 55, 35, .12);
        }

        .unified-logout {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px;
          border: 0;
          border-radius: 9px;
          background: transparent;
          color: #a34d43;
          font-family: inherit;
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
          text-align: right;
        }

        .unified-logout:hover {
          background: #fff3f1;
        }

        @media (max-width: 520px) {
          .unified-topbar-inner {
            min-height: 66px;
            padding: 8px 12px;
            gap: 8px;
          }

          .unified-brand {
            font-size: 12px;
            gap: 7px;
          }

          .unified-brand-logo {
            width: 39px;
            height: 39px;
          }

          .unified-brand small {
            font-size: 9px;
          }

          .unified-avatar {
            width: 40px;
            height: 40px;
            border-radius: 12px;
          }

          .unified-account summary {
            gap: 6px;
            padding: 4px;
          }

          .unified-account-name {
            font-size: 11px;
          }

          .unified-account-role {
            font-size: 9px;
          }

          .unified-chevron {
            width: 13px;
          }
        }

        @media (max-width: 370px) {
          .unified-account-role {
            display: none;
          }
        }
      `}</style>

      <header className="unified-topbar">
        <div className="unified-topbar-inner">
          <Link href="/dashboard" className="unified-brand">
            <span className="unified-brand-logo">
              <img src="/logo-ministere.png" alt="شعار وزارة الشباب" />
            </span>
            <span>
              فضاء إطارات الشباب
              <small>المنصة المهنية الرقمية</small>
            </span>
          </Link>

          <details className="unified-account">
            <summary>
              {photo?.signedUrl ? (
                <img
                  src={photo.signedUrl}
                  alt="الصورة الشخصية"
                  className="unified-avatar"
                />
              ) : (
                <span className="unified-avatar unified-avatar-placeholder">
                  <UserRound size={24} />
                </span>
              )}

              <span>
                <span className="unified-account-name">
                  {profile.full_name || "الإطار"}
                </span>
                <span className="unified-account-role">
                  <ShieldCheck size={13} />
                  {roleNames[profile.role] || "إطار"}
                </span>
              </span>

              <ChevronDown size={16} className="unified-chevron" />
            </summary>

            <div className="unified-dropdown">
              <form action={signOut}>
                <button type="submit" className="unified-logout">
                  <LogOut size={17} />
                  تسجيل الخروج
                </button>
              </form>
            </div>
          </details>
        </div>
      </header>

      {children}
    </div>
  );
}

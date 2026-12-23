
"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

type ProfessionalCardProps = {
  profile: {
    id: string;
    full_name?: string | null;
    role?: string | null;
    wilaya?: string | null;
    municipality?: string | null;
    institution?: string | null;
    avatar_path?: string | null;
  };
  photoUrl?: string | null;
};

const roleNames: Record<string, string> = {
  educator: "مربي",
  senior_educator: "مربي رئيسي",
  counselor: "مستشار",
  senior_counselor: "مستشار رئيسي",
  platform_admin: "مسؤول المنصة",
};

export default function ProfessionalCard({
  profile,
  photoUrl,
}: ProfessionalCardProps) {
  const [verificationUrl, setVerificationUrl] = useState("");

  const cardNumber = `YSP-${profile.id
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase()}`;

  useEffect(() => {
    setVerificationUrl(`${window.location.origin}/verify/${profile.id}`);
  }, [profile.id]);

  return (
    <section className="pc-wrapper" dir="rtl">
      <div className="pc-card">
        <div className="pc-header">
          <div className="pc-brand">
            <div className="pc-logo">✦</div>
            <div>
              <h2>فضاء إطارات الشباب</h2>
              <p>البطاقة المهنية الإلكترونية</p>
            </div>
          </div>

          <div className="pc-status">
            <span />
            بطاقة نشطة
          </div>
        </div>

        <div className="pc-divider" />

        <div className="pc-content">
          <div className="pc-photo-area">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={profile.full_name || "الصورة الشخصية"}
                className="pc-photo"
              />
            ) : (
              <div className="pc-photo-placeholder">👤</div>
            )}
          </div>

          <div className="pc-information">
            <div className="pc-field">
              <span className="pc-label">
                <span>♟</span>
                الاسم واللقب
              </span>
              <strong>{profile.full_name || "غير محدد"}</strong>
            </div>

            <div className="pc-field">
              <span className="pc-label">
                <span>▣</span>
                الرتبة
              </span>
              <strong>
                {roleNames[profile.role || ""] || "غير محددة"}
              </strong>
            </div>

            <div className="pc-field">
              <span className="pc-label">
                <span>▦</span>
                المؤسسة
              </span>
              <strong>{profile.institution || "غير محددة"}</strong>
            </div>

            <div className="pc-field">
              <span className="pc-label">
                <span>⌖</span>
                البلدية والولاية
              </span>
              <strong>
                {profile.municipality || "غير محددة"} -{" "}
                {profile.wilaya || "غير محددة"}
              </strong>
            </div>
          </div>
        </div>

        <div className="pc-footer">
          <div className="pc-note">
            بطاقة تعريفية للعرض فقط
          </div>

          <div className="pc-number">
            <span>الرقم التعريفي بالبطاقة</span>
            <strong>{cardNumber}</strong>
          </div>

          <div className="pc-qr">
            {verificationUrl && (
              <QRCodeSVG
                value={verificationUrl}
                size={76}
                level="H"
                includeMargin
                bgColor="#ffffff"
                fgColor="#064d42"
              />
            )}
            <span>امسح للتحقق</span>
          </div>
        </div>
      </div>

      <style jsx>{`
        .pc-wrapper {
          width: 100%;
          margin: 20px 0;
          font-family: inherit;
        }

        .pc-card {
          position: relative;
          overflow: hidden;
          width: 100%;
          max-width: 750px;
          margin: 0 auto;
          padding: 18px 24px;
          border-radius: 22px;
          color: #fff;
          background:
            radial-gradient(
              circle at 5% 100%,
              rgba(255, 255, 255, 0.09),
              transparent 25%
            ),
            linear-gradient(
              115deg,
              #064d42 0%,
              #007d6b 58%,
              #079c83 100%
            );
          box-shadow: 0 12px 30px rgba(0, 80, 68, 0.15);
        }

        .pc-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          direction: ltr;
        }

        .pc-brand {
          display: flex;
          align-items: center;
          gap: 13px;
          direction: rtl;
        }

        .pc-logo {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.12);
          font-size: 28px;
          flex-shrink: 0;
        }

        .pc-brand h2 {
          margin: 0 0 5px;
          font-size: 18px;
          font-weight: 900;
        }

        .pc-brand p {
          margin: 0;
          font-size: 12px;
          opacity: 0.85;
        }

        .pc-status {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 9px 14px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          border-radius: 30px;
          background: rgba(255, 255, 255, 0.12);
          font-size: 12px;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .pc-status span {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #4be58c;
        }

        .pc-divider {
          height: 1px;
          margin: 14px 0;
          background: rgba(255, 255, 255, 0.3);
        }

        .pc-content {
          display: grid;
          grid-template-columns: 155px minmax(0, 1fr);
          align-items: center;
          gap: 28px;
          direction: ltr;
          padding: 3px 8px;
        }

        .pc-photo-area {
          width: 100%;
          display: flex;
          justify-content: flex-start;
          padding-left: 5px;
        }

        .pc-photo,
        .pc-photo-placeholder {
          width: 145px;
          height: 145px;
          border: 4px solid rgba(255, 255, 255, 0.85);
          border-radius: 18px;
          object-fit: cover;
          background: rgba(255, 255, 255, 0.12);
        }

        .pc-photo-placeholder {
          display: grid;
          place-items: center;
          font-size: 55px;
        }

        .pc-information {
          display: flex;
          flex-direction: column;
          gap: 12px;
          direction: rtl;
          text-align: right;
          min-width: 0;
        }

        .pc-field {
          display: grid;
          grid-template-columns: 145px minmax(0, 1fr);
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .pc-label {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 39px;
          padding: 6px 8px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          border-radius: 30px;
          background: rgba(255, 255, 255, 0.1);
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;
        }

        .pc-label span {
          font-size: 17px;
        }

        .pc-field strong {
          font-size: 17px;
          font-weight: 900;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        .pc-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-top: 15px;
          padding-top: 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.3);
        }

        .pc-note {
          font-size: 12px;
          opacity: 0.85;
        }

        .pc-number {
          display: flex;
          flex-direction: column;
          gap: 5px;
          text-align: right;
        }

        .pc-number span {
          font-size: 13px;
          opacity: 0.85;
        }

        .pc-number strong {
          font-size: 21px;
          font-weight: 900;
          letter-spacing: 1px;
          direction: ltr;
        }

        .pc-qr {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          padding: 4px;
          border-radius: 7px;
          background: #fff;
          color: #064d42;
        }

        .pc-qr span {
          font-size: 9px;
          font-weight: 800;
        }

        @media (max-width: 600px) {
          .pc-card {
            box-sizing: border-box;
            width: 100%;
            aspect-ratio: 1.586 / 1;
            height: auto;
            padding: 7px;
            border-radius: 11px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }

          .pc-header {
            flex-shrink: 0;
            gap: 3px;
          }

          .pc-brand {
            gap: 4px;
          }

          .pc-logo {
            width: 25px;
            height: 25px;
            font-size: 15px;
            border-radius: 7px;
          }

          .pc-brand h2 {
            font-size: 9px;
            margin: 0 0 2px;
          }

          .pc-brand p {
            font-size: 7px;
          }

          .pc-status {
            padding: 4px 5px;
            gap: 3px;
            font-size: 7px;
          }

          .pc-status span {
            width: 5px;
            height: 5px;
          }

          .pc-divider {
            flex-shrink: 0;
            margin: 3px 0;
          }

          .pc-content {
            flex: 1;
            min-height: 0;
            grid-template-columns: 55px minmax(0, 1fr);
            gap: 6px;
            padding: 1px 0;
          }

          .pc-photo-area {
            padding: 0;
            justify-content: center;
          }

          .pc-photo,
          .pc-photo-placeholder {
            width: 52px;
            height: 66px;
            border-width: 2px;
            border-radius: 6px;
          }

          .pc-photo-placeholder {
            font-size: 24px;
          }

          .pc-information {
            height: 100%;
            min-height: 0;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            grid-template-rows: repeat(2, minmax(0, 1fr));
            gap: 3px 5px;
          }

          .pc-field {
            display: flex;
            min-width: 0;
            flex-direction: column;
            justify-content: center;
            align-items: stretch;
            gap: 2px;
          }

          .pc-label {
            min-height: 16px;
            padding: 1px;
            gap: 2px;
            font-size: 6px;
            border-radius: 10px;
          }

          .pc-label span {
            font-size: 8px;
          }

          .pc-field strong {
            font-size: 8px;
            line-height: 1.15;
            text-align: center;
          }

          .pc-footer {
            flex-shrink: 0;
            margin-top: 2px;
            padding-top: 3px;
            gap: 3px;
          }

          .pc-note {
            font-size: 5px;
          }

          .pc-number {
            gap: 1px;
          }

          .pc-number span {
            font-size: 6px;
          }

          .pc-number strong {
            font-size: 9px;
          }

          .pc-qr {
            padding: 1px;
            gap: 0;
          }

          .pc-qr svg {
            width: 27px;
            height: 27px;
          }

          .pc-qr span {
            font-size: 5px;
          }
        }

        @media (max-width: 360px) {
          .pc-card {
            padding: 5px;
          }

          .pc-content {
            grid-template-columns: 46px minmax(0, 1fr);
            gap: 4px;
          }

          .pc-photo,
          .pc-photo-placeholder {
            width: 44px;
            height: 58px;
          }

          .pc-field strong {
            font-size: 7px;
          }

          .pc-number strong {
            font-size: 8px;
          }

          .pc-qr svg {
            width: 24px;
            height: 24px;
          }
        }
      `}</style>
    </section>
  );
}

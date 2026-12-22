import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FolderOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import DocumentsManager, {
  type StaffDocument,
} from "@/components/DocumentsManager";

export default async function DocumentsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`تعذر قراءة الملف الشخصي: ${profileError.message}`);
  }

  if (!profile) {
    throw new Error("لم يتم العثور على الملف الشخصي لهذا الحساب.");
  }

  if (profile.status !== "active") {
    redirect("/login");
  }

  const { data: rows, error } = await supabase
    .from("staff_documents")
    .select(
      "id, user_id, title, category, file_path, file_name, file_size, mime_type, created_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("DOCUMENTS FETCH ERROR:", error.message);
  }

  const documents: StaffDocument[] = await Promise.all(
    (rows ?? []).map(async (document) => {
      const { data: signed, error: signedError } = await supabase.storage
        .from("staff-documents")
        .createSignedUrl(document.file_path, 3600);

      if (signedError) {
        console.error("DOCUMENT SIGNED URL ERROR:", signedError.message);
      }

      return {
        ...document,
        signedUrl: signed?.signedUrl ?? null,
      };
    })
  );

  return (
    <main className="documents-page" dir="rtl">
      <style>{`
        .documents-page {
          min-height: 100vh;
          box-sizing: border-box;
          background:
            radial-gradient(ellipse at 90% 0%, rgba(7,155,145,.09), transparent 34%),
            linear-gradient(180deg, #f5f9f8 0%, #f8fafb 100%);
          color: #243b46;
          padding: 30px 22px 72px;
          font-family: inherit;
        }

        .documents-wrap {
          width: min(100%, 1050px);
          margin: 0 auto;
        }

        .documents-back {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          min-height: 38px;
          color: #315b63;
          text-decoration: none;
          font-size: 13px;
          font-weight: 750;
          margin: 0 0 18px;
          padding: 0 3px;
          transition: color .2s ease, gap .2s ease;
        }

        .documents-back:hover {
          color: #079b91;
          gap: 13px;
        }

        .documents-hero {
          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          gap: 19px;
          min-height: 132px;
          box-sizing: border-box;
          overflow: hidden;
          background: linear-gradient(115deg, #092f3b 0%, #10515a 58%, #087e77 100%);
          color: #fff;
          padding: 27px 30px;
          border-radius: 21px;
          margin-bottom: 23px;
          box-shadow: 0 13px 30px rgba(9,47,59,.12);
        }

        .documents-hero::before,
        .documents-hero::after {
          content: "";
          position: absolute;
          z-index: -1;
          border: 1px solid rgba(255,255,255,.10);
          border-radius: 50%;
          pointer-events: none;
        }

        .documents-hero::before {
          width: 260px;
          height: 260px;
          left: -90px;
          top: -150px;
        }

        .documents-hero::after {
          width: 190px;
          height: 190px;
          left: 40px;
          bottom: -145px;
        }

        .documents-hero-icon {
          width: 62px;
          height: 62px;
          border-radius: 17px;
          background: rgba(255,255,255,.14);
          border: 1px solid rgba(255,255,255,.12);
          display: grid;
          place-items: center;
          flex-shrink: 0;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.12);
        }

        .documents-hero h1 {
          font-size: 27px;
          margin: 0 0 8px;
          font-weight: 850;
          letter-spacing: -.3px;
        }

        .documents-hero p {
          margin: 0;
          color: #d8eeeb;
          font-size: 13px;
          line-height: 1.9;
        }

        .documents-content {
          background: rgba(255,255,255,.72);
          border: 1px solid #e3eeee;
          border-radius: 21px;
          padding: 22px;
          box-shadow: 0 10px 30px rgba(9,47,59,.045);
        }

        @media (max-width: 600px) {
          .documents-page {
            padding: 19px 13px 45px;
          }

          .documents-back {
            margin-bottom: 13px;
          }

          .documents-hero {
            min-height: 112px;
            padding: 21px 17px;
            gap: 13px;
            border-radius: 17px;
            margin-bottom: 15px;
          }

          .documents-hero h1 {
            font-size: 22px;
          }

          .documents-hero p {
            font-size: 11px;
          }

          .documents-hero-icon {
            width: 51px;
            height: 51px;
            border-radius: 14px;
          }

          .documents-content {
            padding: 13px;
            border-radius: 16px;
          }
        }
      `}</style>

      <div className="documents-wrap">
        <Link href="/dashboard" className="documents-back">
          <ArrowRight size={18} />
          العودة إلى لوحة التحكم
        </Link>

        <header className="documents-hero">
          <div className="documents-hero-icon">
            <FolderOpen size={30} />
          </div>
          <div>
            <h1>وثائقي</h1>
            <p>مساحة آمنة لحفظ شهاداتك ووثائقك المهنية وتنظيمها.</p>
          </div>
        </header>

        <div className="documents-content">
          <DocumentsManager userId={user.id} initialDocuments={documents} />
        </div>
      </div>
    </main>
  );
}

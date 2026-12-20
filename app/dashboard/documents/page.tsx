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

  console.log("DOCUMENTS AUTH:", {
    userId: user?.id ?? null,
    error: authError?.message ?? null,
  });

  if (!user) {
    console.log("DOCUMENTS REDIRECT: no authenticated user");
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, status")
    .eq("id", user.id)
    .maybeSingle();

  console.log("DOCUMENTS PROFILE:", {
    profile,
    error: profileError?.message ?? null,
  });

  if (profileError) {
    throw new Error(`تعذر قراءة الملف الشخصي: ${profileError.message}`);
  }

  if (!profile) {
    throw new Error("لم يتم العثور على الملف الشخصي لهذا الحساب.");
  }

  if (profile.status !== "active") {
    console.log("DOCUMENTS REDIRECT: account is not active", profile.status);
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
          background: #f5f7f5;
          color: #24352e;
          padding: 34px 18px 60px;
          font-family: inherit;
        }
        .documents-wrap {
          width: min(100%, 1050px);
          margin: 0 auto;
        }
        .documents-back {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #174c3b;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 22px;
        }
        .documents-hero {
          display: flex;
          align-items: center;
          gap: 17px;
          background: linear-gradient(120deg, #10392d, #22634a);
          color: white;
          padding: 27px;
          border-radius: 20px;
          margin-bottom: 22px;
        }
        .documents-hero-icon {
          width: 58px;
          height: 58px;
          border-radius: 16px;
          background: rgba(255,255,255,.13);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .documents-hero h1 {
          font-size: 25px;
          margin: 0 0 7px;
          font-weight: 800;
        }
        .documents-hero p {
          margin: 0;
          color: #d6e5dc;
          font-size: 13px;
          line-height: 1.8;
        }
        @media (max-width: 520px) {
          .documents-page { padding: 22px 13px 40px; }
          .documents-hero { padding: 21px 17px; gap: 12px; }
          .documents-hero h1 { font-size: 21px; }
          .documents-hero-icon { width: 49px; height: 49px; }
        }
      `}</style>

      <div className="documents-wrap">
        <Link href="/dashboard" className="documents-back">
          <ArrowRight size={18} />
          العودة إلى لوحة التحكم
        </Link>

        <header className="documents-hero">
          <div className="documents-hero-icon">
            <FolderOpen size={29} />
          </div>
          <div>
            <h1>وثائقي</h1>
            <p>مساحة آمنة لحفظ شهاداتك ووثائقك المهنية وتنظيمها.</p>
          </div>
        </header>

        <DocumentsManager userId={user.id} initialDocuments={documents} />
      </div>
    </main>
  );
}

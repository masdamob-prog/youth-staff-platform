
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Megaphone,
  CalendarDays,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function AnnouncementsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "active") {
    redirect("/login");
  }

  const { data: announcements, error } = await supabase
    .from("announcements")
    .select("id,title,content,published_at,created_at")
    .eq("is_published", true)
    .order("published_at", { ascending: false });

  if (error) {
    console.error("ANNOUNCEMENTS ERROR:", error);
  }

  return (
    <main className="dashboard-page">
      <section className="dash-wrap">
        <div className="dash-welcome">
          <Link href="/dashboard" className="back-link">
            <ArrowRight size={17} />
            العودة إلى فضائي
          </Link>

          <span>مستجدات قطاع الشباب</span>

          <h1>
            <Megaphone
              size={30}
              style={{
                display: "inline",
                verticalAlign: "middle",
              }}
            />{" "}
            الإعلانات
          </h1>

          <p>
            تابع آخر الإعلانات والمستجدات المنشورة من طرف مسؤول المنصة.
          </p>
        </div>

        {!announcements?.length ? (
          <section className="admin-box">
            <div
              className="empty"
              style={{
                textAlign: "center",
                padding: "40px 15px",
              }}
            >
              <Megaphone size={42} />
              <h3>لا توجد إعلانات حالياً</h3>
              <p>ستظهر هنا الإعلانات الجديدة عند نشرها.</p>
            </div>
          </section>
        ) : (
          <div className="announcement-list">
            {announcements.map((announcement) => (
              <article
                key={announcement.id}
                className="admin-box"
                style={{ marginBottom: "20px" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "15px",
                  }}
                >
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "12px",
                      background: "rgba(7,155,145,0.12)",
                      color: "#079b91",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Megaphone size={22} />
                  </div>

                  <div>
                    <h2 style={{ margin: 0 }}>
                      {announcement.title}
                    </h2>

                    <small
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        marginTop: "6px",
                        color: "#718096",
                      }}
                    >
                      <CalendarDays size={14} />
                      {announcement.published_at
                        ? new Date(
                            announcement.published_at
                          ).toLocaleDateString("ar-DZ", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })
                        : "تاريخ النشر غير متوفر"}
                    </small>
                  </div>
                </div>

                <div
                  style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 2,
                    color: "var(--text, #334155)",
                  }}
                >
                  {announcement.content}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}


"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Save, Camera, Pencil, X } from "lucide-react";

type Props = {
  profile: {
    full_name?: string | null;
    phone?: string | null;
    birth_date?: string | null;
    gender?: string | null;
    wilaya?: string | null;
    municipality?: string | null;
    institution?: string | null;
    hire_date?: string | null;
    bio?: string | null;
    avatar_path?: string | null;
  };
  userId: string;
};

export default function ProfileEditor({ profile, userId }: Props) {
  const router = useRouter();

  const [currentProfile, setCurrentProfile] = useState(profile);

  // نعتبر الملف محفوظاً إذا كانت لديه معلومات شخصية أو مهنية.
  const hasSavedInfo = [
    currentProfile.phone,
    currentProfile.birth_date,
    currentProfile.gender,
    currentProfile.wilaya,
    currentProfile.municipality,
    currentProfile.institution,
    currentProfile.hire_date,
    currentProfile.bio,
    currentProfile.avatar_path,
  ].some((value) => value && value.trim() !== "");

  const [editing, setEditing] = useState(!hasSavedInfo);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setBusy(true);
    setMessage("");
    setError("");

    try {
      const form = new FormData(e.currentTarget);
      const supabase = createClient();
      const { data: { user }, error: authError } =
  await supabase.auth.getUser();

console.log("PROFILE SAVE CHECK:", {
  authenticated: !!user,
  sessionError: authError?.message,
  userMatches: user?.id === userId,
});

      let avatarPath = currentProfile.avatar_path || null;
      const photo = form.get("photo");

      if (photo instanceof File && photo.size > 0) {
        if (photo.size > 3 * 1024 * 1024) {
          setError("حجم الصورة يجب ألا يتجاوز 3 ميغابايت.");
          return;
        }

        if (
          !["image/jpeg", "image/png", "image/webp"].includes(photo.type)
        ) {
          setError("صيغة الصورة يجب أن تكون JPG أو PNG أو WEBP.");
          return;
        }

        const ext = photo.name.split(".").pop()?.toLowerCase() || "jpg";
        avatarPath = `${userId}/avatar.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("staff-photos")
          .upload(avatarPath, photo, {
            upsert: true,
            contentType: photo.type,
          });

        if (uploadError) {
          setError("تعذر رفع الصورة: " + uploadError.message);
          return;
        }
      }

      const payload = {
        full_name: String(form.get("full_name") || "").trim(),
        phone: String(form.get("phone") || "").trim() || null,
        birth_date: String(form.get("birth_date") || "") || null,
        gender: String(form.get("gender") || "") || null,
        wilaya: String(form.get("wilaya") || "").trim() || null,
        municipality: String(form.get("municipality") || "").trim() || null,
        institution: String(form.get("institution") || "").trim() || null,
        hire_date: String(form.get("hire_date") || "") || null,
        bio: String(form.get("bio") || "").trim() || null,
        avatar_path: avatarPath,
        updated_at: new Date().toISOString(),
      };

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", userId)
        .select("id")
        .maybeSingle();

      if (updateError) {
        setError("تعذر حفظ المعلومات: " + updateError.message);
        return;
      }

      if (!data) {
        setError("لم يتم تحديث المعلومات. تحقق من صلاحيات التعديل.");
        return;
      }

      setCurrentProfile({
        ...currentProfile,
        ...payload,
      });

      setMessage("تم حفظ معلوماتك بنجاح.");
      setEditing(false);

      // تحديث المعلومات المعروضة في الصفحة.
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? "حدث خطأ: " + err.message
          : "حدث خطأ غير متوقع أثناء الحفظ."
      );
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <div className="profile-editor-actions">
        {message && <div className="success-box">{message}</div>}

        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setMessage("");
            setError("");
            setEditing(true);
          }}
        >
          <Pencil size={16} />
          تعديل المعلومات
        </button>
      </div>
    );
  }

  return (
    <form className="profile-edit-form" onSubmit={save}>
      <h3>
        {hasSavedInfo
          ? "تعديل المعلومات الشخصية والمهنية"
          : "إكمال المعلومات الشخصية والمهنية"}
      </h3>

      <div className="form-grid">
        <div>
          <label>الاسم واللقب</label>
          <input
            name="full_name"
            required
            defaultValue={currentProfile.full_name || ""}
          />
        </div>

        <div>
          <label>رقم الهاتف</label>
          <input
            name="phone"
            defaultValue={currentProfile.phone || ""}
          />
        </div>

        <div>
          <label>تاريخ الميلاد</label>
          <input
            name="birth_date"
            type="date"
            defaultValue={currentProfile.birth_date || ""}
          />
        </div>

        <div>
          <label>الجنس</label>
          <select
            name="gender"
            defaultValue={currentProfile.gender || ""}
          >
            <option value="">غير محدد</option>
            <option value="male">ذكر</option>
            <option value="female">أنثى</option>
          </select>
        </div>

        <div>
          <label>الولاية</label>
          <input
            name="wilaya"
            defaultValue={currentProfile.wilaya || ""}
          />
        </div>

        <div>
          <label>البلدية</label>
          <input
            name="municipality"
            defaultValue={currentProfile.municipality || ""}
          />
        </div>

        <div>
          <label>المؤسسة / دار الشباب</label>
          <input
            name="institution"
            defaultValue={currentProfile.institution || ""}
          />
        </div>

        <div>
          <label>تاريخ التوظيف</label>
          <input
            name="hire_date"
            type="date"
            defaultValue={currentProfile.hire_date || ""}
          />
        </div>
      </div>

      <label className="photo-edit-label">
        <Camera size={16} />
        تغيير الصورة الشخصية
      </label>

      <input
        name="photo"
        type="file"
        accept="image/png,image/jpeg,image/webp"
      />

      <label>نبذة شخصية</label>
      <textarea
        name="bio"
        rows={3}
        defaultValue={currentProfile.bio || ""}
      />

      {error && <div className="error-box">{error}</div>}

      {message && <div className="success-box">{message}</div>}

      <div className="form-actions">
        <button className="btn-primary" disabled={busy}>
          <Save size={16} />
          {busy ? "جارٍ الحفظ..." : "حفظ التعديلات"}
        </button>

        {hasSavedInfo && (
          <button
            type="button"
            className="logout"
            disabled={busy}
            onClick={() => {
              setError("");
              setEditing(false);
            }}
          >
            <X size={16} />
            إلغاء
          </button>
        )}
      </div>
    </form>
  );
}

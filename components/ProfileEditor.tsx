"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Save, Camera } from "lucide-react";

type Props = {
  profile: {
    full_name?: string | null; phone?: string | null; birth_date?: string | null;
    gender?: string | null; wilaya?: string | null; municipality?: string | null;
    institution?: string | null; hire_date?: string | null; bio?: string | null;
    avatar_path?: string | null;
  };
  userId: string;
};

export default function ProfileEditor({ profile, userId }: Props) {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(""); setError("");
    const form = new FormData(e.currentTarget);
    const supabase = createClient();
    let avatarPath = profile.avatar_path || null;
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (photo.size > 3 * 1024 * 1024) {
        setError("حجم الصورة يجب ألا يتجاوز 3 ميغابايت."); setBusy(false); return;
      }
      if (!["image/jpeg","image/png","image/webp"].includes(photo.type)) {
        setError("صيغة الصورة يجب أن تكون JPG أو PNG أو WEBP."); setBusy(false); return;
      }
      const ext = photo.name.split(".").pop()?.toLowerCase() || "jpg";
      avatarPath = `${userId}/avatar.${ext}`;
      const {error: uploadError} = await supabase.storage.from("staff-photos").upload(avatarPath,photo,{upsert:true,contentType:photo.type});
      if(uploadError){setError("تعذر رفع الصورة: "+uploadError.message);setBusy(false);return;}
    }
    const payload = {
      full_name: String(form.get("full_name")||"").trim(),
      phone: String(form.get("phone")||"").trim() || null,
      birth_date: String(form.get("birth_date")||"") || null,
      gender: String(form.get("gender")||"") || null,
      wilaya: String(form.get("wilaya")||"").trim() || null,
      municipality: String(form.get("municipality")||"").trim() || null,
      institution: String(form.get("institution")||"").trim() || null,
      hire_date: String(form.get("hire_date")||"") || null,
      bio: String(form.get("bio")||"").trim() || null,
      avatar_path: avatarPath,
      updated_at: new Date().toISOString()
    };
    const {error:updateError}=await supabase.from("profiles").update(payload).eq("id",userId);
    if(updateError)setError("تعذر حفظ المعلومات: "+updateError.message);
    else setMessage("تم تحديث ملفك الشخصي بنجاح.");
    setBusy(false);
  }

  return <form className="profile-edit-form" onSubmit={save}>
    <h3>تعديل المعلومات الشخصية والمهنية</h3>
    <div className="form-grid">
      <div><label>الاسم واللقب</label><input name="full_name" required defaultValue={profile.full_name||""}/></div>
      <div><label>رقم الهاتف</label><input name="phone" defaultValue={profile.phone||""}/></div>
      <div><label>تاريخ الميلاد</label><input name="birth_date" type="date" defaultValue={profile.birth_date||""}/></div>
      <div><label>الجنس</label><select name="gender" defaultValue={profile.gender||""}><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></div>
      <div><label>الولاية</label><input name="wilaya" defaultValue={profile.wilaya||""}/></div>
      <div><label>البلدية</label><input name="municipality" defaultValue={profile.municipality||""}/></div>
      <div><label>المؤسسة / دار الشباب</label><input name="institution" defaultValue={profile.institution||""}/></div>
      <div><label>تاريخ التوظيف</label><input name="hire_date" type="date" defaultValue={profile.hire_date||""}/></div>
    </div>
    <label className="photo-edit-label"><Camera size={16}/> تغيير الصورة الشخصية</label>
    <input name="photo" type="file" accept="image/png,image/jpeg,image/webp"/>
    <label>نبذة شخصية</label><textarea name="bio" rows={3} defaultValue={profile.bio||""}/>
    {error&&<div className="error-box">{error}</div>}{message&&<div className="success-box">{message}</div>}
    <button className="btn-primary" disabled={busy}><Save size={16}/>{busy?"جارٍ الحفظ...":"حفظ التعديلات"}</button>
  </form>;
}

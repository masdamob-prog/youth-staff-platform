"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Camera, UserPlus } from "lucide-react";

export default function RegisterPage(){
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [success,setSuccess]=useState("");
 const [photo,setPhoto]=useState<File|null>(null);const router=useRouter();
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");setSuccess("");
  const f=new FormData(e.currentTarget);const email=String(f.get("email"));const password=String(f.get("password"));
  const supabase=createClient();
  const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:f.get("full_name"),phone:f.get("phone"),birth_date:f.get("birth_date"),gender:f.get("gender"),wilaya:f.get("wilaya"),municipality:f.get("municipality"),institution:f.get("institution"),job_title:f.get("job_title"),hire_date:f.get("hire_date"),bio:f.get("bio")}}});
  if(error){setError(error.message);setBusy(false);return;}
  if(data.user && photo){
   const ext=photo.name.split(".").pop()?.toLowerCase()||"jpg";const path=`${data.user.id}/avatar.${ext}`;
   const {error:uploadError}=await supabase.storage.from("staff-photos").upload(path,photo,{upsert:true,contentType:photo.type});
   if(!uploadError) await supabase.from("profiles").update({avatar_path:path}).eq("id",data.user.id);
  }
  setSuccess(data.session?"تم إرسال طلبك بنجاح. انتظر موافقة مسؤول المنصة.":"تم إنشاء طلبك. تحقق من بريدك الإلكتروني لتأكيد الحساب، ثم انتظر موافقة مسؤول المنصة.");
  setBusy(false);e.currentTarget.reset();setPhoto(null);
 }
 return <main className="auth-page"><div className="auth-panel wide"><Link href="/" className="back-link"><ArrowRight size={17}/> العودة للرئيسية</Link><div className="auth-symbol"><img src="/logo-ministere.png" alt="شعار وزارة الشباب"/></div><h1>طلب إنشاء حساب</h1><p className="muted">املأ المعلومات التالية لإرسال طلبك إلى مسؤول المنصة</p>
 <form onSubmit={submit} className="auth-form">
  <h3>المعلومات الشخصية</h3><div className="form-grid">
   <div><label>الاسم واللقب *</label><input name="full_name" required placeholder="الاسم الكامل"/></div>
   <div><label>البريد الإلكتروني *</label><input name="email" type="email" required placeholder="name@example.com"/></div>
   <div><label>كلمة المرور *</label><input name="password" type="password" minLength={8} required placeholder="8 أحرف على الأقل"/></div>
   <div><label>رقم الهاتف</label><input name="phone" placeholder="05xxxxxxxx"/></div>
   <div><label>تاريخ الميلاد</label><input name="birth_date" type="date"/></div>
   <div><label>الجنس</label><select name="gender" defaultValue=""><option value="">اختر</option><option value="male">ذكر</option><option value="female">أنثى</option></select></div>
   <div><label>الولاية</label><input name="wilaya" placeholder="الولاية"/></div>
   <div><label>البلدية</label><input name="municipality" placeholder="البلدية"/></div>
  </div>
  <h3>المعلومات المهنية</h3><div className="form-grid">
   <div><label>المؤسسة / دار الشباب</label><input name="institution" placeholder="اسم المؤسسة"/></div>
   <div><label>الرتبة المطلوبة (للمراجعة فقط)</label><select name="job_title" defaultValue=""><option value="">غير محددة</option><option>مربي</option><option>مربي رئيسي</option><option>مستشار</option><option>مستشار رئيسي</option></select></div>
   <div><label>تاريخ التوظيف</label><input name="hire_date" type="date"/></div>
   <div className="photo-upload"><label htmlFor="photo"><Camera size={17}/> الصورة الشخصية</label><input id="photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/><small>{photo?photo.name:"PNG أو JPG أو WEBP"}</small></div>
  </div>
  <label>نبذة شخصية</label><textarea name="bio" rows={3} placeholder="معلومات إضافية اختيارية..."/>
  <p className="notice">تنبيه: اختيار الرتبة هنا لا يمنحك هذه الصلاحية تلقائياً. يقوم مسؤول المنصة بمراجعة طلبك وتحديد الرتبة النهائية.</p>
  {error&&<div className="error-box">{error}</div>}{success&&<div className="success-box">{success}</div>}
  <button className="btn-primary full" disabled={busy}>{busy?"جارٍ إرسال الطلب...":"إرسال طلب التسجيل"}</button>
 </form><p className="auth-bottom">لديك حساب بالفعل؟ <Link href="/login">تسجيل الدخول</Link></p></div></main>;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogOut, UserRound, ShieldCheck, BriefcaseBusiness } from "lucide-react";
import ProfileEditor from "@/components/ProfileEditor";
import { signOut } from "./signout";

const roleNames:Record<string,string>={educator:"مربي",senior_educator:"مربي رئيسي",counselor:"مستشار",senior_counselor:"مستشار رئيسي",platform_admin:"مسؤول المنصة"};
export default async function Dashboard(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("*").eq("id",user.id).single();
 if(!profile||profile.status!=="active")redirect("/login");
 const {data:photo}=profile.avatar_path?await supabase.storage.from("staff-photos").createSignedUrl(profile.avatar_path,3600):{data:null};
 return <main className="dashboard-page"><header className="dash-top"><Link href="/" className="brand dark"><span className="brand-logo"><img src="/logo-ministere.png" alt="شعار وزارة الشباب"/></span><b>فضاء إطارات الشباب</b></Link><form action={signOut}><button className="logout"><LogOut size={17}/> تسجيل الخروج</button></form></header>
 <section className="dash-wrap"><div className="dash-welcome"><span>الفضاء المهني</span><h1>مرحباً، {profile.full_name||user.email}</h1><p>يمكنك الاطلاع على معلوماتك الشخصية والمهنية من هذه الصفحة.</p></div>
 <div className="profile-card"><div className="profile-head">{photo?.signedUrl?<img src={photo.signedUrl} alt="الصورة الشخصية" className="avatar"/>:<div className="avatar placeholder"><UserRound size={36}/></div>}<div><h2>{profile.full_name||"الإطار"}</h2><span className="role-pill">{roleNames[profile.role]||"إطار"}</span></div></div>
 <div className="profile-data">{[["البريد الإلكتروني",profile.email],["رقم الهاتف",profile.phone],["الولاية",profile.wilaya],["البلدية",profile.municipality],["المؤسسة",profile.institution],["تاريخ الميلاد",profile.birth_date],["تاريخ التوظيف",profile.hire_date]].map(([k,v])=><div key={k}><small>{k}</small><b>{v||"غير مضاف"}</b></div>)}</div>
 <p className="profile-note"><ShieldCheck size={16}/> لحماية بيانات الحساب، تُدار الرتبة والصلاحيات من طرف مسؤول المنصة.</p>
 <ProfileEditor profile={profile} userId={user.id}/>
 {profile.role==="platform_admin"&&<Link className="btn-primary admin-link" href="/admin">فتح لوحة مسؤول المنصة</Link>}
 </div></section></main>;
}

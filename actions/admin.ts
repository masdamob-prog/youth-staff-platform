
"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

const allowedRoles = [
  "educator",
  "senior_educator",
  "counselor",
  "senior_counselor",
] as const;

const allowedStatuses = ["active", "suspended", "rejected"] as const;

type StaffRole = typeof allowedRoles[number];
type AccountStatus = typeof allowedStatuses[number];


async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  console.log("ADMIN AUTH CHECK:", {
    hasUser: !!user,
    authError: authError?.message || null,
  });

  if (!user) {
    throw new Error("يجب تسجيل الدخول أولاً.");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role,status")
    .eq("id", user.id)
    .single();

  console.log("ADMIN PROFILE CHECK:", {
    profile,
    error: error?.message || null,
  });

  if (
    error ||
    !profile ||
    profile.role !== "platform_admin" ||
    profile.status !== "active"
  ) {
    throw new Error("هذه العملية مخصصة لمسؤول المنصة.");
  }

  return user.id;
}

export async function reviewRegistration(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const decision = String(formData.get("decision") || "");
  const role = String(formData.get("role") || "") as StaffRole;

  if (!id || !["approve", "reject"].includes(decision)) {
    throw new Error("طلب غير صالح.");
  }

  const admin = createAdminClient();

  if (decision === "approve") {
    if (!allowedRoles.includes(role)) {
      throw new Error("الرتبة المحددة غير صالحة.");
    }

    const { error } = await admin.from("profiles").update({
      role,
      status: "active",
      reviewed_at: new Date().toISOString(),
    }).eq("id", id).eq("status", "pending");

    if (error) throw new Error(error.message);
  } else {
    const { error } = await admin.from("profiles").update({
      status: "rejected",
      reviewed_at: new Date().toISOString(),
    }).eq("id", id).eq("status", "pending");

    if (error) throw new Error(error.message);
  }

  revalidatePath("/admin");
}

export async function createStaffAccount(formData: FormData) {
  await requireAdmin();

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const fullName = String(formData.get("full_name") || "").trim();
  const role = String(formData.get("role") || "") as StaffRole;
  const phone = String(formData.get("phone") || "").trim();

  if (!email || password.length < 8 || !fullName || !allowedRoles.includes(role)) {
    throw new Error("تحقق من البيانات. كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });

  if (error) throw new Error(error.message);

  const { error: profileError } = await admin.from("profiles").upsert({
    id: data.user.id,
    email,
    full_name: fullName,
    phone,
    role,
    status: "active",
  });

  if (profileError) throw new Error(profileError.message);

  revalidatePath("/admin");
}

export async function updateStaffAccount(formData: FormData) {
  const adminId = await requireAdmin();

  const id = String(formData.get("id") || "");
  const role = String(formData.get("role") || "") as StaffRole;
  const status = String(formData.get("status") || "") as AccountStatus;

  if (!id || !allowedRoles.includes(role) || !allowedStatuses.includes(status)) {
    throw new Error("بيانات التعديل غير صالحة.");
  }

  if (id === adminId) {
    throw new Error("لا يمكنك تغيير رتبة حسابك أو إيقافه من هذه الصفحة.");
  }

  const admin = createAdminClient();

  const { error } = await admin
    .from("profiles")
    .update({ role, status, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/admin");
}

-- منصة إطارات الشباب
-- نفّذ هذا الملف كاملاً في Supabase > SQL Editor بعد إنشاء مشروع Supabase.

create extension if not exists pgcrypto;

do $$ begin
  create type public.staff_role as enum (
    'educator', 'senior_educator', 'counselor', 'senior_counselor', 'platform_admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_status as enum ('pending', 'active', 'rejected', 'suspended');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  phone text,
  birth_date date,
  gender text check (gender in ('male','female') or gender is null),
  wilaya text,
  municipality text,
  institution text,
  job_title text,
  hire_date date,
  bio text,
  avatar_path text,
  role public.staff_role not null default 'educator',
  status public.account_status not null default 'pending',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- لا يقبل التسجيل الذاتي أي دور أو حالة من بيانات metadata؛ كل طلب يبدأ pending.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id, email, full_name, phone, birth_date, gender, wilaya,
    municipality, institution, job_title, hire_date, bio,
    role, status
  ) values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name',''),
    nullif(new.raw_user_meta_data ->> 'phone',''),
    nullif(new.raw_user_meta_data ->> 'birth_date','')::date,
    nullif(new.raw_user_meta_data ->> 'gender',''),
    nullif(new.raw_user_meta_data ->> 'wilaya',''),
    nullif(new.raw_user_meta_data ->> 'municipality',''),
    nullif(new.raw_user_meta_data ->> 'institution',''),
    nullif(new.raw_user_meta_data ->> 'job_title',''),
    nullif(new.raw_user_meta_data ->> 'hire_date','')::date,
    nullif(new.raw_user_meta_data ->> 'bio',''),
    'educator',
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'platform_admin'
      and status = 'active'
  );
$$;

alter table public.profiles enable row level security;

drop policy if exists "profile read self or admin" on public.profiles;
create policy "profile read self or admin"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_active_admin());

create or replace function public.current_profile_role()
returns public.staff_role
language sql stable security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function public.current_profile_status()
returns public.account_status
language sql stable security definer
set search_path = ''
as $$
  select status from public.profiles where id = (select auth.uid());
$$;

drop policy if exists "profile update self safe fields" on public.profiles;
create policy "profile update self safe fields"
on public.profiles for update to authenticated
using (id = (select auth.uid()) and status = 'active')
with check (
  id = (select auth.uid())
  and role = public.current_profile_role()
  and status = public.current_profile_status()
);

drop policy if exists "admin update profiles" on public.profiles;
create policy "admin update profiles"
on public.profiles for update to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

-- لا توجد سياسة insert للمستخدمين: ينشئ trigger ملف التسجيل فقط.
-- عمليات الإدارة الحساسة تتم عبر Server Actions بمفتاح service role محفوظ على الخادم.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('staff-photos', 'staff-photos', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "staff can upload own photo" on storage.objects;
create policy "staff can upload own photo"
on storage.objects for insert to authenticated
with check (bucket_id = 'staff-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "staff can update own photo" on storage.objects;
create policy "staff can update own photo"
on storage.objects for update to authenticated
using (bucket_id = 'staff-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'staff-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "staff can read own photo or admin" on storage.objects;
create policy "staff can read own photo or admin"
on storage.objects for select to authenticated
using (bucket_id = 'staff-photos' and (
  (storage.foldername(name))[1] = (select auth.uid())::text or public.is_active_admin()
));

-- خطوات تعيين أول مسؤول موضحة في README. لا تضع service role key في المتصفح.

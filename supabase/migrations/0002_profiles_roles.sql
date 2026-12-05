-- ============================================================
-- TRBlink — 0002_profiles_roles.sql
-- profiles + trigger auth → profiles + students / teachers / companies
-- + دوال مساعدة للصلاحيات (بدون recursion)
-- ============================================================

begin;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' references public.roles(code),
  first_name_ar text,
  last_name_ar text,
  first_name_lat text,
  last_name_lat text,
  email text,
  phone text,
  avatar_url text,
  bio text,
  status text not null default 'active' check (status in ('active','inactive','pending','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_upd on public.profiles;
create trigger trg_profiles_upd before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- trigger: إنشاء profile تلقائياً عند تسجيل مستخدم جديد ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data->>'role', 'student');
  v_status text := case when v_role = 'teacher' then 'pending' else 'active' end;
begin
  if v_role not in ('student','teacher','company','admin') then
    v_role := 'student';
  end if;
  insert into public.profiles (id, role, email, first_name_ar, last_name_ar, first_name_lat, last_name_lat, phone, status)
  values (
    new.id,
    v_role,
    new.email,
    new.raw_user_meta_data->>'first_name_ar',
    new.raw_user_meta_data->>'last_name_ar',
    new.raw_user_meta_data->>'first_name_lat',
    new.raw_user_meta_data->>'last_name_lat',
    new.raw_user_meta_data->>'phone',
    v_status
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- دوال مساعدة للصلاحيات (SECURITY DEFINER لمنع الـ recursion) ----------
create or replace function public.auth_role()
returns text language sql security definer stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql security definer stable
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'admin', false)
$$;

create or replace function public.is_student()
returns boolean language sql security definer stable
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'student', false)
$$;

grant execute on function public.auth_role() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_student() to anon, authenticated;

-- ---------- students ----------
create table if not exists public.students (
  id uuid primary key references public.profiles(id) on delete cascade,
  university_id uuid references public.universities(id) on delete set null,
  faculty_id uuid references public.faculties(id) on delete set null,
  specialization_id uuid references public.specializations(id) on delete set null,
  academic_level text references public.academic_levels(code),
  registration_number text,
  gpa numeric(4,2),
  skills text[] not null default '{}',
  cv_url text,
  bio text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_students_upd on public.students;
create trigger trg_students_upd before update on public.students
  for each row execute function public.set_updated_at();

-- ---------- teachers ----------
create table if not exists public.teachers (
  id uuid primary key references public.profiles(id) on delete cascade,
  university_id uuid references public.universities(id) on delete set null,
  specialization_id uuid references public.specializations(id) on delete set null,
  professional_card_number text,
  verification_doc_url text,
  status text not null default 'pending' check (status in ('pending','active','rejected','inactive')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_teachers_upd on public.teachers;
create trigger trg_teachers_upd before update on public.teachers
  for each row execute function public.set_updated_at();

-- ---------- companies ----------
create table if not exists public.companies (
  id uuid primary key references public.profiles(id) on delete cascade,
  company_name text not null,
  logo_url text,
  description text,
  address text,
  wilaya text,
  website text,
  domain text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_companies_upd on public.companies;
create trigger trg_companies_upd before update on public.companies
  for each row execute function public.set_updated_at();

-- ---------- RPC: إنشاء ملف طالب بعد التسجيل ----------
create or replace function public.create_student_profile(
  p_university_id uuid default null,
  p_faculty_id uuid default null,
  p_specialization_id uuid default null,
  p_academic_level text default null,
  p_registration_number text default null,
  p_skills text[] default '{}',
  p_bio text default null
)
returns void language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.students (id, university_id, faculty_id, specialization_id, academic_level, registration_number, skills, bio)
  values (auth.uid(), p_university_id, p_faculty_id, p_specialization_id, p_academic_level, p_registration_number, coalesce(p_skills, '{}'), p_bio)
  on conflict (id) do update
    set university_id = excluded.university_id,
        faculty_id = excluded.faculty_id,
        specialization_id = excluded.specialization_id,
        academic_level = excluded.academic_level,
        registration_number = excluded.registration_number,
        skills = excluded.skills,
        bio = excluded.bio;
end $$;

-- ---------- RPC: إنشاء ملف أستاذ بعد التسجيل ----------
create or replace function public.create_teacher_profile(
  p_university_id uuid default null,
  p_specialization_id uuid default null,
  p_professional_card_number text default null,
  p_verification_doc_url text default null
)
returns void language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.teachers (id, university_id, specialization_id, professional_card_number, verification_doc_url, status)
  values (auth.uid(), p_university_id, p_specialization_id, p_professional_card_number, p_verification_doc_url, 'pending')
  on conflict (id) do update
    set university_id = excluded.university_id,
        specialization_id = excluded.specialization_id,
        professional_card_number = excluded.professional_card_number;
end $$;

-- ---------- RPC: تحديث الملف الشخصي العام ----------
create or replace function public.update_own_profile(
  p_first_name_ar text default null,
  p_last_name_ar text default null,
  p_first_name_lat text default null,
  p_last_name_lat text default null,
  p_phone text default null,
  p_bio text default null,
  p_avatar_url text default null
)
returns void language sql security definer
set search_path = public
as $$
  update public.profiles
  set first_name_ar = p_first_name_ar,
      last_name_ar = p_last_name_ar,
      first_name_lat = p_first_name_lat,
      last_name_lat = p_last_name_lat,
      phone = p_phone,
      bio = p_bio,
      avatar_url = coalesce(p_avatar_url, avatar_url)
  where id = auth.uid()
$$;

grant execute on function public.create_student_profile(uuid,uuid,uuid,text,text,text[],text) to authenticated;
grant execute on function public.create_teacher_profile(uuid,uuid,text,text) to authenticated;
grant execute on function public.update_own_profile(text,text,text,text,text,text,text) to authenticated;

commit;
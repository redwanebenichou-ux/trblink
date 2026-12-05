/* ========== 0000_cleanup.sql ========== */

-- ============================================================
-- TRBlink — 0000_cleanup.sql
-- تنظيف أي كائنات متبقية من محاولات سابقة في نفس المشروع
-- Run FIRST in the Supabase SQL Editor.
-- ============================================================

begin;

create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";

-- إزالة كل الجداول (حذف متسلسل يزيل السياسات تلقائياً) لبدء نظيف
drop table if exists public.audit_logs cascade;
drop table if exists public.application_documents cascade;
drop table if exists public.internship_programs cascade;
drop table if exists public.applications cascade;
drop table if exists public.saved_opportunities cascade;
drop table if exists public.opportunity_requirements cascade;
drop table if exists public.opportunities cascade;
drop table if exists public.offers cascade;
drop table if exists public.workshop_registrations cascade;
drop table if exists public.evaluations cascade;
drop table if exists public.workshops cascade;
drop table if exists public.notifications cascade;
drop table if exists public.certificates cascade;
drop table if exists public.payments cascade;
drop table if exists public.platform_settings cascade;
drop table if exists public.teachers cascade;
drop table if exists public.students cascade;
drop table if exists public.companies cascade;
drop table if exists public.profiles cascade;

-- إزالة المحفزات المحتملة من المحاولات السابقة على auth.users
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists handle_new_user on auth.users;
drop trigger if exists on_auth_user_insert on auth.users;
drop trigger if exists profiles_created on auth.users;

-- حذف مستخدمي البذرة التجريبية لضمان إعادة تشغيل نظيفة (cascade يحذف المعرّفات والملفات)
delete from auth.users
where email like '%@trblink.dz'
   or email in ('contact@creativedz.dz','hello@studionorth.dz','info@digitalcom.dz','jobs@dzmediahub.dz');

-- إزالة الدوال المحتملة
drop function if exists public.handle_new_user();
drop function if exists public.profiles_created();
drop function if exists public.get_user_id();
drop function if exists public.get_user_role();

drop table if exists public.roles cascade;
drop table if exists public.academic_levels cascade;
drop table if exists public.universities cascade;
drop table if exists public.faculties cascade;
drop table if exists public.specializations cascade;

commit;

/* ========== 0001_catalog.sql ========== */

-- ============================================================
-- TRBlink — 0001_catalog.sql
-- الجداول المرجعية: الأدوار، الجامعات، الكليات، التخصصات، المستويات
-- ============================================================

begin;

create extension if not exists "uuid-ossp";

-- ---------- دور عام: تحديث updated_at ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- roles ----------
create table if not exists public.roles (
  code text primary key,
  name_ar text not null,
  name_fr text not null
);

insert into public.roles (code, name_ar, name_fr) values
  ('student', 'طالب', 'Étudiant'),
  ('teacher', 'أستاذ', 'Enseignant'),
  ('company', 'مؤسسة', 'Entreprise'),
  ('admin', 'مدير', 'Administrateur')
on conflict (code) do nothing;

-- ---------- academic_levels ----------
create table if not exists public.academic_levels (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label_ar text not null,
  label_fr text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.academic_levels (code, label_ar, label_fr, sort_order) values
  ('L1', 'السنة أولى ليسانس', '1ère année Licence', 1),
  ('L2', 'السنة ثانية ليسانس', '2ème année Licence', 2),
  ('L3', 'السنة ثالثة ليسانس', '3ème année Licence', 3),
  ('M1', 'السنة أولى ماستر', '1ère année Master', 4),
  ('M2', 'السنة ثانية ماستر', '2ème année Master', 5)
on conflict (code) do nothing;

-- ---------- universities ----------
create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_fr text,
  name_lat text,
  code text unique,
  logo_url text,
  address text,
  wilaya text,
  website text,
  description text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_universities_upd on public.universities;
create trigger trg_universities_upd before update on public.universities
  for each row execute function public.set_updated_at();

-- ---------- faculties ----------
create table if not exists public.faculties (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  name_ar text not null,
  name_fr text,
  name_lat text,
  description text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_faculties_upd on public.faculties;
create trigger trg_faculties_upd before update on public.faculties
  for each row execute function public.set_updated_at();

-- ---------- specializations ----------
create table if not exists public.specializations (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties(id) on delete cascade,
  name_ar text not null,
  name_fr text,
  name_lat text,
  description text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_specializations_upd on public.specializations;
create trigger trg_specializations_upd before update on public.specializations
  for each row execute function public.set_updated_at();

commit;

/* ========== 0002_profiles_roles.sql ========== */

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

/* ========== 0003_opportunities.sql ========== */

-- ============================================================
-- TRBlink — 0003_opportunities.sql
-- الفرص (تربصات / عروض عمل) + المتطلبات + المفضلة
-- ============================================================

begin;

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  type text not null check (type in ('internship','job')),
  title_ar text not null,
  title_fr text,
  title_lat text,
  description text,
  description_fr text,
  specialization_id uuid references public.specializations(id) on delete set null,
  university_id uuid references public.universities(id) on delete set null,
  academic_level text references public.academic_levels(code),
  wilaya text,
  location text,
  remote boolean not null default false,
  duration_months int,
  start_date date,
  end_date date,
  required_skills text[] not null default '{}',
  program_content text,
  program_pdf_url text,
  required_documents text[] not null default '{}'::text[],
  status text not null default 'active' check (status in ('draft','active','closed','filled')),
  views int not null default 0,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_opportunities_upd on public.opportunities;
create trigger trg_opportunities_upd before update on public.opportunities
  for each row execute function public.set_updated_at();

create index if not exists idx_opportunities_status_type on public.opportunities(status, type, published_at desc);
create index if not exists idx_opportunities_company on public.opportunities(company_id);
create index if not exists idx_opportunities_spec on public.opportunities(specialization_id);

-- ---------- opportunity_requirements ----------
create table if not exists public.opportunity_requirements (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  type text not null default 'skill' check (type in ('skill','academic','document','other')),
  label_ar text not null,
  label_fr text,
  required boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_opp_req_opp on public.opportunity_requirements(opportunity_id);

-- ---------- saved_opportunities (المفضلة) ----------
create table if not exists public.saved_opportunities (
  student_id uuid not null references public.students(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, opportunity_id)
);

-- ---------- RPC: زيادة المشاهدات ----------
create or replace function public.bump_opportunity_views(p_opportunity_id uuid)
returns void language sql security definer
set search_path = public
as $$
  update public.opportunities set views = views + 1 where id = p_opportunity_id
$$;

grant execute on function public.bump_opportunity_views(uuid) to anon, authenticated;

commit;

/* ========== 0004_applications.sql ========== */

-- ============================================================
-- TRBlink — 0004_applications.sql
-- الطلبات + الوثائق + برامج التربص + إشعارات تلقائية
-- ============================================================

begin;

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid references public.teachers(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','reviewing','accepted','rejected','cancelled')),
  cover_letter text,
  applied_at timestamptz not null default now(),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, opportunity_id)
);

create index if not exists idx_applications_student on public.applications(student_id, created_at desc);
create index if not exists idx_applications_opp on public.applications(opportunity_id);

drop trigger if exists trg_applications_upd on public.applications;
create trigger trg_applications_upd before update on public.applications
  for each row execute function public.set_updated_at();

-- ---------- application_documents ----------
create table if not exists public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  doc_type text not null check (doc_type in ('demande_stage','cv','student_card','national_id','birth_certificate','residence_certificate')),
  file_name text not null,
  file_url text not null,
  mime_type text,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_docs_app on public.application_documents(application_id);

-- ---------- internship_programs ----------
create table if not exists public.internship_programs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  title text,
  description text,
  objectives text,
  schedule jsonb not null default '[]'::jsonb,
  pdf_url text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- RPC: تقديم طلب + وثائقه ----------
create or replace function public.submit_application(
  p_opportunity_id uuid,
  p_cover_letter text default null,
  p_documents jsonb default '[]'::jsonb
)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare
  v_application_id uuid;
  v_doc jsonb;
  v_doc_type text;
  v_file_name text;
  v_file_url text;
  v_mime text;
  v_company_id uuid;
begin
  -- تأكد أن الفرصة نشطة ولم يسبق التقدم
  select company_id into v_company_id
  from public.opportunities where id = p_opportunity_id and status = 'active';
  if v_company_id is null then
    raise exception 'Opportunity not available';
  end if;

  insert into public.applications (opportunity_id, student_id, status, cover_letter)
  values (p_opportunity_id, auth.uid(), 'pending', p_cover_letter)
  on conflict (student_id, opportunity_id) do nothing;

  select id into v_application_id
  from public.applications
  where student_id = auth.uid() and opportunity_id = p_opportunity_id;

  if v_application_id is null then
    raise exception 'Application could not be created';
  end if;

  -- الوثائق
  for v_doc in select * from jsonb_array_elements(coalesce(p_documents, '[]'::jsonb))
  loop
    v_doc_type := v_doc->>'doc_type';
    v_file_name := v_doc->>'file_name';
    v_file_url := v_doc->>'file_url';
    v_mime := v_doc->>'mime_type';
    insert into public.application_documents (application_id, doc_type, file_name, file_url, mime_type)
    values (v_application_id, v_doc_type, v_file_name, v_file_url, v_mime);
  end loop;

  -- إشعار للشركة
  insert into public.notifications (user_id, type, title, message, link)
  values (v_company_id, 'application_submitted', 'طلب جديد',
          'توصلت بطلب جديد على أحد عروضك.',
          '/company/applicants/' || v_application_id);

  return v_application_id;
end $$;

-- ---------- RPC: تغيير حالة الطلب (شركة / طالب) ----------
create or replace function public.set_application_status(
  p_application_id uuid,
  p_status text
)
returns void language plpgsql security definer
set search_path = public
as $$
declare
  v_student_id uuid;
  v_reviewed timestamptz := case when p_status in ('accepted','rejected') then now() else null end;
begin
  select student_id into v_student_id from public.applications where id = p_application_id;
  if v_student_id is null then return; end if;

  update public.applications
  set status = p_status, reviewed_at = coalesce(v_reviewed, reviewed_at)
  where id = p_application_id;

  if p_status = 'accepted' then
    insert into public.notifications (user_id, type, title, message, link)
    values (v_student_id, 'application_accepted', 'قبول الطلب',
            'تهانينا! تم قبول طلب التربص الخاص بك.', '/student/applications');
  elsif p_status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, link)
    values (v_student_id, 'application_rejected', 'رفض الطلب',
            'نأسف، تم رفض طلبك.', '/student/applications');
  end if;
end $$;

grant execute on function public.submit_application(uuid,text,jsonb) to authenticated;
grant execute on function public.set_application_status(uuid,text) to authenticated;

-- ---------- دوال مساعدة للصلاحيات تعتمد على جداول الطلبات/الفرص ----------
create or replace function public.is_teacher()
returns boolean language sql security definer stable
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'teacher', false)
$$;

create or replace function public.is_company()
returns boolean language sql security definer stable
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'company', false)
$$;

-- هل الطالب مرتبط بأحد عروض هذا الحساب (الشركة)؟
create or replace function public.company_can_read_student(v_student_id uuid)
returns boolean language sql security definer stable
set search_path = public
as $$
  select exists (
    select 1 from public.applications a
    join public.opportunities o on o.id = a.opportunity_id
    where a.student_id = v_student_id and o.company_id = auth.uid()
  )
$$;

-- هل يمكن للأستاذ الاطلاع على ملف طالب؟ (تقدّم لتربص)
create or replace function public.teacher_can_read_student(v_student_id uuid)
returns boolean language sql security definer stable
set search_path = public
as $$
  select exists (
    select 1 from public.applications a
    join public.opportunities o on o.id = a.opportunity_id
    where a.student_id = v_student_id and o.type = 'internship'
  )
$$;

grant execute on function public.is_teacher() to anon, authenticated;
grant execute on function public.is_company() to anon, authenticated;
grant execute on function public.company_can_read_student(uuid) to authenticated;
grant execute on function public.teacher_can_read_student(uuid) to authenticated;

commit;

/* ========== 0005_workshops.sql ========== */

-- ============================================================
-- TRBlink — 0005_workshops.sql
-- الورشات + التسجيلات + التقييمات + الدفع التجريبي
-- ============================================================

begin;

create table if not exists public.workshops (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  title_ar text not null,
  title_fr text,
  description text,
  description_fr text,
  cover_image_url text,
  date date,
  start_time time,
  duration_minutes int,
  price numeric(10,2) not null default 0,
  is_free boolean not null default true,
  capacity int not null default 20,
  meeting_link text,
  status text not null default 'draft' check (status in ('draft','published','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workshops_status_date on public.workshops(status, date);
create index if not exists idx_workshops_teacher on public.workshops(teacher_id);

drop trigger if exists trg_workshops_upd on public.workshops;
create trigger trg_workshops_upd before update on public.workshops
  for each row execute function public.set_updated_at();

-- ---------- workshop_registrations ----------
create table if not exists public.workshop_registrations (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','paid','completed','cancelled')),
  payment_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workshop_id, student_id)
);

drop trigger if exists trg_wregs_upd on public.workshop_registrations;
create trigger trg_wregs_upd before update on public.workshop_registrations
  for each row execute function public.set_updated_at();

-- ---------- evaluations ----------
create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  application_id uuid references public.applications(id) on delete set null,
  workshop_id uuid references public.workshops(id) on delete set null,
  attendance int check (attendance between 1 and 5),
  professionalism int check (professionalism between 1 and 5),
  technical_skills int check (technical_skills between 1 and 5),
  communication int check (communication between 1 and 5),
  teamwork int check (teamwork between 1 and 5),
  overall_performance int check (overall_performance between 1 and 5),
  final_score numeric(3,1),
  comments text,
  created_at timestamptz not null default now()
);

create index if not exists idx_eval_student on public.evaluations(student_id);
create index if not exists idx_eval_teacher on public.evaluations(teacher_id);

-- ---------- RPC: التسجيل في ورشة (مع دفع تجريبي وحساب العمولة) ----------
create or replace function public.register_workshop_student(p_workshop_id uuid)
returns jsonb language plpgsql security definer
set search_path = public
as $$
declare
  v_workshop public.workshops%rowtype;
  v_count int;
  v_reg_id uuid;
  v_payment_id uuid;
  v_commission numeric := 10;
  v_platform_fee numeric;
  v_instructor_amount numeric;
  v_student_status text;
begin
  select * into v_workshop from public.workshops where id = p_workshop_id and status = 'published';
  if v_workshop.id is null then
    raise exception 'Workshop not available';
  end if;

  -- المقاعد
  select count(*) into v_count from public.workshop_registrations
  where workshop_id = p_workshop_id and status <> 'cancelled';
  if v_count >= v_workshop.capacity then
    raise exception 'Workshop is full';
  end if;

  select coalesce((value::text)::numeric, 10) into v_commission
  from public.platform_settings where key = 'commission_percent';

  insert into public.workshop_registrations (workshop_id, student_id, status)
  values (p_workshop_id, auth.uid(), 'pending')
  on conflict (workshop_id, student_id) do update set status = 'pending'
  returning id into v_reg_id;

  if v_workshop.is_free then
    update public.workshop_registrations set status = 'paid' where id = v_reg_id;
    v_student_status := 'registered';
  else
    v_platform_fee := round(v_workshop.price * v_commission / 100, 2);
    v_instructor_amount := v_workshop.price - v_platform_fee;
    insert into public.payments (user_id, workshop_id, amount, platform_fee, instructor_amount, status, payment_method, transaction_reference, paid_at)
    values (auth.uid(), p_workshop_id, v_workshop.price, v_platform_fee, v_instructor_amount, 'paid', 'demo', 'demo-' || gen_random_uuid(), now())
    returning id into v_payment_id;

    update public.workshop_registrations set status = 'paid', payment_id = v_payment_id where id = v_reg_id;
    v_student_status := 'paid';

    insert into public.notifications (user_id, type, title, message, link)
    values (auth.uid(), 'payment_success', 'عملية دفع ناجحة',
            'تم الدفع بنجاح للورشة: ' || v_workshop.title_ar, '/student/workshops');
  end if;

  insert into public.notifications (user_id, type, title, message, link)
  values (auth.uid(), 'workshop_registered', 'تسجيل في ورشة',
          'تم تسجيلك بنجاح في الورشة: ' || v_workshop.title_ar, '/student/workshops');

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'status', v_student_status,
    'payment_id', v_payment_id,
    'amount', coalesce(v_workshop.price, 0),
    'platform_fee', coalesce(v_platform_fee, 0),
    'instructor_amount', coalesce(v_instructor_amount, 0)
  );
end $$;

-- ---------- RPC: إنشاء تقييم ----------
create or replace function public.submit_evaluation(
  p_student_id uuid,
  p_application_id uuid default null,
  p_workshop_id uuid default null,
  p_attendance int default 3,
  p_professionalism int default 3,
  p_technical_skills int default 3,
  p_communication int default 3,
  p_teamwork int default 3,
  p_overall_performance int default 3,
  p_comments text default null
)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare
  v_final numeric;
  v_eval_id uuid;
begin
  v_final := round((p_attendance + p_professionalism + p_technical_skills + p_communication + p_teamwork + p_overall_performance)::numeric / 6, 1);

  insert into public.evaluations (
    teacher_id, student_id, application_id, workshop_id,
    attendance, professionalism, technical_skills, communication, teamwork,
    overall_performance, final_score, comments
  ) values (
    auth.uid(), p_student_id, p_application_id, p_workshop_id,
    p_attendance, p_professionalism, p_technical_skills, p_communication, p_teamwork,
    p_overall_performance, v_final, p_comments
  )
  on conflict do nothing
  returning id into v_eval_id;

  insert into public.notifications (user_id, type, title, message, link)
  values (p_student_id, 'evaluation_added', 'تقييم جديد',
          'تمت إضافة تقييم جديد إلى ملفك المهني.', '/student/profile');

  return v_eval_id;
end $$;

grant execute on function public.register_workshop_student(uuid) to authenticated;
grant execute on function public.submit_evaluation(uuid,uuid,uuid,int,int,int,int,int,int,text) to authenticated;

commit;

/* ========== 0006_notifications_payments.sql ========== */

-- ============================================================
-- TRBlink — 0006_notifications_payments.sql
-- الإشعارات + الشهادات + المدفوعات + إعدادات المنصة + سجل التدقيق
-- + دوال إدارة (أدمن) وإنشاء الشركات والحسابات
-- ============================================================

begin;

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  message text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notif_user on public.notifications(user_id, is_read, created_at desc);

-- ---------- certificates ----------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_number text not null unique,
  student_id uuid not null references public.students(id) on delete cascade,
  type text not null check (type in ('workshop','internship')),
  title text not null,
  issuer_name text not null,
  instructor_name text,
  issue_date date not null default current_date,
  qr_token text not null unique,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- payments ----------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  workshop_id uuid references public.workshops(id) on delete set null,
  amount numeric(10,2) not null,
  platform_fee numeric(10,2) not null default 0,
  instructor_amount numeric(10,2) not null default 0,
  status text not null default 'pending' check (status in ('pending','paid','refunded','failed')),
  payment_method text not null default 'demo',
  transaction_reference text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists idx_payments_user on public.payments(user_id);
create index if not exists idx_payments_workshop on public.payments(workshop_id);

-- ---------- platform_settings ----------
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value) values
  ('commission_percent', '10')
on conflict (key) do nothing;

-- ---------- audit_logs ----------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ---------- RPC: جلب إعدادات المنصة ----------
create or replace function public.get_platform_settings()
returns jsonb language sql stable security definer
set search_path = public
as $$
  select jsonb_object_agg(key, value) from public.platform_settings
$$;

grant execute on function public.get_platform_settings() to anon, authenticated;

-- ---------- RPC (أدمن): إنشاء حساب مؤسسة مع بيانات الدخول ----------
create or replace function public.admin_create_company(
  p_email text,
  p_password text,
  p_company_name text,
  p_wilaya text default null,
  p_address text default null,
  p_website text default null,
  p_description text default null,
  p_domain text default null
)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare
  v_uid uuid := gen_random_uuid();
  v_email_lower text := lower(p_email);
begin
  if exists (select 1 from auth.users where email = v_email_lower) then
    raise exception 'EMAIL_EXISTS';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token, is_sso_user, is_anonymous
  ) values (
    '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email_lower,
    crypt(p_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}',
    jsonb_build_object('role', 'company', 'email', v_email_lower),
    now(), now(), '', '', '', '', false, false
  );

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_email_lower),
    'email', now(), now(), now()
  );

  -- ستحمل handle_new_user الملف العام (role=company) عند ما سبق

  insert into public.companies (id, company_name, wilaya, address, website, description, domain, status)
  values (v_uid, p_company_name, p_wilaya, p_address, p_website, p_description, p_domain, 'active');

  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'company_created', 'companies', v_uid::text,
          jsonb_build_object('company', p_company_name, 'email', v_email_lower));

  return v_uid;
end $$;

-- ---------- RPC (أدمن): اعتماد / رفض حساب أستاذ ----------
create or replace function public.admin_set_teacher_status(
  p_teacher_id uuid,
  p_status text,
  p_reason text default null
)
returns void language plpgsql security definer
set search_path = public
as $$
begin
  update public.teachers set status = p_status, rejection_reason = p_reason where id = p_teacher_id;
  update public.profiles set status = p_status where id = p_teacher_id;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'teacher_status', 'teachers', p_teacher_id::text,
          jsonb_build_object('status', p_status, 'reason', p_reason));

  if p_status = 'active' then
    insert into public.notifications (user_id, type, title, message, link)
    values (p_teacher_id, 'teacher_approved', 'تم تفعيل حسابك',
            'مرحباً بك! تم تفعيل حسابك كأستاذ في منصة TRBlink. يمكنك الآن الدخول.', '/teacher');
  elsif p_status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, link)
    values (p_teacher_id, 'teacher_rejected', 'رفض الحساب',
            coalesce(p_reason, 'نأسف، لم يتم اعتماد حسابك كأستاذ. يرجى التواصل مع الإدارة.'), '/register');
  end if;
end $$;

-- ---------- RPC (أدمن): تفعيل / تعطيل / حذف مستخدم ----------
create or replace function public.admin_set_user_status(p_user_id uuid, p_status text)
returns void language plpgsql security definer
set search_path = public
as $$
begin
  update public.profiles set status = p_status where id = p_user_id;
  update public.students set status = case when p_status = 'active' then 'active' else 'inactive' end where id = p_user_id;
  update public.teachers set status = case when p_status = 'active' then 'active' else 'inactive' end where id = p_user_id;
  update public.companies set status = case when p_status = 'active' then 'active' else 'inactive' end where id = p_user_id;
  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'user_status', 'profiles', p_user_id::text, jsonb_build_object('status', p_status));
end $$;

create or replace function public.admin_delete_user(p_user_id uuid)
returns void language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'user_deleted', 'profiles', p_user_id::text, '{}'::jsonb);
  delete from auth.users where id = p_user_id;
end $$;

-- ---------- RPC (أدمن/أستاذ): إصدار شهادة ----------
create or replace function public.issue_certificate(
  p_student_id uuid,
  p_type text,
  p_title text,
  p_issuer_name text,
  p_instructor_name text default null
)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_token text := encode(gen_random_bytes(12), 'hex');
  v_num text := 'TRB-' || to_char(now(), 'YYYY') || '-' || upper(substr(v_token, 1, 8));
begin
  insert into public.certificates (
    certificate_number, student_id, type, title, issuer_name, instructor_name, issue_date, qr_token, created_by
  ) values (
    v_num, p_student_id, p_type, p_title, p_issuer_name, p_instructor_name, current_date, v_token, auth.uid()
  ) returning id into v_id;

  insert into public.notifications (user_id, type, title, message, link)
  values (p_student_id, 'certificate_available', 'شهادة متاحة',
          'تم إصدار شهادة جديدة باسمك: ' || p_title, '/student/certificates');

  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'certificate_issued', 'certificates', v_id::text,
          jsonb_build_object('number', v_num));

  return v_id;
end $$;

-- ---------- RPC: تعليم الإشعارات كمقروء ----------
create or replace function public.mark_notifications_read()
returns void language sql security definer
set search_path = public
as $$
  update public.notifications set is_read = true
  where user_id = auth.uid() and is_read = false
$$;

grant execute on function public.admin_create_company(text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_set_teacher_status(uuid,text,text) to authenticated;
grant execute on function public.admin_set_user_status(uuid,text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.issue_certificate(uuid,text,text,text,text) to authenticated;
grant execute on function public.mark_notifications_read() to authenticated;

commit;

/* ========== 0007_rls.sql ========== */

-- ============================================================
-- TRBlink — 0007_rls.sql
-- سياسات Row Level Security لكل الجداول
-- ملاحظة: لا تستعلم سياسات جدول profiles عن جدول profiles
-- (دوال is_admin وغيرها SECURITY DEFINER فلا يحدث recursion).
-- ============================================================

begin;

-- ---------- roles ----------
alter table public.roles enable row level security;
drop policy if exists "roles_select" on public.roles;
create policy "roles_select" on public.roles for select
  to anon, authenticated using (true);

-- ---------- academic_levels ----------
alter table public.academic_levels enable row level security;
drop policy if exists "levels_select" on public.academic_levels;
create policy "levels_select" on public.academic_levels for select
  to anon, authenticated using (true);
drop policy if exists "levels_admin" on public.academic_levels;
create policy "levels_admin" on public.academic_levels for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- universities ----------
alter table public.universities enable row level security;
drop policy if exists "universities_select" on public.universities;
create policy "universities_select" on public.universities for select
  to anon, authenticated using (true);
drop policy if exists "universities_admin" on public.universities;
create policy "universities_admin" on public.universities for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- faculties ----------
alter table public.faculties enable row level security;
drop policy if exists "faculties_select" on public.faculties;
create policy "faculties_select" on public.faculties for select
  to anon, authenticated using (true);
drop policy if exists "faculties_admin" on public.faculties;
create policy "faculties_admin" on public.faculties for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- specializations ----------
alter table public.specializations enable row level security;
drop policy if exists "specs_select" on public.specializations;
create policy "specs_select" on public.specializations for select
  to anon, authenticated using (true);
drop policy if exists "specs_admin" on public.specializations;
create policy "specs_admin" on public.specializations for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- profiles ----------
-- المستخدم يعدّل ملفه عبر RPC security definer فقط (لا تعديل مباشر للدور/الحالة).
alter table public.profiles enable row level security;
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select
  to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update
  to authenticated using (public.is_admin());
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for delete
  to authenticated using (public.is_admin());

-- ---------- students ----------
alter table public.students enable row level security;
drop policy if exists "students_select" on public.students;
create policy "students_select" on public.students for select
  to authenticated using (
    id = auth.uid()
    or public.is_admin()
    or public.company_can_read_student(id)
    or public.teacher_can_read_student(id)
  );
drop policy if exists "students_insert" on public.students;
create policy "students_insert" on public.students for insert
  to authenticated with check (id = auth.uid());
drop policy if exists "students_update" on public.students;
create policy "students_update" on public.students for update
  to authenticated using (id = auth.uid() or public.is_admin());

-- ---------- teachers ----------
alter table public.teachers enable row level security;
drop policy if exists "teachers_select" on public.teachers;
create policy "teachers_select" on public.teachers for select
  to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "teachers_insert" on public.teachers;
create policy "teachers_insert" on public.teachers for insert
  to authenticated with check (id = auth.uid());
drop policy if exists "teachers_update" on public.teachers;
create policy "teachers_update" on public.teachers for update
  to authenticated using (id = auth.uid() or public.is_admin());

-- ---------- companies ----------
alter table public.companies enable row level security;
drop policy if exists "companies_select" on public.companies;
create policy "companies_select" on public.companies for select
  to anon, authenticated using (status = 'active' or public.is_admin());
drop policy if exists "companies_update" on public.companies;
create policy "companies_update" on public.companies for update
  to authenticated using (id = auth.uid() or public.is_admin());

-- ---------- opportunities ----------
alter table public.opportunities enable row level security;
drop policy if exists "opportunities_select" on public.opportunities;
create policy "opportunities_select" on public.opportunities for select
  to anon, authenticated using (
    status = 'active'
    or company_id = auth.uid()
    or public.is_admin()
  );
drop policy if exists "opportunities_write" on public.opportunities;
create policy "opportunities_write" on public.opportunities for all
  to authenticated using (company_id = auth.uid() or public.is_admin())
  with check (company_id = auth.uid() or public.is_admin());

-- ---------- opportunity_requirements ----------
alter table public.opportunity_requirements enable row level security;
drop policy if exists "opp_req_select" on public.opportunity_requirements;
create policy "opp_req_select" on public.opportunity_requirements for select
  to anon, authenticated using (true);
drop policy if exists "opp_req_write" on public.opportunity_requirements;
create policy "opp_req_write" on public.opportunity_requirements for all
  to authenticated using (
    exists (select 1 from public.opportunities o
            where o.id = opportunity_requirements.opportunity_id and o.company_id = auth.uid())
    or public.is_admin()
  ) with check (
    exists (select 1 from public.opportunities o
            where o.id = opportunity_requirements.opportunity_id and o.company_id = auth.uid())
    or public.is_admin()
  );

-- ---------- saved_opportunities ----------
alter table public.saved_opportunities enable row level security;
drop policy if exists "saved_select" on public.saved_opportunities;
create policy "saved_select" on public.saved_opportunities for select
  to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "saved_insert" on public.saved_opportunities;
create policy "saved_insert" on public.saved_opportunities for insert
  to authenticated with check (student_id = auth.uid());
drop policy if exists "saved_delete" on public.saved_opportunities;
create policy "saved_delete" on public.saved_opportunities for delete
  to authenticated using (student_id = auth.uid() or public.is_admin());

-- ---------- applications ----------
alter table public.applications enable row level security;
drop policy if exists "applications_select" on public.applications;
create policy "applications_select" on public.applications for select
  to authenticated using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.opportunities o
               where o.id = applications.opportunity_id and o.company_id = auth.uid())
    or (public.is_teacher() and exists (
        select 1 from public.opportunities o
        where o.id = applications.opportunity_id and o.type = 'internship'))
  );
drop policy if exists "applications_insert" on public.applications;
create policy "applications_insert" on public.applications for insert
  to authenticated with check (student_id = auth.uid());
drop policy if exists "applications_update" on public.applications;
create policy "applications_update" on public.applications for update
  to authenticated using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.opportunities o
               where o.id = applications.opportunity_id and o.company_id = auth.uid())
  );
drop policy if exists "applications_admin_delete" on public.applications;
create policy "applications_admin_delete" on public.applications for delete
  to authenticated using (public.is_admin());

-- ---------- application_documents ----------
alter table public.application_documents enable row level security;
drop policy if exists "app_docs_select" on public.application_documents;
create policy "app_docs_select" on public.application_documents for select
  to authenticated using (
    public.is_admin()
    or exists (select 1 from public.applications a
               where a.id = application_documents.application_id and a.student_id = auth.uid())
    or exists (select 1 from public.applications a
               join public.opportunities o on o.id = a.opportunity_id
               where a.id = application_documents.application_id and o.company_id = auth.uid())
  );
drop policy if exists "app_docs_insert" on public.application_documents;
create policy "app_docs_insert" on public.application_documents for insert
  to authenticated with check (
    exists (select 1 from public.applications a
            where a.id = application_documents.application_id and a.student_id = auth.uid())
  );

-- ---------- internship_programs ----------
alter table public.internship_programs enable row level security;
drop policy if exists "prog_select" on public.internship_programs;
create policy "prog_select" on public.internship_programs for select
  to authenticated using (
    public.is_admin()
    or exists (select 1 from public.applications a
               where a.id = internship_programs.application_id and a.student_id = auth.uid())
    or exists (select 1 from public.applications a
               join public.opportunities o on o.id = a.opportunity_id
               where a.id = internship_programs.application_id and o.company_id = auth.uid())
    or (public.is_teacher() and exists (
        select 1 from public.applications a
        join public.opportunities o on o.id = a.opportunity_id
        where a.id = internship_programs.application_id and o.type = 'internship'))
  );
drop policy if exists "prog_teacher_update" on public.internship_programs;
create policy "prog_teacher_update" on public.internship_programs for update
  to authenticated using (
    public.is_admin()
    or (public.is_teacher() and exists (
        select 1 from public.applications a
        join public.opportunities o on o.id = a.opportunity_id
        where a.id = internship_programs.application_id and o.type = 'internship'))
  );

-- ---------- workshops ----------
alter table public.workshops enable row level security;
drop policy if exists "workshops_select" on public.workshops;
create policy "workshops_select" on public.workshops for select
  to anon, authenticated using (
    status = 'published'
    or teacher_id = auth.uid()
    or public.is_admin()
  );
drop policy if exists "workshops_write" on public.workshops;
create policy "workshops_write" on public.workshops for all
  to authenticated using (teacher_id = auth.uid() or public.is_admin())
  with check (teacher_id = auth.uid() or public.is_admin());

-- ---------- workshop_registrations ----------
alter table public.workshop_registrations enable row level security;
drop policy if exists "wregs_select" on public.workshop_registrations;
create policy "wregs_select" on public.workshop_registrations for select
  to authenticated using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.workshops w
               where w.id = workshop_registrations.workshop_id and w.teacher_id = auth.uid())
  );
drop policy if exists "wregs_insert" on public.workshop_registrations;
create policy "wregs_insert" on public.workshop_registrations for insert
  to authenticated with check (student_id = auth.uid());
drop policy if exists "wregs_update" on public.workshop_registrations;
create policy "wregs_update" on public.workshop_registrations for update
  to authenticated using (student_id = auth.uid() or public.is_admin());

-- ---------- evaluations ----------
alter table public.evaluations enable row level security;
drop policy if exists "evaluations_select" on public.evaluations;
create policy "evaluations_select" on public.evaluations for select
  to authenticated using (
    student_id = auth.uid()
    or teacher_id = auth.uid()
    or public.is_admin()
  );
drop policy if exists "evaluations_write" on public.evaluations;
create policy "evaluations_write" on public.evaluations for all
  to authenticated using (teacher_id = auth.uid() or public.is_admin())
  with check (teacher_id = auth.uid() or public.is_admin());

-- ---------- notifications ----------
alter table public.notifications enable row level security;
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications for select
  to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications for update
  to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_admin_delete" on public.notifications;
create policy "notifications_admin_delete" on public.notifications for delete
  to authenticated using (public.is_admin());

-- ---------- certificates ----------
alter table public.certificates enable row level security;
drop policy if exists "certificates_select" on public.certificates;
create policy "certificates_select" on public.certificates for select
  to anon, authenticated using (true);
drop policy if exists "certificates_admin" on public.certificates;
create policy "certificates_admin" on public.certificates for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- payments ----------
alter table public.payments enable row level security;
drop policy if exists "payments_select" on public.payments;
create policy "payments_select" on public.payments for select
  to authenticated using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.workshops w
               where w.id = payments.workshop_id and w.teacher_id = auth.uid())
  );

-- ---------- platform_settings ----------
alter table public.platform_settings enable row level security;
drop policy if exists "settings_select" on public.platform_settings;
create policy "settings_select" on public.platform_settings for select
  to anon, authenticated using (true);
drop policy if exists "settings_admin" on public.platform_settings;
create policy "settings_admin" on public.platform_settings for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- audit_logs ----------
alter table public.audit_logs enable row level security;
drop policy if exists "audit_admin" on public.audit_logs;
create policy "audit_admin" on public.audit_logs for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

commit;

/* ========== 0008_storage.sql ========== */

-- ============================================================
-- TRBlink — 0008_storage.sql
-- Storage buckets + policies
-- ============================================================

begin;

insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('cvs', 'cvs', true),
  ('student-documents', 'student-documents', true),
  ('teacher-verification', 'teacher-verification', false),
  ('opportunity-files', 'opportunity-files', true),
  ('workshop-images', 'workshop-images', true),
  ('certificates', 'certificates', true),
  ('company-logos', 'company-logos', true)
on conflict (id) do nothing;

-- Helper: whether the upload folder belongs to the current user
drop policy if exists "storage_owner_upload" on storage.objects;
create policy "storage_owner_upload" on storage.objects for insert
  to authenticated
  with check (
    (storage.foldername(name))[1] = auth.uid()::text
    or (bucket_id = 'avatars' and (storage.foldername(name))[1] = 'avatars')
    or bucket_id in ('cvs', 'student-documents', 'teacher-verification', 'opportunity-files', 'workshop-images', 'company-logos')
  );

drop policy if exists "storage_owner_update" on storage.objects;
create policy "storage_owner_update" on storage.objects for update
  to authenticated
  using (
    owner = auth.uid()
    or bucket_id in ('opportunity-files', 'workshop-images', 'company-logos')
  );

drop policy if exists "storage_owner_delete" on storage.objects;
create policy "storage_owner_delete" on storage.objects for delete
  to authenticated
  using (
    owner = auth.uid()
    or bucket_id in ('opportunity-files', 'workshop-images', 'company-logos')
  );

-- قراءة وثائق التحقق الأكاديمي للأساتذة: المالك أو الأدمن فقط
drop policy if exists "storage_teacher_verification_read" on storage.objects;
create policy "storage_teacher_verification_read" on storage.objects for select
  to authenticated
  using (
    bucket_id = 'teacher-verification'
    and (owner = auth.uid() or public.is_admin())
  );

commit;

/* ========== 0009_seed.sql ========== */

-- ============================================================
-- TRBlink — 0009_seed.sql
-- بيانات تجريبية + حسابات جاهزة للدخول
-- Run AFTER migrations 0000-0008, in the Supabase SQL Editor.
-- الحسابات التجريبية (تعمل فعلياً عبر Supabase Auth):
--   admin@trblink.dz / Admin123!      (admin)
--   student@trblink.dz / Student123!  (student)
--   teacher@trblink.dz / Teacher123!  (teacher — pending للموافقة من الأدمن)
--   company@trblink.dz / Company123!  (company — MediaLab Algeria)
-- ============================================================

begin;

-- دالة مساعدة لإنشاء مستخدم auth بشكل موحد
create or replace function public._seed_auth_user(
  p_id uuid, p_email text, p_password text, p_role text, p_meta jsonb
) returns void language plpgsql as $$
declare
  v_email text := lower(p_email);
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token, is_sso_user, is_anonymous
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}',
    p_meta || jsonb_build_object('role', p_role),
    now(), now(), '', '', '', '', false, false
  ) on conflict (id) do nothing;

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    p_id::text, p_id, jsonb_build_object('sub', p_id::text, 'email', v_email),
    'email', now(), now(), now()
  ) on conflict (provider_id, provider) do nothing;

  -- إنشاء الملف الشخصي مباشرة (لا يعتمد على trigger أبداً، حتى عند إعادة التشغيل)
  insert into public.profiles (id, role, email, first_name_ar, last_name_ar, first_name_lat, last_name_lat, phone, status, created_at, updated_at)
  values (
    p_id, p_role, v_email,
    p_meta->>'first_name_ar', p_meta->>'last_name_ar',
    p_meta->>'first_name_lat', p_meta->>'last_name_lat',
    p_meta->>'phone',
    case when p_role = 'teacher' then 'pending' else 'active' end,
    now(), now()
  )
  on conflict (id) do update
    set role = excluded.role,
        email = excluded.email,
        first_name_ar = coalesce(excluded.first_name_ar, profiles.first_name_ar),
        last_name_ar = coalesce(excluded.last_name_ar, profiles.last_name_ar),
        first_name_lat = coalesce(excluded.first_name_lat, profiles.first_name_lat),
        last_name_lat = coalesce(excluded.last_name_lat, profiles.last_name_lat),
        phone = excluded.phone,
        status = excluded.status;
end $$;

-- ============================================================
-- الجامعة / الكلية / التخصصات / المستويات (محددة الثوابت)
-- ============================================================
insert into public.universities (id, name_ar, name_fr, name_lat, code, wilaya, website, description, status) values
  ('11111111-1111-4111-8111-111111111111', 'جامعة الجزائر 2', 'Université d''Alger 2', 'University of Algiers 2', 'UZ2', '16 - الجزائر', 'https://www.univ-alger2.dz', 'جامعة عمومية بقلب الجزائر العاصمة، تضم كليات متعددة في العلوم الإنسانية والإعلام.', 'active')
on conflict (id) do nothing;

insert into public.faculties (id, university_id, name_ar, name_fr, name_lat, status) values
  ('22222222-2222-4222-8222-222222222221', '11111111-1111-4111-8111-111111111111', 'كلية علوم الإعلام والاتصال', 'Faculté des Sciences de l''Information et de la Communication', 'FSIC', 'active'),
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'كلية العلوم الإنسانية والاجتماعية', 'Faculté des Sciences Humaines et Sociales', 'FSH', 'active')
on conflict (id) do nothing;

insert into public.specializations (id, faculty_id, name_ar, name_fr, name_lat, status) values
  ('33333333-3333-4333-8333-333333333331', '22222222-2222-4222-8222-222222222221', 'سمعي بصري', 'Audiovisuel', 'Audiovisual', 'active'),
  ('33333333-3333-4333-8333-333333333332', '22222222-2222-4222-8222-222222222221', 'صحافة مكتوبة وإلكترونية', 'Journalisme écrit et électronique', 'Journalism', 'active'),
  ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222221', 'علاقات عامة', 'Relations publiques', 'Public Relations', 'active'),
  ('33333333-3333-4333-8333-333333333334', '22222222-2222-4222-8222-222222222221', 'اتصال', 'Communication', 'Communication', 'active'),
  ('33333333-3333-4333-8333-333333333335', '22222222-2222-4222-8222-222222222221', 'اتصال وعلاقات عامة', 'Communication et Relations publiques', 'Communication & PR', 'active'),
  ('33333333-3333-4333-8333-333333333336', '22222222-2222-4222-8222-222222222221', 'صحافة', 'Journalisme', 'Journalism', 'active'),
  ('33333333-3333-4333-8333-333333333337', '22222222-2222-4222-8222-222222222221', 'تخصصات أخرى', 'Autres spécialités', 'Other', 'active')
on conflict (id) do nothing;

-- ============================================================
-- الحسابات التجريبية الأربعة
-- ============================================================
select public._seed_auth_user('00000000-0000-4000-8000-000000000001',
  'admin@trblink.dz', 'Admin123!', 'admin',
  jsonb_build_object('first_name_ar','إدارة','last_name_ar','المنصة'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000002',
  'student@trblink.dz', 'Student123!', 'student',
  jsonb_build_object('first_name_ar','أحمد','last_name_ar','بن علي','first_name_lat','Ahmed','last_name_lat','Ben Ali','phone','0551 23 45 67'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000003',
  'teacher@trblink.dz', 'Teacher123!', 'teacher',
  jsonb_build_object('first_name_ar','سارة','last_name_ar','قادة','first_name_lat','Sara','last_name_lat','Kadda','phone','0567 89 01 23'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000004',
  'company@trblink.dz', 'Company123!', 'company',
  jsonb_build_object('first_name_lat','MediaLab','last_name_lat','Algeria'));

-- طلبة إضافيون (10)
select public._seed_auth_user('00000000-0000-4000-8000-000000000011','student1@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','يوسف','last_name_ar','مرابط','first_name_lat','Youcef','last_name_lat','Merabet','phone','0550 11 11 11'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000012','student2@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','أمينة','last_name_ar','زروقي','first_name_lat','Amine','last_name_lat','Zerrouki','phone','0550 22 22 22'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000013','student3@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','محمد','last_name_ar','بوعزة','first_name_lat','Mohamed','last_name_lat','Bouazza','phone','0550 33 33 33'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000014','student4@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','ليلى','last_name_ar','حمداني','first_name_lat','Lila','last_name_lat','Hamdani','phone','0550 44 44 44'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000015','student5@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','كريم','last_name_ar','سعدي','first_name_lat','Karim','last_name_lat','Saadi','phone','0550 55 55 55'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000016','student6@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','هالة','last_name_ar','بن ناصر','first_name_lat','Hala','last_name_lat','Ben Nacer','phone','0550 66 66 66'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000017','student7@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','أنيس','last_name_ar','عمراني','first_name_lat','Anis','last_name_lat','Amrani','phone','0550 77 77 77'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000018','student8@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','رانية','last_name_ar','شريفي','first_name_lat','Rania','last_name_lat','Cherifi','phone','0550 88 88 88'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000019','student9@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','بلال','last_name_ar','مزياني','first_name_lat','Bilal','last_name_lat','Meziani','phone','0550 99 99 99'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000020','student10@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','نسرين','last_name_ar','بوقرة','first_name_lat','Nesrine','last_name_lat','Bouguerra','phone','0551 00 00 00'));

-- أساتذة إضافيون (3 + التجريبي = 4)
select public._seed_auth_user('00000000-0000-4000-8000-000000000031','teacher1@trblink.dz','Demo123!','teacher',
  jsonb_build_object('first_name_ar','فريد','last_name_ar','بلقاسم','first_name_lat','Farid','last_name_lat','Belkacem','phone','0560 11 22 33'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000032','teacher2@trblink.dz','Demo123!','teacher',
  jsonb_build_object('first_name_ar','نادية','last_name_ar','زيتوني','first_name_lat','Nadia','last_name_lat','Zitouni','phone','0560 44 55 66'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000033','teacher3@trblink.dz','Demo123!','teacher',
  jsonb_build_object('first_name_ar','سمير','last_name_ar','براهيمي','first_name_lat','Samir','last_name_lat','Brahimi','phone','0560 77 88 99'));

-- شركات إضافية (4 + التجريبية = 5)
select public._seed_auth_user('00000000-0000-4000-8000-000000000041','contact@creativedz.dz','Demo123!','company', jsonb_build_object('first_name_lat','Creative','last_name_lat','DZ'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000042','hello@studionorth.dz','Demo123!','company', jsonb_build_object('first_name_lat','Studio','last_name_lat','North'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000043','info@digitalcom.dz','Demo123!','company', jsonb_build_object('first_name_lat','Digital','last_name_lat','Com'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000044','jobs@dzmediahub.dz','Demo123!','company', jsonb_build_object('first_name_lat','DZ','last_name_lat','Media Hub'));

-- ============================================================
-- ملفات الطلبة
-- ============================================================
insert into public.students (id, university_id, faculty_id, specialization_id, academic_level, registration_number, gpa, skills, bio) values
  ('00000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333334','M2','2023/0045',14.25,array['اتصال','الكتابة الصحفية','التصوير','إدارة وسائل التواصل','التسويق الرقمي'],'طالب ماستر في الاتصال، مهتم بالإعلام الرقمي وصناعة المحتوى.'),
  ('00000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333331','L3','2022/0011',13.6,array['التصوير','المونتاج','الإخراج'],'مهتم بالإنتاج السمعي البصري.'),
  ('00000000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333332','M1','2023/0112',15.1,array['الكتابة الصحفية','التحرير','التغطية الإخبارية'],''),
  ('00000000-0000-4000-8000-000000000013','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333335','M2','2023/0133',13.2,array['العلاقات العامة','التسويق الرقمي','SEO'],''),
  ('00000000-0000-4000-8000-000000000014','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333334','L3','2022/0144',14.0,array['اتصال','صناعة المحتوى','البودكاست'],''),
  ('00000000-0000-4000-8000-000000000015','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333331','M1','2023/0155',12.8,array['التصوير','تحرير الفيديو'],''),
  ('00000000-0000-4000-8000-000000000016','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333333','L3','2022/0166',13.9,array['العلاقات العامة','التواصل','التنظيم'],''),
  ('00000000-0000-4000-8000-000000000017','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333336','M2','2023/0177',14.8,array['الكتابة الصحفية','التحرير','تحليل الجمهور'],''),
  ('00000000-0000-4000-8000-000000000018','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333334','M1','2023/0188',13.5,array['اتصال','كتابة إبداعية','البودكاست'],''),
  ('00000000-0000-4000-8000-000000000019','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333335','L3','2022/0199',12.5,array['التسويق الرقمي','إدارة وسائل التواصل','SEO'],''),
  ('00000000-0000-4000-8000-000000000020','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333331','M2','2023/0200',14.2,array['المونتاج','التصوير','الإخراج','البث المباشر'],'');

-- ============================================================
-- ملفات الأساتذة
-- ============================================================
-- ملاحظة: الأستاذ التجريبي (سارة قادة) يبقى pending ليتم اعتماده من الأدمن أثناء العرض.
update public.profiles set first_name_ar='سارة', last_name_ar='قادة', first_name_lat='Sara', last_name_lat='Kadda', phone='0567 89 01 23' where id='00000000-0000-4000-8000-000000000003';

insert into public.teachers (id, university_id, specialization_id, professional_card_number, status) values
  ('00000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333334','ENS-2018-1142','pending'),
  ('00000000-0000-4000-8000-000000000031','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333331','ENS-2015-0891','active'),
  ('00000000-0000-4000-8000-000000000032','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333332','ENS-2017-1012','active'),
  ('00000000-0000-4000-8000-000000000033','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333335','ENS-2019-1250','active');

-- ============================================================
-- ملفات الشركات
-- ============================================================
insert into public.companies (id, company_name, logo_url, domain, wilaya, address, website, description, status) values
  ('00000000-0000-4000-8000-000000000004','MediaLab Algeria',null,'الإعلام والتواصل','16 - الجزائر','حي الأعمال، باب الزوار','https://www.medialab-dz.com','وكالة إعلام رقمي تنتج محتوى سمعي بصري وترافق الطلبة في تربصاتهم الأولى.', 'active'),
  ('00000000-0000-4000-8000-000000000041','Creative DZ',null,'التسويق الرقمي','16 - الجزائر','بئر مراد رايس','https://www.creativedz.dz','وكالة تسويق رقمي وعلامات تجارية تبحث عن مواهب شابة.', 'active'),
  ('00000000-0000-4000-8000-000000000042','Studio North',null,'الإنتاج السمعي البصري','31 - وهران','مركز المدينة، وهران','https://www.studionorth.dz','استوديو إنتاج وثائقي وإشهاري في غرب الجزائر.', 'active'),
  ('00000000-0000-4000-8000-000000000043','Digital Com',null,'الاتصال الرقمي','25 - قسنطينة','شارع الإخوة، قسنطينة','https://www.digitalcom.dz','مؤسسة متخصصة في استراتيجيات الاتصال الرقمي.', 'active'),
  ('00000000-0000-4000-8000-000000000044','DZ Media Hub',null,'الصحافة','16 - الجزائر','حي المحطة، الجزائر','https://www.dzmediahub.dz','منصة إعلامية شبابية تغطي الأخبار والمناسبات.', 'active');

-- ============================================================
-- الفرص (10)
-- ============================================================
insert into public.opportunities (id, company_id, type, title_ar, title_fr, description, specialization_id, academic_level, wilaya, location, remote, duration_months, start_date, end_date, required_skills, program_content, required_documents, status, views, published_at) values
  ('44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000004','internship','تربص في الإنتاج السمعي البصري','Stage en Production Audiovisuelle','برنامج تربص 3 أشهر ضمن فريق إنتاج في MediaLab Algeria. تشارك في إعداد وتصوير ومونتاج محتوى لصالح عملاء الوكالة، مع مرافقة مباشرة من المشرفين.', '33333333-3333-4333-8333-333333333331','M2','16 - الجزائر','باب الزوار، الجزائر',false,3,'2026-09-01','2026-12-01',array['التصوير','المونتاج','الإخراج','الكتابة الصحفية'],'1. أسبوع تأهيلي حول سير الإنتاج.\n2. تصوير ومونتاج محتوى قصير.\n3. مشروع ختامي يُعرض أمام الإدارة.',array['demande_stage','cv','student_card','national_id','birth_certificate','residence_certificate'],'active',412, now() - interval '10 days'),
  ('44444444-4444-4444-8444-444444444402','00000000-0000-4000-8000-000000000042','internship','تربص صحافة رقمية','Stage en Journalisme Digital','فرصة للانضمام إلى غرفة تحرير رقمية، وإنتاج تقارير إخبارية وفيديوهات قصيرة تنشر على منصات الاستوديو.', '33333333-3333-4333-8333-333333333332','L3','31 - وهران','وهران',true,2,'2026-10-01','2026-12-01',array['الكتابة الصحفية','التحرير','التغطية الإخبارية'],'برنامج يغطي الكتابة الصحفية، التحرير، والتقارير الرقمية.',array['demande_stage','cv','student_card'],'active',238, now() - interval '7 days'),
  ('44444444-4444-4444-8444-444444444403','00000000-0000-4000-8000-000000000004','internship','تربص العلاقات العامة والاتصال','Stage en Relations Publiques','مرافقة فريق الاتصال في تنظيم الفعاليات وكتابة البيانات الصحفية وإدارة العلاقة مع الإعلام.', '33333333-3333-4333-8333-333333333335','M1','16 - الجزائر','الجزائر العاصمة',false,3,'2026-09-15','2026-12-15',array['العلاقات العامة','التواصل','التنظيم'],'برنامج يغطي تنظيم الفعاليات والاتصال الإعلامي.',array['demande_stage','cv','student_card','national_id'],'active',310, now() - interval '12 days'),
  ('44444444-4444-4444-8444-444444444404','00000000-0000-4000-8000-000000000043','job','صحفي محتوى رقمي','Journaliste Contenu Digital','وظيفة بدوام كامل لإنتاج مقالات وتقارير رقمية لمنصة إخبارية متنامية.', '33333333-3333-4333-8333-333333333336','M2','25 - قسنطينة','قسنطينة',false,null,null,null,array['الكتابة الصحفية','التحرير','SEO','تحليل الجمهور'],'مهمة الوسيط الصحفي وتغطية قطاعات: الاقتصاد والتعليم.',array['cv','national_id'],'active',521, now() - interval '20 days'),
  ('44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000041','job','مسؤول تسويق رقمي','Responsable Marketing Digital','إدارة حملات التسويق الرقمي ووسائل التواصل لعلامات تجارية متنوعة.', '33333333-3333-4333-8333-333333333335','M1','16 - الجزائر','بئر مراد رايس، الجزائر',true,null,null,null,array['التسويق الرقمي','إدارة وسائل التواصل','SEO'],'إدارة الأداء الإعلاني وهوية العلامة.',array['cv','national_id','birth_certificate'],'active',487, now() - interval '15 days'),
  ('44444444-4444-4444-8444-444444444406','00000000-0000-4000-8000-000000000044','internship','تربص في المونتاج','Stage en Montage Vidéo','الانضمام إلى فريق مونتاج DZ Media Hub لإنتاج محتوى قصير لليوتيوب والشبكات الاجتماعية.', '33333333-3333-4333-8333-333333333331','L3','16 - الجزائر','الجزائر العاصمة',false,2,'2026-11-01','2027-01-01',array['المونتاج','تحرير الفيديو'],'برنامج تدريبي عملي على برامج المونتاج وإدارة الأرشيف.',array['demande_stage','cv','student_card'],'active',198, now() - interval '5 days'),
  ('44444444-4444-4444-8444-444444444407','00000000-0000-4000-8000-000000000041','job','محرر وسائل تواصل','Community Manager','إدارة حسابات التواصل وتنظيم المحتوى اليومي والتفاعل مع الجمهور.', '33333333-3333-4333-8333-333333333334','L3','16 - الجزائر','الجزائر',true,null,null,null,array['إدارة وسائل التواصل','صناعة المحتوى','اتصال'],'خطة محتوى أسبوعية وتقارير أداء.',array['cv','national_id'],'active',364, now() - interval '8 days'),
  ('44444444-4444-4444-8444-444444444408','00000000-0000-4000-8000-000000000042','internship','تربص إخراج وثائقي','Stage Réalisation Documentaire','مشاركة في إخراج فيلم وثائقي قصير حول التراث السينمائي بوهران.', '33333333-3333-4333-8333-333333333331','M2','31 - وهران','وهران',false,4,'2026-09-01','2026-12-31',array['الإخراج','التصوير','المونتاج'],'بحث، تصوير، مونتاج وإخراج مشروع وثائقي مصغر.',array['demande_stage','cv','student_card','birth_certificate'],'filled',402, now() - interval '30 days'),
  ('44444444-4444-4444-8444-444444444409','00000000-0000-4000-8000-000000000004','job','منتج بودكاست','Producteur Podcast','إنتاج وإخراج حلقات بودكاست حول الثقافة والشباب لوكالة MediaLab.', '33333333-3333-4333-8333-333333333331','M1','16 - الجزائر','الجزائر العاصمة',false,null,null,null,array['البودكاست','المونتاج','صناعة المحتوى','الكتابة الإبداعية'],'إعداد، تسجيل ومونتاج الحلقات.',array['cv','national_id'],'active',276, now() - interval '4 days'),
  ('44444444-4444-4444-8444-444444444410','00000000-0000-4000-8000-000000000043','internship','تربص استراتيجيات الاتصال الرقمي','Stage Stratégies de Communication Digitale','تحليل الحضور الرقمي للعلامات واقتراح استراتيجيات اتصال محسّنة.', '33333333-3333-4333-8333-333333333334','M2','25 - قسنطينة','قسنطينة',true,3,'2026-09-20','2026-12-20',array['اتصال','تحليل الجمهور','SEO'],'تحليل، تخطيط، تنفيذ وتقييم حملة مصغرة.',array['demande_stage','cv','student_card','residence_certificate'],'closed',350, now() - interval '25 days');

-- متطلبات فرص مختارة
insert into public.opportunity_requirements (opportunity_id, type, label_ar, label_fr, required) values
  ('44444444-4444-4444-8444-444444444401','skill','إتقان أساسيات المونتاج','Maîtrise des bases du montage',true),
  ('44444444-4444-4444-8444-444444444401','skill','معرفة بأدوات Adobe','Connaissance des outils Adobe',false),
  ('44444444-4444-4444-8444-444444444404','skill','خبرة تحريرية سابقة','Expérience rédactionnelle',true),
  ('44444444-4444-4444-8444-444444444404','academic','تحصيل ممتاز في مواد الصحافة','Excellence en modules de journalisme',true);

-- ============================================================
-- الطلبات (20)
-- ============================================================
insert into public.applications (id, opportunity_id, student_id, status, cover_letter, applied_at, reviewed_at) values
  ('66666666-6666-4666-8666-666666666601','44444444-4444-4444-8444-444444444403','00000000-0000-4000-8000-000000000002','accepted','أرغب في تطوير خبرتي في العلاقات العامة والاتصال المؤسسي.', now() - interval '20 days', now() - interval '12 days'),
  ('66666666-6666-4666-8666-666666666602','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000002','rejected','أتوفر على خبرة في التسويق الرقمي وأنظر بجدية لهذا المنصب.', now() - interval '10 days', now() - interval '6 days'),
  ('66666666-6666-4666-8666-666666666603','44444444-4444-4444-8444-444444444407','00000000-0000-4000-8000-000000000002','reviewing','مهتم بإدارة المحتوى اليومي والتفاعل مع الجمهور.', now() - interval '3 days', null),
  ('66666666-6666-4666-8666-666666666604','44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000011','pending','أجيد التصوير والمونتاج وأبحث عن تجربة إنتاج حقيقية.', now() - interval '4 days', null),
  ('66666666-6666-4666-8666-666666666605','44444444-4444-4444-8444-444444444402','00000000-0000-4000-8000-000000000012','accepted','أكتب نصوصاً صحفية منذ سنتين وأرغب في تجربة الصحافة الرقمية.', now() - interval '9 days', now() - interval '5 days'),
  ('66666666-6666-4666-8666-666666666606','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000013','reviewing','خبرة في SEO وإدارة الحملات الإعلانية.', now() - interval '6 days', null),
  ('66666666-6666-4666-8666-666666666607','44444444-4444-4444-8444-444444444404','00000000-0000-4000-8000-000000000014','accepted','صحفية شابة متخصصة في المحتوى الثقافي.', now() - interval '14 days', now() - interval '8 days'),
  ('66666666-6666-4666-8666-666666666608','44444444-4444-4444-8444-444444444406','00000000-0000-4000-8000-000000000015','pending','أتعلم المونتاج وأرغب في تطبيقه ميدانياً.', now() - interval '2 days', null),
  ('66666666-6666-4666-8666-666666666609','44444444-4444-4444-8444-444444444403','00000000-0000-4000-8000-000000000016','accepted','علاقات عامة وتنظيم فعاليات.', now() - interval '15 days', now() - interval '9 days'),
  ('66666666-6666-4666-8666-666666666610','44444444-4444-4444-8444-444444444404','00000000-0000-4000-8000-000000000017','rejected','رصيد تحريري قوي ملائم للمنصة.', now() - interval '12 days', now() - interval '4 days'),
  ('66666666-6666-4666-8666-666666666611','44444444-4444-4444-8444-444444444407','00000000-0000-4000-8000-000000000018','pending','أدير صفحات شبابية بنجاح منذ سنة.', now() - interval '5 days', null),
  ('66666666-6666-4666-8666-666666666612','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000019','accepted','خبرة في تخطيط المحتوى والدعاية.', now() - interval '18 days', now() - interval '10 days'),
  ('66666666-6666-4666-8666-666666666613','44444444-4444-4444-8444-444444444409','00000000-0000-4000-8000-000000000020','reviewing','حياتي كلها بودكاست ومونتاج صوتي.', now() - interval '7 days', null),
  ('66666666-6666-4666-8666-666666666614','44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000012','rejected','رصيد أضعف من التوقعات في الإنتاج.', now() - interval '11 days', now() - interval '3 days'),
  ('66666666-6666-4666-8666-666666666615','44444444-4444-4444-8444-444444444406','00000000-0000-4000-8000-000000000002','accepted','خبرة تحرير فيديو قصير للمحتوى الرقمي.', now() - interval '16 days', now() - interval '7 days'),
  ('66666666-6666-4666-8666-666666666616','44444444-4444-4444-8444-444444444402','00000000-0000-4000-8000-000000000014','pending','صحافة رقمية هي اتجاهي المهني.', now() - interval '1 day', null),
  ('66666666-6666-4666-8666-666666666617','44444444-4444-4444-8444-444444444410','00000000-0000-4000-8000-000000000019','accepted','تحليل الحضور الرقمي للعلامات تشغفني.', now() - interval '21 days', now() - interval '13 days'),
  ('66666666-6666-4666-8666-666666666618','44444444-4444-4444-8444-444444444409','00000000-0000-4000-8000-000000000011','pending','أقدم مقاطع صوتية تجريبية على طلب مسبق.', now() - interval '2 days', null),
  ('66666666-6666-4666-8666-666666666619','44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000016','reviewing','موهبة في الإخراج ومونتاج المحتوى.', now() - interval '8 days', null),
  ('66666666-6666-4666-8666-666666666620','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000020','pending','أتابع أحدث أدوات التسويق الرقمي.', now() - interval '3 days', null);

-- وثائق طلبات مختارة (بدون ملفات حقيقية — روابط تجريبية)
insert into public.application_documents (application_id, doc_type, file_name, file_url, mime_type) values
  ('66666666-6666-4666-8666-666666666601','cv','CV_Ahmed_Benali.pdf','cvs/00000000-0000-4000-8000-000000000002/cv.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666601','demande_stage','Demande_stage.pdf','student-documents/00000000-0000-4000-8000-000000000002/demande.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666601','student_card','Carte_etudiant.jpg','student-documents/00000000-0000-4000-8000-000000000002/carte.jpg','image/jpeg'),
  ('66666666-6666-4666-8666-666666666604','cv','CV_Youcef_Merabet.pdf','cvs/00000000-0000-4000-8000-000000000011/cv.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666605','cv','CV_Amine_Zerrouki.pdf','cvs/00000000-0000-4000-8000-000000000012/cv.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666615','demande_stage','Demande_etape.pdf','student-documents/00000000-0000-4000-8000-000000000002/demande615.pdf','application/pdf');

-- برامج تربص للطلبات المقبولة
insert into public.internship_programs (application_id, title, description, objectives, status) values
  ('66666666-6666-4666-8666-666666666601','برنامج تربص العلاقات العامة','خطة عمل موزعة على 8 أسابيع تغطي تنظيم الفعاليات وكتابة البيانات الصحفية.','اكتساب مهارات الاتصال المؤسسي وتنظيم الفعاليات.','active'),
  ('66666666-6666-4666-8666-666666666605','برنامج الصحافة الرقمية','خطة تحريرية يومية مع ورشات تقييم أسبوعية.','التقارير الإخبارية الرقمية.','active'),
  ('66666666-6666-4666-8666-666666666615','برنامج المونتاج الرقمي','تسلسل تدريبي على المونتاج وإنتاج فيديو قصير.','إتقان سلسلة عمل المونتاج.','active'),
  ('66666666-6666-4666-8666-666666666617','برنامج الاتصال الرقمي','تحليل الحضور الرقمي وبناء استراتيجية ختامية.','بناء استراتيجية اتصال كاملة.','active');

-- ============================================================
-- الورشات (5)
-- ============================================================
insert into public.workshops (id, teacher_id, title_ar, title_fr, description, date, start_time, duration_minutes, price, is_free, capacity, meeting_link, status, created_at) values
  ('55555555-5555-4555-8555-555555555501','00000000-0000-4000-8000-000000000003','ورشة صناعة المحتوى الرقمي','Atelier Création de Contenu Digital','ورشة عملية حول صناعة المحتوى الرقمي: أفكار، كتابة، توزيع.', now()::date + interval '7 days','14:00',180,2000,false,25,'https://meet.example.com/trblink-content','published', now() - interval '6 days'),
  ('55555555-5555-4555-8555-555555555502','00000000-0000-4000-8000-000000000003','تقنيات الحوار الصحفي','Techniques de l''Entretien Journalistique','كيف تجري حواراً صحفياً ناجحاً من التجهيز إلى النشر.', now()::date + interval '12 days','10:00',120,0,true,30,'https://meet.example.com/trblink-interview','published', now() - interval '4 days'),
  ('55555555-5555-4555-8555-555555555503','00000000-0000-4000-8000-000000000031','ماستر كلاس الإخراج السينمائي','Masterclass Réalisation Cinématographique','مبادئ الإخراج واللقطة وبناء المشهد.', now()::date - interval '10 days','09:30',240,3000,false,20,null,'completed', now() - interval '40 days'),
  ('55555555-5555-4555-8555-555555555504','00000000-0000-4000-8000-000000000032','ورشة كتابة التقرير الإخباري','Atelier Écriture du Reportage','من الفكرة إلى النشر: بناء تقرير إخباري متكامل.', now()::date + interval '9 days','15:00',150,0,true,30,'https://meet.example.com/trblink-report','published', now() - interval '5 days'),
  ('55555555-5555-4555-8555-555555555505','00000000-0000-4000-8000-000000000033','أساسيات العلاقات العامة الرقمية','Bases des Relations Publiques Digitales','العلاقات العامة في عصر وسائل التواصل.', now()::date + interval '15 days','11:00',135,1500,false,25,'https://meet.example.com/trblink-pr','published', now() - interval '3 days');

-- تسجيلات ورشة
insert into public.workshop_registrations (workshop_id, student_id, status) values
  ('55555555-5555-4555-8555-555555555501','00000000-0000-4000-8000-000000000002','paid'),
  ('55555555-5555-4555-8555-555555555502','00000000-0000-4000-8000-000000000002','paid'),
  ('55555555-5555-4555-8555-555555555501','00000000-0000-4000-8000-000000000011','paid'),
  ('55555555-5555-4555-8555-555555555502','00000000-0000-4000-8000-000000000012','paid'),
  ('55555555-5555-4555-8555-555555555504','00000000-0000-4000-8000-000000000014','paid'),
  ('55555555-5555-4555-8555-555555555505','00000000-0000-4000-8000-000000000019','paid'),
  ('55555555-5555-4555-8555-555555555504','00000000-0000-4000-8000-000000000016','paid'),
  ('55555555-5555-4555-8555-555555555503','00000000-0000-4000-8000-000000000015','paid'),
  ('55555555-5555-4555-8555-555555555503','00000000-0000-4000-8000-000000000016','paid'),
  ('55555555-5555-4555-8555-555555555505','00000000-0000-4000-8000-000000000002','paid');

-- ============================================================
-- التقييمات (5)
-- ============================================================
insert into public.evaluations (teacher_id, student_id, application_id, attendance, professionalism, technical_skills, communication, teamwork, overall_performance, final_score, comments) values
  ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000016','66666666-6666-4666-8666-666666666609',4,5,4,5,5,5,4.6,'طالب نشيط جداً ومتفانٍ في العمل الجماعي.'),
  ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000012','66666666-6666-4666-8666-666666666605',5,4,5,4,4,5,4.5,'مستوى تحريري ممتاز.'),
  ('00000000-0000-4000-8000-000000000033','00000000-0000-4000-8000-000000000019','66666666-6666-4666-8666-666666666617',4,5,5,4,5,5,4.7,'تحليل رقمي دقيق وتوصيات عملية.'),
  ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000002','66666666-6666-4666-8666-666666666615',5,4,4,5,4,4,4.3,'ملتزم ومستقل في إنجاز المهام.'),
  ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000014','66666666-6666-4666-8666-666666666607',4,4,5,4,4,4,4.2,'كتابة سليمة وأفكار مبتكرة.');

-- ============================================================
-- الإشعارات (10)
-- ============================================================
insert into public.notifications (user_id, type, title, message, link, is_read, created_at) values
  ('00000000-0000-4000-8000-000000000002','application_accepted','قبول الطلب','تهانينا! تم قبول طلب التربص الخاص بك.','/student/applications',false, now() - interval '12 days'),
  ('00000000-0000-4000-8000-000000000002','application_rejected','رفض الطلب','نأسف، تم رفض طلبك. يمكنك استشارة فرص أخرى.','/student/applications',false, now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000002','certificate_available','شهادة متاحة','تم إصدار شهادة إتمام التربص باسمك.','/student/certificates',false, now() - interval '9 days'),
  ('00000000-0000-4000-8000-000000000002','new_workshop','ورشة جديدة','تم نشر ورشة جديدة حول صناعة المحتوى الرقمي.','/workshops',true, now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000011','new_opportunity','فرصة جديدة','تربص في الإنتاج السمعي البصري متاح الآن.','/opportunities',false, now() - interval '10 days'),
  ('00000000-0000-4000-8000-000000000012','new_opportunity','فرصة جديدة','تربص صحافة رقمية بمدينة وهران.','/opportunities',false, now() - interval '7 days'),
  ('00000000-0000-4000-8000-000000000014','workshop_registered','تسجيل في ورشة','تم تسجيلك في ورشة كتابة التقرير الإخباري.','/student/workshops',false, now() - interval '5 days'),
  ('00000000-0000-4000-8000-000000000015','evaluation_added','تقييم جديد','تمت إضافة تقييم جديد إلى ملفك المهني.','/student/profile',false, now() - interval '11 days'),
  ('00000000-0000-4000-8000-000000000019','payment_success','عملية دفع ناجحة','تم الدفع بنجاح للورشة: أساسيات العلاقات العامة الرقمية.','/student/workshops',false, now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000003','teacher_approved','تفعيل حساب','مرحباً بك! تم تفعيل حسابك كأستاذ في منصة TRBlink.','/teacher',false, now() - interval '2 days');

-- ============================================================
-- الشهادات (5)
-- ============================================================
insert into public.certificates (id, certificate_number, student_id, type, title, issuer_name, instructor_name, issue_date, qr_token, created_by) values
  ('88888888-8888-4888-8888-888888888801','TRB-2026-AB12CD34','00000000-0000-4000-8000-000000000002','internship','شهادة إتمام تربص العلاقات العامة والاتصال','MediaLab Algeria','د. سارة قادة','2026-02-15',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000003'),
  ('88888888-8888-4888-8888-888888888802','TRB-2026-EF56GH78','00000000-0000-4000-8000-000000000012','internship','شهادة إتمام تربص الصحافة الرقمية','Studio North','د. نادية زيتوني','2026-02-02',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000032'),
  ('88888888-8888-4888-8888-888888888803','TRB-2026-IJ90KL12','00000000-0000-4000-8000-000000000014','internship','شهادة إتمام تربص الصحافة المكتوبة','Digital Com','د. نادية زيتوني','2026-02-20',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000032'),
  ('88888888-8888-4888-8888-888888888804','TRB-2026-MN34OP56','00000000-0000-4000-8000-000000000019','workshop','شهادة إتمام ورشة أساسيات العلاقات العامة الرقمية','TRBlink','د. سمير براهيمي','2026-03-01',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000033'),
  ('88888888-8888-4888-8888-888888888805','TRB-2026-QR78ST90','00000000-0000-4000-8000-000000000002','workshop','شهادة إتمام ورشة صناعة المحتوى الرقمي','TRBlink','د. سارة قادة','2026-03-10',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000003');

-- ============================================================
-- المدفوعات (10)
-- ============================================================
insert into public.payments (user_id, workshop_id, amount, platform_fee, instructor_amount, status, payment_method, transaction_reference, created_at, paid_at) values
  ('00000000-0000-4000-8000-000000000002','55555555-5555-4555-8555-555555555501',2000,200,1800,'paid','demo','demo-a1',now() - interval '6 days',now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000011','55555555-5555-4555-8555-555555555501',2000,200,1800,'paid','demo','demo-a2',now() - interval '5 days',now() - interval '5 days'),
  ('00000000-0000-4000-8000-000000000015','55555555-5555-4555-8555-555555555503',3000,300,2700,'paid','demo','demo-a3',now() - interval '40 days',now() - interval '40 days'),
  ('00000000-0000-4000-8000-000000000016','55555555-5555-4555-8555-555555555503',3000,300,2700,'paid','demo','demo-a4',now() - interval '39 days',now() - interval '39 days'),
  ('00000000-0000-4000-8000-000000000019','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a5',now() - interval '3 days',now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000002','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a6',now() - interval '3 days',now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000012','55555555-5555-4555-8555-555555555501',2000,200,1800,'pending','demo','demo-a7',now() - interval '1 day',null),
  ('00000000-0000-4000-8000-000000000020','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a8',now() - interval '2 days',now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000000016','55555555-5555-4555-8555-555555555501',2000,200,1800,'pending','demo','demo-a9',now() - interval '1 day',null),
  ('00000000-0000-4000-8000-000000000013','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a10',now() - interval '2 days',now() - interval '2 days');

-- ============================================================
-- مفضلة تجريبية للطالب التجريبي
-- ============================================================
insert into public.saved_opportunities (student_id, opportunity_id) values
  ('00000000-0000-4000-8000-000000000002','44444444-4444-4444-8444-444444444402'),
  ('00000000-0000-4000-8000-000000000002','44444444-4444-4444-8444-444444444409');

-- إزالة الدالة المساعدة
drop function if exists public._seed_auth_user(uuid,text,text,text,jsonb);

commit;


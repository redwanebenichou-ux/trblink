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
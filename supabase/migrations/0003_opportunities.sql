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
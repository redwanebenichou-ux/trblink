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
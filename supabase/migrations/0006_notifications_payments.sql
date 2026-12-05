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
  ('commission_percent', '10'),
  ('contact_map_url', '""'),
  ('contact_address', '""'),
  ('contact_phone', '""'),
  ('contact_email', '""'),
  ('contact_facebook', '""'),
  ('contact_instagram', '""')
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

-- ---------- RPC: إحصائيات الصفحة الرئيسية للعموم ----------
create or replace function public.get_public_stats()
returns jsonb language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'students', (select count(*) from public.students),
    'companies', (select count(*) from public.companies),
    'opportunities', (select count(*) from public.opportunities where status = 'active'),
    'workshops', (select count(*) from public.workshops where status = 'published')
  )
$$;
grant execute on function public.get_public_stats() to anon, authenticated;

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
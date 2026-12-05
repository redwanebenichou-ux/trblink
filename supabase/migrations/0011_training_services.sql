begin;

alter table public.applications
  add column if not exists supervision_track text not null default 'company'
    check (supervision_track in ('company', 'dual')),
  add column if not exists university_mentor_requested boolean not null default false,
  add column if not exists university_mentor_paid boolean not null default false;

update public.applications a
set supervision_track = case when s.academic_level in ('L3', 'M2') then 'dual' else 'company' end
from public.students s
where s.id = a.student_id;

create or replace function public.set_application_supervision_track()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  select case when s.academic_level in ('L3', 'M2') then 'dual' else 'company' end
  into new.supervision_track
  from public.students s
  where s.id = new.student_id;
  if new.supervision_track = 'dual' and new.teacher_id is null then
    select t.id into new.teacher_id
    from public.teachers t
    join public.students s on s.id = new.student_id
    where t.status = 'active'
      and t.university_id = s.university_id
      and (t.specialization_id = s.specialization_id or t.specialization_id is null)
    order by case when t.specialization_id = s.specialization_id then 0 else 1 end, t.created_at
    limit 1;
  end if;
  return new;
end $$;

drop trigger if exists trg_application_supervision_track on public.applications;
create trigger trg_application_supervision_track
before insert on public.applications
for each row execute function public.set_application_supervision_track();

create or replace function public.notify_application_teacher()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare
  v_title text;
  v_teacher_name text;
begin
  if new.teacher_id is null or (new.supervision_track <> 'dual' and not new.university_mentor_paid) then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.teacher_id is not distinct from new.teacher_id then
    return new;
  end if;

  select title_ar into v_title from public.opportunities where id = new.opportunity_id;
  insert into public.notifications (user_id, type, title, message, link)
  values (new.teacher_id, 'internship_supervision_assigned', 'تربص جديد للإشراف',
    'تم تكليفك بمتابعة الجانب النظري للتربص: ' || coalesce(v_title, ''), '/teacher/internships');

  select concat_ws(' ', first_name_ar, last_name_ar) into v_teacher_name
  from public.profiles where id = new.teacher_id;
  insert into public.notifications (user_id, type, title, message, link)
  values (new.student_id, 'university_teacher_assigned', 'تم تعيين المشرف الجامعي',
    'تم تعيين الأستاذ ' || coalesce(v_teacher_name, '') || ' لمتابعة الجانب النظري من تربصك.', '/student/training-services');
  return new;
end $$;

drop trigger if exists trg_notify_application_teacher_insert on public.applications;
create trigger trg_notify_application_teacher_insert
after insert on public.applications
for each row execute function public.notify_application_teacher();
drop trigger if exists trg_notify_application_teacher_update on public.applications;
create trigger trg_notify_application_teacher_update
after update of teacher_id on public.applications
for each row execute function public.notify_application_teacher();

update public.applications a
set teacher_id = (
  select t.id
  from public.teachers t
  join public.students s on s.id = a.student_id
  where t.status = 'active' and t.university_id = s.university_id
    and (t.specialization_id = s.specialization_id or t.specialization_id is null)
  order by case when t.specialization_id = s.specialization_id then 0 else 1 end, t.created_at
  limit 1
)
where a.supervision_track = 'dual' and a.teacher_id is null;

drop policy if exists "teachers_select_assigned" on public.teachers;
create policy "teachers_select_assigned" on public.teachers for select
  to authenticated using (
    id = auth.uid() or public.is_admin()
    or exists (select 1 from public.applications a where a.teacher_id = teachers.id and a.student_id = auth.uid())
    or exists (
      select 1 from public.applications a
      join public.opportunities o on o.id = a.opportunity_id
      where a.teacher_id = teachers.id and o.company_id = auth.uid()
    )
  );
drop policy if exists "profiles_select_assigned_teacher" on public.profiles;
create policy "profiles_select_assigned_teacher" on public.profiles for select
  to authenticated using (
    id = auth.uid() or public.is_admin()
    or exists (select 1 from public.applications a where a.teacher_id = profiles.id and a.student_id = auth.uid())
    or exists (
      select 1 from public.applications a
      join public.opportunities o on o.id = a.opportunity_id
      where a.teacher_id = profiles.id and o.company_id = auth.uid()
    )
  );

revoke insert, update on table public.applications from authenticated;

alter table public.payments
  add column if not exists service_type text not null default 'workshop',
  add column if not exists application_id uuid references public.applications(id) on delete set null,
  add column if not exists report_id uuid;

create table if not exists public.service_prices (
  service_type text primary key check (service_type in ('dual_supervision', 'certificate')),
  amount numeric(10,2) not null check (amount > 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

insert into public.service_prices (service_type, amount) values
  ('dual_supervision', 1500),
  ('certificate', 500)
on conflict (service_type) do nothing;

create table if not exists public.internship_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  title text not null,
  abstract text not null,
  specialization text,
  file_path text not null,
  price numeric(10,2) not null check (price > 0),
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (student_id, application_id)
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'payments_report_id_fkey'
      and conrelid = 'public.payments'::regclass
  ) then
    alter table public.payments
      add constraint payments_report_id_fkey
      foreign key (report_id) references public.internship_reports(id) on delete set null;
  end if;
end $$;

create index if not exists idx_report_status_created on public.internship_reports(status, created_at desc);
create index if not exists idx_payment_service on public.payments(service_type, status, created_at desc);
create unique index if not exists idx_one_active_supervision_payment
  on public.payments(user_id, application_id, service_type)
  where service_type in ('dual_supervision', 'certificate')
    and status in ('pending', 'paid') and application_id is not null;
create unique index if not exists idx_one_active_report_purchase
  on public.payments(user_id, report_id)
  where service_type = 'report_purchase'
    and status in ('pending', 'paid') and report_id is not null;

create table if not exists public.report_payouts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payments(id) on delete cascade,
  report_id uuid not null references public.internship_reports(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.student_payout_accounts (
  student_id uuid primary key references public.students(id) on delete cascade,
  payment_method text not null check (payment_method in ('bank_transfer', 'baridi_mob')),
  account_holder text not null,
  account_details text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.partner_subscriptions (
  id uuid primary key default gen_random_uuid(),
  partner_type text not null check (partner_type in ('university', 'company')),
  partner_id uuid,
  partner_name text not null,
  amount numeric(10,2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  payment_method text not null,
  transaction_reference text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

alter table public.certificates
  add column if not exists application_id uuid references public.applications(id) on delete set null,
  add column if not exists details jsonb not null default '{}'::jsonb;

alter table public.service_prices enable row level security;
drop policy if exists "service_prices_read" on public.service_prices;
create policy "service_prices_read" on public.service_prices for select
  to anon, authenticated using (true);
drop policy if exists "service_prices_admin" on public.service_prices;
create policy "service_prices_admin" on public.service_prices for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.internship_reports enable row level security;
drop policy if exists "internship_reports_read" on public.internship_reports;
create policy "internship_reports_read" on public.internship_reports for select
  to authenticated using (status = 'published' or student_id = auth.uid() or public.is_admin());
drop policy if exists "internship_reports_insert" on public.internship_reports;
create policy "internship_reports_insert" on public.internship_reports for insert
  to authenticated with check (
    student_id = auth.uid()
    and status = 'pending'
    and (storage.foldername(file_path))[1] = auth.uid()::text
    and exists (
      select 1 from public.applications a
      join public.opportunities o on o.id = a.opportunity_id
      where a.id = application_id and a.student_id = auth.uid()
        and a.status = 'accepted' and o.type = 'internship'
    )
  );
drop policy if exists "internship_reports_owner_edit" on public.internship_reports;
create policy "internship_reports_owner_edit" on public.internship_reports for update
  to authenticated using (student_id = auth.uid() and status in ('pending', 'rejected'))
  with check (
    student_id = auth.uid() and status = 'pending'
    and (storage.foldername(file_path))[1] = auth.uid()::text
  );
drop policy if exists "internship_reports_admin" on public.internship_reports;
create policy "internship_reports_admin" on public.internship_reports for update
  to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "internship_reports_admin_delete" on public.internship_reports;
create policy "internship_reports_admin_delete" on public.internship_reports for delete
  to authenticated using (public.is_admin());

alter table public.report_payouts enable row level security;
drop policy if exists "report_payouts_read" on public.report_payouts;
create policy "report_payouts_read" on public.report_payouts for select
  to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "report_payouts_admin_update" on public.report_payouts;
create policy "report_payouts_admin_update" on public.report_payouts for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.student_payout_accounts enable row level security;
drop policy if exists "student_payout_accounts_read" on public.student_payout_accounts;
create policy "student_payout_accounts_read" on public.student_payout_accounts for select
  to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "student_payout_accounts_owner_write" on public.student_payout_accounts;
create policy "student_payout_accounts_owner_write" on public.student_payout_accounts for insert
  to authenticated with check (student_id = auth.uid() and public.is_student());
drop policy if exists "student_payout_accounts_owner_update" on public.student_payout_accounts;
create policy "student_payout_accounts_owner_update" on public.student_payout_accounts for update
  to authenticated using (student_id = auth.uid() and public.is_student())
  with check (student_id = auth.uid() and public.is_student());

alter table public.partner_subscriptions enable row level security;
drop policy if exists "partner_subscriptions_admin" on public.partner_subscriptions;
create policy "partner_subscriptions_admin" on public.partner_subscriptions for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "payments_service_insert" on public.payments;
create policy "payments_service_insert" on public.payments for insert
  to authenticated with check (
    user_id = auth.uid()
    and status = 'pending'
    and service_type in ('dual_supervision', 'certificate', 'report_purchase')
    and (
      (
        service_type = 'dual_supervision'
        and report_id is null
        and exists (
          select 1 from public.applications a
          where a.id = application_id and a.student_id = auth.uid()
            and a.supervision_track = 'company'
            and a.status not in ('rejected', 'cancelled')
        )
        and amount = (select sp.amount from public.service_prices sp where sp.service_type = 'dual_supervision')
        and platform_fee = 0 and instructor_amount = 0
      )
      or (
        service_type = 'certificate'
        and report_id is null
        and exists (
          select 1 from public.applications a
          where a.id = application_id and a.student_id = auth.uid()
            and a.status = 'accepted'
            and exists (select 1 from public.opportunities o where o.id = a.opportunity_id and o.type = 'internship')
            and exists (select 1 from public.internship_reports r where r.application_id = a.id and r.status = 'published')
        )
        and amount = (select sp.amount from public.service_prices sp where sp.service_type = 'certificate')
        and platform_fee = 0 and instructor_amount = 0
      )
      or (
        service_type = 'report_purchase'
        and application_id is null
        and exists (
          select 1 from public.internship_reports r
          where r.id = report_id and r.status = 'published' and r.student_id <> auth.uid()
        )
        and amount = (select r.price from public.internship_reports r where r.id = report_id)
        and platform_fee = round(
          amount * coalesce((select (ps.value #>> '{}')::numeric from public.platform_settings ps where ps.key = 'commission_percent'), 10) / 100,
          2
        )
        and instructor_amount = amount - platform_fee
      )
    )
  );
drop policy if exists "payments_admin_update" on public.payments;
create policy "payments_admin_update" on public.payments for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.create_service_payment(
  p_service_type text,
  p_payment_method text,
  p_transaction_reference text default null,
  p_application_id uuid default null,
  p_report_id uuid default null
)
returns uuid language plpgsql security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_amount numeric(10,2);
  v_fee numeric(10,2) := 0;
  v_owner_amount numeric(10,2) := 0;
  v_payment_id uuid;
begin
  if v_uid is null or not public.is_student()
     or p_payment_method not in ('bank_transfer', 'baridi_mob', 'edahabia')
     or nullif(trim(p_transaction_reference), '') is null then
    raise exception 'INVALID_PAYMENT_REQUEST';
  end if;

  if p_service_type in ('dual_supervision', 'certificate') then
    select amount into v_amount from public.service_prices where service_type = p_service_type;
    if v_amount is null then raise exception 'SERVICE_PRICE_NOT_CONFIGURED'; end if;
  elsif p_service_type = 'report_purchase' then
    select r.price into v_amount
    from public.internship_reports r
    where r.id = p_report_id and r.status = 'published' and r.student_id <> v_uid;
    if v_amount is null then raise exception 'REPORT_NOT_AVAILABLE'; end if;
    v_fee := round(
      v_amount * coalesce((select (value #>> '{}')::numeric from public.platform_settings where key = 'commission_percent'), 10) / 100,
      2
    );
    v_owner_amount := v_amount - v_fee;
  else
    raise exception 'INVALID_SERVICE_TYPE';
  end if;

  if p_service_type = 'dual_supervision' and not exists (
    select 1 from public.applications a
    where a.id = p_application_id and a.student_id = v_uid
      and a.supervision_track = 'company' and a.status not in ('rejected', 'cancelled')
  ) then raise exception 'SUPERVISION_NOT_AVAILABLE'; end if;

  if p_service_type = 'certificate' and not exists (
    select 1 from public.applications a
    where a.id = p_application_id and a.student_id = v_uid and a.status = 'accepted'
      and exists (select 1 from public.opportunities o where o.id = a.opportunity_id and o.type = 'internship')
      and exists (select 1 from public.internship_reports r where r.application_id = a.id and r.status = 'published')
  ) then raise exception 'CERTIFICATE_NOT_AVAILABLE'; end if;

  if p_service_type = 'report_purchase' and exists (
    select 1 from public.payments p where p.user_id = v_uid and p.report_id = p_report_id
      and p.service_type = 'report_purchase' and p.status in ('pending', 'paid')
  ) then raise exception 'REPORT_PAYMENT_ALREADY_EXISTS'; end if;

  if p_service_type = 'dual_supervision' and exists (
    select 1 from public.payments p where p.user_id = v_uid and p.application_id = p_application_id
      and p.service_type = 'dual_supervision' and p.status in ('pending', 'paid')
  ) then raise exception 'SUPERVISION_PAYMENT_ALREADY_EXISTS'; end if;

  if p_service_type = 'certificate' and (
    exists (select 1 from public.certificates c where c.application_id = p_application_id and c.type = 'internship')
    or exists (
      select 1 from public.payments p where p.user_id = v_uid and p.application_id = p_application_id
        and p.service_type = 'certificate' and p.status in ('pending', 'paid')
    )
  ) then raise exception 'CERTIFICATE_PAYMENT_ALREADY_EXISTS'; end if;

  insert into public.payments (
    user_id, application_id, report_id, amount, platform_fee, instructor_amount,
    status, payment_method, transaction_reference, service_type
  ) values (
    v_uid,
    case when p_service_type = 'report_purchase' then null else p_application_id end,
    case when p_service_type = 'report_purchase' then p_report_id else null end,
    v_amount, v_fee, v_owner_amount, 'pending', p_payment_method,
    nullif(trim(p_transaction_reference), ''), p_service_type
  ) returning id into v_payment_id;

  if p_service_type = 'dual_supervision' then
    update public.applications set university_mentor_requested = true where id = p_application_id;
  end if;

  return v_payment_id;
end $$;

create or replace function public.process_service_payment()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare
  v_report_owner uuid;
  v_application public.applications%rowtype;
  v_opportunity public.opportunities%rowtype;
  v_student public.students%rowtype;
  v_company public.companies%rowtype;
  v_teacher_name text;
  v_token text;
begin
  if new.status <> 'paid' or old.status = 'paid' then return new; end if;

  if new.service_type = 'report_purchase' and new.report_id is not null then
    select student_id into v_report_owner from public.internship_reports where id = new.report_id;
    insert into public.report_payouts (payment_id, report_id, student_id, amount)
    values (new.id, new.report_id, v_report_owner, new.instructor_amount)
    on conflict (payment_id) do nothing;
  elsif new.service_type = 'dual_supervision' and new.application_id is not null then
    update public.applications a
    set university_mentor_paid = true,
        teacher_id = coalesce(a.teacher_id, (
          select t.id from public.teachers t
          join public.students s on s.id = a.student_id
          where t.status = 'active' and t.university_id = s.university_id
            and (t.specialization_id = s.specialization_id or t.specialization_id is null)
          order by case when t.specialization_id = s.specialization_id then 0 else 1 end, t.created_at
          limit 1
        ))
    where a.id = new.application_id;
  elsif new.service_type = 'certificate' and new.application_id is not null then
    select * into v_application from public.applications where id = new.application_id;
    select * into v_opportunity from public.opportunities where id = v_application.opportunity_id;
    select * into v_student from public.students where id = v_application.student_id;
    select * into v_company from public.companies where id = v_opportunity.company_id;
    select concat_ws(' ', p.first_name_ar, p.last_name_ar) into v_teacher_name
    from public.teachers t join public.profiles p on p.id = t.id
    where t.id = v_application.teacher_id;
    if not exists (select 1 from public.certificates where application_id = new.application_id and type = 'internship') then
      v_token := encode(gen_random_bytes(12), 'hex');
      insert into public.certificates (
        certificate_number, student_id, type, title, issuer_name, instructor_name,
        issue_date, qr_token, created_by, application_id, details
      ) values (
        'TRB-' || to_char(now(), 'YYYY') || '-' || upper(substr(v_token, 1, 8)),
        v_application.student_id, 'internship',
        coalesce(v_opportunity.title_ar, 'شهادة إتمام تربص'),
        coalesce(v_company.company_name, 'TRBlink'),
        nullif(v_teacher_name, ''), current_date, v_token, new.user_id,
        new.application_id,
        jsonb_build_object(
          'company_name', v_company.company_name,
          'start_date', v_opportunity.start_date,
          'end_date', v_opportunity.end_date,
          'duration_months', v_opportunity.duration_months,
          'location', coalesce(v_opportunity.location, v_opportunity.wilaya),
          'program_content', v_opportunity.program_content,
          'specialization', (select name_ar from public.specializations where id = v_student.specialization_id),
          'university_name', (select name_ar from public.universities where id = v_student.university_id)
        )
      );
      insert into public.notifications (user_id, type, title, message, link)
      values (v_application.student_id, 'certificate_available', 'شهادة تربص متاحة',
        'تم إصدار شهادة إتمام التربص بعد تأكيد الدفع.', '/student/certificates');
    end if;
  elsif new.service_type = 'workshop' and new.workshop_id is not null then
    update public.workshop_registrations
    set status = 'paid'
    where payment_id = new.id;
    insert into public.notifications (user_id, type, title, message, link)
    values (new.user_id, 'payment_success', 'عملية دفع ناجحة',
      'تم تأكيد الدفع للورشة.', '/student/workshops');
  end if;
  return new;
end $$;

drop trigger if exists trg_process_service_payment on public.payments;
create trigger trg_process_service_payment
after update of status on public.payments
for each row execute function public.process_service_payment();

drop function if exists public.issue_certificate(uuid, text, text, text, text);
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
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  if p_type not in ('workshop', 'internship') then raise exception 'INVALID_CERTIFICATE_TYPE'; end if;
  if p_type = 'internship' then raise exception 'INTERNSHIP_CERTIFICATE_REQUIRES_PAID_APPLICATION'; end if;

  insert into public.certificates (
    certificate_number, student_id, type, title, issuer_name, instructor_name, issue_date, qr_token, created_by
  ) values (
    v_num, p_student_id, p_type, p_title, p_issuer_name, p_instructor_name, current_date, v_token, auth.uid()
  ) returning id into v_id;
  insert into public.notifications (user_id, type, title, message, link)
  values (p_student_id, 'certificate_available', 'شهادة متاحة',
          'تم إصدار شهادة جديدة باسمك: ' || p_title, '/student/certificates');
  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'certificate_issued', 'certificates', v_id::text, jsonb_build_object('number', v_num));
  return v_id;
end $$;

grant execute on function public.create_service_payment(text, text, text, uuid, uuid) to authenticated;
grant execute on function public.issue_certificate(uuid, text, text, text, text) to authenticated;

revoke insert, update on table public.workshop_registrations from authenticated;

drop function if exists public.register_workshop_student(uuid);
drop function if exists public.register_workshop_student(uuid, text, text);
create or replace function public.register_workshop_student(
  p_workshop_id uuid,
  p_payment_method text default null,
  p_transaction_reference text default null
)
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
  v_free boolean;
  v_offer_active boolean;
  v_normal_price numeric;
  v_amount numeric;
begin
  if auth.uid() is null or not public.is_student() then raise exception 'STUDENT_ONLY'; end if;
  select * into v_workshop from public.workshops where id = p_workshop_id and status = 'published';
  if v_workshop.id is null then raise exception 'WORKSHOP_NOT_AVAILABLE'; end if;

  if exists (
    select 1 from public.workshop_registrations
    where workshop_id = p_workshop_id and student_id = auth.uid() and status = 'paid'
  ) then raise exception 'ALREADY_REGISTERED'; end if;
  if exists (
    select 1 from public.workshop_registrations r
    join public.payments p on p.id = r.payment_id
    where r.workshop_id = p_workshop_id and r.student_id = auth.uid()
      and r.status = 'pending' and p.status = 'pending'
  ) then raise exception 'PAYMENT_ALREADY_PENDING'; end if;

  select count(*) into v_count from public.workshop_registrations
  where workshop_id = p_workshop_id and status <> 'cancelled';
  if v_count >= v_workshop.capacity then raise exception 'WORKSHOP_FULL'; end if;

  select coalesce((value::text)::numeric, 10) into v_commission
  from public.platform_settings where key = 'commission_percent';

  v_normal_price := coalesce(v_workshop.normal_price, v_workshop.price);
  v_free := v_workshop.free_until is not null and v_workshop.free_until > now();
  v_offer_active := not v_free and v_workshop.offer_ends_at is not null
    and v_workshop.offer_ends_at > now() and v_normal_price > v_workshop.price;
  v_amount := case when v_free then 0 when v_offer_active then v_workshop.price else v_normal_price end;

  if not v_free and (
    p_payment_method not in ('bank_transfer', 'baridi_mob', 'edahabia')
    or nullif(trim(p_transaction_reference), '') is null
  ) then raise exception 'PAYMENT_REFERENCE_REQUIRED'; end if;

  insert into public.workshop_registrations (workshop_id, student_id, status)
  values (p_workshop_id, auth.uid(), case when v_free then 'paid' else 'pending' end)
  on conflict (workshop_id, student_id) do update
    set status = case when v_free then 'paid' else 'pending' end
  returning id into v_reg_id;

  if v_free then
    v_student_status := 'registered';
  else
    v_platform_fee := round(v_amount * v_commission / 100, 2);
    v_instructor_amount := v_amount - v_platform_fee;
    insert into public.payments (
      user_id, workshop_id, amount, platform_fee, instructor_amount, status,
      payment_method, transaction_reference, service_type
    ) values (
      auth.uid(), p_workshop_id, v_amount, v_platform_fee, v_instructor_amount, 'pending',
      p_payment_method, trim(p_transaction_reference), 'workshop'
    ) returning id into v_payment_id;

    update public.workshop_registrations set payment_id = v_payment_id where id = v_reg_id;
    v_student_status := 'pending';
    insert into public.notifications (user_id, type, title, message, link)
    values (auth.uid(), 'payment_pending', 'الدفع قيد التحقق',
      'سيرسل التسجيل بعد تأكيد الإدارة لمرجع الدفع.', '/student/workshops');
  end if;

  insert into public.notifications (user_id, type, title, message, link)
  values (auth.uid(), 'workshop_registered', 'تسجيل في ورشة',
    case when v_free then 'تم تسجيلك بنجاح في الورشة: ' else 'تم استلام طلب التسجيل في الورشة: ' end || v_workshop.title_ar,
    '/student/workshops');

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'status', v_student_status,
    'payment_id', v_payment_id,
    'amount', coalesce(v_amount, 0),
    'platform_fee', coalesce(v_platform_fee, 0),
    'instructor_amount', coalesce(v_instructor_amount, 0)
  );
end $$;
grant execute on function public.register_workshop_student(uuid, text, text) to authenticated;

create or replace function public.set_application_status(
  p_application_id uuid,
  p_status text
)
returns void language plpgsql security definer
set search_path = public
as $$
declare
  v_student_id uuid;
  v_company_id uuid;
begin
  if p_status not in ('pending', 'reviewing', 'accepted', 'rejected', 'cancelled') then
    raise exception 'INVALID_APPLICATION_STATUS';
  end if;

  select a.student_id, o.company_id into v_student_id, v_company_id
  from public.applications a
  join public.opportunities o on o.id = a.opportunity_id
  where a.id = p_application_id;

  if v_student_id is null then raise exception 'APPLICATION_NOT_FOUND'; end if;
  if auth.uid() <> v_company_id and not public.is_admin() then raise exception 'APPLICATION_ACCESS_DENIED'; end if;

  update public.applications
  set status = p_status,
      reviewed_at = case when p_status in ('accepted', 'rejected') then now() else reviewed_at end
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

grant execute on function public.set_application_status(uuid, text) to authenticated;

create or replace function public.admin_assign_application_teacher(
  p_application_id uuid,
  p_teacher_id uuid
)
returns void language plpgsql security definer
set search_path = public
as $$
declare
  v_university_id uuid;
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;

  select s.university_id into v_university_id
  from public.applications a
  join public.students s on s.id = a.student_id
  where a.id = p_application_id
    and (a.supervision_track = 'dual' or a.university_mentor_paid);
  if not found then raise exception 'DUAL_SUPERVISION_NOT_ACTIVE'; end if;

  if not exists (
    select 1 from public.teachers t
    where t.id = p_teacher_id and t.status = 'active' and t.university_id = v_university_id
  ) then raise exception 'TEACHER_NOT_ELIGIBLE'; end if;

  update public.applications set teacher_id = p_teacher_id where id = p_application_id;
end $$;
grant execute on function public.admin_assign_application_teacher(uuid, uuid) to authenticated;

create or replace function public.get_admin_revenue()
returns jsonb language plpgsql stable security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;

  select jsonb_build_object(
    'subscriptions', coalesce((select sum(amount) from public.partner_subscriptions where status = 'paid'), 0),
    'university_subscriptions', coalesce((select sum(amount) from public.partner_subscriptions where status = 'paid' and partner_type = 'university'), 0),
    'company_subscriptions', coalesce((select sum(amount) from public.partner_subscriptions where status = 'paid' and partner_type = 'company'), 0),
    'supervision', coalesce(sum(platform_fee) filter (where service_type = 'dual_supervision' and status = 'paid'), 0)
      + coalesce(sum(amount) filter (where service_type = 'dual_supervision' and status = 'paid'), 0),
    'certificates', coalesce(sum(amount) filter (where service_type = 'certificate' and status = 'paid'), 0),
    'reports', coalesce(sum(platform_fee) filter (where service_type = 'report_purchase' and status = 'paid'), 0),
    'workshops', coalesce(sum(platform_fee) filter (where service_type = 'workshop' and status = 'paid'), 0),
    'pending', coalesce(sum(amount) filter (where status = 'pending'), 0)
  ) into v_result
  from public.payments;

  return v_result || jsonb_build_object(
    'platform_total',
      (v_result->>'subscriptions')::numeric
      + (v_result->>'supervision')::numeric
      + (v_result->>'certificates')::numeric
      + (v_result->>'reports')::numeric
      + (v_result->>'workshops')::numeric
  );
end $$;

grant execute on function public.get_admin_revenue() to authenticated;

insert into storage.buckets (id, name, public) values ('internship-reports', 'internship-reports', false)
on conflict (id) do nothing;

drop policy if exists "internship_report_upload" on storage.objects;
create policy "internship_report_upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'internship-reports'
  and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "internship_report_read" on storage.objects;
create policy "internship_report_read" on storage.objects for select to authenticated
using (
  bucket_id = 'internship-reports'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
    or exists (
      select 1 from public.internship_reports r
      join public.payments p on p.report_id = r.id
      where r.file_path = storage.objects.name and r.status = 'published'
        and p.user_id = auth.uid() and p.service_type = 'report_purchase' and p.status = 'paid'
    )
  )
);
drop policy if exists "internship_report_owner_delete" on storage.objects;
create policy "internship_report_owner_delete" on storage.objects for delete to authenticated
using (bucket_id = 'internship-reports' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

commit;

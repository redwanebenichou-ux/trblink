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
  normal_price numeric(10,2),
  offer_ends_at timestamptz,
  free_until timestamptz,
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
  v_free boolean;
  v_offer_active boolean;
  v_normal_price numeric;
  v_amount numeric;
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

  -- التسعير: مجانية لفترة محدودة، ثم عرض خاص (تخفيض)، وإلا السعر العادي
  v_normal_price := coalesce(v_workshop.normal_price, v_workshop.price);
  v_free := v_workshop.free_until is not null and v_workshop.free_until > now();
  v_offer_active := not v_free and v_workshop.offer_ends_at is not null
                    and v_workshop.offer_ends_at > now() and v_normal_price > v_workshop.price;
  v_amount := case when v_free then 0 when v_offer_active then v_workshop.price else v_normal_price end;

  insert into public.workshop_registrations (workshop_id, student_id, status)
  values (p_workshop_id, auth.uid(), 'pending')
  on conflict (workshop_id, student_id) do update set status = 'pending'
  returning id into v_reg_id;

  if v_free then
    update public.workshop_registrations set status = 'paid' where id = v_reg_id;
    v_student_status := 'registered';
  else
    v_platform_fee := round(v_amount * v_commission / 100, 2);
    v_instructor_amount := v_amount - v_platform_fee;
    insert into public.payments (user_id, workshop_id, amount, platform_fee, instructor_amount, status, payment_method, transaction_reference, paid_at)
    values (auth.uid(), p_workshop_id, v_amount, v_platform_fee, v_instructor_amount, 'paid', 'demo', 'demo-' || gen_random_uuid(), now())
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
    'amount', coalesce(v_amount, 0),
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
  -- الختمة النهائية على سلم 20 (متوسط 6 معايير × 4)
  v_final := round((p_attendance + p_professionalism + p_technical_skills + p_communication + p_teamwork + p_overall_performance)::numeric / 6 * 4, 1);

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
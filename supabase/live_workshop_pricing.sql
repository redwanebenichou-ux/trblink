-- ============================================================
-- TRBlink — تحديث مباشر: تسعير الورشات الجديد
-- (يُشغّل في SQL Editor)
-- 1) أعمدة التسعير الجديدة
-- 2) تحويل الورش التجريبية المجانية إلى مدفوعة
-- 3) RPC التسجيل بدعم: مجانية مؤقتة / عرض خاص / مدفوعة
-- ============================================================

-- 1) أعمدة التسعير الجديدة
alter table public.workshops
  add column if not exists normal_price numeric(10,2),
  add column if not exists offer_ends_at timestamptz,
  add column if not exists free_until timestamptz;

-- 2) السعر العادي = السعر الحالي للورش القائمة
update public.workshops set normal_price = price where normal_price is null;

-- 3) الورش في البيانات التجريبية التي كانت مجانية تصبح مدفوعة
update public.workshops set price = 800, normal_price = 800, is_free = false
where id = '55555555-5555-4555-8555-555555555502' and is_free;
update public.workshops set price = 1200, normal_price = 1200, is_free = false
where id = '55555555-5555-4555-8555-555555555504' and is_free;

-- 4) منطق التسجيل: مجانية مؤقتة (free_until) ثم عرض خاص (تخفيض) ثم السعر العادي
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

  select count(*) into v_count from public.workshop_registrations
  where workshop_id = p_workshop_id and status <> 'cancelled';
  if v_count >= v_workshop.capacity then
    raise exception 'Workshop is full';
  end if;

  select coalesce((value::text)::numeric, 10) into v_commission
  from public.platform_settings where key = 'commission_percent';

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

grant execute on function public.register_workshop_student(uuid) to authenticated;
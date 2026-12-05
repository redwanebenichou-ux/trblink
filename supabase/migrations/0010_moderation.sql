-- ============================================================
-- TRBlink — 0010_moderation.sql
-- نظام الموافقة من الإدارة قبل النشر:
-- 1) حالات جديدة: pending / rejected للورش والفرص
-- 2) الحظر على النشر المباشر (published/active) لغير الإدارة
-- 3) دوال الموافقة/الرفض من الإدارة مع إشعار للطرف المعني
-- ============================================================

begin;

-- ---------- 1) توسيع حالات الورش ----------
alter table public.workshops drop constraint if exists workshops_status_check;
alter table public.workshops add constraint workshops_status_check
  check (status in ('draft','pending','published','rejected','completed','cancelled'));

-- ---------- 2) توسيع حالات الفرص ----------
alter table public.opportunities drop constraint if exists opportunities_status_check;
alter table public.opportunities add constraint opportunities_status_check
  check (status in ('draft','pending','active','rejected','closed','filled'));

-- ---------- 3) منع النشر المباشر لغير الإدارة ----------
create or replace function public.prevent_publish_without_admin()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_table_name = 'workshops'
       and new.status = 'published'
       and (tg_op = 'INSERT' or old.status <> 'published') then
      raise exception 'Workshop publication requires admin approval';
    end if;
    if tg_table_name = 'opportunities'
       and new.status = 'active'
       and (tg_op = 'INSERT' or old.status <> 'active') then
      raise exception 'Opportunity activation requires admin approval';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_workshops_publish_admin on public.workshops;
create trigger trg_workshops_publish_admin before insert or update on public.workshops
  for each row execute function public.prevent_publish_without_admin();

drop trigger if exists trg_opportunities_publish_admin on public.opportunities;
create trigger trg_opportunities_publish_admin before insert or update on public.opportunities
  for each row execute function public.prevent_publish_without_admin();

-- ---------- 4) RPC: موافقة/رفض الورشة (من الإدارة) ----------
create or replace function public.admin_moderate_workshop(p_workshop_id uuid, p_approve boolean)
returns void language plpgsql security definer
set search_path = public
as $$
declare
  v_w public.workshops%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;
  select * into v_w from public.workshops where id = p_workshop_id;
  if v_w.id is null then
    raise exception 'Workshop not found';
  end if;

  update public.workshops set status = case when p_approve then 'published' else 'rejected' end
  where id = p_workshop_id;

  insert into public.notifications (user_id, type, title, message, link)
  values (
    v_w.teacher_id,
    case when p_approve then 'workshop_approved' else 'workshop_rejected' end,
    case when p_approve then 'تمت الموافقة على الورشة' else 'تم رفض الورشة' end,
    case when p_approve
      then 'تم نشر ورشتك: ' || v_w.title_ar
      else 'تم رفض ورشتك: ' || v_w.title_ar || '. عدّلها وأعد إرسالها للمراجعة.' end,
    '/teacher/workshops'
  );

  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(),
          case when p_approve then 'workshop_approved' else 'workshop_rejected' end,
          'workshops', p_workshop_id::text, '{}'::jsonb);
end $$;

-- ---------- 5) RPC: موافقة/رفض الفرصة (من الإدارة) ----------
create or replace function public.admin_moderate_opportunity(p_opportunity_id uuid, p_approve boolean)
returns void language plpgsql security definer
set search_path = public
as $$
declare
  v_o public.opportunities%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;
  select * into v_o from public.opportunities where id = p_opportunity_id;
  if v_o.id is null then
    raise exception 'Opportunity not found';
  end if;

  update public.opportunities
  set status = case when p_approve then 'active' else 'rejected' end,
      published_at = case when p_approve then coalesce(published_at, now()) else published_at end
  where id = p_opportunity_id;

  insert into public.notifications (user_id, type, title, message, link)
  values (
    v_o.company_id,
    case when p_approve then 'opportunity_approved' else 'opportunity_rejected' end,
    case when p_approve then 'تمت الموافقة على الفرصة' else 'تم رفض الفرصة' end,
    case when p_approve
      then 'تم نشر فرصتك: ' || v_o.title_ar
      else 'تم رفض فرصتك: ' || v_o.title_ar || '. عدّلها وأعد إرسالها للمراجعة.' end,
    '/company/opportunities'
  );

  insert into public.audit_logs (user_id, action, entity_type, entity_id, details)
  values (auth.uid(),
          case when p_approve then 'opportunity_approved' else 'opportunity_rejected' end,
          'opportunities', p_opportunity_id::text, '{}'::jsonb);
end $$;

grant execute on function public.admin_moderate_workshop(uuid, boolean) to authenticated;
grant execute on function public.admin_moderate_opportunity(uuid, boolean) to authenticated;

commit;
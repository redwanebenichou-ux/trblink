-- ============================================================
-- TRBlink — تحديث مباشر (يُشغّل في SQL Editor)
-- 1) دالة الإحصائيات الحقيقية للصفحة الرئيسية
-- 2) مفاتيح معلومات الاتصال (تدار من حساب الإدارة)
-- ============================================================

-- 1) إحصائيات حقيقية للصفحة الرئيسية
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

-- 2) مفاتيح معلومات الاتصال (قيم فارغة افتراضياً، تُملأ من حساب الإدارة)
insert into public.platform_settings (key, value) values
  ('contact_map_url', '""'),
  ('contact_address', '""'),
  ('contact_phone', '""'),
  ('contact_email', '""'),
  ('contact_facebook', '""'),
  ('contact_instagram', '""')
on conflict (key) do nothing;
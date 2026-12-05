-- ============================================================
-- TRBlink — إصلاح مفاتيح إعدادات الاتصال المخزنة مسبقاً
-- المشكلة: كانت القيم تُحفظ مسبوقة بـ JSON.stringify في عمود jsonb
-- فتخزّن النص مع علامتي اقتباس إضافيتين (\\"\\").
-- هذا التحديث يُزيل طبقة الاقتباس الزائدة دفعة واحدة.
-- ============================================================

update public.platform_settings
set value = to_jsonb(trim(both '"' from value #>> '{}'))
where jsonb_typeof(value) = 'string'
  and value #>> '{}' <> '';

-- تحقق (يجب أن تصبح القيم نصاً نظيفاً بدون اقتباسات)
select key, value from public.platform_settings order by key;
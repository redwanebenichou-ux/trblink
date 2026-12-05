-- ============================================================
-- TRBlink — إصلاح درجة التقييم النهائية إلى سلم /20
-- (تُشغَّل مرة واحدة في SQL Editor للبيانات الحالية)
-- ============================================================

-- الدرجات المخزنة حالياً كانت على /5، تُحوَّل إلى /20 (×4)
update public.evaluations
set final_score = round(final_score * 4, 1)
where final_score is not null and final_score <= 5;

-- تحقق
select id, overall_performance, final_score from public.evaluations order by created_at desc limit 20;
-- ============================================================
-- TRBlink — تفعيل الأستاذة التجريبية + ربط بياناتها (نسخة دفاعية)
-- تعمل حتى لو ناقص أعمدة في بعض الجداول. شغّلها مرة واحدة.
-- ============================================================

do $$
begin
  -- 1) تفعيل حساب "سارة قادة" في جدول الأساتذة
  update public.teachers set status = 'active'
  where id = '00000000-0000-4000-8000-000000000003';

  -- 2) تفعيل الحساب في جدول الملفات إن وُجد عمود الحالة
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'status') then
    update public.profiles set status = 'active'
    where id = '00000000-0000-4000-8000-000000000003' and role = 'teacher';
  end if;

  -- 3) ربط الطلبات المقبولة بالأساتذة إن وُجد عمود المشرف
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'applications' and column_name = 'teacher_id') then
    update public.applications set teacher_id = '00000000-0000-4000-8000-000000000003'
    where id = '66666666-6666-4666-8666-666666666601';
    update public.applications set teacher_id = '00000000-0000-4000-8000-000000000032'
    where id = '66666666-6666-4666-8666-666666666605';
    update public.applications set teacher_id = '00000000-0000-4000-8000-000000000031'
    where id in ('66666666-6666-4666-8666-666666666609','66666666-6666-4666-8666-666666666615');
    update public.applications set teacher_id = '00000000-0000-4000-8000-000000000033'
    where id = '66666666-6666-4666-8666-666666666617';
  end if;

  -- 4) تقييم واحد للأستاذة التجريبية (مرة واحدة فقط، إن وُجدت الجداول)
  if exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'evaluations')
     and not exists (
       select 1 from public.evaluations e
       where e.teacher_id = '00000000-0000-4000-8000-000000000003'
         and e.application_id = '66666666-6666-4666-8666-666666666601'
     ) then
    insert into public.evaluations (teacher_id, student_id, application_id, attendance, professionalism, technical_skills, communication, teamwork, overall_performance, final_score, comments)
    select '00000000-0000-4000-8000-000000000003',
           '00000000-0000-4000-8000-000000000002',
           '66666666-6666-4666-8666-666666666601',
           4, 4, 5, 4, 4, 4, 4.2,
           'ملتزمة ومنظمة، نتائج ملموسة خلال التربص.'
    where exists (select 1 from public.applications a
                  where a.id = '66666666-6666-4666-8666-666666666601');
  end if;
end $$;
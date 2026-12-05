-- ============================================================
-- TRBlink — 0009_seed.sql
-- بيانات تجريبية + حسابات جاهزة للدخول
-- Run AFTER migrations 0000-0008, in the Supabase SQL Editor.
-- الحسابات التجريبية (تعمل فعلياً عبر Supabase Auth):
--   admin@trblink.dz / Admin123!      (admin)
--   student@trblink.dz / Student123!  (student)
--   teacher@trblink.dz / Teacher123!  (teacher — pending للموافقة من الأدمن)
--   company@trblink.dz / Company123!  (company — MediaLab Algeria)
-- ============================================================

begin;

-- دالة مساعدة لإنشاء مستخدم auth بشكل موحد
create or replace function public._seed_auth_user(
  p_id uuid, p_email text, p_password text, p_role text, p_meta jsonb
) returns void language plpgsql as $$
declare
  v_email text := lower(p_email);
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token, is_sso_user, is_anonymous
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}',
    p_meta || jsonb_build_object('role', p_role),
    now(), now(), '', '', '', '', false, false
  ) on conflict (id) do nothing;

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    p_id::text, p_id, jsonb_build_object('sub', p_id::text, 'email', v_email),
    'email', now(), now(), now()
  ) on conflict (provider_id, provider) do nothing;

  -- إنشاء الملف الشخصي مباشرة (لا يعتمد على trigger أبداً، حتى عند إعادة التشغيل)
  insert into public.profiles (id, role, email, first_name_ar, last_name_ar, first_name_lat, last_name_lat, phone, status, created_at, updated_at)
  values (
    p_id, p_role, v_email,
    p_meta->>'first_name_ar', p_meta->>'last_name_ar',
    p_meta->>'first_name_lat', p_meta->>'last_name_lat',
    p_meta->>'phone',
    case when p_role = 'teacher' then 'pending' else 'active' end,
    now(), now()
  )
  on conflict (id) do update
    set role = excluded.role,
        email = excluded.email,
        first_name_ar = coalesce(excluded.first_name_ar, profiles.first_name_ar),
        last_name_ar = coalesce(excluded.last_name_ar, profiles.last_name_ar),
        first_name_lat = coalesce(excluded.first_name_lat, profiles.first_name_lat),
        last_name_lat = coalesce(excluded.last_name_lat, profiles.last_name_lat),
        phone = excluded.phone,
        status = excluded.status;
end $$;

-- ============================================================
-- الجامعة / الكلية / التخصصات / المستويات (محددة الثوابت)
-- ============================================================
insert into public.universities (id, name_ar, name_fr, name_lat, code, wilaya, website, description, status) values
  ('11111111-1111-4111-8111-111111111111', 'جامعة الجزائر 2', 'Université d''Alger 2', 'University of Algiers 2', 'UZ2', '16 - الجزائر', 'https://www.univ-alger2.dz', 'جامعة عمومية بقلب الجزائر العاصمة، تضم كليات متعددة في العلوم الإنسانية والإعلام.', 'active')
on conflict (id) do nothing;

insert into public.faculties (id, university_id, name_ar, name_fr, name_lat, status) values
  ('22222222-2222-4222-8222-222222222221', '11111111-1111-4111-8111-111111111111', 'كلية علوم الإعلام والاتصال', 'Faculté des Sciences de l''Information et de la Communication', 'FSIC', 'active'),
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'كلية العلوم الإنسانية والاجتماعية', 'Faculté des Sciences Humaines et Sociales', 'FSH', 'active')
on conflict (id) do nothing;

insert into public.specializations (id, faculty_id, name_ar, name_fr, name_lat, status) values
  ('33333333-3333-4333-8333-333333333331', '22222222-2222-4222-8222-222222222221', 'سمعي بصري', 'Audiovisuel', 'Audiovisual', 'active'),
  ('33333333-3333-4333-8333-333333333332', '22222222-2222-4222-8222-222222222221', 'صحافة مكتوبة وإلكترونية', 'Journalisme écrit et électronique', 'Journalism', 'active'),
  ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222221', 'علاقات عامة', 'Relations publiques', 'Public Relations', 'active'),
  ('33333333-3333-4333-8333-333333333334', '22222222-2222-4222-8222-222222222221', 'اتصال', 'Communication', 'Communication', 'active'),
  ('33333333-3333-4333-8333-333333333335', '22222222-2222-4222-8222-222222222221', 'اتصال وعلاقات عامة', 'Communication et Relations publiques', 'Communication & PR', 'active'),
  ('33333333-3333-4333-8333-333333333336', '22222222-2222-4222-8222-222222222221', 'صحافة', 'Journalisme', 'Journalism', 'active'),
  ('33333333-3333-4333-8333-333333333337', '22222222-2222-4222-8222-222222222221', 'تخصصات أخرى', 'Autres spécialités', 'Other', 'active')
on conflict (id) do nothing;

-- ============================================================
-- الحسابات التجريبية الأربعة
-- ============================================================
select public._seed_auth_user('00000000-0000-4000-8000-000000000001',
  'admin@trblink.dz', 'Admin123!', 'admin',
  jsonb_build_object('first_name_ar','إدارة','last_name_ar','المنصة'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000002',
  'student@trblink.dz', 'Student123!', 'student',
  jsonb_build_object('first_name_ar','أحمد','last_name_ar','بن علي','first_name_lat','Ahmed','last_name_lat','Ben Ali','phone','0551 23 45 67'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000003',
  'teacher@trblink.dz', 'Teacher123!', 'teacher',
  jsonb_build_object('first_name_ar','سارة','last_name_ar','قادة','first_name_lat','Sara','last_name_lat','Kadda','phone','0567 89 01 23'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000004',
  'company@trblink.dz', 'Company123!', 'company',
  jsonb_build_object('first_name_lat','MediaLab','last_name_lat','Algeria'));

-- طلبة إضافيون (10)
select public._seed_auth_user('00000000-0000-4000-8000-000000000011','student1@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','يوسف','last_name_ar','مرابط','first_name_lat','Youcef','last_name_lat','Merabet','phone','0550 11 11 11'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000012','student2@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','أمينة','last_name_ar','زروقي','first_name_lat','Amine','last_name_lat','Zerrouki','phone','0550 22 22 22'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000013','student3@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','محمد','last_name_ar','بوعزة','first_name_lat','Mohamed','last_name_lat','Bouazza','phone','0550 33 33 33'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000014','student4@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','ليلى','last_name_ar','حمداني','first_name_lat','Lila','last_name_lat','Hamdani','phone','0550 44 44 44'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000015','student5@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','كريم','last_name_ar','سعدي','first_name_lat','Karim','last_name_lat','Saadi','phone','0550 55 55 55'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000016','student6@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','هالة','last_name_ar','بن ناصر','first_name_lat','Hala','last_name_lat','Ben Nacer','phone','0550 66 66 66'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000017','student7@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','أنيس','last_name_ar','عمراني','first_name_lat','Anis','last_name_lat','Amrani','phone','0550 77 77 77'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000018','student8@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','رانية','last_name_ar','شريفي','first_name_lat','Rania','last_name_lat','Cherifi','phone','0550 88 88 88'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000019','student9@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','بلال','last_name_ar','مزياني','first_name_lat','Bilal','last_name_lat','Meziani','phone','0550 99 99 99'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000020','student10@trblink.dz','Demo123!','student',
  jsonb_build_object('first_name_ar','نسرين','last_name_ar','بوقرة','first_name_lat','Nesrine','last_name_lat','Bouguerra','phone','0551 00 00 00'));

-- أساتذة إضافيون (3 + التجريبي = 4)
select public._seed_auth_user('00000000-0000-4000-8000-000000000031','teacher1@trblink.dz','Demo123!','teacher',
  jsonb_build_object('first_name_ar','فريد','last_name_ar','بلقاسم','first_name_lat','Farid','last_name_lat','Belkacem','phone','0560 11 22 33'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000032','teacher2@trblink.dz','Demo123!','teacher',
  jsonb_build_object('first_name_ar','نادية','last_name_ar','زيتوني','first_name_lat','Nadia','last_name_lat','Zitouni','phone','0560 44 55 66'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000033','teacher3@trblink.dz','Demo123!','teacher',
  jsonb_build_object('first_name_ar','سمير','last_name_ar','براهيمي','first_name_lat','Samir','last_name_lat','Brahimi','phone','0560 77 88 99'));

-- شركات إضافية (4 + التجريبية = 5)
select public._seed_auth_user('00000000-0000-4000-8000-000000000041','contact@creativedz.dz','Demo123!','company', jsonb_build_object('first_name_lat','Creative','last_name_lat','DZ'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000042','hello@studionorth.dz','Demo123!','company', jsonb_build_object('first_name_lat','Studio','last_name_lat','North'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000043','info@digitalcom.dz','Demo123!','company', jsonb_build_object('first_name_lat','Digital','last_name_lat','Com'));
select public._seed_auth_user('00000000-0000-4000-8000-000000000044','jobs@dzmediahub.dz','Demo123!','company', jsonb_build_object('first_name_lat','DZ','last_name_lat','Media Hub'));

-- ============================================================
-- ملفات الطلبة
-- ============================================================
insert into public.students (id, university_id, faculty_id, specialization_id, academic_level, registration_number, gpa, skills, bio) values
  ('00000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333334','M2','2023/0045',14.25,array['اتصال','الكتابة الصحفية','التصوير','إدارة وسائل التواصل','التسويق الرقمي'],'طالب ماستر في الاتصال، مهتم بالإعلام الرقمي وصناعة المحتوى.'),
  ('00000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333331','L3','2022/0011',13.6,array['التصوير','المونتاج','الإخراج'],'مهتم بالإنتاج السمعي البصري.'),
  ('00000000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333332','M1','2023/0112',15.1,array['الكتابة الصحفية','التحرير','التغطية الإخبارية'],''),
  ('00000000-0000-4000-8000-000000000013','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333335','M2','2023/0133',13.2,array['العلاقات العامة','التسويق الرقمي','SEO'],''),
  ('00000000-0000-4000-8000-000000000014','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333334','L3','2022/0144',14.0,array['اتصال','صناعة المحتوى','البودكاست'],''),
  ('00000000-0000-4000-8000-000000000015','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333331','M1','2023/0155',12.8,array['التصوير','تحرير الفيديو'],''),
  ('00000000-0000-4000-8000-000000000016','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333333','L3','2022/0166',13.9,array['العلاقات العامة','التواصل','التنظيم'],''),
  ('00000000-0000-4000-8000-000000000017','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333336','M2','2023/0177',14.8,array['الكتابة الصحفية','التحرير','تحليل الجمهور'],''),
  ('00000000-0000-4000-8000-000000000018','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333334','M1','2023/0188',13.5,array['اتصال','كتابة إبداعية','البودكاست'],''),
  ('00000000-0000-4000-8000-000000000019','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333335','L3','2022/0199',12.5,array['التسويق الرقمي','إدارة وسائل التواصل','SEO'],''),
  ('00000000-0000-4000-8000-000000000020','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222221','33333333-3333-4333-8333-333333333331','M2','2023/0200',14.2,array['المونتاج','التصوير','الإخراج','البث المباشر'],'');

-- ============================================================
-- ملفات الأساتذة
-- ============================================================
-- ملاحظة: الأستاذ التجريبي (سارة قادة) يبقى pending ليتم اعتماده من الأدمن أثناء العرض.
update public.profiles set first_name_ar='سارة', last_name_ar='قادة', first_name_lat='Sara', last_name_lat='Kadda', phone='0567 89 01 23' where id='00000000-0000-4000-8000-000000000003';

insert into public.teachers (id, university_id, specialization_id, professional_card_number, status) values
  ('00000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333334','ENS-2018-1142','pending'),
  ('00000000-0000-4000-8000-000000000031','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333331','ENS-2015-0891','active'),
  ('00000000-0000-4000-8000-000000000032','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333332','ENS-2017-1012','active'),
  ('00000000-0000-4000-8000-000000000033','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333335','ENS-2019-1250','active');

-- ============================================================
-- ملفات الشركات
-- ============================================================
insert into public.companies (id, company_name, logo_url, domain, wilaya, address, website, description, status) values
  ('00000000-0000-4000-8000-000000000004','MediaLab Algeria',null,'الإعلام والتواصل','16 - الجزائر','حي الأعمال، باب الزوار','https://www.medialab-dz.com','وكالة إعلام رقمي تنتج محتوى سمعي بصري وترافق الطلبة في تربصاتهم الأولى.', 'active'),
  ('00000000-0000-4000-8000-000000000041','Creative DZ',null,'التسويق الرقمي','16 - الجزائر','بئر مراد رايس','https://www.creativedz.dz','وكالة تسويق رقمي وعلامات تجارية تبحث عن مواهب شابة.', 'active'),
  ('00000000-0000-4000-8000-000000000042','Studio North',null,'الإنتاج السمعي البصري','31 - وهران','مركز المدينة، وهران','https://www.studionorth.dz','استوديو إنتاج وثائقي وإشهاري في غرب الجزائر.', 'active'),
  ('00000000-0000-4000-8000-000000000043','Digital Com',null,'الاتصال الرقمي','25 - قسنطينة','شارع الإخوة، قسنطينة','https://www.digitalcom.dz','مؤسسة متخصصة في استراتيجيات الاتصال الرقمي.', 'active'),
  ('00000000-0000-4000-8000-000000000044','DZ Media Hub',null,'الصحافة','16 - الجزائر','حي المحطة، الجزائر','https://www.dzmediahub.dz','منصة إعلامية شبابية تغطي الأخبار والمناسبات.', 'active');

-- ============================================================
-- الفرص (10)
-- ============================================================
insert into public.opportunities (id, company_id, type, title_ar, title_fr, description, specialization_id, academic_level, wilaya, location, remote, duration_months, start_date, end_date, required_skills, program_content, required_documents, status, views, published_at) values
  ('44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000004','internship','تربص في الإنتاج السمعي البصري','Stage en Production Audiovisuelle','برنامج تربص 3 أشهر ضمن فريق إنتاج في MediaLab Algeria. تشارك في إعداد وتصوير ومونتاج محتوى لصالح عملاء الوكالة، مع مرافقة مباشرة من المشرفين.', '33333333-3333-4333-8333-333333333331','M2','16 - الجزائر','باب الزوار، الجزائر',false,3,'2026-09-01','2026-12-01',array['التصوير','المونتاج','الإخراج','الكتابة الصحفية'],'1. أسبوع تأهيلي حول سير الإنتاج.\n2. تصوير ومونتاج محتوى قصير.\n3. مشروع ختامي يُعرض أمام الإدارة.',array['demande_stage','cv','student_card','national_id','birth_certificate','residence_certificate'],'active',412, now() - interval '10 days'),
  ('44444444-4444-4444-8444-444444444402','00000000-0000-4000-8000-000000000042','internship','تربص صحافة رقمية','Stage en Journalisme Digital','فرصة للانضمام إلى غرفة تحرير رقمية، وإنتاج تقارير إخبارية وفيديوهات قصيرة تنشر على منصات الاستوديو.', '33333333-3333-4333-8333-333333333332','L3','31 - وهران','وهران',true,2,'2026-10-01','2026-12-01',array['الكتابة الصحفية','التحرير','التغطية الإخبارية'],'برنامج يغطي الكتابة الصحفية، التحرير، والتقارير الرقمية.',array['demande_stage','cv','student_card'],'active',238, now() - interval '7 days'),
  ('44444444-4444-4444-8444-444444444403','00000000-0000-4000-8000-000000000004','internship','تربص العلاقات العامة والاتصال','Stage en Relations Publiques','مرافقة فريق الاتصال في تنظيم الفعاليات وكتابة البيانات الصحفية وإدارة العلاقة مع الإعلام.', '33333333-3333-4333-8333-333333333335','M1','16 - الجزائر','الجزائر العاصمة',false,3,'2026-09-15','2026-12-15',array['العلاقات العامة','التواصل','التنظيم'],'برنامج يغطي تنظيم الفعاليات والاتصال الإعلامي.',array['demande_stage','cv','student_card','national_id'],'active',310, now() - interval '12 days'),
  ('44444444-4444-4444-8444-444444444404','00000000-0000-4000-8000-000000000043','job','صحفي محتوى رقمي','Journaliste Contenu Digital','وظيفة بدوام كامل لإنتاج مقالات وتقارير رقمية لمنصة إخبارية متنامية.', '33333333-3333-4333-8333-333333333336','M2','25 - قسنطينة','قسنطينة',false,null,null,null,array['الكتابة الصحفية','التحرير','SEO','تحليل الجمهور'],'مهمة الوسيط الصحفي وتغطية قطاعات: الاقتصاد والتعليم.',array['cv','national_id'],'active',521, now() - interval '20 days'),
  ('44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000041','job','مسؤول تسويق رقمي','Responsable Marketing Digital','إدارة حملات التسويق الرقمي ووسائل التواصل لعلامات تجارية متنوعة.', '33333333-3333-4333-8333-333333333335','M1','16 - الجزائر','بئر مراد رايس، الجزائر',true,null,null,null,array['التسويق الرقمي','إدارة وسائل التواصل','SEO'],'إدارة الأداء الإعلاني وهوية العلامة.',array['cv','national_id','birth_certificate'],'active',487, now() - interval '15 days'),
  ('44444444-4444-4444-8444-444444444406','00000000-0000-4000-8000-000000000044','internship','تربص في المونتاج','Stage en Montage Vidéo','الانضمام إلى فريق مونتاج DZ Media Hub لإنتاج محتوى قصير لليوتيوب والشبكات الاجتماعية.', '33333333-3333-4333-8333-333333333331','L3','16 - الجزائر','الجزائر العاصمة',false,2,'2026-11-01','2027-01-01',array['المونتاج','تحرير الفيديو'],'برنامج تدريبي عملي على برامج المونتاج وإدارة الأرشيف.',array['demande_stage','cv','student_card'],'active',198, now() - interval '5 days'),
  ('44444444-4444-4444-8444-444444444407','00000000-0000-4000-8000-000000000041','job','محرر وسائل تواصل','Community Manager','إدارة حسابات التواصل وتنظيم المحتوى اليومي والتفاعل مع الجمهور.', '33333333-3333-4333-8333-333333333334','L3','16 - الجزائر','الجزائر',true,null,null,null,array['إدارة وسائل التواصل','صناعة المحتوى','اتصال'],'خطة محتوى أسبوعية وتقارير أداء.',array['cv','national_id'],'active',364, now() - interval '8 days'),
  ('44444444-4444-4444-8444-444444444408','00000000-0000-4000-8000-000000000042','internship','تربص إخراج وثائقي','Stage Réalisation Documentaire','مشاركة في إخراج فيلم وثائقي قصير حول التراث السينمائي بوهران.', '33333333-3333-4333-8333-333333333331','M2','31 - وهران','وهران',false,4,'2026-09-01','2026-12-31',array['الإخراج','التصوير','المونتاج'],'بحث، تصوير، مونتاج وإخراج مشروع وثائقي مصغر.',array['demande_stage','cv','student_card','birth_certificate'],'filled',402, now() - interval '30 days'),
  ('44444444-4444-4444-8444-444444444409','00000000-0000-4000-8000-000000000004','job','منتج بودكاست','Producteur Podcast','إنتاج وإخراج حلقات بودكاست حول الثقافة والشباب لوكالة MediaLab.', '33333333-3333-4333-8333-333333333331','M1','16 - الجزائر','الجزائر العاصمة',false,null,null,null,array['البودكاست','المونتاج','صناعة المحتوى','الكتابة الإبداعية'],'إعداد، تسجيل ومونتاج الحلقات.',array['cv','national_id'],'active',276, now() - interval '4 days'),
  ('44444444-4444-4444-8444-444444444410','00000000-0000-4000-8000-000000000043','internship','تربص استراتيجيات الاتصال الرقمي','Stage Stratégies de Communication Digitale','تحليل الحضور الرقمي للعلامات واقتراح استراتيجيات اتصال محسّنة.', '33333333-3333-4333-8333-333333333334','M2','25 - قسنطينة','قسنطينة',true,3,'2026-09-20','2026-12-20',array['اتصال','تحليل الجمهور','SEO'],'تحليل، تخطيط، تنفيذ وتقييم حملة مصغرة.',array['demande_stage','cv','student_card','residence_certificate'],'closed',350, now() - interval '25 days');

-- متطلبات فرص مختارة
insert into public.opportunity_requirements (opportunity_id, type, label_ar, label_fr, required) values
  ('44444444-4444-4444-8444-444444444401','skill','إتقان أساسيات المونتاج','Maîtrise des bases du montage',true),
  ('44444444-4444-4444-8444-444444444401','skill','معرفة بأدوات Adobe','Connaissance des outils Adobe',false),
  ('44444444-4444-4444-8444-444444444404','skill','خبرة تحريرية سابقة','Expérience rédactionnelle',true),
  ('44444444-4444-4444-8444-444444444404','academic','تحصيل ممتاز في مواد الصحافة','Excellence en modules de journalisme',true);

-- ============================================================
-- الطلبات (20)
-- ============================================================
insert into public.applications (id, opportunity_id, student_id, status, cover_letter, applied_at, reviewed_at) values
  ('66666666-6666-4666-8666-666666666601','44444444-4444-4444-8444-444444444403','00000000-0000-4000-8000-000000000002','accepted','أرغب في تطوير خبرتي في العلاقات العامة والاتصال المؤسسي.', now() - interval '20 days', now() - interval '12 days'),
  ('66666666-6666-4666-8666-666666666602','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000002','rejected','أتوفر على خبرة في التسويق الرقمي وأنظر بجدية لهذا المنصب.', now() - interval '10 days', now() - interval '6 days'),
  ('66666666-6666-4666-8666-666666666603','44444444-4444-4444-8444-444444444407','00000000-0000-4000-8000-000000000002','reviewing','مهتم بإدارة المحتوى اليومي والتفاعل مع الجمهور.', now() - interval '3 days', null),
  ('66666666-6666-4666-8666-666666666604','44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000011','pending','أجيد التصوير والمونتاج وأبحث عن تجربة إنتاج حقيقية.', now() - interval '4 days', null),
  ('66666666-6666-4666-8666-666666666605','44444444-4444-4444-8444-444444444402','00000000-0000-4000-8000-000000000012','accepted','أكتب نصوصاً صحفية منذ سنتين وأرغب في تجربة الصحافة الرقمية.', now() - interval '9 days', now() - interval '5 days'),
  ('66666666-6666-4666-8666-666666666606','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000013','reviewing','خبرة في SEO وإدارة الحملات الإعلانية.', now() - interval '6 days', null),
  ('66666666-6666-4666-8666-666666666607','44444444-4444-4444-8444-444444444404','00000000-0000-4000-8000-000000000014','accepted','صحفية شابة متخصصة في المحتوى الثقافي.', now() - interval '14 days', now() - interval '8 days'),
  ('66666666-6666-4666-8666-666666666608','44444444-4444-4444-8444-444444444406','00000000-0000-4000-8000-000000000015','pending','أتعلم المونتاج وأرغب في تطبيقه ميدانياً.', now() - interval '2 days', null),
  ('66666666-6666-4666-8666-666666666609','44444444-4444-4444-8444-444444444403','00000000-0000-4000-8000-000000000016','accepted','علاقات عامة وتنظيم فعاليات.', now() - interval '15 days', now() - interval '9 days'),
  ('66666666-6666-4666-8666-666666666610','44444444-4444-4444-8444-444444444404','00000000-0000-4000-8000-000000000017','rejected','رصيد تحريري قوي ملائم للمنصة.', now() - interval '12 days', now() - interval '4 days'),
  ('66666666-6666-4666-8666-666666666611','44444444-4444-4444-8444-444444444407','00000000-0000-4000-8000-000000000018','pending','أدير صفحات شبابية بنجاح منذ سنة.', now() - interval '5 days', null),
  ('66666666-6666-4666-8666-666666666612','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000019','accepted','خبرة في تخطيط المحتوى والدعاية.', now() - interval '18 days', now() - interval '10 days'),
  ('66666666-6666-4666-8666-666666666613','44444444-4444-4444-8444-444444444409','00000000-0000-4000-8000-000000000020','reviewing','حياتي كلها بودكاست ومونتاج صوتي.', now() - interval '7 days', null),
  ('66666666-6666-4666-8666-666666666614','44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000012','rejected','رصيد أضعف من التوقعات في الإنتاج.', now() - interval '11 days', now() - interval '3 days'),
  ('66666666-6666-4666-8666-666666666615','44444444-4444-4444-8444-444444444406','00000000-0000-4000-8000-000000000002','accepted','خبرة تحرير فيديو قصير للمحتوى الرقمي.', now() - interval '16 days', now() - interval '7 days'),
  ('66666666-6666-4666-8666-666666666616','44444444-4444-4444-8444-444444444402','00000000-0000-4000-8000-000000000014','pending','صحافة رقمية هي اتجاهي المهني.', now() - interval '1 day', null),
  ('66666666-6666-4666-8666-666666666617','44444444-4444-4444-8444-444444444410','00000000-0000-4000-8000-000000000019','accepted','تحليل الحضور الرقمي للعلامات تشغفني.', now() - interval '21 days', now() - interval '13 days'),
  ('66666666-6666-4666-8666-666666666618','44444444-4444-4444-8444-444444444409','00000000-0000-4000-8000-000000000011','pending','أقدم مقاطع صوتية تجريبية على طلب مسبق.', now() - interval '2 days', null),
  ('66666666-6666-4666-8666-666666666619','44444444-4444-4444-8444-444444444401','00000000-0000-4000-8000-000000000016','reviewing','موهبة في الإخراج ومونتاج المحتوى.', now() - interval '8 days', null),
  ('66666666-6666-4666-8666-666666666620','44444444-4444-4444-8444-444444444405','00000000-0000-4000-8000-000000000020','pending','أتابع أحدث أدوات التسويق الرقمي.', now() - interval '3 days', null);

-- وثائق طلبات مختارة (بدون ملفات حقيقية — روابط تجريبية)
insert into public.application_documents (application_id, doc_type, file_name, file_url, mime_type) values
  ('66666666-6666-4666-8666-666666666601','cv','CV_Ahmed_Benali.pdf','cvs/00000000-0000-4000-8000-000000000002/cv.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666601','demande_stage','Demande_stage.pdf','student-documents/00000000-0000-4000-8000-000000000002/demande.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666601','student_card','Carte_etudiant.jpg','student-documents/00000000-0000-4000-8000-000000000002/carte.jpg','image/jpeg'),
  ('66666666-6666-4666-8666-666666666604','cv','CV_Youcef_Merabet.pdf','cvs/00000000-0000-4000-8000-000000000011/cv.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666605','cv','CV_Amine_Zerrouki.pdf','cvs/00000000-0000-4000-8000-000000000012/cv.pdf','application/pdf'),
  ('66666666-6666-4666-8666-666666666615','demande_stage','Demande_etape.pdf','student-documents/00000000-0000-4000-8000-000000000002/demande615.pdf','application/pdf');

-- برامج تربص للطلبات المقبولة
insert into public.internship_programs (application_id, title, description, objectives, status) values
  ('66666666-6666-4666-8666-666666666601','برنامج تربص العلاقات العامة','خطة عمل موزعة على 8 أسابيع تغطي تنظيم الفعاليات وكتابة البيانات الصحفية.','اكتساب مهارات الاتصال المؤسسي وتنظيم الفعاليات.','active'),
  ('66666666-6666-4666-8666-666666666605','برنامج الصحافة الرقمية','خطة تحريرية يومية مع ورشات تقييم أسبوعية.','التقارير الإخبارية الرقمية.','active'),
  ('66666666-6666-4666-8666-666666666615','برنامج المونتاج الرقمي','تسلسل تدريبي على المونتاج وإنتاج فيديو قصير.','إتقان سلسلة عمل المونتاج.','active'),
  ('66666666-6666-4666-8666-666666666617','برنامج الاتصال الرقمي','تحليل الحضور الرقمي وبناء استراتيجية ختامية.','بناء استراتيجية اتصال كاملة.','active');

-- ============================================================
-- الورشات (5)
-- ============================================================
insert into public.workshops (id, teacher_id, title_ar, title_fr, description, date, start_time, duration_minutes, price, is_free, capacity, meeting_link, status, created_at) values
  ('55555555-5555-4555-8555-555555555501','00000000-0000-4000-8000-000000000003','ورشة صناعة المحتوى الرقمي','Atelier Création de Contenu Digital','ورشة عملية حول صناعة المحتوى الرقمي: أفكار، كتابة، توزيع.', now()::date + interval '7 days','14:00',180,2000,false,25,'https://meet.example.com/trblink-content','published', now() - interval '6 days'),
  ('55555555-5555-4555-8555-555555555502','00000000-0000-4000-8000-000000000003','تقنيات الحوار الصحفي','Techniques de l''Entretien Journalistique','كيف تجري حواراً صحفياً ناجحاً من التجهيز إلى النشر.', now()::date + interval '12 days','10:00',120,800,false,30,'https://meet.example.com/trblink-interview','published', now() - interval '4 days'),
  ('55555555-5555-4555-8555-555555555503','00000000-0000-4000-8000-000000000031','ماستر كلاس الإخراج السينمائي','Masterclass Réalisation Cinématographique','مبادئ الإخراج واللقطة وبناء المشهد.', now()::date - interval '10 days','09:30',240,3000,false,20,null,'completed', now() - interval '40 days'),
  ('55555555-5555-4555-8555-555555555504','00000000-0000-4000-8000-000000000032','ورشة كتابة التقرير الإخباري','Atelier Écriture du Reportage','من الفكرة إلى النشر: بناء تقرير إخباري متكامل.', now()::date + interval '9 days','15:00',150,1200,false,30,'https://meet.example.com/trblink-report','published', now() - interval '5 days'),
  ('55555555-5555-4555-8555-555555555505','00000000-0000-4000-8000-000000000033','أساسيات العلاقات العامة الرقمية','Bases des Relations Publiques Digitales','العلاقات العامة في عصر وسائل التواصل.', now()::date + interval '15 days','11:00',135,1500,false,25,'https://meet.example.com/trblink-pr','published', now() - interval '3 days');

-- السعر العادي للورش (=السعر الحالي) — أساسي لاحتساب العروض لاحقاً
update public.workshops set normal_price = price where normal_price is null;

-- غلاف ورشة صناعة المحتوى الرقمي
update public.workshops set cover_image_url = 'https://i.ytimg.com/vi/AKJ_aWH5l2Q/maxresdefault.jpg'
where id = '55555555-5555-4555-8555-555555555501';

-- غلاف ورشة كتابة التقرير الإخباري
update public.workshops set cover_image_url = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRLR8O70FifgSpQmdyynJ1LkFxyGeCrNR4BBiHA2kW8a-SU4fwA66ILvBi1&s=10'
where id = '55555555-5555-4555-8555-555555555504';

-- تسجيلات ورشة
insert into public.workshop_registrations (workshop_id, student_id, status) values
  ('55555555-5555-4555-8555-555555555501','00000000-0000-4000-8000-000000000002','paid'),
  ('55555555-5555-4555-8555-555555555502','00000000-0000-4000-8000-000000000002','paid'),
  ('55555555-5555-4555-8555-555555555501','00000000-0000-4000-8000-000000000011','paid'),
  ('55555555-5555-4555-8555-555555555502','00000000-0000-4000-8000-000000000012','paid'),
  ('55555555-5555-4555-8555-555555555504','00000000-0000-4000-8000-000000000014','paid'),
  ('55555555-5555-4555-8555-555555555505','00000000-0000-4000-8000-000000000019','paid'),
  ('55555555-5555-4555-8555-555555555504','00000000-0000-4000-8000-000000000016','paid'),
  ('55555555-5555-4555-8555-555555555503','00000000-0000-4000-8000-000000000015','paid'),
  ('55555555-5555-4555-8555-555555555503','00000000-0000-4000-8000-000000000016','paid'),
  ('55555555-5555-4555-8555-555555555505','00000000-0000-4000-8000-000000000002','paid');

-- ============================================================
-- التقييمات (5)
-- ============================================================
insert into public.evaluations (teacher_id, student_id, application_id, attendance, professionalism, technical_skills, communication, teamwork, overall_performance, final_score, comments) values
  ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000016','66666666-6666-4666-8666-666666666609',4,5,4,5,5,5,18.4,'طالب نشيط جداً ومتفانٍ في العمل الجماعي.'),
  ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000012','66666666-6666-4666-8666-666666666605',5,4,5,4,4,5,18.0,'مستوى تحريري ممتاز.'),
  ('00000000-0000-4000-8000-000000000033','00000000-0000-4000-8000-000000000019','66666666-6666-4666-8666-666666666617',4,5,5,4,5,5,18.8,'تحليل رقمي دقيق وتوصيات عملية.'),
  ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000002','66666666-6666-4666-8666-666666666615',5,4,4,5,4,4,17.2,'ملتزم ومستقل في إنجاز المهام.'),
  ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000014','66666666-6666-4666-8666-666666666607',4,4,5,4,4,4,16.8,'كتابة سليمة وأفكار مبتكرة.');

-- ============================================================
-- الإشعارات (10)
-- ============================================================
insert into public.notifications (user_id, type, title, message, link, is_read, created_at) values
  ('00000000-0000-4000-8000-000000000002','application_accepted','قبول الطلب','تهانينا! تم قبول طلب التربص الخاص بك.','/student/applications',false, now() - interval '12 days'),
  ('00000000-0000-4000-8000-000000000002','application_rejected','رفض الطلب','نأسف، تم رفض طلبك. يمكنك استشارة فرص أخرى.','/student/applications',false, now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000002','certificate_available','شهادة متاحة','تم إصدار شهادة إتمام التربص باسمك.','/student/certificates',false, now() - interval '9 days'),
  ('00000000-0000-4000-8000-000000000002','new_workshop','ورشة جديدة','تم نشر ورشة جديدة حول صناعة المحتوى الرقمي.','/workshops',true, now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000011','new_opportunity','فرصة جديدة','تربص في الإنتاج السمعي البصري متاح الآن.','/opportunities',false, now() - interval '10 days'),
  ('00000000-0000-4000-8000-000000000012','new_opportunity','فرصة جديدة','تربص صحافة رقمية بمدينة وهران.','/opportunities',false, now() - interval '7 days'),
  ('00000000-0000-4000-8000-000000000014','workshop_registered','تسجيل في ورشة','تم تسجيلك في ورشة كتابة التقرير الإخباري.','/student/workshops',false, now() - interval '5 days'),
  ('00000000-0000-4000-8000-000000000015','evaluation_added','تقييم جديد','تمت إضافة تقييم جديد إلى ملفك المهني.','/student/profile',false, now() - interval '11 days'),
  ('00000000-0000-4000-8000-000000000019','payment_success','عملية دفع ناجحة','تم الدفع بنجاح للورشة: أساسيات العلاقات العامة الرقمية.','/student/workshops',false, now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000003','teacher_approved','تفعيل حساب','مرحباً بك! تم تفعيل حسابك كأستاذ في منصة TRBlink.','/teacher',false, now() - interval '2 days');

-- ============================================================
-- الشهادات (5)
-- ============================================================
insert into public.certificates (id, certificate_number, student_id, type, title, issuer_name, instructor_name, issue_date, qr_token, created_by) values
  ('88888888-8888-4888-8888-888888888801','TRB-2026-AB12CD34','00000000-0000-4000-8000-000000000002','internship','شهادة إتمام تربص العلاقات العامة والاتصال','MediaLab Algeria','د. سارة قادة','2026-02-15',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000003'),
  ('88888888-8888-4888-8888-888888888802','TRB-2026-EF56GH78','00000000-0000-4000-8000-000000000012','internship','شهادة إتمام تربص الصحافة الرقمية','Studio North','د. نادية زيتوني','2026-02-02',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000032'),
  ('88888888-8888-4888-8888-888888888803','TRB-2026-IJ90KL12','00000000-0000-4000-8000-000000000014','internship','شهادة إتمام تربص الصحافة المكتوبة','Digital Com','د. نادية زيتوني','2026-02-20',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000032'),
  ('88888888-8888-4888-8888-888888888804','TRB-2026-MN34OP56','00000000-0000-4000-8000-000000000019','workshop','شهادة إتمام ورشة أساسيات العلاقات العامة الرقمية','TRBlink','د. سمير براهيمي','2026-03-01',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000033'),
  ('88888888-8888-4888-8888-888888888805','TRB-2026-QR78ST90','00000000-0000-4000-8000-000000000002','workshop','شهادة إتمام ورشة صناعة المحتوى الرقمي','TRBlink','د. سارة قادة','2026-03-10',substr(encode(gen_random_bytes(12),'hex'),1,24),'00000000-0000-4000-8000-000000000003');

-- ============================================================
-- المدفوعات (10)
-- ============================================================
insert into public.payments (user_id, workshop_id, amount, platform_fee, instructor_amount, status, payment_method, transaction_reference, created_at, paid_at) values
  ('00000000-0000-4000-8000-000000000002','55555555-5555-4555-8555-555555555501',2000,200,1800,'paid','demo','demo-a1',now() - interval '6 days',now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000011','55555555-5555-4555-8555-555555555501',2000,200,1800,'paid','demo','demo-a2',now() - interval '5 days',now() - interval '5 days'),
  ('00000000-0000-4000-8000-000000000015','55555555-5555-4555-8555-555555555503',3000,300,2700,'paid','demo','demo-a3',now() - interval '40 days',now() - interval '40 days'),
  ('00000000-0000-4000-8000-000000000016','55555555-5555-4555-8555-555555555503',3000,300,2700,'paid','demo','demo-a4',now() - interval '39 days',now() - interval '39 days'),
  ('00000000-0000-4000-8000-000000000019','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a5',now() - interval '3 days',now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000002','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a6',now() - interval '3 days',now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000012','55555555-5555-4555-8555-555555555501',2000,200,1800,'pending','demo','demo-a7',now() - interval '1 day',null),
  ('00000000-0000-4000-8000-000000000020','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a8',now() - interval '2 days',now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000000016','55555555-5555-4555-8555-555555555501',2000,200,1800,'pending','demo','demo-a9',now() - interval '1 day',null),
  ('00000000-0000-4000-8000-000000000013','55555555-5555-4555-8555-555555555505',1500,150,1350,'paid','demo','demo-a10',now() - interval '2 days',now() - interval '2 days');

-- ============================================================
-- مفضلة تجريبية للطالب التجريبي
-- ============================================================
insert into public.saved_opportunities (student_id, opportunity_id) values
  ('00000000-0000-4000-8000-000000000002','44444444-4444-4444-8444-444444444402'),
  ('00000000-0000-4000-8000-000000000002','44444444-4444-4444-8444-444444444409');

-- إزالة الدالة المساعدة
drop function if exists public._seed_auth_user(uuid,text,text,text,jsonb);

commit;
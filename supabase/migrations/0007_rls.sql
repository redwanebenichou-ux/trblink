-- ============================================================
-- TRBlink — 0007_rls.sql
-- سياسات Row Level Security لكل الجداول
-- ملاحظة: لا تستعلم سياسات جدول profiles عن جدول profiles
-- (دوال is_admin وغيرها SECURITY DEFINER فلا يحدث recursion).
-- ============================================================

begin;

-- ---------- roles ----------
alter table public.roles enable row level security;
drop policy if exists "roles_select" on public.roles;
create policy "roles_select" on public.roles for select
  to anon, authenticated using (true);

-- ---------- academic_levels ----------
alter table public.academic_levels enable row level security;
drop policy if exists "levels_select" on public.academic_levels;
create policy "levels_select" on public.academic_levels for select
  to anon, authenticated using (true);
drop policy if exists "levels_admin" on public.academic_levels;
create policy "levels_admin" on public.academic_levels for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- universities ----------
alter table public.universities enable row level security;
drop policy if exists "universities_select" on public.universities;
create policy "universities_select" on public.universities for select
  to anon, authenticated using (true);
drop policy if exists "universities_admin" on public.universities;
create policy "universities_admin" on public.universities for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- faculties ----------
alter table public.faculties enable row level security;
drop policy if exists "faculties_select" on public.faculties;
create policy "faculties_select" on public.faculties for select
  to anon, authenticated using (true);
drop policy if exists "faculties_admin" on public.faculties;
create policy "faculties_admin" on public.faculties for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- specializations ----------
alter table public.specializations enable row level security;
drop policy if exists "specs_select" on public.specializations;
create policy "specs_select" on public.specializations for select
  to anon, authenticated using (true);
drop policy if exists "specs_admin" on public.specializations;
create policy "specs_admin" on public.specializations for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- profiles ----------
-- المستخدم يعدّل ملفه عبر RPC security definer فقط (لا تعديل مباشر للدور/الحالة).
alter table public.profiles enable row level security;
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select
  to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update
  to authenticated using (public.is_admin());
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for delete
  to authenticated using (public.is_admin());

-- ---------- students ----------
alter table public.students enable row level security;
drop policy if exists "students_select" on public.students;
create policy "students_select" on public.students for select
  to authenticated using (
    id = auth.uid()
    or public.is_admin()
    or public.company_can_read_student(id)
    or public.teacher_can_read_student(id)
  );
drop policy if exists "students_insert" on public.students;
create policy "students_insert" on public.students for insert
  to authenticated with check (id = auth.uid());
drop policy if exists "students_update" on public.students;
create policy "students_update" on public.students for update
  to authenticated using (id = auth.uid() or public.is_admin());

-- ---------- teachers ----------
alter table public.teachers enable row level security;
drop policy if exists "teachers_select" on public.teachers;
create policy "teachers_select" on public.teachers for select
  to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "teachers_insert" on public.teachers;
create policy "teachers_insert" on public.teachers for insert
  to authenticated with check (id = auth.uid());
drop policy if exists "teachers_update" on public.teachers;
create policy "teachers_update" on public.teachers for update
  to authenticated using (id = auth.uid() or public.is_admin());

-- ---------- companies ----------
alter table public.companies enable row level security;
drop policy if exists "companies_select" on public.companies;
create policy "companies_select" on public.companies for select
  to anon, authenticated using (status = 'active' or public.is_admin());
drop policy if exists "companies_update" on public.companies;
create policy "companies_update" on public.companies for update
  to authenticated using (id = auth.uid() or public.is_admin());

-- ---------- opportunities ----------
alter table public.opportunities enable row level security;
drop policy if exists "opportunities_select" on public.opportunities;
create policy "opportunities_select" on public.opportunities for select
  to anon, authenticated using (
    status = 'active'
    or company_id = auth.uid()
    or public.is_admin()
  );
drop policy if exists "opportunities_write" on public.opportunities;
create policy "opportunities_write" on public.opportunities for all
  to authenticated using (company_id = auth.uid() or public.is_admin())
  with check (company_id = auth.uid() or public.is_admin());

-- ---------- opportunity_requirements ----------
alter table public.opportunity_requirements enable row level security;
drop policy if exists "opp_req_select" on public.opportunity_requirements;
create policy "opp_req_select" on public.opportunity_requirements for select
  to anon, authenticated using (true);
drop policy if exists "opp_req_write" on public.opportunity_requirements;
create policy "opp_req_write" on public.opportunity_requirements for all
  to authenticated using (
    exists (select 1 from public.opportunities o
            where o.id = opportunity_requirements.opportunity_id and o.company_id = auth.uid())
    or public.is_admin()
  ) with check (
    exists (select 1 from public.opportunities o
            where o.id = opportunity_requirements.opportunity_id and o.company_id = auth.uid())
    or public.is_admin()
  );

-- ---------- saved_opportunities ----------
alter table public.saved_opportunities enable row level security;
drop policy if exists "saved_select" on public.saved_opportunities;
create policy "saved_select" on public.saved_opportunities for select
  to authenticated using (student_id = auth.uid() or public.is_admin());
drop policy if exists "saved_insert" on public.saved_opportunities;
create policy "saved_insert" on public.saved_opportunities for insert
  to authenticated with check (student_id = auth.uid());
drop policy if exists "saved_delete" on public.saved_opportunities;
create policy "saved_delete" on public.saved_opportunities for delete
  to authenticated using (student_id = auth.uid() or public.is_admin());

-- ---------- applications ----------
alter table public.applications enable row level security;
drop policy if exists "applications_select" on public.applications;
create policy "applications_select" on public.applications for select
  to authenticated using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.opportunities o
               where o.id = applications.opportunity_id and o.company_id = auth.uid())
    or (public.is_teacher() and exists (
        select 1 from public.opportunities o
        where o.id = applications.opportunity_id and o.type = 'internship'))
  );
drop policy if exists "applications_insert" on public.applications;
create policy "applications_insert" on public.applications for insert
  to authenticated with check (student_id = auth.uid());
drop policy if exists "applications_update" on public.applications;
create policy "applications_update" on public.applications for update
  to authenticated using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.opportunities o
               where o.id = applications.opportunity_id and o.company_id = auth.uid())
  );
drop policy if exists "applications_admin_delete" on public.applications;
create policy "applications_admin_delete" on public.applications for delete
  to authenticated using (public.is_admin());

-- ---------- application_documents ----------
alter table public.application_documents enable row level security;
drop policy if exists "app_docs_select" on public.application_documents;
create policy "app_docs_select" on public.application_documents for select
  to authenticated using (
    public.is_admin()
    or exists (select 1 from public.applications a
               where a.id = application_documents.application_id and a.student_id = auth.uid())
    or exists (select 1 from public.applications a
               join public.opportunities o on o.id = a.opportunity_id
               where a.id = application_documents.application_id and o.company_id = auth.uid())
  );
drop policy if exists "app_docs_insert" on public.application_documents;
create policy "app_docs_insert" on public.application_documents for insert
  to authenticated with check (
    exists (select 1 from public.applications a
            where a.id = application_documents.application_id and a.student_id = auth.uid())
  );

-- ---------- internship_programs ----------
alter table public.internship_programs enable row level security;
drop policy if exists "prog_select" on public.internship_programs;
create policy "prog_select" on public.internship_programs for select
  to authenticated using (
    public.is_admin()
    or exists (select 1 from public.applications a
               where a.id = internship_programs.application_id and a.student_id = auth.uid())
    or exists (select 1 from public.applications a
               join public.opportunities o on o.id = a.opportunity_id
               where a.id = internship_programs.application_id and o.company_id = auth.uid())
    or (public.is_teacher() and exists (
        select 1 from public.applications a
        join public.opportunities o on o.id = a.opportunity_id
        where a.id = internship_programs.application_id and o.type = 'internship'))
  );
drop policy if exists "prog_teacher_update" on public.internship_programs;
create policy "prog_teacher_update" on public.internship_programs for update
  to authenticated using (
    public.is_admin()
    or (public.is_teacher() and exists (
        select 1 from public.applications a
        join public.opportunities o on o.id = a.opportunity_id
        where a.id = internship_programs.application_id and o.type = 'internship'))
  );

-- ---------- workshops ----------
alter table public.workshops enable row level security;
drop policy if exists "workshops_select" on public.workshops;
create policy "workshops_select" on public.workshops for select
  to anon, authenticated using (
    status = 'published'
    or teacher_id = auth.uid()
    or public.is_admin()
  );
drop policy if exists "workshops_write" on public.workshops;
create policy "workshops_write" on public.workshops for all
  to authenticated using (teacher_id = auth.uid() or public.is_admin())
  with check (teacher_id = auth.uid() or public.is_admin());

-- ---------- workshop_registrations ----------
alter table public.workshop_registrations enable row level security;
drop policy if exists "wregs_select" on public.workshop_registrations;
create policy "wregs_select" on public.workshop_registrations for select
  to authenticated using (
    student_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.workshops w
               where w.id = workshop_registrations.workshop_id and w.teacher_id = auth.uid())
  );
drop policy if exists "wregs_insert" on public.workshop_registrations;
create policy "wregs_insert" on public.workshop_registrations for insert
  to authenticated with check (student_id = auth.uid());
drop policy if exists "wregs_update" on public.workshop_registrations;
create policy "wregs_update" on public.workshop_registrations for update
  to authenticated using (student_id = auth.uid() or public.is_admin());

-- ---------- evaluations ----------
alter table public.evaluations enable row level security;
drop policy if exists "evaluations_select" on public.evaluations;
create policy "evaluations_select" on public.evaluations for select
  to authenticated using (
    student_id = auth.uid()
    or teacher_id = auth.uid()
    or public.is_admin()
  );
drop policy if exists "evaluations_write" on public.evaluations;
create policy "evaluations_write" on public.evaluations for all
  to authenticated using (teacher_id = auth.uid() or public.is_admin())
  with check (teacher_id = auth.uid() or public.is_admin());

-- ---------- notifications ----------
alter table public.notifications enable row level security;
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications for select
  to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications for update
  to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_admin_delete" on public.notifications;
create policy "notifications_admin_delete" on public.notifications for delete
  to authenticated using (public.is_admin());

-- ---------- certificates ----------
alter table public.certificates enable row level security;
drop policy if exists "certificates_select" on public.certificates;
create policy "certificates_select" on public.certificates for select
  to anon, authenticated using (true);
drop policy if exists "certificates_admin" on public.certificates;
create policy "certificates_admin" on public.certificates for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- payments ----------
alter table public.payments enable row level security;
drop policy if exists "payments_select" on public.payments;
create policy "payments_select" on public.payments for select
  to authenticated using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.workshops w
               where w.id = payments.workshop_id and w.teacher_id = auth.uid())
  );

-- ---------- platform_settings ----------
alter table public.platform_settings enable row level security;
drop policy if exists "settings_select" on public.platform_settings;
create policy "settings_select" on public.platform_settings for select
  to anon, authenticated using (true);
drop policy if exists "settings_admin" on public.platform_settings;
create policy "settings_admin" on public.platform_settings for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- audit_logs ----------
alter table public.audit_logs enable row level security;
drop policy if exists "audit_admin" on public.audit_logs;
create policy "audit_admin" on public.audit_logs for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

commit;
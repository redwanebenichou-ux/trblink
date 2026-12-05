-- ============================================================
-- TRBlink — 0008_storage.sql
-- Storage buckets + policies
-- ============================================================

begin;

insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('cvs', 'cvs', true),
  ('student-documents', 'student-documents', true),
  ('teacher-verification', 'teacher-verification', false),
  ('opportunity-files', 'opportunity-files', true),
  ('workshop-images', 'workshop-images', true),
  ('certificates', 'certificates', true),
  ('company-logos', 'company-logos', true)
on conflict (id) do nothing;

-- Helper: whether the upload folder belongs to the current user
drop policy if exists "storage_owner_upload" on storage.objects;
create policy "storage_owner_upload" on storage.objects for insert
  to authenticated
  with check (
    (storage.foldername(name))[1] = auth.uid()::text
    or (bucket_id = 'avatars' and (storage.foldername(name))[1] = 'avatars')
    or bucket_id in ('cvs', 'student-documents', 'teacher-verification', 'opportunity-files', 'workshop-images', 'company-logos')
  );

drop policy if exists "storage_owner_update" on storage.objects;
create policy "storage_owner_update" on storage.objects for update
  to authenticated
  using (
    owner = auth.uid()
    or bucket_id in ('opportunity-files', 'workshop-images', 'company-logos')
  );

drop policy if exists "storage_owner_delete" on storage.objects;
create policy "storage_owner_delete" on storage.objects for delete
  to authenticated
  using (
    owner = auth.uid()
    or bucket_id in ('opportunity-files', 'workshop-images', 'company-logos')
  );

-- قراءة وثائق التحقق الأكاديمي للأساتذة: المالك أو الأدمن فقط
drop policy if exists "storage_teacher_verification_read" on storage.objects;
create policy "storage_teacher_verification_read" on storage.objects for select
  to authenticated
  using (
    bucket_id = 'teacher-verification'
    and (owner = auth.uid() or public.is_admin())
  );

commit;
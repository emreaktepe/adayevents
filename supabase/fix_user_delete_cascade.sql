-- Kullanıcı silme: alumni.user_id FK'sini CASCADE yap
-- Run once in Supabase SQL editor if delete-user Edge Function alumni FK hatası veriyorsa.

ALTER TABLE public.alumni
  DROP CONSTRAINT IF EXISTS alumni_user_id_fkey;

ALTER TABLE public.alumni
  ADD CONSTRAINT alumni_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.users(id)
  ON DELETE CASCADE;

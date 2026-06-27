-- Bilgi Arşiv: üniversite dönemi fotoğrafları, moderasyon ve vitrin
-- Run once in Supabase SQL editor.

ALTER TABLE public.communication_preferences
  ADD COLUMN IF NOT EXISTS archive_visible_on_profile boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.communication_preferences.archive_visible_on_profile IS
  'Onaylı arşiv fotoğraflarının profil sayfasında Bilgi Arşiv sekmesinde görünmesi';

CREATE TABLE IF NOT EXISTS public.bilgi_archive_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alumni_id uuid REFERENCES public.alumni(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  storage_path text NOT NULL,
  caption text,
  academic_year integer,
  tags text[] NOT NULL DEFAULT '{}',
  contributor_name text NOT NULL,
  graduation_year integer,
  faculty text,
  department text,
  consent_for_project boolean NOT NULL DEFAULT false,
  show_on_profile boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'approved', 'rejected')),
  source text NOT NULL DEFAULT 'user'
    CHECK (source IN ('user', 'admin')),
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  rejection_reason text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bilgi_archive_items_status
  ON public.bilgi_archive_items(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bilgi_archive_items_alumni
  ON public.bilgi_archive_items(alumni_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_bilgi_archive_items_graduation_year
  ON public.bilgi_archive_items(graduation_year);

CREATE INDEX IF NOT EXISTS idx_bilgi_archive_items_faculty
  ON public.bilgi_archive_items(faculty);

CREATE OR REPLACE FUNCTION public.enforce_bilgi_archive_user_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NEW.source = 'admin' THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.bilgi_archive_items
  WHERE user_id = NEW.user_id
    AND source = 'user'
    AND status IN ('pending_review', 'approved');

  IF v_count >= 15 THEN
    RAISE EXCEPTION 'En fazla 15 arşiv fotoğrafı yükleyebilirsiniz.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bilgi_archive_user_limit ON public.bilgi_archive_items;
CREATE TRIGGER bilgi_archive_user_limit
  BEFORE INSERT ON public.bilgi_archive_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_bilgi_archive_user_limit();

ALTER TABLE public.bilgi_archive_items ENABLE ROW LEVEL SECURITY;

-- Public vitrin: onaylı + onay verilmiş
DROP POLICY IF EXISTS "Public can read approved archive items" ON public.bilgi_archive_items;
CREATE POLICY "Public can read approved archive items"
  ON public.bilgi_archive_items FOR SELECT
  TO anon, authenticated
  USING (
    status = 'approved'
    AND consent_for_project = true
  );

-- Owner: kendi tüm kayıtlarını görür
DROP POLICY IF EXISTS "Owners can read own archive items" ON public.bilgi_archive_items;
CREATE POLICY "Owners can read own archive items"
  ON public.bilgi_archive_items FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Owner insert (user source, pending)
DROP POLICY IF EXISTS "Owners can insert archive items" ON public.bilgi_archive_items;
CREATE POLICY "Owners can insert archive items"
  ON public.bilgi_archive_items FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND source = 'user'
    AND status = 'pending_review'
    AND consent_for_project = true
  );

-- Owner update (pending/rejected only)
DROP POLICY IF EXISTS "Owners can update own archive items" ON public.bilgi_archive_items;
CREATE POLICY "Owners can update own archive items"
  ON public.bilgi_archive_items FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    AND status IN ('pending_review', 'rejected')
  )
  WITH CHECK (
    user_id = auth.uid()
    AND status IN ('pending_review', 'rejected')
  );

-- Owner delete
DROP POLICY IF EXISTS "Owners can delete own archive items" ON public.bilgi_archive_items;
CREATE POLICY "Owners can delete own archive items"
  ON public.bilgi_archive_items FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Moderator/admin full access
DROP POLICY IF EXISTS "Moderators can manage archive items" ON public.bilgi_archive_items;
CREATE POLICY "Moderators can manage archive items"
  ON public.bilgi_archive_items FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator(auth.uid()))
  WITH CHECK (public.is_admin_or_moderator(auth.uid()));

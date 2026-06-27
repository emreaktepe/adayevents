-- Bilgili Markalar: sahip adı görünürlüğü, profil linki ve galeri (max 10 foto)
-- Run once in Supabase SQL editor.

ALTER TABLE public.bilgili_brands
  ADD COLUMN IF NOT EXISTS show_founder_name boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS founder_member_id text;

COMMENT ON COLUMN public.bilgili_brands.show_founder_name IS 'Marka sahibi adının vitrinde görünmesi';
COMMENT ON COLUMN public.bilgili_brands.founder_member_id IS 'Başvuru anındaki alumni.member_id snapshot — profil linki için';

UPDATE public.bilgili_brands b
SET founder_member_id = a.member_id
FROM public.alumni a
WHERE a.user_id = b.user_id
  AND b.founder_member_id IS NULL
  AND a.member_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.bilgili_brand_gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.bilgili_brands(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  storage_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bilgili_brand_gallery_brand_id
  ON public.bilgili_brand_gallery(brand_id, sort_order);

CREATE OR REPLACE FUNCTION public.enforce_bilgili_brand_gallery_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.bilgili_brand_gallery
  WHERE brand_id = NEW.brand_id;

  IF v_count >= 10 THEN
    RAISE EXCEPTION 'Marka galerisinde en fazla 10 fotoğraf olabilir.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bilgili_brand_gallery_limit ON public.bilgili_brand_gallery;
CREATE TRIGGER bilgili_brand_gallery_limit
  BEFORE INSERT ON public.bilgili_brand_gallery
  FOR EACH ROW EXECUTE FUNCTION public.enforce_bilgili_brand_gallery_limit();

ALTER TABLE public.bilgili_brand_gallery ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read approved brand gallery" ON public.bilgili_brand_gallery;
CREATE POLICY "Public can read approved brand gallery"
  ON public.bilgili_brand_gallery FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bilgili_brands b
      WHERE b.id = brand_id
        AND (
          b.status = 'approved'
          OR b.user_id = auth.uid()
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "Owners can insert brand gallery" ON public.bilgili_brand_gallery;
CREATE POLICY "Owners can insert brand gallery"
  ON public.bilgili_brand_gallery FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.bilgili_brands b
      WHERE b.id = brand_id
        AND b.user_id = auth.uid()
        AND b.status <> 'suspended'
    )
  );

DROP POLICY IF EXISTS "Owners can update brand gallery" ON public.bilgili_brand_gallery;
CREATE POLICY "Owners can update brand gallery"
  ON public.bilgili_brand_gallery FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bilgili_brands b
      WHERE b.id = brand_id
        AND b.user_id = auth.uid()
        AND b.status <> 'suspended'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.bilgili_brands b
      WHERE b.id = brand_id
        AND b.user_id = auth.uid()
        AND b.status <> 'suspended'
    )
  );

DROP POLICY IF EXISTS "Owners can delete brand gallery" ON public.bilgili_brand_gallery;
CREATE POLICY "Owners can delete brand gallery"
  ON public.bilgili_brand_gallery FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bilgili_brands b
      WHERE b.id = brand_id
        AND b.user_id = auth.uid()
        AND b.status <> 'suspended'
    )
  );

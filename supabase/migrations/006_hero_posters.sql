-- Ana sayfa hero kolajı için yönetilebilir afişler
-- Admin panelinden afiş eklenir/aktifleştirilir; ziyaretçiye aktif olanlardan rastgele 3'ü gösterilir.

CREATE TABLE IF NOT EXISTS public.hero_posters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url text NOT NULL,
  storage_path text,
  title text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hero_posters_active ON public.hero_posters(is_active);

ALTER TABLE public.hero_posters ENABLE ROW LEVEL SECURITY;

-- Aktif afişleri herkes okuyabilir; adminler hepsini görebilir
DROP POLICY IF EXISTS hero_posters_public_read ON public.hero_posters;
CREATE POLICY hero_posters_public_read ON public.hero_posters FOR SELECT
  USING (is_active OR public.is_admin(auth.uid()));

-- Sadece adminler ekleyip düzenleyebilir/silebilir
DROP POLICY IF EXISTS hero_posters_admin_all ON public.hero_posters;
CREATE POLICY hero_posters_admin_all ON public.hero_posters FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ============================================================
-- Storage: hero afişleri için brand-assets/hero klasörü (admin)
-- ============================================================

DROP POLICY IF EXISTS "brand_assets_hero_admin_insert" ON storage.objects;
CREATE POLICY "brand_assets_hero_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'hero'
    AND public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "brand_assets_hero_admin_update" ON storage.objects;
CREATE POLICY "brand_assets_hero_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'hero'
    AND public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "brand_assets_hero_admin_delete" ON storage.objects;
CREATE POLICY "brand_assets_hero_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'hero'
    AND public.is_admin(auth.uid())
  );

-- ============================================================
-- Başlangıç afişleri (public klasöründeki hazır A DAY görselleri)
-- ============================================================

INSERT INTO public.hero_posters (image_url, title, sort_order, is_active)
SELECT * FROM (VALUES
  ('/aday-brand/monk-poster.png', 'A DAY at The Monk', 0, true),
  ('/aday-brand/coming-soon.png', 'Coming Soon', 1, true),
  ('/aday-brand/pop-up-bag.png', 'Pop-Up Market', 2, true),
  ('/aday-brand/meet-the-brand.png', 'Meet the Brand', 3, true),
  ('/aday-brand/hanger.png', 'Vintage & Tasarım', 4, true),
  ('/aday-brand/doors.png', 'Kapıyı Aç, Keşfet', 5, true),
  ('/aday-brand/shopping-bag.png', 'İyi Şeyler Burada', 6, true),
  ('/aday-brand/pets.png', 'Patili Dostlar', 7, true)
) AS seed(image_url, title, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.hero_posters);

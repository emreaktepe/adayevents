-- Bilgili Markalar modülü
-- Run once in Supabase SQL editor.

-- Admin kontrol fonksiyonu (sadece admin — moderator dahil değil)
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = check_user_id
      AND role = 'admin'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon, authenticated;

-- Aktif mezun üye kontrolü (indirim alanları için)
CREATE OR REPLACE FUNCTION public.is_active_alumni(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.alumni a
    WHERE a.user_id = check_user_id
      AND a.membership_status = 'active'
      AND a.admin_approval_status = 'approved'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_active_alumni(uuid) TO anon, authenticated;

-- Ayarlar tablosu (singleton)
CREATE TABLE IF NOT EXISTS public.bilgili_brand_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_fee numeric NOT NULL DEFAULT 2500,
  receipt_note text DEFAULT 'Ödeme açıklamasına ad soyadınızı ve marka adınızı yazınız. Ödemeyi yaptıktan sonra dekontunuzu yükleyerek başvurunuzu tamamlayabilirsiniz.',
  applications_open boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.users(id)
);

INSERT INTO public.bilgili_brand_settings (listing_fee)
SELECT 2500
WHERE NOT EXISTS (SELECT 1 FROM public.bilgili_brand_settings LIMIT 1);

-- Ana marka tablosu
CREATE TABLE IF NOT EXISTS public.bilgili_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tagline text,
  description text,
  logo_url text,
  cover_image_url text,
  category text NOT NULL DEFAULT 'diger',
  tags text[] DEFAULT '{}',
  website_url text,
  instagram text,
  linkedin text,
  twitter text,
  tiktok text,
  trade_chamber text,
  trade_registry_no text,
  founder_name text,
  graduation_year integer,
  faculty text,
  department text,
  listing_fee numeric,
  receipt_file_path text,
  payment_status text NOT NULL DEFAULT 'submitted'
    CHECK (payment_status IN ('pending', 'submitted', 'verified', 'rejected')),
  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'suspended')),
  admin_notes text,
  rejection_reason text,
  approved_by uuid REFERENCES public.users(id),
  approved_at timestamptz,
  is_featured boolean NOT NULL DEFAULT false,
  popup_market_participant boolean NOT NULL DEFAULT false,
  popup_event_id uuid REFERENCES public.events(id),
  member_offer_title text,
  member_offer_description text,
  member_discount_code text,
  member_offer_valid_until date,
  view_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_bilgili_brands_status ON public.bilgili_brands(status);
CREATE INDEX IF NOT EXISTS idx_bilgili_brands_user_id ON public.bilgili_brands(user_id);
CREATE INDEX IF NOT EXISTS idx_bilgili_brands_category ON public.bilgili_brands(category);
CREATE INDEX IF NOT EXISTS idx_bilgili_brands_popup ON public.bilgili_brands(popup_market_participant) WHERE popup_market_participant = true;

COMMENT ON TABLE public.bilgili_brands IS 'Bilgili Markalar — mezun marka başvuruları ve vitrin kayıtları';
COMMENT ON COLUMN public.bilgili_brands.trade_registry_no IS 'Sadece admin görür — public API/RLS ile filtrelenir';
COMMENT ON COLUMN public.bilgili_brands.member_discount_code IS 'Sadece aktif üyelere gösterilir';

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_bilgili_brands_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bilgili_brands_updated_at ON public.bilgili_brands;
CREATE TRIGGER bilgili_brands_updated_at
  BEFORE UPDATE ON public.bilgili_brands
  FOR EACH ROW EXECUTE FUNCTION public.set_bilgili_brands_updated_at();

-- RLS
ALTER TABLE public.bilgili_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bilgili_brand_settings ENABLE ROW LEVEL SECURITY;

-- Settings: herkes okuyabilir (ücret bilgisi), sadece admin günceller
DROP POLICY IF EXISTS "Anyone can read brand settings" ON public.bilgili_brand_settings;
CREATE POLICY "Anyone can read brand settings"
  ON public.bilgili_brand_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin can update brand settings" ON public.bilgili_brand_settings;
CREATE POLICY "Admin can update brand settings"
  ON public.bilgili_brand_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Brands SELECT: onaylı markalar herkese; kendi kayıtları sahibine; admin hepsini
DROP POLICY IF EXISTS "Public can read approved brands" ON public.bilgili_brands;
CREATE POLICY "Public can read approved brands"
  ON public.bilgili_brands FOR SELECT
  TO anon, authenticated
  USING (
    status = 'approved'
    OR user_id = auth.uid()
    OR public.is_admin(auth.uid())
  );

-- Brands INSERT: authenticated kullanıcı kendi adına
DROP POLICY IF EXISTS "Users can insert own brands" ON public.bilgili_brands;
CREATE POLICY "Users can insert own brands"
  ON public.bilgili_brands FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Brands UPDATE: sahip kendi markasını (onaylı dahil); admin hepsi
DROP POLICY IF EXISTS "Users can update own pending brands" ON public.bilgili_brands;
DROP POLICY IF EXISTS "Users can update own brands" ON public.bilgili_brands;
CREATE POLICY "Users can update own brands"
  ON public.bilgili_brands FOR UPDATE
  TO authenticated
  USING (
    (user_id = auth.uid() AND status IN ('draft', 'pending_review', 'rejected', 'approved'))
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    (user_id = auth.uid() AND status IN ('draft', 'pending_review', 'rejected', 'approved'))
    OR public.is_admin(auth.uid())
  );

-- Storage policies
DROP POLICY IF EXISTS "Authenticated can upload brand assets" ON storage.objects;
CREATE POLICY "Authenticated can upload brand assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'graduation-documents'
    AND (storage.foldername(name))[1] IN ('brand-logos', 'brand-covers', 'brand-receipts')
  );

DROP POLICY IF EXISTS "Authenticated can upload brand receipts" ON storage.objects;
CREATE POLICY "Authenticated can upload brand receipts"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'graduation-documents'
    AND (storage.foldername(name))[1] = 'brand-receipts'
  );

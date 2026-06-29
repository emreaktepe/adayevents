-- A DAY Platform — Initial Schema
-- Run once in Supabase SQL Editor for a fresh project.
-- Tables are created before helper functions that reference them.

-- ============================================================
-- Helper: updated_at trigger (no table dependencies)
-- ============================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================
-- users (extends auth.users)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  is_active boolean NOT NULL DEFAULT true,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS users_updated_at ON public.users;
CREATE TRIGGER users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- members
-- ============================================================

CREATE TABLE IF NOT EXISTS public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  city text,
  bio text,
  onboarding_status text NOT NULL DEFAULT 'not_started'
    CHECK (onboarding_status IN ('not_started', 'completed')),
  admin_approval_status text NOT NULL DEFAULT 'pending'
    CHECK (admin_approval_status IN ('pending', 'approved', 'rejected')),
  membership_status text NOT NULL DEFAULT 'pending'
    CHECK (membership_status IN ('active', 'inactive', 'pending')),
  admin_notes text,
  rejection_reason text,
  approved_by uuid REFERENCES public.users(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_members_user_id ON public.members(user_id);
CREATE INDEX IF NOT EXISTS idx_members_approval ON public.members(admin_approval_status);

DROP TRIGGER IF EXISTS members_updated_at ON public.members;
CREATE TRIGGER members_updated_at BEFORE UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- Helper functions (require users + members tables)
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = check_user_id AND role = 'admin'
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_active_member(check_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members m
    WHERE m.user_id = check_user_id
      AND m.membership_status = 'active'
      AND m.admin_approval_status = 'approved'
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_active_member(uuid) TO anon, authenticated;

-- ============================================================
-- RLS: users
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own ON public.users FOR SELECT
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own ON public.users FOR UPDATE
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS users_insert_own ON public.users;
CREATE POLICY users_insert_own ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- RLS: members
-- ============================================================

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS members_select_own ON public.members;
CREATE POLICY members_select_own ON public.members FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS members_insert_own ON public.members;
CREATE POLICY members_insert_own ON public.members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS members_update_own ON public.members;
CREATE POLICY members_update_own ON public.members FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- ============================================================
-- platform_settings (singleton)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_applications_open boolean NOT NULL DEFAULT true,
  membership_applications_open boolean NOT NULL DEFAULT true,
  brand_listing_fee_enabled boolean NOT NULL DEFAULT false,
  brand_listing_fee numeric NOT NULL DEFAULT 2500,
  receipt_note text DEFAULT 'Ödeme açıklamasına ad soyadınızı ve marka adınızı yazınız.',
  active_popup_campaign_title text DEFAULT 'A DAY Pop-Up Market',
  active_popup_event_id uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.users(id)
);

INSERT INTO public.platform_settings (brand_listing_fee_enabled)
SELECT false WHERE NOT EXISTS (SELECT 1 FROM public.platform_settings LIMIT 1);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY platform_settings_select ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY platform_settings_admin ON public.platform_settings FOR ALL
  USING (public.is_admin(auth.uid()));

-- ============================================================
-- brands
-- ============================================================

CREATE TABLE IF NOT EXISTS public.brands (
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
  show_founder_name boolean NOT NULL DEFAULT true,
  listing_fee numeric,
  receipt_file_path text,
  payment_status text NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'submitted', 'verified', 'rejected', 'not_required')),
  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'suspended')),
  admin_notes text,
  rejection_reason text,
  approved_by uuid REFERENCES public.users(id),
  approved_at timestamptz,
  is_featured boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_brands_user_id ON public.brands(user_id);
CREATE INDEX IF NOT EXISTS idx_brands_status ON public.brands(status);
CREATE INDEX IF NOT EXISTS idx_brands_slug ON public.brands(slug);

ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

CREATE POLICY brands_public_read ON public.brands FOR SELECT
  USING (status = 'approved' OR auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS brands_insert_own ON public.brands;
CREATE POLICY brands_insert_own ON public.brands FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND (public.is_active_member(auth.uid()) OR public.is_admin(auth.uid()))
  );

CREATE POLICY brands_update_own ON public.brands FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY brands_delete_admin ON public.brands FOR DELETE
  USING (public.is_admin(auth.uid()));

CREATE TRIGGER brands_updated_at BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- brand_gallery
-- ============================================================

CREATE TABLE IF NOT EXISTS public.brand_gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  storage_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_gallery_brand ON public.brand_gallery(brand_id);

ALTER TABLE public.brand_gallery ENABLE ROW LEVEL SECURITY;

CREATE POLICY brand_gallery_public ON public.brand_gallery FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND (b.status = 'approved' OR b.user_id = auth.uid()))
    OR public.is_admin(auth.uid())
  );

CREATE POLICY brand_gallery_owner ON public.brand_gallery FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

-- ============================================================
-- brand_products
-- ============================================================

CREATE TABLE IF NOT EXISTS public.brand_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  image_url text,
  price_display text,
  sales_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_products_brand ON public.brand_products(brand_id);

ALTER TABLE public.brand_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY brand_products_public ON public.brand_products FOR SELECT
  USING (
    is_active AND EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.status = 'approved')
    OR EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY brand_products_owner ON public.brand_products FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

-- ============================================================
-- brand_sales_channels
-- ============================================================

CREATE TABLE IF NOT EXISTS public.brand_sales_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  label text NOT NULL,
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_sales_channels_brand ON public.brand_sales_channels(brand_id);

ALTER TABLE public.brand_sales_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY brand_sales_channels_public ON public.brand_sales_channels FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.status = 'approved')
    OR EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY brand_sales_channels_owner ON public.brand_sales_channels FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

-- ============================================================
-- brand_campaigns
-- ============================================================

CREATE TABLE IF NOT EXISTS public.brand_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  discount_code text,
  valid_until date,
  event_id uuid,
  visibility text NOT NULL DEFAULT 'members_only'
    CHECK (visibility IN ('members_only', 'public')),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_campaigns_brand ON public.brand_campaigns(brand_id);

ALTER TABLE public.brand_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY brand_campaigns_public ON public.brand_campaigns FOR SELECT
  USING (
    (status = 'active' AND visibility = 'public' AND EXISTS (
      SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.status = 'approved'
    ))
    OR (status = 'active' AND visibility = 'members_only' AND public.is_active_member(auth.uid()) AND EXISTS (
      SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.status = 'approved'
    ))
    OR EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY brand_campaigns_owner ON public.brand_campaigns FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

-- ============================================================
-- events
-- ============================================================

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  start_date timestamptz NOT NULL,
  end_date timestamptz,
  location text,
  venue text,
  cover_image_url text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
  max_brand_slots integer,
  brand_applications_open boolean NOT NULL DEFAULT false,
  public_registration_open boolean NOT NULL DEFAULT false,
  max_attendees integer,
  price numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_events_start ON public.events(start_date);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE POLICY events_public ON public.events FOR SELECT
  USING (status = 'published' OR public.is_admin(auth.uid()));

CREATE POLICY events_admin ON public.events FOR ALL
  USING (public.is_admin(auth.uid()));

CREATE TRIGGER events_updated_at BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- FK for platform_settings after events exists
ALTER TABLE public.platform_settings
  DROP CONSTRAINT IF EXISTS platform_settings_active_popup_event_id_fkey;
ALTER TABLE public.platform_settings
  ADD CONSTRAINT platform_settings_active_popup_event_id_fkey
  FOREIGN KEY (active_popup_event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.brand_campaigns
  DROP CONSTRAINT IF EXISTS brand_campaigns_event_id_fkey;
ALTER TABLE public.brand_campaigns
  ADD CONSTRAINT brand_campaigns_event_id_fkey
  FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

-- ============================================================
-- event_brand_applications
-- ============================================================

CREATE TABLE IF NOT EXISTS public.event_brand_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  booth_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, brand_id)
);

CREATE INDEX IF NOT EXISTS idx_event_brand_apps_event ON public.event_brand_applications(event_id);
CREATE INDEX IF NOT EXISTS idx_event_brand_apps_brand ON public.event_brand_applications(brand_id);

ALTER TABLE public.event_brand_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_brand_apps_select ON public.event_brand_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY event_brand_apps_insert ON public.event_brand_applications FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.user_id = auth.uid() AND b.status = 'approved')
  );

CREATE POLICY event_brand_apps_admin ON public.event_brand_applications FOR ALL
  USING (public.is_admin(auth.uid()));

-- ============================================================
-- event_registrations
-- ============================================================

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  status text NOT NULL DEFAULT 'registered'
    CHECK (status IN ('registered', 'waitlist', 'cancelled', 'attended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_regs_event ON public.event_registrations(event_id);

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_regs_select ON public.event_registrations FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY event_regs_insert ON public.event_registrations FOR INSERT
  WITH CHECK (true);

CREATE POLICY event_regs_admin ON public.event_registrations FOR ALL
  USING (public.is_admin(auth.uid()));

-- ============================================================
-- member_favorites
-- ============================================================

CREATE TABLE IF NOT EXISTS public.member_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, brand_id)
);

CREATE INDEX IF NOT EXISTS idx_member_favorites_member ON public.member_favorites(member_id);

ALTER TABLE public.member_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY member_favorites_own ON public.member_favorites FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.members m WHERE m.id = member_id AND m.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

-- ============================================================
-- engagement_events
-- ============================================================

CREATE TABLE IF NOT EXISTS public.engagement_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL
    CHECK (event_type IN ('brand_view', 'campaign_click', 'sales_channel_click', 'favorite_add', 'event_register')),
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_engagement_type ON public.engagement_events(event_type);
CREATE INDEX IF NOT EXISTS idx_engagement_brand ON public.engagement_events(brand_id);
CREATE INDEX IF NOT EXISTS idx_engagement_created ON public.engagement_events(created_at);

ALTER TABLE public.engagement_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY engagement_insert ON public.engagement_events FOR INSERT WITH CHECK (true);
CREATE POLICY engagement_admin ON public.engagement_events FOR SELECT
  USING (public.is_admin(auth.uid()));

-- ============================================================
-- contact_form_submissions
-- ============================================================

CREATE TABLE IF NOT EXISTS public.contact_form_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  source text NOT NULL DEFAULT 'contact_form',
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'resolved')),
  admin_notes text,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS contact_form_submissions_updated_at ON public.contact_form_submissions;
CREATE TRIGGER contact_form_submissions_updated_at BEFORE UPDATE ON public.contact_form_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.contact_form_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY contact_insert ON public.contact_form_submissions FOR INSERT WITH CHECK (true);
CREATE POLICY contact_admin ON public.contact_form_submissions FOR ALL
  USING (public.is_admin(auth.uid()));

-- ============================================================
-- RPCs
-- ============================================================

CREATE OR REPLACE FUNCTION public.increment_brand_view_count(brand_slug text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.brands SET view_count = view_count + 1 WHERE slug = brand_slug AND status = 'approved';
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_brand_view_count(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_pending_members_count()
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COUNT(*)::integer FROM public.members WHERE admin_approval_status = 'pending';
$$;
GRANT EXECUTE ON FUNCTION public.get_pending_members_count() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_engagement_summary(days_back integer DEFAULT 30)
RETURNS TABLE (
  event_type text,
  event_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT e.event_type, COUNT(*)::bigint AS event_count
  FROM public.engagement_events e
  WHERE e.created_at >= now() - (days_back || ' days')::interval
  GROUP BY e.event_type
  ORDER BY event_count DESC;
$$;
GRANT EXECUTE ON FUNCTION public.get_engagement_summary(integer) TO authenticated;

-- ============================================================
-- Storage buckets + RLS policies
-- brand-assets: public read, authenticated upload to own folder
-- receipts: private, brand owner + admin
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'brand-assets',
  'brand-assets',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- brand-assets policies
DROP POLICY IF EXISTS "brand_assets_public_read" ON storage.objects;
CREATE POLICY "brand_assets_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "brand_assets_owner_insert" ON storage.objects;
CREATE POLICY "brand_assets_owner_insert" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'brands'
    AND (storage.foldername(name))[3] = auth.uid()::text
  );

DROP POLICY IF EXISTS "brand_assets_owner_update" ON storage.objects;
CREATE POLICY "brand_assets_owner_update" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[3] = auth.uid()::text
  );

DROP POLICY IF EXISTS "brand_assets_owner_delete" ON storage.objects;
CREATE POLICY "brand_assets_owner_delete" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[3] = auth.uid()::text
  );

-- receipts policies
DROP POLICY IF EXISTS "receipts_owner_insert" ON storage.objects;
CREATE POLICY "receipts_owner_insert" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = 'brand-receipts'
    AND EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id::text = (storage.foldername(name))[2]
        AND (b.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "receipts_owner_read" ON storage.objects;
CREATE POLICY "receipts_owner_read" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = 'brand-receipts'
    AND EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id::text = (storage.foldername(name))[2]
        AND (b.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "receipts_owner_update" ON storage.objects;
CREATE POLICY "receipts_owner_update" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = 'brand-receipts'
    AND EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id::text = (storage.foldername(name))[2]
        AND (b.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "receipts_owner_delete" ON storage.objects;
CREATE POLICY "receipts_owner_delete" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = 'brand-receipts'
    AND EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id::text = (storage.foldername(name))[2]
        AND (b.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

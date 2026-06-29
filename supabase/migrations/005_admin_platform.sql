-- A DAY Admin platform extensions (pop-up campaign, event moderation, registrations)

-- ============================================================
-- platform_settings: pop-up campaign columns
-- ============================================================

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS popup_campaign_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS popup_cta_visible boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS popup_brand_applications_open boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS popup_brand_event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS popup_public_event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS popup_brand_event_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS popup_public_event_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS popup_campaign_dates text;

-- Sync active_popup_event_id with popup_brand_event_id when brand event is set
CREATE OR REPLACE FUNCTION public.sync_active_popup_event_id()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.popup_brand_event_id IS NOT NULL THEN
    NEW.active_popup_event_id := NEW.popup_brand_event_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS platform_settings_sync_popup ON public.platform_settings;
CREATE TRIGGER platform_settings_sync_popup
  BEFORE INSERT OR UPDATE OF popup_brand_event_id ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.sync_active_popup_event_id();

-- ============================================================
-- events: extended fields for admin + pop-up automation
-- ============================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS popup_event_role text
    CHECK (popup_event_role IS NULL OR popup_event_role IN ('brand_application', 'public_visitor')),
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'social',
  ADD COLUMN IF NOT EXISTS type text DEFAULT 'public'
    CHECK (type IS NULL OR type IN ('public', 'members_only')),
  ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_attendee_count boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS custom_fields jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS requires_receipt boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS receipt_note text,
  ADD COLUMN IF NOT EXISTS payment_description text,
  ADD COLUMN IF NOT EXISTS allow_waitlist boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS registration_required boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS registration_deadline timestamptz,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_events_popup_role ON public.events(popup_event_role);

-- ============================================================
-- event_registrations: moderation fields
-- ============================================================

ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS extra_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS receipt_file_path text;

-- ============================================================
-- Storage: event covers + registration receipts
-- ============================================================

DROP POLICY IF EXISTS "brand_assets_events_insert" ON storage.objects;
CREATE POLICY "brand_assets_events_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'events'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS "brand_assets_events_update" ON storage.objects;
CREATE POLICY "brand_assets_events_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'events'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS "brand_assets_events_delete" ON storage.objects;
CREATE POLICY "brand_assets_events_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (storage.foldername(name))[1] = 'events'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS "receipts_event_reg_insert" ON storage.objects;
CREATE POLICY "receipts_event_reg_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = 'event-registrations'
  );

DROP POLICY IF EXISTS "receipts_event_reg_read" ON storage.objects;
CREATE POLICY "receipts_event_reg_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = 'event-registrations'
    AND public.is_admin(auth.uid())
  );

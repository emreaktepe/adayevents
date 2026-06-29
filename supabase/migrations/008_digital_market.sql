-- A DAY Events — Dijital Pop-Up Market (v1)
-- Tek konseptli dijital pazar: admin onaylı markaları stant olarak seçip sıralar,
-- ziyaretçi canlı yayındaki sahnede gezer.

-- ============================================================
-- digital_market_config: tek satır genel ayar
-- ============================================================

CREATE TABLE IF NOT EXISTS public.digital_market_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'A DAY Events Pop-Up Sokağı',
  subtitle text,
  is_live boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL
);

ALTER TABLE public.digital_market_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS digital_market_config_public_read ON public.digital_market_config;
CREATE POLICY digital_market_config_public_read ON public.digital_market_config FOR SELECT
  USING (true);

DROP POLICY IF EXISTS digital_market_config_admin_all ON public.digital_market_config;
CREATE POLICY digital_market_config_admin_all ON public.digital_market_config FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Başlangıç satırı (yoksa)
INSERT INTO public.digital_market_config (title, subtitle, is_live)
SELECT 'A DAY Events Pop-Up Sokağı', 'Yerel ve butik markaları dijital pazarda keşfet', false
WHERE NOT EXISTS (SELECT 1 FROM public.digital_market_config);

-- ============================================================
-- digital_market_booths: sahnedeki stantlar (marka kürasyonu)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.digital_market_booths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  accent_color text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (brand_id)
);

CREATE INDEX IF NOT EXISTS idx_digital_market_booths_order ON public.digital_market_booths(sort_order);

ALTER TABLE public.digital_market_booths ENABLE ROW LEVEL SECURITY;

-- Aktif stantları herkes okuyabilir; adminler hepsini görür
DROP POLICY IF EXISTS digital_market_booths_public_read ON public.digital_market_booths;
CREATE POLICY digital_market_booths_public_read ON public.digital_market_booths FOR SELECT
  USING (is_active OR public.is_admin(auth.uid()));

-- Sadece adminler yönetir
DROP POLICY IF EXISTS digital_market_booths_admin_all ON public.digital_market_booths;
CREATE POLICY digital_market_booths_admin_all ON public.digital_market_booths FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

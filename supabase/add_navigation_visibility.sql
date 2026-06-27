-- Navigasyon görünürlük matrisi
-- Run once in Supabase SQL editor.

CREATE TABLE IF NOT EXISTS public.site_navigation_pages (
  key text PRIMARY KEY,
  label text NOT NULL,
  path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  match_prefix boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_navigation_visibility (
  page_key text NOT NULL REFERENCES public.site_navigation_pages(key) ON DELETE CASCADE,
  audience text NOT NULL CHECK (audience IN ('guest', 'admin', 'moderator', 'alumni', 'student')),
  is_visible boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.users(id),
  PRIMARY KEY (page_key, audience)
);

COMMENT ON TABLE public.site_navigation_pages IS 'Header navigasyon sayfaları kaydı';
COMMENT ON TABLE public.site_navigation_visibility IS 'Sayfa x kullanıcı tipi görünürlük matrisi';

-- Seed pages
INSERT INTO public.site_navigation_pages (key, label, path, sort_order, match_prefix) VALUES
  ('home', 'Ana Sayfa', '/', 1, false),
  ('dashboard', 'Dashboard', '/dashboard', 2, true),
  ('news', 'Haberler', '/news', 3, true),
  ('events', 'Etkinlikler', '/events', 4, true),
  ('bilgili-markalar', 'Bilgili Markalar', '/bilgili-markalar', 5, true),
  ('bilgi-arsiv', 'Bilgi Arşiv', '/bilgi-arsiv', 6, false),
  ('alumni', 'Mezunlar', '/alumni', 7, true),
  ('jobs', 'Kariyer', '/jobs', 8, true),
  ('forum', 'Forum', '/forum', 9, true),
  ('about', 'Hakkımızda', '/kurumsal/hakkimizda', 10, false)
ON CONFLICT (key) DO NOTHING;

-- Seed visibility defaults (matches current Header behavior)
INSERT INTO public.site_navigation_visibility (page_key, audience, is_visible) VALUES
  -- home: all visible
  ('home', 'guest', true), ('home', 'admin', true), ('home', 'moderator', true), ('home', 'alumni', true), ('home', 'student', true),
  -- dashboard: guest hidden
  ('dashboard', 'guest', false), ('dashboard', 'admin', true), ('dashboard', 'moderator', true), ('dashboard', 'alumni', true), ('dashboard', 'student', true),
  -- news: all visible
  ('news', 'guest', true), ('news', 'admin', true), ('news', 'moderator', true), ('news', 'alumni', true), ('news', 'student', true),
  -- events: all visible
  ('events', 'guest', true), ('events', 'admin', true), ('events', 'moderator', true), ('events', 'alumni', true), ('events', 'student', true),
  -- bilgili-markalar: all visible
  ('bilgili-markalar', 'guest', true), ('bilgili-markalar', 'admin', true), ('bilgili-markalar', 'moderator', true), ('bilgili-markalar', 'alumni', true), ('bilgili-markalar', 'student', true),
  -- bilgi-arsiv: all visible (public vitrin)
  ('bilgi-arsiv', 'guest', true), ('bilgi-arsiv', 'admin', true), ('bilgi-arsiv', 'moderator', true), ('bilgi-arsiv', 'alumni', true), ('bilgi-arsiv', 'student', true),
  -- alumni: guest hidden
  ('alumni', 'guest', false), ('alumni', 'admin', true), ('alumni', 'moderator', true), ('alumni', 'alumni', true), ('alumni', 'student', true),
  -- jobs: guest hidden
  ('jobs', 'guest', false), ('jobs', 'admin', true), ('jobs', 'moderator', true), ('jobs', 'alumni', true), ('jobs', 'student', true),
  -- forum: guest hidden
  ('forum', 'guest', false), ('forum', 'admin', true), ('forum', 'moderator', true), ('forum', 'alumni', true), ('forum', 'student', true),
  -- about: all visible
  ('about', 'guest', true), ('about', 'admin', true), ('about', 'moderator', true), ('about', 'alumni', true), ('about', 'student', true)
ON CONFLICT (page_key, audience) DO NOTHING;

-- RLS
ALTER TABLE public.site_navigation_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_navigation_visibility ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read navigation pages" ON public.site_navigation_pages;
CREATE POLICY "Anyone can read navigation pages"
  ON public.site_navigation_pages FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Anyone can read navigation visibility" ON public.site_navigation_visibility;
CREATE POLICY "Anyone can read navigation visibility"
  ON public.site_navigation_visibility FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin can update navigation visibility" ON public.site_navigation_visibility;
CREATE POLICY "Admin can update navigation visibility"
  ON public.site_navigation_visibility FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admin can insert navigation visibility" ON public.site_navigation_visibility;
CREATE POLICY "Admin can insert navigation visibility"
  ON public.site_navigation_visibility FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- RPC: upsert single visibility cell
CREATE OR REPLACE FUNCTION public.upsert_navigation_visibility(
  p_page_key text,
  p_audience text,
  p_is_visible boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.site_navigation_visibility (page_key, audience, is_visible, updated_at, updated_by)
  VALUES (p_page_key, p_audience, p_is_visible, now(), auth.uid())
  ON CONFLICT (page_key, audience)
  DO UPDATE SET
    is_visible = EXCLUDED.is_visible,
    updated_at = now(),
    updated_by = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_navigation_visibility(text, text, boolean) TO authenticated;

-- RPC: reset all visibility to defaults
CREATE OR REPLACE FUNCTION public.reset_navigation_visibility_defaults()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  DELETE FROM public.site_navigation_visibility;

  INSERT INTO public.site_navigation_visibility (page_key, audience, is_visible, updated_by) VALUES
    ('home', 'guest', true, auth.uid()), ('home', 'admin', true, auth.uid()), ('home', 'moderator', true, auth.uid()), ('home', 'alumni', true, auth.uid()), ('home', 'student', true, auth.uid()),
    ('dashboard', 'guest', false, auth.uid()), ('dashboard', 'admin', true, auth.uid()), ('dashboard', 'moderator', true, auth.uid()), ('dashboard', 'alumni', true, auth.uid()), ('dashboard', 'student', true, auth.uid()),
    ('news', 'guest', true, auth.uid()), ('news', 'admin', true, auth.uid()), ('news', 'moderator', true, auth.uid()), ('news', 'alumni', true, auth.uid()), ('news', 'student', true, auth.uid()),
    ('events', 'guest', true, auth.uid()), ('events', 'admin', true, auth.uid()), ('events', 'moderator', true, auth.uid()), ('events', 'alumni', true, auth.uid()), ('events', 'student', true, auth.uid()),
    ('bilgili-markalar', 'guest', true, auth.uid()), ('bilgili-markalar', 'admin', true, auth.uid()), ('bilgili-markalar', 'moderator', true, auth.uid()), ('bilgili-markalar', 'alumni', true, auth.uid()), ('bilgili-markalar', 'student', true, auth.uid()),
    ('bilgi-arsiv', 'guest', true, auth.uid()), ('bilgi-arsiv', 'admin', true, auth.uid()), ('bilgi-arsiv', 'moderator', true, auth.uid()), ('bilgi-arsiv', 'alumni', true, auth.uid()), ('bilgi-arsiv', 'student', true, auth.uid()),
    ('alumni', 'guest', false, auth.uid()), ('alumni', 'admin', true, auth.uid()), ('alumni', 'moderator', true, auth.uid()), ('alumni', 'alumni', true, auth.uid()), ('alumni', 'student', true, auth.uid()),
    ('jobs', 'guest', false, auth.uid()), ('jobs', 'admin', true, auth.uid()), ('jobs', 'moderator', true, auth.uid()), ('jobs', 'alumni', true, auth.uid()), ('jobs', 'student', true, auth.uid()),
    ('forum', 'guest', false, auth.uid()), ('forum', 'admin', true, auth.uid()), ('forum', 'moderator', true, auth.uid()), ('forum', 'alumni', true, auth.uid()), ('forum', 'student', true, auth.uid()),
    ('about', 'guest', true, auth.uid()), ('about', 'admin', true, auth.uid()), ('about', 'moderator', true, auth.uid()), ('about', 'alumni', true, auth.uid()), ('about', 'student', true, auth.uid());
END;
$$;

GRANT EXECUTE ON FUNCTION public.reset_navigation_visibility_defaults() TO authenticated;

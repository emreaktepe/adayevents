-- Misafir navbar görünürlüğü (guest_menu audience)
-- Run once in Supabase SQL editor.

ALTER TABLE public.site_navigation_visibility
  DROP CONSTRAINT IF EXISTS site_navigation_visibility_audience_check;

ALTER TABLE public.site_navigation_visibility
  ADD CONSTRAINT site_navigation_visibility_audience_check
  CHECK (audience IN ('guest', 'guest_menu', 'admin', 'moderator', 'alumni', 'student'));

-- Varsayılan: misafir menüsünde tüm sayfalar görünür
INSERT INTO public.site_navigation_visibility (page_key, audience, is_visible)
SELECT key, 'guest_menu', true
FROM public.site_navigation_pages
ON CONFLICT (page_key, audience) DO NOTHING;

-- reset_navigation_visibility_defaults güncelle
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
    ('home', 'guest', true, auth.uid()), ('home', 'guest_menu', true, auth.uid()), ('home', 'admin', true, auth.uid()), ('home', 'moderator', true, auth.uid()), ('home', 'alumni', true, auth.uid()), ('home', 'student', true, auth.uid()),
    ('dashboard', 'guest', false, auth.uid()), ('dashboard', 'guest_menu', true, auth.uid()), ('dashboard', 'admin', true, auth.uid()), ('dashboard', 'moderator', true, auth.uid()), ('dashboard', 'alumni', true, auth.uid()), ('dashboard', 'student', true, auth.uid()),
    ('news', 'guest', true, auth.uid()), ('news', 'guest_menu', true, auth.uid()), ('news', 'admin', true, auth.uid()), ('news', 'moderator', true, auth.uid()), ('news', 'alumni', true, auth.uid()), ('news', 'student', true, auth.uid()),
    ('events', 'guest', true, auth.uid()), ('events', 'guest_menu', true, auth.uid()), ('events', 'admin', true, auth.uid()), ('events', 'moderator', true, auth.uid()), ('events', 'alumni', true, auth.uid()), ('events', 'student', true, auth.uid()),
    ('bilgili-markalar', 'guest', true, auth.uid()), ('bilgili-markalar', 'guest_menu', true, auth.uid()), ('bilgili-markalar', 'admin', true, auth.uid()), ('bilgili-markalar', 'moderator', true, auth.uid()), ('bilgili-markalar', 'alumni', true, auth.uid()), ('bilgili-markalar', 'student', true, auth.uid()),
    ('bilgi-arsiv', 'guest', true, auth.uid()), ('bilgi-arsiv', 'guest_menu', true, auth.uid()), ('bilgi-arsiv', 'admin', true, auth.uid()), ('bilgi-arsiv', 'moderator', true, auth.uid()), ('bilgi-arsiv', 'alumni', true, auth.uid()), ('bilgi-arsiv', 'student', true, auth.uid()),
    ('alumni', 'guest', false, auth.uid()), ('alumni', 'guest_menu', true, auth.uid()), ('alumni', 'admin', true, auth.uid()), ('alumni', 'moderator', true, auth.uid()), ('alumni', 'alumni', true, auth.uid()), ('alumni', 'student', true, auth.uid()),
    ('jobs', 'guest', false, auth.uid()), ('jobs', 'guest_menu', true, auth.uid()), ('jobs', 'admin', true, auth.uid()), ('jobs', 'moderator', true, auth.uid()), ('jobs', 'alumni', true, auth.uid()), ('jobs', 'student', true, auth.uid()),
    ('forum', 'guest', false, auth.uid()), ('forum', 'guest_menu', true, auth.uid()), ('forum', 'admin', true, auth.uid()), ('forum', 'moderator', true, auth.uid()), ('forum', 'alumni', true, auth.uid()), ('forum', 'student', true, auth.uid()),
    ('about', 'guest', true, auth.uid()), ('about', 'guest_menu', true, auth.uid()), ('about', 'admin', true, auth.uid()), ('about', 'moderator', true, auth.uid()), ('about', 'alumni', true, auth.uid()), ('about', 'student', true, auth.uid());
END;
$$;

-- Profilde arşiv gösterimi: onaylı + show_on_profile fotoğrafı olan kullanıcılar için tercihi aç
-- Run once after add_bilgi_archive.sql

UPDATE public.communication_preferences cp
SET archive_visible_on_profile = true
WHERE EXISTS (
  SELECT 1
  FROM public.bilgi_archive_items b
  WHERE b.user_id = cp.user_id
    AND b.status = 'approved'
    AND b.show_on_profile = true
    AND b.consent_for_project = true
);

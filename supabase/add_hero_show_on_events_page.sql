-- Hero görselinin Etkinlikler sayfasında gösterilip gösterilmeyeceği
ALTER TABLE hero_slides
ADD COLUMN IF NOT EXISTS show_on_events_page boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN hero_slides.show_on_events_page IS 'true ise görsel /events sayfası hero alanında gösterilir';

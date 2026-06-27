-- Etkinlik sayfasında katılımcı sayısının gösterilip gösterilmeyeceğini kontrol eder
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS show_attendee_count boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.events.show_attendee_count IS
  'true ise etkinlik listesinde kayıtlı katılımcı sayısı gösterilir';

-- =====================================================================
-- Profil duzenleme ve Mezun Kutuphanesi icin eksik kolonlari ekler.
-- Supabase SQL Editor'da TEK SEFER calistirin. Idempotent (tekrar
-- calistirilsa da zarar vermez, "IF NOT EXISTS" kullanir).
-- =====================================================================

-- 1) Alumni tablosunda profil duzenlemede yazilan kolonlar
ALTER TABLE alumni
  ADD COLUMN IF NOT EXISTS maiden_name          text,
  ADD COLUMN IF NOT EXISTS gender               text,
  ADD COLUMN IF NOT EXISTS nationality          text,
  ADD COLUMN IF NOT EXISTS tc_no                text,
  ADD COLUMN IF NOT EXISTS student_number       text,
  ADD COLUMN IF NOT EXISTS faculty              text,
  ADD COLUMN IF NOT EXISTS department           text,
  ADD COLUMN IF NOT EXISTS program              text,
  ADD COLUMN IF NOT EXISTS graduation_year      integer,
  ADD COLUMN IF NOT EXISTS degree               text,
  ADD COLUMN IF NOT EXISTS current_job          jsonb,
  ADD COLUMN IF NOT EXISTS linkedin_url         text,
  ADD COLUMN IF NOT EXISTS website              text,
  ADD COLUMN IF NOT EXISTS instagram_url        text,
  ADD COLUMN IF NOT EXISTS twitter_url          text,
  ADD COLUMN IF NOT EXISTS youtube_url          text,
  ADD COLUMN IF NOT EXISTS bio                  text,
  ADD COLUMN IF NOT EXISTS profile_photo        text,
  ADD COLUMN IF NOT EXISTS reference_member_ids text,
  ADD COLUMN IF NOT EXISTS kvkk_accepted        boolean DEFAULT false;

-- 2) communication_preferences tablosunda profil tercih kolonlari
ALTER TABLE communication_preferences
  ADD COLUMN IF NOT EXISTS alumni_directory_visible     boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS contact_info_visible         boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS profile_photo_visible        boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS phone_number_visible         boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_notifications          boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS sms_notifications            boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS newsletter_subscription      boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS event_notifications          boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS job_notifications            boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS profile_public               boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS marketing_communications     boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS data_processing_consent      boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_conditions_accepted    boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS privacy_policy_accepted      boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS directory_opt_out_at         timestamptz,
  ADD COLUMN IF NOT EXISTS consent_date                 timestamptz DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at                   timestamptz DEFAULT NOW();

-- 3) PostgREST'in sema cache'ini yenilemesi icin sinyal gonder.
-- Aksi halde "Could not find the 'X' column ... in the schema cache"
-- hatasi 1-2 dakika daha gorulebilir.
NOTIFY pgrst, 'reload schema';

-- Kontrol: Alumni tablosundaki mevcut kolonlari listeler.
-- SELECT column_name FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'alumni'
-- ORDER BY ordinal_position;

-- Mezun Kütüphanesinden çıkış yapan kullanıcıların 1 hafta süreyle
-- tekrar görünürlüğü açamamasını sağlayan kilit alanı.
-- Supabase SQL Editor'da çalıştırın.

-- directory_opt_out_at: Kullanıcının kütüphaneden son çıkış zamanı.
-- NULL ise kullanıcı hiç çıkış yapmamış veya kilit süresi geçtikten sonra
-- tekrar görünür hale gelmiştir.
ALTER TABLE communication_preferences
ADD COLUMN IF NOT EXISTS directory_opt_out_at TIMESTAMPTZ DEFAULT NULL;

-- Mevcut görünür kullanıcılar için NULL olarak kalmasını garanti et
UPDATE communication_preferences
SET directory_opt_out_at = NULL
WHERE alumni_directory_visible = true
  AND directory_opt_out_at IS NOT NULL;

-- Yorum:
-- Uygulama mantığı:
--   * Kullanıcı kütüphaneden çıkarken (alumni_directory_visible -> false)
--     directory_opt_out_at = now() set edilir.
--   * Kullanıcı tekrar görünür olmak istediğinde
--     (alumni_directory_visible: false -> true) eğer
--     now() < directory_opt_out_at + interval '7 days' ise işlem engellenir.
--   * 7 gün dolduktan sonra tekrar görünür olunduğunda alan NULL'a çekilir.

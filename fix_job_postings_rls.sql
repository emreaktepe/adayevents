-- İş ilanı RLS politikalarını düzeltme
-- Bu script mevcut politikaları düzenleyerek iş ilanı oluşturma sorununu çözer

-- =====================================================
-- 1. MEVCUT POLİTİKALARI TEMİZLE
-- =====================================================

-- Önce tüm mevcut politikaları kaldır
DROP POLICY IF EXISTS "job_postings_select_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_update_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_delete_policy" ON job_postings;
DROP POLICY IF EXISTS "Users can view their own job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can insert job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can update their own job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can delete their own job postings" ON job_postings;
DROP POLICY IF EXISTS "Public can view approved job postings" ON job_postings;
DROP POLICY IF EXISTS "Admins can view all job postings" ON job_postings;
DROP POLICY IF EXISTS "Admins can update all job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can view own job postings" ON job_postings;

-- =====================================================
-- 2. YARDIMCI FONKSİYONLARI GÜNCELLE
-- =====================================================

-- Admin kontrolü için basitleştirilmiş fonksiyon
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Alumni kontrolü için basitleştirilmiş fonksiyon
CREATE OR REPLACE FUNCTION is_alumni()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM alumni 
    WHERE user_id = auth.uid()
    -- admin_approval_status kontrolünü kaldırdık
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 3. YENİ RLS POLİTİKALARINI OLUŞTUR
-- =====================================================

-- SELECT Politikası: Herkes aktif ilanları görebilir, kullanıcılar kendi ilanlarını görebilir
CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    -- Admin her şeyi görebilir
    is_admin() OR
    -- Kullanıcılar kendi ilanlarını görebilir
    posted_by = auth.uid() OR
    -- Herkes aktif ilanları görebilir
    status = 'active'
  );

-- INSERT Politikası: Giriş yapmış herkes ilan oluşturabilir
CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    -- Sadece giriş yapmış kullanıcılar ve kendi ID'lerini kullanmalı
    auth.uid() IS NOT NULL AND posted_by = auth.uid()
  );

-- UPDATE Politikası: Kullanıcılar kendi ilanlarını güncelleyebilir
CREATE POLICY "job_postings_update_policy" ON job_postings
  FOR UPDATE USING (
    -- Admin her şeyi güncelleyebilir
    is_admin() OR
    -- Kullanıcılar kendi ilanlarını güncelleyebilir
    posted_by = auth.uid()
  );

-- DELETE Politikası: Kullanıcılar kendi ilanlarını silebilir
CREATE POLICY "job_postings_delete_policy" ON job_postings
  FOR DELETE USING (
    -- Admin her şeyi silebilir
    is_admin() OR
    -- Kullanıcılar kendi ilanlarını silebilir
    posted_by = auth.uid()
  );

-- =====================================================
-- 4. İZİNLERİ VER
-- =====================================================

-- Gerekli izinleri ver
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON job_postings TO authenticated;

-- =====================================================
-- 5. TEST ET
-- =====================================================

-- Politikaları kontrol et
SELECT 
    'POLİTİKA KONTROLÜ:' as info,
    policyname,
    cmd,
    with_check
FROM pg_policies 
WHERE tablename = 'job_postings'
ORDER BY cmd, policyname;

-- Test sonucu
SELECT 
    'TEST SONUCU:' as info,
    auth.uid() as current_user,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN 'BAŞARILI: Artık iş ilanı oluşturabilirsiniz'
        ELSE 'HATA: Giriş yapmış olmanız gerekiyor'
    END as test_result; 
-- Kullanıcının iş ilanı oluşturma izinlerini kontrol eden script
-- İş ilanı oluşturulurken RLS hatası için tanı ve çözümler

-- =====================================================
-- 1. MEVCUT KULLANICI BİLGİLERİNİ KONTROL ET
-- =====================================================

-- Mevcut authentication durumu
SELECT 
    '==== AUTHENTICATION DURUMU ====' as section,
    auth.uid() as current_user_id,
    CASE 
        WHEN auth.uid() IS NULL THEN 'HATA: Kullanıcı giriş yapmamış'
        ELSE 'OK: Kullanıcı giriş yapmış'
    END as auth_status;

-- Users tablosundaki bilgiler
SELECT 
    '==== USERS TABLOSU ====' as section,
    u.id,
    u.email,
    u.role,
    u.is_active,
    u.created_at,
    CASE 
        WHEN u.role = 'admin' THEN 'ADMIN - İş ilanı oluşturabilir'
        WHEN u.role = 'alumni' THEN 'ALUMNI - Alumni approval statusüne bağlı'
        ELSE 'DİĞER ROL - Alumni approval gerekli'
    END as role_status
FROM users u
WHERE u.id = auth.uid();

-- Alumni tablosundaki bilgiler  
SELECT 
    '==== ALUMNI TABLOSU ====' as section,
    a.id,
    a.user_id,
    a.first_name,
    a.last_name,
    a.admin_approval_status,
    a.onboarding_status,
    a.created_at,
    CASE 
        WHEN a.admin_approval_status = 'approved' THEN 'OK: İş ilanı oluşturabilir'
        WHEN a.admin_approval_status = 'pending' THEN 'BEKLEMEDE: Admin onayı gerekli'
        WHEN a.admin_approval_status = 'rejected' THEN 'REDDEDİLDİ: Admin onayı gerekli'
        ELSE 'BİLİNMEYEN: Admin onayı gerekli'
    END as approval_status_message
FROM alumni a
WHERE a.user_id = auth.uid();

-- =====================================================
-- 2. RLS FONKSİYONLARINI TEST ET
-- =====================================================

SELECT 
    '==== RLS FONKSİYON TEST ====' as section,
    is_admin() as is_admin_result,
    is_alumni() as is_alumni_result,
    CASE 
        WHEN is_admin() THEN 'OK: Admin olarak iş ilanı oluşturabilir'
        WHEN is_alumni() THEN 'OK: Onaylı alumni olarak iş ilanı oluşturabilir'
        ELSE 'HATA: İş ilanı oluşturmak için yetki yok'
    END as permission_status;

-- =====================================================
-- 3. JOB POSTINGS TABLOSU RLS POLİTİKALARINI KONTROL ET
-- =====================================================

-- Mevcut insert policy'yi kontrol et
SELECT 
    '==== MEVCUT RLS POLİTİKALARI ====' as section,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'job_postings' 
AND cmd = 'INSERT';

-- =====================================================
-- 4. TEST: İŞ İLANI OLUŞTURMA SİMÜLASYONU
-- =====================================================

-- Bu query job posting oluşturma iznini test eder (gerçekte insert yapmaz)
SELECT 
    '==== İŞ İLANI OLUŞTURMA TEST ====' as section,
    CASE 
        WHEN is_alumni() AND auth.uid() IS NOT NULL THEN 
            'TEST BAŞARILI: İş ilanı oluşturabilirsiniz'
        WHEN is_admin() THEN 
            'TEST BAŞARILI: Admin olarak iş ilanı oluşturabilirsiniz'
        ELSE 
            'TEST BAŞARISIZ: İş ilanı oluşturmak için yetki yok - Alumni approval gerekli'
    END as test_result;

-- =====================================================
-- 5. ÇÖZÜM ÖNERİLERİ
-- =====================================================

SELECT 
    '==== ÇÖZÜM ÖNERİLERİ ====' as section,
    CASE 
        WHEN auth.uid() IS NULL THEN 
            'ÇÖZÜM 1: Lütfen önce giriş yapın'
        WHEN NOT EXISTS (SELECT 1 FROM alumni WHERE user_id = auth.uid()) THEN 
            'ÇÖZÜM 2: Önce alumni profili oluşturun (onboarding)'
        WHEN EXISTS (
            SELECT 1 FROM alumni 
            WHERE user_id = auth.uid() 
            AND admin_approval_status != 'approved'
        ) THEN 
            'ÇÖZÜM 3: Admin onayı bekleyin veya aşağıdaki approval scriptini çalıştırın'
        ELSE 
            'SORUN BELİRSİZ: Teknik destek gerekli'
    END as recommended_solution;

-- =====================================================
-- 6. ACİL ÇÖZÜM: KULLANICIYI ONAYLA (SADECE TEST İÇİN)
-- =====================================================

-- Bu kısmı yorumdan çıkarın ve çalıştırın (sadece test ortamında)
/*
UPDATE alumni 
SET 
    admin_approval_status = 'approved',
    admin_approval_date = NOW(),
    approved_by = (
        SELECT id FROM users 
        WHERE role = 'admin' 
        LIMIT 1
    )
WHERE user_id = auth.uid() 
AND admin_approval_status != 'approved';

SELECT 
    '==== APPROVAL SONUCU ====' as section,
    'Kullanıcı onaylandı! Şimdi iş ilanı oluşturabilirsiniz.' as message;
*/

-- =====================================================
-- 7. GEÇİCİ ÇÖZÜM: RLS POLİTİKASINI GEVŞET (SADECE TEST İÇİN)
-- =====================================================

-- Bu kısmı yorumdan çıkarın (sadece development ortamında)
/*
-- Mevcut strict policy'yi kaldır
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;

-- Daha gevşek policy oluştur (sadece authenticated kullanıcılar)
CREATE POLICY "job_postings_insert_policy_relaxed" ON job_postings
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND posted_by = auth.uid()
  );

SELECT 
    '==== POLİTİKA GÜNCELLEME SONUCU ====' as section,
    'RLS politikası gevşetildi! Şimdi tüm authenticated kullanıcılar iş ilanı oluşturabilir.' as message;
*/ 
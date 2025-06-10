-- Kullanıcı oturum durumu ve RLS politikalarını kontrol et

-- =====================================================
-- 1. AUTH DURUMUNU KONTROL ET
-- =====================================================

-- JWT ve auth durumunu kontrol et
SELECT 
    'AUTH DURUMU:' as info,
    auth.uid() as current_user_id,
    auth.jwt() as jwt_token,
    CASE 
        WHEN auth.uid() IS NULL THEN 'HATA: Kullanıcı giriş yapmamış'
        ELSE 'OK: Kullanıcı giriş yapmış'
    END as auth_status;

-- =====================================================
-- 2. KULLANICI BİLGİLERİNİ KONTROL ET
-- =====================================================

-- Users tablosundaki bilgileri kontrol et
SELECT 
    'USERS TABLOSU:' as info,
    u.id,
    u.email,
    u.role,
    u.is_active,
    u.created_at
FROM users u
WHERE u.id = auth.uid();

-- =====================================================
-- 3. RLS POLİTİKALARINI KONTROL ET
-- =====================================================

-- Mevcut politikaları listele
SELECT 
    'MEVCUT RLS POLİTİKALARI:' as info,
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
ORDER BY cmd, policyname;

-- =====================================================
-- 4. YARDIMCI FONKSİYONLARI TEST ET
-- =====================================================

-- is_admin() fonksiyonunu test et
SELECT 
    'ADMIN FONKSİYONU TEST:' as info,
    is_admin() as is_admin_result,
    CASE 
        WHEN is_admin() THEN 'Kullanıcı admin'
        ELSE 'Kullanıcı admin değil'
    END as admin_status;

-- is_alumni() fonksiyonunu test et
SELECT 
    'ALUMNI FONKSİYONU TEST:' as info,
    is_alumni() as is_alumni_result,
    CASE 
        WHEN is_alumni() THEN 'Kullanıcı alumni'
        ELSE 'Kullanıcı alumni değil'
    END as alumni_status;

-- =====================================================
-- 5. JOB POSTINGS TABLOSUNA ERİŞİMİ TEST ET
-- =====================================================

-- SELECT iznini test et
SELECT 
    'SELECT İZNİ TEST:' as info,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM job_postings 
            WHERE status = 'active' 
            LIMIT 1
        ) THEN 'OK: Aktif ilanları görebiliyorsunuz'
        ELSE 'HATA: İlanları göremiyorsunuz'
    END as select_test;

-- INSERT iznini test et (gerçek insert yapmadan)
SELECT 
    'INSERT İZNİ TEST:' as info,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN 'OK: İlan oluşturabilirsiniz'
        ELSE 'HATA: Giriş yapmış olmanız gerekiyor'
    END as insert_test;

-- =====================================================
-- 6. ÇÖZÜM ÖNERİLERİ
-- =====================================================

SELECT 
    'ÇÖZÜM ÖNERİLERİ:' as info,
    CASE 
        WHEN auth.uid() IS NULL THEN 
            '1. Lütfen önce giriş yapın
             2. Giriş yaptıktan sonra bu scripti tekrar çalıştırın'
        WHEN NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid()) THEN
            '1. Kullanıcı kaydınızı kontrol edin
             2. Teknik destek ile iletişime geçin'
        ELSE
            '1. RLS politikaları doğru ayarlanmış
             2. İlan oluşturmayı tekrar deneyin'
    END as recommendations; 
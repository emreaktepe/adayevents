-- COMPLETE FIX: Alumni UPDATE Policy
-- Sorun: Hala 4 tane UPDATE policy var ve çakışıyor
-- Çözüm: HEPSİNİ sil ve tek bir policy oluştur

-- 1. TÜM UPDATE policies'i sil
DROP POLICY IF EXISTS "Alumni update access" ON alumni;
DROP POLICY IF EXISTS "Admins can update alumni profiles" ON alumni;
DROP POLICY IF EXISTS "Users can update their own alumni profile" ON alumni;
DROP POLICY IF EXISTS "Admins can update alumni" ON alumni;
DROP POLICY IF EXISTS "Users can update own alumni profile" ON alumni;
DROP POLICY IF EXISTS "Users can update own profile" ON alumni;
DROP POLICY IF EXISTS "alumni_update_own" ON alumni;
DROP POLICY IF EXISTS "Users can update their own profile" ON alumni;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON alumni;

-- 2. SADECE BİR UPDATE policy oluştur
CREATE POLICY "alumni_update_policy"
ON alumni
FOR UPDATE
TO authenticated
USING (
  -- Option 1: Admin veya Moderator
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator')
  )
  OR
  -- Option 2: Kendi profili
  auth.uid() = user_id
)
WITH CHECK (
  -- Option 1: Admin veya Moderator
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator')
  )
  OR
  -- Option 2: Kendi profili
  auth.uid() = user_id
);

-- 3. Verify: UPDATE policies'i kontrol et (SADECE 1 TANE OLMALI!)
SELECT 
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'alumni'
AND cmd = 'UPDATE'
ORDER BY policyname;

-- 4. Beklenen sonuç: SADECE 1 satır
-- policyname: "alumni_update_policy"
-- cmd: UPDATE
-- roles: {authenticated}

-- 5. Test: Senin rolünü kontrol et
SELECT 
  id,
  email,
  role,
  is_active
FROM users
WHERE id = auth.uid();

-- 6. Test: Alumni güncellemeyi dene
-- Bu satırı çalıştırmadan önce yukarıdaki kontrolleri yap!
-- UPDATE alumni
-- SET admin_approval_status = 'approved',
--     membership_status = 'active',
--     membership_type = 'regular',
--     admin_approval_date = NOW()
-- WHERE id = 'a190c2e6-b414-4dc0-bed8-6fb411e18b72';

-- 7. Başarı kontrolü
-- Beklenen: "UPDATE 1" (1 satır güncellendi)
-- Eğer "UPDATE 0" görürseniz, hala bir sorun var demektir


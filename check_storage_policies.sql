-- Storage Policies Kontrol ve Düzeltme

-- 1. Mevcut storage bucket'ları listele
SELECT id, name, public, file_size_limit, allowed_mime_types 
FROM storage.buckets 
WHERE name = 'images';

-- 2. Mevcut RLS policies'leri listele
SELECT * FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage';

-- 3. Storage objects için basit politikalar oluştur
-- NOT: Bu komutlar Supabase Dashboard'da çalışmayabilir, Storage UI'dan yapılması gerekebilir

-- Public read access
INSERT INTO storage.policies (bucket_id, operation, policy_name, definition)
VALUES ('images', 'SELECT', 'Public read access', 'true')
ON CONFLICT DO NOTHING;

-- Authenticated insert access  
INSERT INTO storage.policies (bucket_id, operation, policy_name, definition)
VALUES ('images', 'INSERT', 'Authenticated insert access', 'auth.role() = ''authenticated''')
ON CONFLICT DO NOTHING;

-- Update/Delete access for owners
INSERT INTO storage.policies (bucket_id, operation, policy_name, definition)
VALUES ('images', 'UPDATE', 'User update access', 'auth.uid()::text = (storage.foldername(name))[1]')
ON CONFLICT DO NOTHING;

INSERT INTO storage.policies (bucket_id, operation, policy_name, definition)
VALUES ('images', 'DELETE', 'User delete access', 'auth.uid()::text = (storage.foldername(name))[1]')
ON CONFLICT DO NOTHING; 
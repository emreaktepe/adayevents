-- Referans alumni kayıtları oluştur (BM24003 ve BM24002)
-- Bu kayıtlar TEST KULLANICI'nın referansları için gerekli

-- 1. Test kullanıcıları oluştur (auth.users tablosuna)
DO $$
DECLARE
    user_id_1 UUID;
    user_id_2 UUID;
BEGIN
    -- BM24003 için kullanıcı
    INSERT INTO auth.users (
        id, 
        email, 
        encrypted_password, 
        email_confirmed_at, 
        created_at, 
        updated_at,
        raw_app_meta_data,
        raw_user_meta_data,
        is_super_admin,
        role
    ) VALUES (
        gen_random_uuid(),
        'ref1@bilgi.edu.tr',
        crypt('password123', gen_salt('bf')),
        NOW(),
        NOW(),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{}',
        false,
        'authenticated'
    ) 
    ON CONFLICT (email) DO UPDATE SET
        email = EXCLUDED.email
    RETURNING id INTO user_id_1;

    -- BM24002 için kullanıcı  
    INSERT INTO auth.users (
        id, 
        email, 
        encrypted_password, 
        email_confirmed_at, 
        created_at, 
        updated_at,
        raw_app_meta_data,
        raw_user_meta_data,
        is_super_admin,
        role
    ) VALUES (
        gen_random_uuid(),
        'ref2@bilgi.edu.tr',
        crypt('password123', gen_salt('bf')),
        NOW(),
        NOW(),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{}',
        false,
        'authenticated'
    )
    ON CONFLICT (email) DO UPDATE SET
        email = EXCLUDED.email
    RETURNING id INTO user_id_2;

    -- public.users tablosuna ekle
    INSERT INTO public.users (id, email, role, is_active, is_verified, created_at)
    VALUES 
        (user_id_1, 'ref1@bilgi.edu.tr', 'alumni', true, true, NOW()),
        (user_id_2, 'ref2@bilgi.edu.tr', 'alumni', true, true, NOW())
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        role = EXCLUDED.role;

    -- Alumni kayıtları oluştur
    INSERT INTO public.alumni (
        id,
        user_id,
        member_id,
        first_name,
        last_name,
        email,
        phone_number,
        faculty,
        department,
        graduation_year,
        membership_status,
        admin_approval_status,
        profile_completion_percentage,
        birth_date,
        nationality,
        education_level,
        created_at,
        updated_at
    ) VALUES 
    (
        gen_random_uuid(),
        user_id_1,
        'BM24003',
        'Ahmet',
        'Referans',
        'ref1@bilgi.edu.tr',
        '05321234567',
        'Mühendislik ve Doğa Bilimleri Fakültesi',
        'Bilgisayar Mühendisliği',
        2020,
        'active',
        'approved',
        100,
        '1998-03-15',
        'T.C.',
        'bachelor',
        '2020-06-15',
        NOW()
    ),
    (
        gen_random_uuid(),
        user_id_2,
        'BM24002',
        'Mehmet',
        'İkinci',
        'ref2@bilgi.edu.tr',
        '05329876543',
        'Mühendislik ve Doğa Bilimleri Fakültesi',
        'Endüstri Mühendisliği',
        2019,
        'active',
        'approved',
        100,
        '1997-08-22',
        'T.C.',
        'bachelor',
        '2019-06-20',
        NOW()
    )
    ON CONFLICT (member_id) DO UPDATE SET
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        updated_at = NOW();

END $$;

-- Kontrol et
SELECT 
    member_id, 
    first_name, 
    last_name, 
    department, 
    graduation_year,
    membership_status,
    admin_approval_status
FROM public.alumni 
WHERE member_id IN ('BM24003', 'BM24002')
ORDER BY member_id; 
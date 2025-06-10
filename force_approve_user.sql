-- Force approve current user (replace YOUR_USER_EMAIL with actual email)
-- First find your user ID
SELECT 
    u.id as user_id,
    u.email,
    a.id as alumni_id,
    a.admin_approval_status
FROM users u
LEFT JOIN alumni a ON u.id = a.user_id
WHERE u.email = 'emre.aktepe@bilgiedu.net';  -- Replace with your actual email

-- Then force approve (replace the email in WHERE clause)
UPDATE alumni 
SET 
    admin_approval_status = 'approved',
    admin_approval_date = NOW(),
    approved_by = (
        SELECT id FROM users 
        WHERE role = 'admin' 
        LIMIT 1
    )
WHERE user_id = (
    SELECT id FROM users 
    WHERE email = 'emre.aktepe@bilgiedu.net'  -- Replace with your actual email
);

-- Verify the update
SELECT 
    u.email,
    a.admin_approval_status,
    a.admin_approval_date
FROM users u
JOIN alumni a ON u.id = a.user_id
WHERE u.email = 'emre.aktepe@bilgiedu.net';  -- Replace with your actual email 
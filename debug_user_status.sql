-- Debug user status in alumni table
-- Replace 'YOUR_USER_ID' with actual user ID from auth.users

SELECT 
    a.id,
    a.user_id,
    a.first_name,
    a.last_name,
    a.admin_approval_status,
    a.onboarding_status,
    u.email,
    u.role,
    u.is_active
FROM alumni a
JOIN users u ON a.user_id = u.id
WHERE a.user_id = auth.uid();

-- Also check what auth.uid() returns
SELECT auth.uid() as current_user_id;

-- Check if is_alumni() function works
SELECT is_alumni() as is_alumni_result; 
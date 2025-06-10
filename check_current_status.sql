-- Check current user status
SELECT 
    auth.uid() as user_id,
    a.first_name,
    a.last_name,
    a.admin_approval_status,
    a.onboarding_status,
    u.email,
    u.role
FROM alumni a
JOIN users u ON a.user_id = u.id
WHERE a.user_id = auth.uid();

-- Also test the is_alumni function
SELECT is_alumni() as is_user_approved_alumni; 
-- Debug and fix authentication functions
-- Current issues: is_user_approved_alumni returns false, my_user_id returns null

-- Step 1: Check what auth.uid() returns
SELECT auth.uid() as current_auth_uid;

-- Step 2: Check if user exists in users table
SELECT 
    id,
    email,
    role,
    is_active,
    created_at
FROM users 
WHERE id = auth.uid();

-- Step 3: Check if user exists in alumni table
SELECT 
    id,
    user_id,
    first_name,
    last_name,
    admin_approval_status,
    onboarding_status,
    created_at
FROM alumni 
WHERE user_id = auth.uid();

-- Step 4: Check current is_alumni function definition
SELECT pg_get_functiondef(oid) 
FROM pg_proc 
WHERE proname = 'is_alumni';

-- Step 5: Check current is_admin function definition  
SELECT pg_get_functiondef(oid) 
FROM pg_proc 
WHERE proname = 'is_admin';

-- Step 6: Drop and recreate is_alumni function with proper logic
DROP FUNCTION IF EXISTS is_alumni() CASCADE;

CREATE OR REPLACE FUNCTION is_alumni()
RETURNS BOOLEAN AS $$
DECLARE
    current_user_id UUID;
    alumni_record RECORD;
BEGIN
    -- Get current user ID
    current_user_id := auth.uid();
    
    -- Check if user is authenticated
    IF current_user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Check if user exists in alumni table with approved status
    SELECT * INTO alumni_record
    FROM alumni 
    WHERE user_id = current_user_id 
    AND admin_approval_status = 'approved';
    
    -- Return true if record found
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Drop and recreate is_admin function with proper logic
DROP FUNCTION IF EXISTS is_admin() CASCADE;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
DECLARE
    current_user_id UUID;
    user_record RECORD;
BEGIN
    -- Get current user ID
    current_user_id := auth.uid();
    
    -- Check if user is authenticated
    IF current_user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Check if user has admin role
    SELECT * INTO user_record
    FROM users 
    WHERE id = current_user_id 
    AND role = 'admin';
    
    -- Return true if record found
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Create helper function to get current user ID
CREATE OR REPLACE FUNCTION my_user_id()
RETURNS UUID AS $$
BEGIN
    RETURN auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 9: Create function to check if user is approved alumni (for testing)
CREATE OR REPLACE FUNCTION is_user_approved_alumni()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN is_alumni();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION my_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION is_user_approved_alumni() TO authenticated;

-- Step 10: Test the functions
SELECT 
    auth.uid() as auth_uid,
    my_user_id() as my_user_id_result,
    is_alumni() as is_alumni_result,
    is_admin() as is_admin_result,
    is_user_approved_alumni() as is_user_approved_alumni_result;

-- Step 11: Check alumni record for current user
SELECT 
    'Current user alumni record:' as info,
    a.id,
    a.user_id,
    a.first_name,
    a.last_name,
    a.admin_approval_status,
    a.onboarding_status,
    CASE 
        WHEN a.admin_approval_status = 'approved' THEN 'User should be able to create job postings'
        ELSE 'User needs admin approval before creating job postings'
    END as status_message
FROM alumni a
WHERE a.user_id = auth.uid(); 
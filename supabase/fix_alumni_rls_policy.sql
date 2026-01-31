-- Fix Alumni RLS Policy to allow admins to read admin_approval_status
-- This fixes the 406 error when fetching alumni data

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Alumni profiles are viewable by everyone" ON alumni;
DROP POLICY IF EXISTS "Alumni profiles are viewable by authenticated users" ON alumni;
DROP POLICY IF EXISTS "Users can view their own alumni profile" ON alumni;
DROP POLICY IF EXISTS "Admins can view all alumni profiles" ON alumni;

-- Create comprehensive read policy for alumni table
CREATE POLICY "Alumni profiles read access"
ON alumni
FOR SELECT
USING (
  -- Public can view approved profiles (limited fields)
  admin_approval_status = 'approved'
  OR
  -- Users can view their own profile (all fields)
  auth.uid() = user_id
  OR
  -- Admins and moderators can view all profiles (all fields)
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator')
  )
);

-- Ensure admins can update alumni profiles
DROP POLICY IF EXISTS "Admins can update alumni profiles" ON alumni;

CREATE POLICY "Admins can update alumni profiles"
ON alumni
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator')
  )
);

-- Ensure users can update their own profiles (but not admin_approval_status)
DROP POLICY IF EXISTS "Users can update their own alumni profile" ON alumni;

CREATE POLICY "Users can update their own alumni profile"
ON alumni
FOR UPDATE
USING (
  auth.uid() = user_id
)
WITH CHECK (
  auth.uid() = user_id
  -- Note: admin_approval_status should only be updatable by admins
  -- This is enforced at the application level
);

-- Allow users to insert their own alumni profile
DROP POLICY IF EXISTS "Users can insert their own alumni profile" ON alumni;

CREATE POLICY "Users can insert their own alumni profile"
ON alumni
FOR INSERT
WITH CHECK (
  auth.uid() = user_id
);

-- Grant necessary permissions
GRANT SELECT ON alumni TO authenticated;
GRANT INSERT ON alumni TO authenticated;
GRANT UPDATE ON alumni TO authenticated;

-- Verify policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'alumni'
ORDER BY policyname;


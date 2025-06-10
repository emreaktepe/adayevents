-- Fix user_profiles issue in RLS policies
-- Problem: RLS policies reference user_profiles table which doesn't exist
-- Solution: Update policies to use alumni table instead

-- ============================================
-- FIX USER_PROFILES REFERENCES IN RLS POLICIES
-- ============================================

-- Drop existing functions that reference user_profiles (with CASCADE)
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS is_alumni() CASCADE;

-- Create a helper function to check if user is admin (using alumni table)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM alumni 
    WHERE user_id = auth.uid() 
    AND user_type = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a helper function to check if user is alumni (using alumni table)  
CREATE OR REPLACE FUNCTION is_alumni()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM alumni 
    WHERE user_id = auth.uid() 
    AND user_type = 'alumni'
    AND admin_approval_status = 'approved'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the RLS policies that were dropped with the functions
-- Drop existing policies first
DROP POLICY IF EXISTS "job_postings_select_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_update_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_delete_policy" ON job_postings;

-- Recreate policies with fixed functions
CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    -- Admins can see all job postings
    is_admin() OR
    -- Alumni can see their own job postings (regardless of approval status)
    (is_alumni() AND posted_by = auth.uid()) OR
    -- Public can see active and admin-approved job postings
    (status = 'active' AND admin_approved_by IS NOT NULL)
  );

CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    is_alumni() AND posted_by = auth.uid()
  );

CREATE POLICY "job_postings_update_policy" ON job_postings
  FOR UPDATE USING (
    -- Admins can update all job postings
    is_admin() OR
    -- Alumni can update their own job postings
    (is_alumni() AND posted_by = auth.uid())
  );

CREATE POLICY "job_postings_delete_policy" ON job_postings
  FOR DELETE USING (
    -- Admins can delete all job postings
    is_admin() OR
    -- Alumni can delete their own job postings
    (is_alumni() AND posted_by = auth.uid())
  );

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated; 
-- Fix RLS policies for alumni job postings visibility issue
-- Problem: Alumni can't see their own job postings because is_alumni() requires approval

-- ============================================
-- FIX ALUMNI JOB POSTINGS RLS POLICIES FINAL
-- ============================================

-- First, let's drop all existing policies for job_postings to start fresh
DROP POLICY IF EXISTS "job_postings_select_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_insert_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_update_policy" ON job_postings;
DROP POLICY IF EXISTS "job_postings_delete_policy" ON job_postings;
DROP POLICY IF EXISTS "Users can view their own job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can insert job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can update their own job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can delete their own job postings" ON job_postings;
DROP POLICY IF EXISTS "Public can view approved job postings" ON job_postings;
DROP POLICY IF EXISTS "Admins can view all job postings" ON job_postings;
DROP POLICY IF EXISTS "Admins can update all job postings" ON job_postings;
DROP POLICY IF EXISTS "Alumni can view own job postings" ON job_postings;

-- Make sure RLS is enabled
ALTER TABLE job_postings ENABLE ROW LEVEL SECURITY;

-- Create a helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = auth.uid() 
    AND user_type = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a helper function to check if user is alumni
CREATE OR REPLACE FUNCTION is_alumni()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = auth.uid() 
    AND user_type = 'alumni'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. SELECT Policy: Alumni can view their own job postings, Public can view approved jobs, Admins can view all
CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    -- Admins can see all job postings
    is_admin() OR
    -- Alumni can see their own job postings (regardless of approval status)
    (is_alumni() AND posted_by = auth.uid()) OR
    -- Public can see active and admin-approved job postings
    (status = 'active' AND admin_approved_by IS NOT NULL)
  );

-- 2. INSERT Policy: Only alumni can create job postings
CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    is_alumni() AND posted_by = auth.uid()
  );

-- 3. UPDATE Policy: Alumni can update their own job postings, Admins can update all
CREATE POLICY "job_postings_update_policy" ON job_postings
  FOR UPDATE USING (
    -- Admins can update all job postings
    is_admin() OR
    -- Alumni can update their own job postings
    (is_alumni() AND posted_by = auth.uid())
  );

-- 4. DELETE Policy: Alumni can delete their own job postings, Admins can delete all
CREATE POLICY "job_postings_delete_policy" ON job_postings
  FOR DELETE USING (
    -- Admins can delete all job postings
    is_admin() OR
    -- Alumni can delete their own job postings
    (is_alumni() AND posted_by = auth.uid())
  );

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON job_postings TO authenticated;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_alumni() TO authenticated;

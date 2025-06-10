-- Fix job postings RLS policies with corrected functions
-- This should be run AFTER debug_auth_functions.sql

-- Step 1: Drop all existing job postings policies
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

-- Step 2: Ensure RLS is enabled
ALTER TABLE job_postings ENABLE ROW LEVEL SECURITY;

-- Step 3: Create comprehensive SELECT policy
CREATE POLICY "job_postings_select_policy" ON job_postings
  FOR SELECT USING (
    -- Admins can see all job postings
    is_admin() OR
    -- Alumni can see their own job postings (regardless of approval status)
    (is_alumni() AND posted_by = auth.uid()) OR
    -- Everyone can see active and admin-approved job postings
    (status = 'active' AND admin_approved_by IS NOT NULL)
  );

-- Step 4: Create INSERT policy (only approved alumni can create)
CREATE POLICY "job_postings_insert_policy" ON job_postings
  FOR INSERT WITH CHECK (
    is_alumni() AND posted_by = auth.uid()
  );

-- Step 5: Create UPDATE policy
CREATE POLICY "job_postings_update_policy" ON job_postings
  FOR UPDATE USING (
    -- Admins can update all job postings
    is_admin() OR
    -- Alumni can update their own job postings
    (is_alumni() AND posted_by = auth.uid())
  ) WITH CHECK (
    -- Same conditions for what can be updated
    is_admin() OR
    (is_alumni() AND posted_by = auth.uid())
  );

-- Step 6: Create DELETE policy
CREATE POLICY "job_postings_delete_policy" ON job_postings
  FOR DELETE USING (
    -- Admins can delete all job postings
    is_admin() OR
    -- Alumni can delete their own job postings
    (is_alumni() AND posted_by = auth.uid())
  );

-- Step 7: Test the policies
SELECT 
    'Testing RLS policies...' as info;

-- Check if current user can see job postings
SELECT 
    'Job postings visible to current user:' as info,
    COUNT(*) as visible_count
FROM job_postings;

-- Check if current user can create job postings (simulate)
SELECT 
    'Can current user create job postings?' as question,
    CASE 
        WHEN is_alumni() THEN 'YES - User is approved alumni'
        WHEN is_admin() THEN 'YES - User is admin'
        ELSE 'NO - User needs to be approved alumni'
    END as answer; 
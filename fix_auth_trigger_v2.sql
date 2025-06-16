-- This script fixes the user creation process by correctly linking public.users to auth.users.
-- V2: Includes a step to delete orphan users before applying constraints.

-- Step 1: Clean up orphan users from the public.users table.
-- These are users that exist in public.users but not in auth.users,
-- which happens when the trigger is broken. They prevent the foreign key from being created.
DELETE FROM public.users
WHERE id NOT IN (SELECT id FROM auth.users);


-- Step 2: Drop the existing trigger and function if they exist to avoid conflicts.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

-- Step 3: Correct the 'public.users' table structure.
-- First, drop the foreign key if it was partially added in a previous failed attempt.
-- Adding this makes the script safely re-runnable.
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_id_fkey;

-- Drop the incorrect default value from the id column.
ALTER TABLE public.users ALTER COLUMN id DROP DEFAULT;

-- Add the foreign key constraint. This links public.users.id to auth.users.id.
-- This will now succeed because the orphan users have been deleted.
ALTER TABLE public.users
ADD CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


-- Step 4: Create the function to sync new users from 'auth.users' to 'public.users'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'alumni')
  );
  RETURN new;
END;
$$;

-- Step 5: Create the trigger that calls the function.
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Step 6: Backfill any users that were created in auth but are missing from public.users.
INSERT INTO public.users (id, email, role)
SELECT
    u.id,
    u.email,
    coalesce(u.raw_user_meta_data->>'role', 'alumni') AS role
FROM
    auth.users u
WHERE
    u.id NOT IN (SELECT id FROM public.users)
ON CONFLICT (id) DO NOTHING; 
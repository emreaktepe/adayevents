-- Step 1: Drop the existing trigger and function if they exist to avoid conflicts.
-- It's safer to drop and recreate than to guess the existing state.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

-- Step 2: Correct the 'public.users' table structure.
-- The 'id' in 'public.users' must match the 'id' in 'auth.users'.
-- It should not generate its own default UUID. It should be a foreign key.

-- Drop the incorrect default value from the id column.
ALTER TABLE public.users ALTER COLUMN id DROP DEFAULT;

-- We also add ON DELETE CASCADE to automatically remove the public user when the auth user is deleted.
-- A named constraint is added to avoid errors if it's run multiple times.
ALTER TABLE public.users
ADD CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


-- Step 3: Create the function to sync new users from 'auth.users' to 'public.users'.
-- This function will be executed by the trigger.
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

-- Step 4: Create the trigger that calls the function.
-- This trigger fires after a new user is inserted into 'auth.users'.
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Step 5: (Optional but recommended) Backfill any users that were created in auth but are missing from public.users
-- This is for users who tried to sign up while the trigger was broken.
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
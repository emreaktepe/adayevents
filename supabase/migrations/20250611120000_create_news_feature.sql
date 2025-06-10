-- =================================================================
-- 1. NEWS TABLE
-- =================================================================
CREATE TABLE IF NOT EXISTS public.news (
    id uuid DEFAULT uuid_generate_v4() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    title text NOT NULL,
    content text,
    author_id uuid,
    status text DEFAULT 'draft'::text NOT NULL,
    published_at timestamp with time zone,
    image_url text,
    category text,
    tags text[],
    featured boolean DEFAULT false,
    slug text,
    summary text,
    views integer DEFAULT 0,
    author_name text,
    CONSTRAINT news_pkey PRIMARY KEY (id),
    CONSTRAINT news_slug_key UNIQUE (slug),
    CONSTRAINT news_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE SET NULL
);
COMMENT ON TABLE public.news IS 'Stores news articles, announcements, and blog posts.';

-- =================================================================
-- 2. STORAGE BUCKET FOR IMAGES
-- =================================================================
-- The 'images' bucket should be created manually via the Supabase Dashboard.
-- Go to Storage -> Create a new bucket.
-- Name: images
-- Public access: Enabled
-- This is the recommended and safest way to handle storage buckets.
-- The previous INSERT statement was removed to prevent permission errors.


-- =================================================================
-- 3. RLS POLICIES FOR NEWS TABLE
-- =================================================================
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow public read access to published news" ON public.news;
DROP POLICY IF EXISTS "Allow admin full access" ON public.news;
DROP POLICY IF EXISTS "Allow admins to insert news" ON public.news;
DROP POLICY IF EXISTS "Allow admins to update news" ON public.news;
DROP POLICY IF EXISTS "Allow admins to delete news" ON public.news;

-- 3.1. Public can read published articles
CREATE POLICY "Allow public read access to published news"
ON public.news
FOR SELECT USING (status = 'published'::text);

-- 3.2. Admins have full access
CREATE POLICY "Allow admin full access"
ON public.news
FOR ALL
USING (is_admin())
WITH CHECK (is_admin());


-- =================================================================
-- 4. RPC FUNCTION TO INCREMENT VIEW COUNT
-- =================================================================
CREATE OR REPLACE FUNCTION public.increment_news_views(news_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.news
  SET views = views + 1
  WHERE id = news_id;
END;
$$;

COMMENT ON FUNCTION public.increment_news_views(uuid) IS 'Increments the view count for a given news article.';

-- =================================================================
-- 5. CREATE HELPER is_admin() if it does not exist
-- =================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
    user_role text;
BEGIN
    -- Check if the user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;

    -- Get user's role from the users table
    SELECT role INTO user_role
    FROM public.users
    WHERE id = auth.uid();

    -- Return true if the user's role is 'admin'
    RETURN user_role = 'admin';
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated; 
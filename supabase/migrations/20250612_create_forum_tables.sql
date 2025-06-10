-- Create forum discussions table
CREATE TABLE public.forum_discussions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('general', 'career', 'events', 'alumni')),
    author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    author_name TEXT NOT NULL,
    author_avatar TEXT,
    views INTEGER DEFAULT 0,
    is_pinned BOOLEAN DEFAULT FALSE,
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create forum replies table
CREATE TABLE public.forum_replies (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    discussion_id UUID REFERENCES public.forum_discussions(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    author_name TEXT NOT NULL,
    author_avatar TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_forum_discussions_author_id ON public.forum_discussions(author_id);
CREATE INDEX idx_forum_discussions_category ON public.forum_discussions(category);
CREATE INDEX idx_forum_discussions_created_at ON public.forum_discussions(created_at DESC);
CREATE INDEX idx_forum_discussions_pinned ON public.forum_discussions(is_pinned);

CREATE INDEX idx_forum_replies_discussion_id ON public.forum_replies(discussion_id);
CREATE INDEX idx_forum_replies_author_id ON public.forum_replies(author_id);
CREATE INDEX idx_forum_replies_created_at ON public.forum_replies(created_at);

-- Create RLS policies for forum discussions
ALTER TABLE public.forum_discussions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view forum discussions"
ON public.forum_discussions FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create forum discussions"
ON public.forum_discussions FOR INSERT
WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = author_id);

CREATE POLICY "Users can update their own forum discussions or admins can update any"
ON public.forum_discussions FOR UPDATE
USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Users can delete their own forum discussions or admins can delete any"
ON public.forum_discussions FOR DELETE
USING (auth.uid() = author_id OR public.is_admin());

-- Create RLS policies for forum replies
ALTER TABLE public.forum_replies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view forum replies"
ON public.forum_replies FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create forum replies"
ON public.forum_replies FOR INSERT
WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = author_id);

CREATE POLICY "Users can update their own forum replies or admins can update any"
ON public.forum_replies FOR UPDATE
USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Users can delete their own forum replies or admins can delete any"
ON public.forum_replies FOR DELETE
USING (auth.uid() = author_id OR public.is_admin());

-- Create view for forum discussions with reply count
CREATE VIEW public.forum_discussions_with_stats AS
SELECT 
    d.*,
    COALESCE(r.reply_count, 0) as reply_count,
    r.last_reply_at,
    r.last_reply_author
FROM public.forum_discussions d
LEFT JOIN (
    SELECT 
        discussion_id,
        COUNT(*) as reply_count,
        MAX(created_at) as last_reply_at,
        (SELECT author_name FROM public.forum_replies r2 
         WHERE r2.discussion_id = r.discussion_id 
         ORDER BY created_at DESC LIMIT 1) as last_reply_author
    FROM public.forum_replies r
    GROUP BY discussion_id
) r ON d.id = r.discussion_id;

-- Create trigger to update updated_at columns
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_forum_discussions_updated_at
    BEFORE UPDATE ON public.forum_discussions
    FOR EACH ROW
    EXECUTE PROCEDURE public.set_updated_at();

CREATE TRIGGER trigger_forum_replies_updated_at
    BEFORE UPDATE ON public.forum_replies
    FOR EACH ROW
    EXECUTE PROCEDURE public.set_updated_at();

-- Create function to increment view count
CREATE OR REPLACE FUNCTION public.increment_discussion_views(discussion_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE public.forum_discussions 
    SET views = views + 1 
    WHERE id = discussion_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 
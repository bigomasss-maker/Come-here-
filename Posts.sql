
/* ==================================
   COME HERE — POSTS DATABASE
   PART 11
================================== */

-- 1. CREATE POSTS TABLE

CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    content TEXT DEFAULT '',

    post_type TEXT NOT NULL
        CHECK (post_type IN ('post', 'reel')),

    media_type TEXT NOT NULL DEFAULT 'text'
        CHECK (media_type IN ('text', 'image', 'video')),

    media_url TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_reel CHECK (
        post_type <> 'reel'
        OR media_type = 'video'
    ),

    CONSTRAINT post_has_content CHECK (
        length(trim(content)) > 0
        OR media_url IS NOT NULL
    )
);


-- 2. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.posts
ENABLE ROW LEVEL SECURITY;


-- 3. REMOVE OLD POLICIES

DROP POLICY IF EXISTS "Users can view posts"
ON public.posts;

DROP POLICY IF EXISTS "Users can create own posts"
ON public.posts;

DROP POLICY IF EXISTS "Users can update own posts"
ON public.posts;

DROP POLICY IF EXISTS "Users can delete own posts"
ON public.posts;


-- 4. VIEW POSTS

CREATE POLICY "Users can view posts"
ON public.posts
FOR SELECT
TO authenticated
USING (true);


-- 5. CREATE OWN POSTS

CREATE POLICY "Users can create own posts"
ON public.posts
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);


-- 6. UPDATE OWN POSTS

CREATE POLICY "Users can update own posts"
ON public.posts
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- 7. DELETE OWN POSTS

CREATE POLICY "Users can delete own posts"
ON public.posts
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);


-- 8. AUTOMATIC UPDATED_AT

CREATE OR REPLACE FUNCTION
public.update_post_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS post_updated_at
ON public.posts;

CREATE TRIGGER post_updated_at
BEFORE UPDATE ON public.posts
FOR EACH ROW
EXECUTE FUNCTION public.update_post_timestamp();


-- 9. DATABASE PERMISSIONS

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.posts
TO authenticated;


-- 10. FINISH

SELECT 'Come Here posts database ready!'
AS status;

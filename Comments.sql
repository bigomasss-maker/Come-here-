
/* ==================================
   COME HERE — COMMENTS DATABASE
   PART 18
================================== */

-- 1. CREATE COMMENTS TABLE

CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    post_id UUID NOT NULL
        REFERENCES public.posts(id)
        ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    content TEXT NOT NULL,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT comment_content_length
        CHECK (
            length(trim(content)) BETWEEN 1 AND 1000
        )
);


-- 2. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.comments
ENABLE ROW LEVEL SECURITY;


-- 3. REMOVE OLD POLICIES

DROP POLICY IF EXISTS "Users can view comments"
ON public.comments;

DROP POLICY IF EXISTS "Users can create own comments"
ON public.comments;

DROP POLICY IF EXISTS "Users can update own comments"
ON public.comments;

DROP POLICY IF EXISTS "Users can delete own comments"
ON public.comments;


-- 4. VIEW COMMENTS

CREATE POLICY "Users can view comments"
ON public.comments
FOR SELECT
TO authenticated
USING (true);


-- 5. CREATE OWN COMMENTS

CREATE POLICY "Users can create own comments"
ON public.comments
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = user_id
);


-- 6. UPDATE OWN COMMENTS

CREATE POLICY "Users can update own comments"
ON public.comments
FOR UPDATE
TO authenticated
USING (
    auth.uid() = user_id
)
WITH CHECK (
    auth.uid() = user_id
);


-- 7. DELETE OWN COMMENTS

CREATE POLICY "Users can delete own comments"
ON public.comments
FOR DELETE
TO authenticated
USING (
    auth.uid() = user_id
);


-- 8. AUTOMATIC UPDATED_AT

CREATE OR REPLACE FUNCTION
public.update_comment_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS comment_updated_at
ON public.comments;

CREATE TRIGGER comment_updated_at
BEFORE UPDATE ON public.comments
FOR EACH ROW
EXECUTE FUNCTION public.update_comment_timestamp();


-- 9. DATABASE PERMISSIONS

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.comments
TO authenticated;


-- 10. INDEXES

CREATE INDEX IF NOT EXISTS
comments_post_id_idx
ON public.comments(post_id);

CREATE INDEX IF NOT EXISTS
comments_user_id_idx
ON public.comments(user_id);


-- 11. FINISH

SELECT 'Come Here comments database ready!'
AS status;

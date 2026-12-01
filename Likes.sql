
/* ==================================
   COME HERE — LIKES DATABASE
   PART 16
================================== */

-- 1. CREATE LIKES TABLE

CREATE TABLE IF NOT EXISTS public.likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    post_id UUID NOT NULL
        REFERENCES public.posts(id)
        ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT unique_post_like
        UNIQUE (post_id, user_id)
);


-- 2. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.likes
ENABLE ROW LEVEL SECURITY;


-- 3. REMOVE OLD POLICIES

DROP POLICY IF EXISTS "Users can view likes"
ON public.likes;

DROP POLICY IF EXISTS "Users can create own likes"
ON public.likes;

DROP POLICY IF EXISTS "Users can delete own likes"
ON public.likes;


-- 4. ALLOW AUTHENTICATED USERS TO VIEW LIKES

CREATE POLICY "Users can view likes"
ON public.likes
FOR SELECT
TO authenticated
USING (true);


-- 5. ALLOW USERS TO LIKE POSTS

CREATE POLICY "Users can create own likes"
ON public.likes
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = user_id
);


-- 6. ALLOW USERS TO REMOVE THEIR OWN LIKES

CREATE POLICY "Users can delete own likes"
ON public.likes
FOR DELETE
TO authenticated
USING (
    auth.uid() = user_id
);


-- 7. DATABASE PERMISSIONS

GRANT SELECT, INSERT, DELETE
ON public.likes
TO authenticated;


-- 8. INDEXES FOR PERFORMANCE

CREATE INDEX IF NOT EXISTS
likes_post_id_idx
ON public.likes(post_id);

CREATE INDEX IF NOT EXISTS
likes_user_id_idx
ON public.likes(user_id);


-- 9. FINISH

SELECT 'Come Here likes database ready!'
AS status;

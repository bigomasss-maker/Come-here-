
/* ==================================
   COME HERE — FRIENDS DATABASE
   PART 20
================================== */

-- 1. CREATE FRIENDSHIPS TABLE

CREATE TABLE IF NOT EXISTS public.friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    friend_id UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted')),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT no_self_friendship
        CHECK (user_id <> friend_id),

    CONSTRAINT unique_friendship
        UNIQUE (user_id, friend_id)
);


-- 2. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.friendships
ENABLE ROW LEVEL SECURITY;


-- 3. REMOVE OLD POLICIES

DROP POLICY IF EXISTS "Users can view their friendships"
ON public.friendships;

DROP POLICY IF EXISTS "Users can send friend requests"
ON public.friendships;

DROP POLICY IF EXISTS "Recipients can accept requests"
ON public.friendships;

DROP POLICY IF EXISTS "Users can delete their friendships"
ON public.friendships;


-- 4. VIEW OWN FRIENDSHIPS

CREATE POLICY "Users can view their friendships"
ON public.friendships
FOR SELECT
TO authenticated
USING (
    auth.uid() = user_id
    OR auth.uid() = friend_id
);


-- 5. SEND FRIEND REQUESTS

CREATE POLICY "Users can send friend requests"
ON public.friendships
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
);


-- 6. ACCEPT FRIEND REQUESTS

CREATE POLICY "Recipients can accept requests"
ON public.friendships
FOR UPDATE
TO authenticated
USING (
    auth.uid() = friend_id
    AND status = 'pending'
)
WITH CHECK (
    auth.uid() = friend_id
    AND status = 'accepted'
);


-- 7. DELETE FRIENDSHIPS

CREATE POLICY "Users can delete their friendships"
ON public.friendships
FOR DELETE
TO authenticated
USING (
    auth.uid() = user_id
    OR auth.uid() = friend_id
);


-- 8. DATABASE PERMISSIONS

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.friendships
TO authenticated;


-- 9. INDEXES

CREATE INDEX IF NOT EXISTS
friendships_user_id_idx
ON public.friendships(user_id);

CREATE INDEX IF NOT EXISTS
friendships_friend_id_idx
ON public.friendships(friend_id);

CREATE INDEX IF NOT EXISTS
friendships_status_idx
ON public.friendships(status);


-- 10. AUTOMATIC UPDATED_AT

CREATE OR REPLACE FUNCTION
public.update_friendship_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS friendship_updated_at
ON public.friendships;

CREATE TRIGGER friendship_updated_at
BEFORE UPDATE ON public.friendships
FOR EACH ROW
EXECUTE FUNCTION public.update_friendship_timestamp();


-- 11. FINISH

SELECT 'Come Here friends database ready!'
AS status;

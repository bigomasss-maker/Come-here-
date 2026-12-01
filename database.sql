/* ==================================
   COME HERE — DATABASE STRUCTURE
   Part 9
================================== */

-- 1. CREATE PROFILES TABLE

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    full_name TEXT,
    username TEXT UNIQUE,
    bio TEXT DEFAULT '',
    avatar_url TEXT,
    date_of_birth DATE,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT username_format CHECK (
        username IS NULL
        OR username ~ '^[a-z0-9_]{3,20}$'
    )
);


-- 2. ENABLE ROW LEVEL SECURITY

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;


-- 3. REMOVE OLD POLICIES IF THEY EXIST

DROP POLICY IF EXISTS "Users can view own profile"
ON public.profiles;

DROP POLICY IF EXISTS "Users can create own profile"
ON public.profiles;

DROP POLICY IF EXISTS "Users can update own profile"
ON public.profiles;

DROP POLICY IF EXISTS "Users can delete own profile"
ON public.profiles;


-- 4. USERS CAN VIEW THEIR OWN PROFILE

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);


-- 5. USERS CAN CREATE THEIR OWN PROFILE

CREATE POLICY "Users can create own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);


-- 6. USERS CAN UPDATE THEIR OWN PROFILE

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- 7. USERS CAN DELETE THEIR OWN PROFILE

CREATE POLICY "Users can delete own profile"
ON public.profiles
FOR DELETE
TO authenticated
USING (auth.uid() = id);


-- 8. AUTOMATIC UPDATED_AT

CREATE OR REPLACE FUNCTION public.update_profile_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS profile_updated_at
ON public.profiles;

CREATE TRIGGER profile_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_profile_timestamp();


-- 9. DATABASE PERMISSIONS

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.profiles
TO authenticated;


-- 10. FINISH

SELECT 'Come Here database is ready!'
AS status;

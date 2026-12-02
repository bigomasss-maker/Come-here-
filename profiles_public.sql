/* ==================================
   COME HERE — PUBLIC PROFILES
   PART 21

   Run this file AFTER database.sql
   in the Supabase SQL Editor.
================================== */

-- 1. CREATE A PROFILE AUTOMATICALLY WHEN SOMEONE SIGNS UP
--    (reads full_name, username and date_of_birth sent by signUp)

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    meta_username TEXT;
    meta_birth    DATE;
BEGIN
    meta_username := lower(trim(NEW.raw_user_meta_data ->> 'username'));

    IF meta_username IS NULL
       OR meta_username !~ '^[a-z0-9_]{3,20}$' THEN
        meta_username := NULL;
    END IF;

    BEGIN
        meta_birth := (NEW.raw_user_meta_data ->> 'date_of_birth')::DATE;
    EXCEPTION WHEN OTHERS THEN
        meta_birth := NULL;
    END;

    BEGIN
        INSERT INTO public.profiles (
            id, full_name, username, date_of_birth
        )
        VALUES (
            NEW.id,
            NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
            meta_username,
            meta_birth
        )
        ON CONFLICT (id) DO NOTHING;

    EXCEPTION WHEN unique_violation THEN
        -- Username already taken: create the profile without it
        -- so signup never fails. The user can pick another later.
        INSERT INTO public.profiles (
            id, full_name, date_of_birth
        )
        VALUES (
            NEW.id,
            NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
            meta_birth
        )
        ON CONFLICT (id) DO NOTHING;
    END;

    RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS on_auth_user_created
ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- 2. CREATE PROFILES FOR PEOPLE WHO SIGNED UP BEFORE THIS FILE

INSERT INTO public.profiles (id, full_name)
SELECT
    u.id,
    NULLIF(trim(u.raw_user_meta_data ->> 'full_name'), '')
FROM auth.users u
WHERE NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = u.id
);


-- 3. PUBLIC PROFILE VIEW
--    Shows only safe fields (no date of birth) so other members
--    can see names, usernames, bios and avatars.

DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles AS
SELECT
    id,
    full_name,
    username,
    bio,
    avatar_url,
    created_at
FROM public.profiles;

REVOKE ALL ON public.public_profiles FROM PUBLIC;
REVOKE ALL ON public.public_profiles FROM anon;

GRANT SELECT ON public.public_profiles TO authenticated;


-- 4. USERNAME CHECK FOR THE SIGNUP PAGE
--    Works before login, returns only true or false.

CREATE OR REPLACE FUNCTION public.username_available(check_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE username = lower(trim(check_username))
    );
$$;

REVOKE ALL ON FUNCTION public.username_available(TEXT) FROM PUBLIC;

GRANT EXECUTE
ON FUNCTION public.username_available(TEXT)
TO anon, authenticated;


-- 5. FASTER SEARCH

CREATE INDEX IF NOT EXISTS profiles_username_idx
ON public.profiles (username);

CREATE INDEX IF NOT EXISTS posts_created_at_idx
ON public.posts (created_at DESC);

CREATE INDEX IF NOT EXISTS likes_post_id_idx
ON public.likes (post_id);

CREATE INDEX IF NOT EXISTS comments_post_id_idx
ON public.comments (post_id);


-- 6. FINISH

SELECT 'Come Here public profiles ready!'
AS status;

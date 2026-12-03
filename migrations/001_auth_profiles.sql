/* ==========================================================
   COME HERE — MIGRATION 001: AUTHENTICATION AND PROFILES
   (Series 2)

   READ THIS BEFORE RUNNING
   ------------------------
   * Additive only: it deletes no tables, columns or data.
   * It was written from the schema described in the project
     brief (profiles: user_id, display_name, avatar_path,
     username, bio, updated_at). It has NOT been run against the
     live database. Run the check query in section 0 first and
     compare the result with this file.
   * It only drops policies and triggers that carry the names
     created here (come_here_*), never anyone else's.
   * Run it in the Supabase SQL Editor, once. It is safe to run
     again.

   WHAT IT DOES
   ------------
   1. Creates a profile row automatically for every new account.
      A failure here can never block a sign-up.
   2. Adds username_available() for the sign-up page.
   3. Makes sure profiles has Row Level Security with
      "own row" rules (more rules for friends come in Series 5).
   4. Adds Storage rules for the PRIVATE avatars bucket: each
      person can only add, see and delete files in a folder named
      after their own user id.
========================================================== */


/* ----------------------------------------------------------
   0. CHECK FIRST (read only). Expect these columns on
      public.profiles: user_id, display_name, avatar_path,
      username, bio, updated_at. Expect avatars to be private.
---------------------------------------------------------- */

-- select column_name, data_type
--   from information_schema.columns
--  where table_schema = 'public' and table_name = 'profiles'
--  order by ordinal_position;
--
-- select id, public from storage.buckets;


/* ----------------------------------------------------------
   1. AUTOMATIC PROFILE FOR NEW ACCOUNTS
---------------------------------------------------------- */

CREATE OR REPLACE FUNCTION public.come_here_handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    meta_name     TEXT;
    meta_username TEXT;
BEGIN
    meta_name := NULLIF(
        left(trim(coalesce(
            NEW.raw_user_meta_data ->> 'display_name',
            NEW.raw_user_meta_data ->> 'full_name',
            NEW.raw_user_meta_data ->> 'name',
            ''
        )), 80),
        ''
    );

    meta_username := lower(trim(coalesce(
        NEW.raw_user_meta_data ->> 'username', ''
    )));

    IF meta_username !~ '^[a-z0-9_]{3,20}$' THEN
        meta_username := NULL;
    END IF;

    BEGIN
        INSERT INTO public.profiles (user_id, display_name, username)
        VALUES (NEW.id, meta_name, meta_username)
        ON CONFLICT (user_id) DO NOTHING;

    EXCEPTION WHEN unique_violation THEN
        -- Username already taken: create the profile without it.
        BEGIN
            INSERT INTO public.profiles (user_id, display_name)
            VALUES (NEW.id, meta_name)
            ON CONFLICT (user_id) DO NOTHING;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'come_here_handle_new_user: %', SQLERRM;
        END;

    WHEN OTHERS THEN
        -- Never block account creation. The app creates the
        -- profile on first visit if this did not work.
        RAISE WARNING 'come_here_handle_new_user: %', SQLERRM;
    END;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.come_here_handle_new_user() FROM PUBLIC;


DROP TRIGGER IF EXISTS come_here_on_auth_user_created
ON auth.users;

CREATE TRIGGER come_here_on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.come_here_handle_new_user();


/* ----------------------------------------------------------
   2. USERNAME CHECK FOR THE SIGN-UP PAGE
      Returns only true or false; shows nothing else.
---------------------------------------------------------- */

CREATE OR REPLACE FUNCTION public.username_available(check_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE username = lower(trim(check_username))
    );
$$;

REVOKE ALL ON FUNCTION public.username_available(TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.username_available(TEXT)
TO anon, authenticated;


/* ----------------------------------------------------------
   3. PROFILES: ROW LEVEL SECURITY, OWN ROW
---------------------------------------------------------- */

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "come_here_profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "come_here_profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "come_here_profiles_update_own" ON public.profiles;

CREATE POLICY "come_here_profiles_select_own"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "come_here_profiles_insert_own"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "come_here_profiles_update_own"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE
ON public.profiles
TO authenticated;


/* ----------------------------------------------------------
   4. STORAGE: PRIVATE avatars BUCKET
      Path rule: <user_id>/<file>
---------------------------------------------------------- */

DROP POLICY IF EXISTS "come_here_avatars_select_own" ON storage.objects;
DROP POLICY IF EXISTS "come_here_avatars_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "come_here_avatars_delete_own" ON storage.objects;

CREATE POLICY "come_here_avatars_select_own"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "come_here_avatars_insert_own"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "come_here_avatars_delete_own"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Limit what the avatars bucket accepts (keeps it private).
UPDATE storage.buckets
SET
    public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif'
    ]
WHERE id = 'avatars';


SELECT 'Come Here migration 001 finished' AS status;

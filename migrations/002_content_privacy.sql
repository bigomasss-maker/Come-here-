/* ==========================================================
   COME HERE — MIGRATION 002: CONTENT AND PRIVACY
   (Series 3 and 4: Home, Status, Posts, Reels, likes, comments)

   READ THIS BEFORE RUNNING
   ------------------------
   * Run migrations/001_auth_profiles.sql first.
   * Written from the schema in the project brief. It has been
     tested on a copy built from that schema (see tests/), NOT on
     your live database. Run the check queries in section 0 and
     compare them with this file.
   * It is ALL-OR-NOTHING: it runs as one transaction. If any line
     fails, nothing is changed.
   * It deletes no tables, columns or rows. It does:
       - add missing columns (created_at, description, ...)
       - relax NOT NULL on videos.storage_path / video_url so a
         text-only post is possible
       - rename visibility values: public -> everyone,
         private -> only_me
       - DROP EVERY EXISTING access policy on videos, likes,
         comments, stories and on the Storage objects of the
         videos / story-media / come-here-media buckets, and
         replace them with the strict rules below. Old rules were
         "too permissive" according to the audit. If you have a
         rule you want to keep, copy it from the check query first.
   * Safe to run more than once.

   WHAT IT ENFORCES (in the database, not only in JavaScript)
   -----------------------------------------------------------
   * A post or Reel is visible to: its owner; everybody if
     visibility = 'everyone'; accepted friends if 'friends'.
     'only_me' (and any unknown value) is owner only.
   * Likes and comments can only be added if the owner left
     allow_likes / allow_comments ON, and only on content the
     person is allowed to see.
   * Status (stories) are visible to the owner and accepted
     friends, only for 24 hours. The expiry time is set by the
     database; the app cannot choose it.
   * Private files: each person can only upload into a folder named
     after their own user id; files can only be read by people who
     may see the post / status / profile that uses them.
   * Names and pictures of a profile are visible to the owner and
     to accepted friends only.
========================================================== */

BEGIN;

/* ----------------------------------------------------------
   0. CHECK FIRST (read only). Run these before the file and keep
      the result.
---------------------------------------------------------- */

-- select column_name, data_type, is_nullable, column_default
--   from information_schema.columns
--  where table_schema='public' and table_name in
--        ('videos','likes','comments','stories','friendships')
--  order by table_name, ordinal_position;
--
-- select visibility, count(*) from public.videos group by 1;
--
-- select tablename, policyname, cmd, qual, with_check
--   from pg_policies
--  where schemaname in ('public','storage') order by 1,2;


/* ----------------------------------------------------------
   1. HELPER: IS THE OTHER PERSON MY ACCEPTED FRIEND?
      Only answers about the logged-in person, so it cannot be
      used to look at other people's friendships.
      A friendship is a row in either direction.
---------------------------------------------------------- */

CREATE OR REPLACE FUNCTION public.ch_is_friend(other uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT auth.uid() IS NOT NULL
       AND other IS NOT NULL
       AND EXISTS (
            SELECT 1
            FROM public.friendships f
            WHERE (f.user_id = auth.uid() AND f.friend_id = other)
               OR (f.user_id = other      AND f.friend_id = auth.uid())
       );
$$;

REVOKE ALL ON FUNCTION public.ch_is_friend(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ch_is_friend(uuid) TO authenticated;


/* ----------------------------------------------------------
   2. COLUMNS THE APP NEEDS (additive)
---------------------------------------------------------- */

ALTER TABLE public.videos
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN IF NOT EXISTS description text,
    ADD COLUMN IF NOT EXISTS media_type text,
    ADD COLUMN IF NOT EXISTS allow_downloads boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS allow_sharing boolean NOT NULL DEFAULT true;

ALTER TABLE public.videos ALTER COLUMN storage_path DROP NOT NULL;
ALTER TABLE public.videos ALTER COLUMN video_url DROP NOT NULL;

ALTER TABLE public.videos ALTER COLUMN visibility SET DEFAULT 'friends';
ALTER TABLE public.videos ALTER COLUMN is_reel SET DEFAULT false;
ALTER TABLE public.videos ALTER COLUMN allow_comments SET DEFAULT true;
ALTER TABLE public.videos ALTER COLUMN allow_likes SET DEFAULT true;

UPDATE public.videos SET is_reel = false WHERE is_reel IS NULL;
UPDATE public.videos SET allow_comments = true WHERE allow_comments IS NULL;
UPDATE public.videos SET allow_likes = true WHERE allow_likes IS NULL;

-- Old visibility words -> the three audiences used by the app.
-- Anything unknown is treated as "only me" by the rules below.
UPDATE public.videos SET visibility = 'everyone'
 WHERE lower(visibility) IN ('public', 'everyone');
UPDATE public.videos SET visibility = 'only_me'
 WHERE lower(visibility) IN ('private', 'only_me', 'only me', 'me');
UPDATE public.videos SET visibility = 'friends'
 WHERE lower(visibility) = 'friends';

ALTER TABLE public.comments
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.likes
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.stories
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Only three audiences for NEW rows (old rows are not re-checked)
DO $$
DECLARE c record;
BEGIN
    FOR c IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.videos'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%visibility%'
    LOOP
        EXECUTE format('ALTER TABLE public.videos DROP CONSTRAINT %I', c.conname);
    END LOOP;
END $$;

ALTER TABLE public.videos
    ADD CONSTRAINT videos_visibility_check
    CHECK (visibility IN ('everyone', 'friends', 'only_me')) NOT VALID;

-- One like per person per post
DO $$
BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS likes_video_user_unique
        ON public.likes (video_id, user_id);
EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'likes has duplicate rows; unique index skipped';
END $$;

CREATE INDEX IF NOT EXISTS videos_created_idx ON public.videos (created_at DESC);
CREATE INDEX IF NOT EXISTS videos_user_idx ON public.videos (user_id);
CREATE INDEX IF NOT EXISTS likes_video_idx ON public.likes (video_id);
CREATE INDEX IF NOT EXISTS comments_video_idx ON public.comments (video_id, created_at);
CREATE INDEX IF NOT EXISTS stories_user_idx ON public.stories (user_id, expires_at);


/* ----------------------------------------------------------
   3. A STATUS ALWAYS EXPIRES 24 HOURS AFTER IT IS CREATED
---------------------------------------------------------- */

CREATE OR REPLACE FUNCTION public.ch_story_defaults()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.created_at := now();
    NEW.expires_at := now() + interval '24 hours';
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ch_story_defaults ON public.stories;

CREATE TRIGGER ch_story_defaults
BEFORE INSERT ON public.stories
FOR EACH ROW
EXECUTE FUNCTION public.ch_story_defaults();


/* ----------------------------------------------------------
   4. ROW LEVEL SECURITY: videos, likes, comments, stories
      First remove every old policy on these tables.
---------------------------------------------------------- */

DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT policyname, tablename
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('videos', 'likes', 'comments', 'stories')
    LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
    END LOOP;
END $$;

ALTER TABLE public.videos   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.videos, public.likes, public.comments, public.stories FROM anon;
REVOKE ALL ON public.videos, public.likes, public.comments, public.stories FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.videos TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.likes, public.comments, public.stories TO authenticated;

-- ---- videos (posts and Reels) ----

CREATE POLICY "videos_select_allowed"
ON public.videos FOR SELECT TO authenticated
USING (
    user_id = auth.uid()
    OR visibility = 'everyone'
    OR (visibility = 'friends' AND public.ch_is_friend(user_id))
);

CREATE POLICY "videos_insert_own"
ON public.videos FOR INSERT TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND (storage_path IS NULL OR storage_path LIKE auth.uid()::text || '/%')
    AND (NOT is_reel OR media_type = 'video')
);

CREATE POLICY "videos_update_own"
ON public.videos FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
    user_id = auth.uid()
    AND (storage_path IS NULL OR storage_path LIKE auth.uid()::text || '/%')
);

CREATE POLICY "videos_delete_own"
ON public.videos FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- ---- likes ----
-- The sub-query on videos is itself filtered by the rules above,
-- so nobody can see or add a like on content they cannot see.

CREATE POLICY "likes_select_visible"
ON public.likes FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.videos v WHERE v.id = likes.video_id));

CREATE POLICY "likes_insert_if_allowed"
ON public.likes FOR INSERT TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.videos v
        WHERE v.id = likes.video_id AND v.allow_likes
    )
);

CREATE POLICY "likes_delete_own"
ON public.likes FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- ---- comments ----

CREATE POLICY "comments_select_visible"
ON public.comments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.videos v WHERE v.id = comments.video_id));

CREATE POLICY "comments_insert_if_allowed"
ON public.comments FOR INSERT TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND char_length(btrim(content)) BETWEEN 1 AND 1000
    AND EXISTS (
        SELECT 1 FROM public.videos v
        WHERE v.id = comments.video_id AND v.allow_comments
    )
);

CREATE POLICY "comments_delete_own_or_post_owner"
ON public.comments FOR DELETE TO authenticated
USING (
    user_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM public.videos v
        WHERE v.id = comments.video_id AND v.user_id = auth.uid()
    )
);

-- ---- stories (Status) ----

CREATE POLICY "stories_select_friends_not_expired"
ON public.stories FOR SELECT TO authenticated
USING (
    expires_at > now()
    AND (user_id = auth.uid() OR public.ch_is_friend(user_id))
);

CREATE POLICY "stories_insert_own"
ON public.stories FOR INSERT TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND media_path LIKE auth.uid()::text || '/%'
    AND media_type IN ('image', 'video')
);

CREATE POLICY "stories_delete_own"
ON public.stories FOR DELETE TO authenticated
USING (user_id = auth.uid());


/* ----------------------------------------------------------
   5. PROFILES: owner and accepted friends can see names/pictures
      (001 already allows the owner.)
---------------------------------------------------------- */

DROP POLICY IF EXISTS "come_here_profiles_select_friends" ON public.profiles;

CREATE POLICY "come_here_profiles_select_friends"
ON public.profiles FOR SELECT TO authenticated
USING (public.ch_is_friend(user_id));


/* ----------------------------------------------------------
   6. STORAGE: PRIVATE FILES
---------------------------------------------------------- */

-- Can the logged-in person read this post/Reel file?
CREATE OR REPLACE FUNCTION public.ch_can_read_video_file(path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.videos v
        WHERE (v.storage_path = path OR v.thumbnail_path = path)
          AND (
                v.user_id = auth.uid()
                OR v.visibility = 'everyone'
                OR (v.visibility = 'friends' AND public.ch_is_friend(v.user_id))
          )
    );
$$;

-- Can the logged-in person read this Status file?
CREATE OR REPLACE FUNCTION public.ch_can_read_story_file(path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.stories s
        WHERE s.media_path = path
          AND s.expires_at > now()
          AND (s.user_id = auth.uid() OR public.ch_is_friend(s.user_id))
    );
$$;

-- Is the first folder of a path a friend's user id?
CREATE OR REPLACE FUNCTION public.ch_folder_is_friend(path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN (storage.foldername(path))[1]
             ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.ch_is_friend(((storage.foldername(path))[1])::uuid)
        ELSE false
    END;
$$;

REVOKE ALL ON FUNCTION public.ch_can_read_video_file(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ch_can_read_story_file(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ch_folder_is_friend(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ch_can_read_video_file(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ch_can_read_story_file(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ch_folder_is_friend(text) TO authenticated;

-- Remove old rules for the media buckets (any rule that names them)
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename = 'objects'
          AND (coalesce(qual, '') || ' ' || coalesce(with_check, ''))
              ~* '(videos|story-media|come-here-media)'
    LOOP
        EXECUTE format('DROP POLICY %I ON storage.objects', r.policyname);
    END LOOP;
END $$;

-- videos bucket
CREATE POLICY "come_here_videos_select"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'videos'
    AND (
        (storage.foldername(name))[1] = auth.uid()::text
        OR public.ch_can_read_video_file(name)
    )
);

CREATE POLICY "come_here_videos_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "come_here_videos_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- story-media bucket
CREATE POLICY "come_here_story_select"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'story-media'
    AND (
        (storage.foldername(name))[1] = auth.uid()::text
        OR public.ch_can_read_story_file(name)
    )
);

CREATE POLICY "come_here_story_insert_own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'story-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "come_here_story_delete_own"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'story-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- avatars bucket: owner and accepted friends may see pictures
DROP POLICY IF EXISTS "come_here_avatars_select_own" ON storage.objects;
DROP POLICY IF EXISTS "come_here_avatars_select" ON storage.objects;

CREATE POLICY "come_here_avatars_select"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'avatars'
    AND (
        (storage.foldername(name))[1] = auth.uid()::text
        OR public.ch_folder_is_friend(name)
    )
);

-- Keep all three buckets private, with size and type limits
UPDATE storage.buckets
SET
    public = false,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
        'image/jpeg', 'image/png', 'image/webp', 'image/gif',
        'video/mp4', 'video/webm', 'video/quicktime'
    ]
WHERE id IN ('videos', 'story-media');

UPDATE storage.buckets SET public = false WHERE id = 'avatars';


COMMIT;

SELECT 'Come Here migration 002 finished' AS status;

-- The tables exactly as listed in the project brief (nothing more), plus the
-- kind of too-permissive old policies the audit complained about.
CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  title text, video_url text NOT NULL DEFAULT '', visibility text DEFAULT 'public',
  is_reel boolean DEFAULT false, allow_comments boolean, allow_likes boolean,
  storage_path text NOT NULL DEFAULT '', thumbnail_path text
);
CREATE TABLE public.likes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), video_id uuid, user_id uuid, created_at timestamptz DEFAULT now());
CREATE TABLE public.comments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), video_id uuid, user_id uuid, content text);
CREATE TABLE public.friend_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sender_id uuid, receiver_id uuid, status text);
CREATE TABLE public.friendships (user_id uuid, friend_id uuid, created_at timestamptz DEFAULT now());
CREATE TABLE public.messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sender_id uuid, receiver_id uuid, content text);
CREATE TABLE public.stories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, media_path text, media_type text, expires_at timestamptz);

-- Old, wide-open rules
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY old_videos_all ON public.videos FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY old_likes_all ON public.likes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY old_messages_all ON public.messages FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY old_videos_files ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'videos');
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;

-- buckets the brief says exist
INSERT INTO storage.buckets(id, name, public) VALUES ('story-media','story-media',true) ON CONFLICT DO NOTHING;

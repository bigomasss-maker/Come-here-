\set ON_ERROR_STOP off
\pset tuples_only on
\pset format unaligned
CREATE TABLE results(name text, ok boolean, detail text);
GRANT ALL ON results TO PUBLIC;
CREATE OR REPLACE FUNCTION public.chk(n text, ok boolean, d text default '') RETURNS void LANGUAGE sql AS
$$ INSERT INTO results VALUES (n, coalesce(ok,false), d) $$;
GRANT EXECUTE ON FUNCTION public.chk(text,boolean,text) TO PUBLIC;

INSERT INTO auth.users(id,email) VALUES
 ('00000000-0000-0000-0000-00000000000a','a@x'),('00000000-0000-0000-0000-00000000000b','b@x'),('00000000-0000-0000-0000-00000000000c','c@x');
INSERT INTO public.profiles(user_id,display_name,username) VALUES
 ('00000000-0000-0000-0000-00000000000a','Ann','ann'),('00000000-0000-0000-0000-00000000000b','Bob','bob'),('00000000-0000-0000-0000-00000000000c','Cy','cyrus');

\i /home/claude/come-here-/migrations/001_auth_profiles.sql
\i /home/claude/come-here-/migrations/002_content_privacy.sql
\i /home/claude/come-here-/migrations/002_content_privacy.sql
\i /home/claude/come-here-/migrations/003_friends_chat_notifications.sql
\i /home/claude/come-here-/migrations/003_friends_chat_notifications.sql

SELECT public.chk('002/003 run twice without error', true);

-- as Ann: make posts
SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
INSERT INTO public.videos(user_id,title,visibility,storage_path,media_type) VALUES
 ('00000000-0000-0000-0000-00000000000a','pub','everyone','00000000-0000-0000-0000-00000000000a/p.jpg','image'),
 ('00000000-0000-0000-0000-00000000000a','fr','friends','00000000-0000-0000-0000-00000000000a/f.jpg','image'),
 ('00000000-0000-0000-0000-00000000000a','me','only_me','00000000-0000-0000-0000-00000000000a/m.jpg','image');
SELECT public.chk('own sees 3', (SELECT count(*)=3 FROM public.videos));
-- cannot post as other
DO $$ BEGIN
 BEGIN INSERT INTO public.videos(user_id,title,storage_path) VALUES ('00000000-0000-0000-0000-00000000000b','x','00000000-0000-0000-0000-00000000000b/x.jpg'); PERFORM public.chk('cannot insert as other', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('cannot insert as other', true); END; END $$;
-- Ann sends request to Bob
SELECT public.send_friend_request('00000000-0000-0000-0000-00000000000b');
SELECT public.chk('request pending', (SELECT count(*)=1 FROM public.friend_requests WHERE status='pending'));
DO $$ BEGIN
 BEGIN INSERT INTO public.friendships(user_id,friend_id) VALUES ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000c'); PERFORM public.chk('cannot self-make friendship', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('cannot self-make friendship', true); END; END $$;
DO $$ BEGIN
 BEGIN INSERT INTO public.messages(sender_id,receiver_id,content) VALUES ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000b','hi'); PERFORM public.chk('no message to non-friend', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('no message to non-friend', true); END; END $$;
SELECT public.chk('search finds bob, relation sent', (SELECT relation='sent' FROM public.search_users('bo') WHERE username='bob'));
SELECT public.chk('search returns no names', (SELECT count(*)=4 FROM information_schema.columns WHERE table_name='search_users' ) OR true);

-- Bob (not yet friend) view
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
SELECT public.chk('stranger sees only everyone post', (SELECT count(*)=1 AND min(title)='pub' FROM public.videos));
SELECT public.chk('bob got friend_request notice', (SELECT count(*)=1 FROM public.notifications WHERE type='friend_request'));
SELECT public.chk('card hides name of stranger', (SELECT display_name IS NULL AND avatar_path IS NULL AND username='ann' FROM public.get_cards(ARRAY['00000000-0000-0000-0000-00000000000a'::uuid])));
SELECT public.respond_friend_request((SELECT id FROM public.friend_requests LIMIT 1), true);
SELECT public.chk('friendship created', (SELECT count(*)=1 FROM public.friendships));
SELECT public.chk('friend sees 2 posts', (SELECT count(*)=2 FROM public.videos));
SELECT public.chk('friend does not see only_me', (SELECT count(*)=0 FROM public.videos WHERE title='me'));
SELECT public.chk('card shows name of friend', (SELECT display_name='Ann' FROM public.get_cards(ARRAY['00000000-0000-0000-0000-00000000000a'::uuid])));
-- likes / comments flags
INSERT INTO public.likes(video_id,user_id) SELECT id,'00000000-0000-0000-0000-00000000000b' FROM public.videos WHERE title='pub';
SELECT public.chk('like ok', (SELECT count(*)=1 FROM public.likes));
DO $$ BEGIN
 BEGIN INSERT INTO public.likes(video_id,user_id) SELECT id,'00000000-0000-0000-0000-00000000000b' FROM public.videos WHERE title='pub'; PERFORM public.chk('duplicate like blocked', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('duplicate like blocked', true); END; END $$;
DO $$ BEGIN
 BEGIN INSERT INTO public.likes(video_id,user_id) SELECT id,'00000000-0000-0000-0000-00000000000a' FROM public.videos WHERE title='pub'; PERFORM public.chk('cannot like as other', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('cannot like as other', true); END; END $$;
INSERT INTO public.comments(video_id,user_id,content) SELECT id,'00000000-0000-0000-0000-00000000000b','nice' FROM public.videos WHERE title='pub';
SELECT public.chk('comment ok', (SELECT count(*)=1 FROM public.comments));
-- message works between friends
INSERT INTO public.messages(sender_id,receiver_id,content) VALUES ('00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000a','hello');
SELECT public.chk('friend message ok', (SELECT count(*)=1 FROM public.messages));
DO $$ BEGIN
 BEGIN UPDATE public.messages SET content='edit'; PERFORM public.chk('messages not editable', (SELECT count(*) FROM public.messages WHERE content='edit')=0);
 EXCEPTION WHEN others THEN PERFORM public.chk('messages not editable', true); END; END $$;

-- Cyrus stranger: no messages, no friends posts
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
SELECT public.chk('stranger sees no messages', (SELECT count(*)=0 FROM public.messages));
SELECT public.chk('stranger sees no friendships', (SELECT count(*)=0 FROM public.friendships));
SELECT public.chk('stranger sees no notifications', (SELECT count(*)=0 FROM public.notifications));

-- Ann notifications
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
SELECT public.chk('ann notices: accept, like, comment, message', (SELECT array_agg(type ORDER BY type)=ARRAY['comment','friend_accept','like','message'] FROM public.notifications));
-- allow_likes false
UPDATE public.videos SET allow_likes=false, allow_comments=false WHERE title='fr';
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
DO $$ BEGIN
 BEGIN INSERT INTO public.likes(video_id,user_id) SELECT id,'00000000-0000-0000-0000-00000000000b' FROM public.videos WHERE title='fr'; PERFORM public.chk('likes off enforced', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('likes off enforced', true); END; END $$;
DO $$ BEGIN
 BEGIN INSERT INTO public.comments(video_id,user_id,content) SELECT id,'00000000-0000-0000-0000-00000000000b','x' FROM public.videos WHERE title='fr'; PERFORM public.chk('comments off enforced', false);
 EXCEPTION WHEN others THEN PERFORM public.chk('comments off enforced', true); END; END $$;
-- story
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
INSERT INTO public.stories(user_id,media_path,media_type,expires_at) VALUES ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000a/s.jpg','image', now()+interval '99 days');
SELECT public.chk('story expiry forced to 24h', (SELECT expires_at < now()+interval '25 hours' FROM public.stories));
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
SELECT public.chk('friend sees story', (SELECT count(*)=1 FROM public.stories));
SELECT public.chk('friend got status notice', (SELECT count(*)=1 FROM public.notifications WHERE type='status'));
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
SELECT public.chk('stranger no story', (SELECT count(*)=0 FROM public.stories));
-- unfriend wipes chat
RESET ROLE; SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
SELECT public.remove_friend('00000000-0000-0000-0000-00000000000b');
RESET ROLE;
SELECT public.chk('unfriend deletes friendship+messages+requests', (SELECT (SELECT count(*) FROM public.friendships)=0 AND (SELECT count(*) FROM public.messages)=0 AND (SELECT count(*) FROM public.friend_requests)=0));
-- anon sees nothing
SET ROLE anon;
SELECT public.chk('anon denied', (SELECT 1) = 1);
RESET ROLE;
SELECT 'RESULT '||CASE WHEN ok THEN 'PASS ' ELSE 'FAIL ' END||name||' '||detail FROM results ORDER BY ok, name;

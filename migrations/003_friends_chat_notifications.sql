/* ==========================================================
   COME HERE — MIGRATION 003: FRIENDS, CHAT, NOTIFICATIONS
   (Series 5, 6 and 7)

   READ THIS BEFORE RUNNING
   ------------------------
   * Run 001 and 002 first.
   * Written from the schema in the project brief and tested on a
     copy built from it (see tests/). NOT run on your live database.
   * ALL-OR-NOTHING: one transaction.
   * Deletes no tables, columns or rows. It DROPS every existing
     access policy on friend_requests, friendships and messages and
     replaces them with the rules below.
   * friend_requests.status is used with the values
     'pending', 'accepted', 'declined'. If your table has a CHECK
     rule with other words, the check query in section 0 shows it.
   * Safe to run more than once.

   HOW IT WORKS
   ------------
   * Friend requests, accepting, declining, cancelling and removing
     a friend are done only through functions in this file
     (send_friend_request, respond_friend_request,
     cancel_friend_request, remove_friend). The browser cannot write
     to friend_requests or friendships directly, so nobody can make
     themselves a friend.
   * Messages: only between accepted friends, only your own rows
     are visible, nobody can edit or delete a message from the app.
   * remove_friend permanently deletes the friendship AND every
     message between the two people, for both. If they become
     friends again later they start a new, empty conversation.
   * Notifications are created by the database (triggers) only.
   * Searching people shows usernames only. Names and pictures are
     shown to the owner and accepted friends only.
========================================================== */

BEGIN;

/* ----------------------------------------------------------
   0. CHECK FIRST (read only)
---------------------------------------------------------- */

-- select conname, pg_get_constraintdef(oid)
--   from pg_constraint
--  where conrelid in ('public.friend_requests'::regclass,
--                     'public.friendships'::regclass,
--                     'public.messages'::regclass);
--
-- select status, count(*) from public.friend_requests group by 1;


/* ----------------------------------------------------------
   1. COLUMNS (additive)
---------------------------------------------------------- */

ALTER TABLE public.friend_requests
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.messages
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.friendships
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS friend_requests_receiver_idx
    ON public.friend_requests (receiver_id, status);
CREATE INDEX IF NOT EXISTS friend_requests_sender_idx
    ON public.friend_requests (sender_id, status);
CREATE INDEX IF NOT EXISTS friendships_user_idx ON public.friendships (user_id);
CREATE INDEX IF NOT EXISTS friendships_friend_idx ON public.friendships (friend_id);
CREATE INDEX IF NOT EXISTS messages_pair_idx
    ON public.messages (sender_id, receiver_id, created_at);
CREATE INDEX IF NOT EXISTS messages_receiver_idx
    ON public.messages (receiver_id, created_at);


/* ----------------------------------------------------------
   2. NOTIFICATIONS TABLE
---------------------------------------------------------- */

CREATE TABLE IF NOT EXISTS public.notifications (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    actor_id    uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    type        text NOT NULL
                CHECK (type IN ('friend_request', 'friend_accept', 'message',
                                'like', 'comment', 'status')),
    entity_id   uuid,
    created_at  timestamptz NOT NULL DEFAULT now(),
    read_at     timestamptz
);

CREATE INDEX IF NOT EXISTS notifications_user_idx
    ON public.notifications (user_id, created_at DESC);


/* ----------------------------------------------------------
   3. ROW LEVEL SECURITY
---------------------------------------------------------- */

DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT policyname, tablename
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('friend_requests', 'friendships',
                            'messages', 'notifications')
    LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
    END LOOP;
END $$;

ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications   ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.friend_requests, public.friendships,
              public.messages, public.notifications FROM anon;
REVOKE ALL ON public.friend_requests, public.friendships,
              public.messages, public.notifications FROM authenticated;

-- The app can only READ these two. Changes go through functions.
GRANT SELECT ON public.friend_requests, public.friendships TO authenticated;

CREATE POLICY "friend_requests_select_mine"
ON public.friend_requests FOR SELECT TO authenticated
USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "friendships_select_mine"
ON public.friendships FOR SELECT TO authenticated
USING (user_id = auth.uid() OR friend_id = auth.uid());

-- Messages: read mine, send only to accepted friends
GRANT SELECT, INSERT ON public.messages TO authenticated;

CREATE POLICY "messages_select_mine"
ON public.messages FOR SELECT TO authenticated
USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "messages_insert_to_friend"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
    sender_id = auth.uid()
    AND receiver_id <> auth.uid()
    AND public.ch_is_friend(receiver_id)
    AND char_length(btrim(content)) BETWEEN 1 AND 2000
);

-- Notifications: read, mark as read and delete my own
GRANT SELECT, DELETE ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

CREATE POLICY "notifications_select_own"
ON public.notifications FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "notifications_update_own"
ON public.notifications FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "notifications_delete_own"
ON public.notifications FOR DELETE TO authenticated
USING (user_id = auth.uid());


/* ----------------------------------------------------------
   4. NOTIFICATION HELPER AND TRIGGERS
---------------------------------------------------------- */

CREATE OR REPLACE FUNCTION public.ch_notify(
    to_user uuid, from_user uuid, kind text, entity uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF to_user IS NULL OR to_user = from_user THEN
        RETURN;
    END IF;

    INSERT INTO public.notifications (user_id, actor_id, type, entity_id)
    VALUES (to_user, from_user, kind, entity);
END;
$$;

REVOKE ALL ON FUNCTION public.ch_notify(uuid, uuid, text, uuid) FROM PUBLIC;

-- like -> owner of the post (one per person per post)
CREATE OR REPLACE FUNCTION public.ch_on_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE owner uuid;
BEGIN
    SELECT user_id INTO owner FROM public.videos WHERE id = NEW.video_id;

    IF owner IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.user_id = owner AND n.actor_id = NEW.user_id
          AND n.type = 'like' AND n.entity_id = NEW.video_id
    ) THEN
        PERFORM public.ch_notify(owner, NEW.user_id, 'like', NEW.video_id);
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ch_on_like ON public.likes;
CREATE TRIGGER ch_on_like AFTER INSERT ON public.likes
FOR EACH ROW EXECUTE FUNCTION public.ch_on_like();

-- comment -> owner of the post
CREATE OR REPLACE FUNCTION public.ch_on_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE owner uuid;
BEGIN
    SELECT user_id INTO owner FROM public.videos WHERE id = NEW.video_id;
    PERFORM public.ch_notify(owner, NEW.user_id, 'comment', NEW.video_id);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ch_on_comment ON public.comments;
CREATE TRIGGER ch_on_comment AFTER INSERT ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.ch_on_comment();

-- friend request sent / accepted
CREATE OR REPLACE FUNCTION public.ch_on_friend_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
        PERFORM public.ch_notify(NEW.receiver_id, NEW.sender_id,
                                 'friend_request', NEW.id);
    ELSIF TG_OP = 'UPDATE'
          AND NEW.status = 'accepted'
          AND OLD.status IS DISTINCT FROM 'accepted' THEN
        PERFORM public.ch_notify(NEW.sender_id, NEW.receiver_id,
                                 'friend_accept', NEW.id);
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ch_on_friend_request ON public.friend_requests;
CREATE TRIGGER ch_on_friend_request
AFTER INSERT OR UPDATE ON public.friend_requests
FOR EACH ROW EXECUTE FUNCTION public.ch_on_friend_request();

-- new message -> receiver (one unread notice per sender, not one per message)
CREATE OR REPLACE FUNCTION public.ch_on_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.user_id = NEW.receiver_id AND n.actor_id = NEW.sender_id
          AND n.type = 'message' AND n.read_at IS NULL
    ) THEN
        PERFORM public.ch_notify(NEW.receiver_id, NEW.sender_id, 'message', NEW.id);
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ch_on_message ON public.messages;
CREATE TRIGGER ch_on_message AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.ch_on_message();

-- new Status -> accepted friends (one unread notice per person)
CREATE OR REPLACE FUNCTION public.ch_on_story()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE f record;
BEGIN
    FOR f IN
        SELECT CASE WHEN fs.user_id = NEW.user_id
                    THEN fs.friend_id ELSE fs.user_id END AS friend
        FROM public.friendships fs
        WHERE fs.user_id = NEW.user_id OR fs.friend_id = NEW.user_id
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM public.notifications n
            WHERE n.user_id = f.friend AND n.actor_id = NEW.user_id
              AND n.type = 'status' AND n.read_at IS NULL
        ) THEN
            PERFORM public.ch_notify(f.friend, NEW.user_id, 'status', NEW.id);
        END IF;
    END LOOP;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ch_on_story ON public.stories;
CREATE TRIGGER ch_on_story AFTER INSERT ON public.stories
FOR EACH ROW EXECUTE FUNCTION public.ch_on_story();


/* ----------------------------------------------------------
   5. FRIEND FUNCTIONS (the only way to change friendships)
---------------------------------------------------------- */

-- Accept or decline a request sent to me
CREATE OR REPLACE FUNCTION public.respond_friend_request(
    request_id uuid, accept boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    me uuid := auth.uid();
    r  public.friend_requests%ROWTYPE;
BEGIN
    IF me IS NULL THEN
        RAISE EXCEPTION 'Please log in.';
    END IF;

    SELECT * INTO r FROM public.friend_requests
    WHERE id = request_id FOR UPDATE;

    IF NOT FOUND OR r.receiver_id <> me OR r.status <> 'pending' THEN
        RAISE EXCEPTION 'Request not found.';
    END IF;

    IF accept THEN
        UPDATE public.friend_requests SET status = 'accepted' WHERE id = r.id;

        IF NOT EXISTS (
            SELECT 1 FROM public.friendships f
            WHERE (f.user_id = r.sender_id AND f.friend_id = r.receiver_id)
               OR (f.user_id = r.receiver_id AND f.friend_id = r.sender_id)
        ) THEN
            INSERT INTO public.friendships (user_id, friend_id)
            VALUES (r.sender_id, r.receiver_id);
        END IF;
    ELSE
        UPDATE public.friend_requests SET status = 'declined' WHERE id = r.id;
    END IF;
END;
$$;

-- Send a request (or accept, if that person already asked me)
CREATE OR REPLACE FUNCTION public.send_friend_request(target uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    me       uuid := auth.uid();
    incoming uuid;
    new_id   uuid;
BEGIN
    IF me IS NULL THEN
        RAISE EXCEPTION 'Please log in.';
    END IF;

    IF target IS NULL OR target = me THEN
        RAISE EXCEPTION 'You cannot add yourself.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = target) THEN
        RAISE EXCEPTION 'This person was not found.';
    END IF;

    IF public.ch_is_friend(target) THEN
        RAISE EXCEPTION 'You are already friends.';
    END IF;

    SELECT id INTO incoming FROM public.friend_requests
    WHERE sender_id = target AND receiver_id = me AND status = 'pending'
    LIMIT 1;

    IF incoming IS NOT NULL THEN
        PERFORM public.respond_friend_request(incoming, true);
        RETURN incoming;
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.friend_requests
        WHERE sender_id = me AND receiver_id = target AND status = 'pending'
    ) THEN
        RAISE EXCEPTION 'Request already sent.';
    END IF;

    -- clear old declined / finished requests between the two
    DELETE FROM public.friend_requests
    WHERE (sender_id = me AND receiver_id = target)
       OR (sender_id = target AND receiver_id = me);

    INSERT INTO public.friend_requests (sender_id, receiver_id, status)
    VALUES (me, target, 'pending')
    RETURNING id INTO new_id;

    RETURN new_id;
END;
$$;

-- Take back a request I sent
CREATE OR REPLACE FUNCTION public.cancel_friend_request(request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM public.friend_requests
    WHERE id = request_id
      AND sender_id = auth.uid()
      AND status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Request not found.';
    END IF;

    DELETE FROM public.notifications
    WHERE type = 'friend_request' AND entity_id = request_id;
END;
$$;

-- Remove a friend. Deletes the conversation for both people.
CREATE OR REPLACE FUNCTION public.remove_friend(other uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE me uuid := auth.uid();
BEGIN
    IF me IS NULL THEN
        RAISE EXCEPTION 'Please log in.';
    END IF;

    IF other IS NULL OR other = me THEN
        RAISE EXCEPTION 'Invalid person.';
    END IF;

    DELETE FROM public.friendships
    WHERE (user_id = me AND friend_id = other)
       OR (user_id = other AND friend_id = me);

    DELETE FROM public.friend_requests
    WHERE (sender_id = me AND receiver_id = other)
       OR (sender_id = other AND receiver_id = me);

    DELETE FROM public.messages
    WHERE (sender_id = me AND receiver_id = other)
       OR (sender_id = other AND receiver_id = me);

    DELETE FROM public.notifications
    WHERE (user_id = me AND actor_id = other)
       OR (user_id = other AND actor_id = me);
END;
$$;

-- Find people by username only (no names, no pictures)
CREATE OR REPLACE FUNCTION public.search_users(q text)
RETURNS TABLE (
    user_id    uuid,
    username   text,
    relation   text,
    request_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        p.user_id,
        p.username,
        CASE
            WHEN public.ch_is_friend(p.user_id) THEN 'friends'
            WHEN rq.sender_id = auth.uid() THEN 'sent'
            WHEN rq.sender_id IS NOT NULL THEN 'received'
            ELSE 'none'
        END,
        rq.id
    FROM public.profiles p
    LEFT JOIN LATERAL (
        SELECT fr.id, fr.sender_id
        FROM public.friend_requests fr
        WHERE fr.status = 'pending'
          AND ((fr.sender_id = auth.uid() AND fr.receiver_id = p.user_id)
            OR (fr.sender_id = p.user_id AND fr.receiver_id = auth.uid()))
        LIMIT 1
    ) rq ON true
    WHERE auth.uid() IS NOT NULL
      AND char_length(btrim(q)) >= 2
      AND p.username IS NOT NULL
      AND p.user_id <> auth.uid()
      AND position(lower(btrim(q)) in p.username) > 0
    ORDER BY (p.username = lower(btrim(q))) DESC, p.username
    LIMIT 20;
$$;

-- Cards for showing people: the username is public; the name and the
-- picture are returned only for me and my accepted friends.
CREATE OR REPLACE FUNCTION public.get_cards(ids uuid[])
RETURNS TABLE (
    user_id      uuid,
    username     text,
    display_name text,
    avatar_path  text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        p.user_id,
        p.username,
        CASE WHEN p.user_id = auth.uid() OR public.ch_is_friend(p.user_id)
             THEN p.display_name END,
        CASE WHEN p.user_id = auth.uid() OR public.ch_is_friend(p.user_id)
             THEN p.avatar_path END
    FROM public.profiles p
    WHERE auth.uid() IS NOT NULL
      AND p.user_id = ANY (ids[1:100]);
$$;

REVOKE ALL ON FUNCTION public.respond_friend_request(uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.send_friend_request(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_friend_request(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.remove_friend(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.search_users(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_cards(uuid[]) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.respond_friend_request(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_friend_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_friend_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_friend(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_users(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cards(uuid[]) TO authenticated;


COMMIT;

SELECT 'Come Here migration 003 finished' AS status;

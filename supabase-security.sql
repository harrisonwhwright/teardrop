-- =============================================================
-- TEARDROP: Database Security & Anti-Spam Protections
-- Run this in Supabase SQL Editor
-- =============================================================

-- 1. TEXT LENGTH CONSTRAINTS
-- Prevent users from submitting absurdly long text

ALTER TABLE profiles
  ADD CONSTRAINT profiles_name_length CHECK (char_length(name) <= 50);

ALTER TABLE cries
  ADD CONSTRAINT cries_trigger_note_length CHECK (char_length(trigger_note) <= 1000),
  ADD CONSTRAINT cries_location_length CHECK (char_length(location) <= 200),
  ADD CONSTRAINT cries_trigger_label_length CHECK (char_length(trigger_label) <= 100),
  ADD CONSTRAINT cries_intensity_range CHECK (intensity >= 1 AND intensity <= 5);

ALTER TABLE comments
  ADD CONSTRAINT comments_text_length CHECK (char_length(text) <= 500),
  ADD CONSTRAINT comments_text_not_empty CHECK (char_length(trim(text)) > 0);

ALTER TABLE custom_triggers
  ADD CONSTRAINT custom_triggers_label_length CHECK (char_length(label) <= 50);


-- 2. RATE LIMITING: Max cries per user per hour (server-side)
-- Prevents spam-posting even if client-side rate limiting is bypassed

CREATE OR REPLACE FUNCTION check_cry_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM cries
  WHERE user_id = NEW.user_id
    AND created_at > now() - interval '1 hour';

  IF recent_count >= 30 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 30 cries per hour';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_cry_rate_limit ON cries;
CREATE TRIGGER enforce_cry_rate_limit
  BEFORE INSERT ON cries
  FOR EACH ROW EXECUTE FUNCTION check_cry_rate_limit();


-- 3. RATE LIMITING: Max comments per user per minute

CREATE OR REPLACE FUNCTION check_comment_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM comments
  WHERE user_id = NEW.user_id
    AND created_at > now() - interval '1 minute';

  IF recent_count >= 10 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 10 comments per minute';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_comment_rate_limit ON comments;
CREATE TRIGGER enforce_comment_rate_limit
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION check_comment_rate_limit();


-- 4. RATE LIMITING: Max friend requests per user per hour

CREATE OR REPLACE FUNCTION check_friend_request_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM friendships
  WHERE requester_id = NEW.requester_id
    AND created_at > now() - interval '1 hour';

  IF recent_count >= 20 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 20 friend requests per hour';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_friend_request_rate_limit ON friendships;
CREATE TRIGGER enforce_friend_request_rate_limit
  BEFORE INSERT ON friendships
  FOR EACH ROW EXECUTE FUNCTION check_friend_request_rate_limit();


-- 5. PREVENT SELF-FRIENDSHIP at database level

CREATE OR REPLACE FUNCTION prevent_self_friendship()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.requester_id = NEW.addressee_id THEN
    RAISE EXCEPTION 'Cannot send a friend request to yourself';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS no_self_friendship ON friendships;
CREATE TRIGGER no_self_friendship
  BEFORE INSERT ON friendships
  FOR EACH ROW EXECUTE FUNCTION prevent_self_friendship();


-- 6. PREVENT SELF-HUG at database level

CREATE OR REPLACE FUNCTION prevent_self_hug()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  cry_owner uuid;
BEGIN
  SELECT user_id INTO cry_owner FROM cries WHERE id = NEW.cry_id;
  IF cry_owner = NEW.user_id THEN
    RAISE EXCEPTION 'Cannot hug your own cry';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS no_self_hug ON hugs;
CREATE TRIGGER no_self_hug
  BEFORE INSERT ON hugs
  FOR EACH ROW EXECUTE FUNCTION prevent_self_hug();


-- 7. STORAGE LIMITS: Restrict photo upload sizes (2MB max per file)
-- Note: This is configured in Supabase Dashboard > Storage > Policies
-- But we can also limit total storage per user via a function:

CREATE OR REPLACE FUNCTION check_storage_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  photo_count integer;
BEGIN
  SELECT count(*) INTO photo_count
  FROM cries
  WHERE user_id = NEW.user_id
    AND photo_url IS NOT NULL;

  IF photo_count >= 500 THEN
    RAISE EXCEPTION 'Storage limit exceeded: max 500 photos per user';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_storage_limit ON cries;
CREATE TRIGGER enforce_storage_limit
  BEFORE INSERT ON cries
  FOR EACH ROW
  WHEN (NEW.photo_url IS NOT NULL)
  EXECUTE FUNCTION check_storage_limit();


-- 8. MAX CUSTOM TRIGGERS per user

CREATE OR REPLACE FUNCTION check_custom_trigger_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  trigger_count integer;
BEGIN
  SELECT count(*) INTO trigger_count
  FROM custom_triggers
  WHERE user_id = NEW.user_id;

  IF trigger_count >= 25 THEN
    RAISE EXCEPTION 'Max 25 custom triggers per user';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_custom_trigger_limit ON custom_triggers;
CREATE TRIGGER enforce_custom_trigger_limit
  BEFORE INSERT ON custom_triggers
  FOR EACH ROW EXECUTE FUNCTION check_custom_trigger_limit();

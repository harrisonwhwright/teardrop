-- ============================================
-- TEARDROP: Notifications Table
-- Run this in Supabase SQL Editor
-- ============================================

-- NOTIFICATIONS table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('friend_request', 'friend_accepted', 'hug', 'comment')),
  from_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  cry_id UUID REFERENCES cries(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, read, created_at DESC);

-- RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own notifications"
  ON notifications FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE USING (user_id = auth.uid());

-- Allow inserts from authenticated users (for sending notifications)
CREATE POLICY "Authenticated users can insert notifications"
  ON notifications FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Function to create notification on friend request
CREATE OR REPLACE FUNCTION notify_friend_request()
RETURNS TRIGGER AS $$
DECLARE
  requester_name TEXT;
BEGIN
  SELECT name INTO requester_name FROM public.profiles WHERE id = NEW.requester_id;
  INSERT INTO public.notifications (user_id, type, from_user_id, message)
  VALUES (NEW.addressee_id, 'friend_request', NEW.requester_id,
    requester_name || ' sent you a friend request');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to notify when friend request is accepted
CREATE OR REPLACE FUNCTION notify_friend_accepted()
RETURNS TRIGGER AS $$
DECLARE
  accepter_name TEXT;
BEGIN
  IF OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    SELECT name INTO accepter_name FROM public.profiles WHERE id = NEW.addressee_id;
    INSERT INTO public.notifications (user_id, type, from_user_id, message)
    VALUES (NEW.requester_id, 'friend_accepted', NEW.addressee_id,
      accepter_name || ' accepted your friend request');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to notify on hug
CREATE OR REPLACE FUNCTION notify_hug()
RETURNS TRIGGER AS $$
DECLARE
  hugger_name TEXT;
  cry_owner_id UUID;
BEGIN
  SELECT user_id INTO cry_owner_id FROM public.cries WHERE id = NEW.cry_id;
  IF cry_owner_id != NEW.user_id THEN
    SELECT name INTO hugger_name FROM public.profiles WHERE id = NEW.user_id;
    INSERT INTO public.notifications (user_id, type, from_user_id, cry_id, message)
    VALUES (cry_owner_id, 'hug', NEW.user_id, NEW.cry_id,
      hugger_name || ' sent you a hug');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to notify on comment
CREATE OR REPLACE FUNCTION notify_comment()
RETURNS TRIGGER AS $$
DECLARE
  commenter_name TEXT;
  cry_owner_id UUID;
BEGIN
  SELECT user_id INTO cry_owner_id FROM public.cries WHERE id = NEW.cry_id;
  IF cry_owner_id != NEW.user_id THEN
    SELECT name INTO commenter_name FROM public.profiles WHERE id = NEW.user_id;
    INSERT INTO public.notifications (user_id, type, from_user_id, cry_id, message)
    VALUES (cry_owner_id, 'comment', NEW.user_id, NEW.cry_id,
      commenter_name || ' commented on your cry');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Triggers
CREATE TRIGGER on_friend_request
  AFTER INSERT ON friendships
  FOR EACH ROW EXECUTE FUNCTION notify_friend_request();

CREATE TRIGGER on_friend_accepted
  AFTER UPDATE ON friendships
  FOR EACH ROW EXECUTE FUNCTION notify_friend_accepted();

CREATE TRIGGER on_hug_received
  AFTER INSERT ON hugs
  FOR EACH ROW EXECUTE FUNCTION notify_hug();

CREATE TRIGGER on_comment_received
  AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION notify_comment();

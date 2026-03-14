-- ============================================
-- TEARDROP: Supabase Database Schema
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- ============================================

-- 1. PROFILES (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '😢',
  friend_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_profiles_friend_code ON profiles(friend_code);

-- 2. CRIES
CREATE TABLE cries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  intensity SMALLINT NOT NULL CHECK (intensity BETWEEN 1 AND 5),
  trigger TEXT,
  trigger_label TEXT,
  trigger_note TEXT,
  duration TEXT DEFAULT 'minutes',
  mood_after TEXT DEFAULT 'neutral',
  location TEXT,
  visibility TEXT NOT NULL DEFAULT 'friends' CHECK (visibility IN ('private', 'friends', 'public')),
  photo_url TEXT,
  hug_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_cries_user_id ON cries(user_id);
CREATE INDEX idx_cries_created_at ON cries(created_at DESC);
CREATE INDEX idx_cries_visibility ON cries(visibility);

-- 3. HUGS
CREATE TABLE hugs (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cry_id UUID NOT NULL REFERENCES cries(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, cry_id)
);

-- 4. FRIENDSHIPS
CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(requester_id, addressee_id)
);

CREATE INDEX idx_friendships_addressee ON friendships(addressee_id);
CREATE INDEX idx_friendships_requester ON friendships(requester_id);

-- 5. COMMENTS
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cry_id UUID NOT NULL REFERENCES cries(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_comments_cry_id ON comments(cry_id);

-- 6. CUSTOM TRIGGERS (per-user)
CREATE TABLE custom_triggers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  emoji TEXT DEFAULT '🏷️',
  trigger_key TEXT NOT NULL,
  UNIQUE(user_id, trigger_key)
);

-- 7. HIDDEN TRIGGERS (per-user)
CREATE TABLE hidden_triggers (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  trigger_id TEXT NOT NULL,
  PRIMARY KEY (user_id, trigger_id)
);

-- 8. USER SETTINGS
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  dark_mode BOOLEAN DEFAULT FALSE
);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Generate unique friend code
CREATE OR REPLACE FUNCTION generate_friend_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    code := 'TD-' || UPPER(SUBSTR(MD5(RANDOM()::TEXT), 1, 4));
    SELECT COUNT(*) > 0 INTO code_exists FROM profiles WHERE friend_code = code;
    EXIT WHEN NOT code_exists;
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, emoji, friend_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', 'User'),
    '😢',
    generate_friend_code()
  );
  INSERT INTO public.user_settings (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger: run on new auth signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-update hug_count on cries
CREATE OR REPLACE FUNCTION update_hug_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE cries SET hug_count = hug_count + 1 WHERE id = NEW.cry_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE cries SET hug_count = hug_count - 1 WHERE id = OLD.cry_id;
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_hug_change
  AFTER INSERT OR DELETE ON hugs
  FOR EACH ROW EXECUTE FUNCTION update_hug_count();

-- Helper: check if two users are friends
CREATE OR REPLACE FUNCTION is_friend_with(user_a UUID, user_b UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM friendships
    WHERE status = 'accepted'
    AND (
      (requester_id = user_a AND addressee_id = user_b)
      OR (requester_id = user_b AND addressee_id = user_a)
    )
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cries ENABLE ROW LEVEL SECURITY;
ALTER TABLE hugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE hidden_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- CRIES
CREATE POLICY "Cries visibility"
  ON cries FOR SELECT USING (
    user_id = auth.uid()
    OR visibility = 'public'
    OR (visibility = 'friends' AND is_friend_with(auth.uid(), user_id))
  );
CREATE POLICY "Users can insert own cries"
  ON cries FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own cries"
  ON cries FOR DELETE USING (user_id = auth.uid());
CREATE POLICY "Users can update own cries"
  ON cries FOR UPDATE USING (user_id = auth.uid());

-- HUGS
CREATE POLICY "Hugs are viewable by everyone"
  ON hugs FOR SELECT USING (true);
CREATE POLICY "Users can insert own hugs"
  ON hugs FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own hugs"
  ON hugs FOR DELETE USING (user_id = auth.uid());

-- FRIENDSHIPS
CREATE POLICY "Users can view own friendships"
  ON friendships FOR SELECT USING (
    requester_id = auth.uid() OR addressee_id = auth.uid()
  );
CREATE POLICY "Users can send friend requests"
  ON friendships FOR INSERT WITH CHECK (requester_id = auth.uid());
CREATE POLICY "Addressee can update friendship"
  ON friendships FOR UPDATE USING (addressee_id = auth.uid());
CREATE POLICY "Either party can delete friendship"
  ON friendships FOR DELETE USING (
    requester_id = auth.uid() OR addressee_id = auth.uid()
  );

-- COMMENTS
CREATE POLICY "Comments visible to everyone"
  ON comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can comment"
  ON comments FOR INSERT WITH CHECK (user_id = auth.uid());

-- CUSTOM TRIGGERS
CREATE POLICY "Users see own triggers"
  ON custom_triggers FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users manage own triggers"
  ON custom_triggers FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete own triggers"
  ON custom_triggers FOR DELETE USING (user_id = auth.uid());

-- HIDDEN TRIGGERS
CREATE POLICY "Users see own hidden"
  ON hidden_triggers FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users manage own hidden"
  ON hidden_triggers FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete own hidden"
  ON hidden_triggers FOR DELETE USING (user_id = auth.uid());

-- USER SETTINGS
CREATE POLICY "Users see own settings"
  ON user_settings FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users update own settings"
  ON user_settings FOR UPDATE USING (user_id = auth.uid());

-- ============================================
-- STORAGE BUCKET
-- ============================================

INSERT INTO storage.buckets (id, name, public) VALUES ('cry-photos', 'cry-photos', true);

CREATE POLICY "Anyone can view cry photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'cry-photos');

CREATE POLICY "Authenticated users can upload photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'cry-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'cry-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

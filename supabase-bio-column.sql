-- ============================================
-- TEARDROP: Add bio column to profiles
-- Run this in Supabase SQL Editor
-- ============================================

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '';

-- Add resolved column to reports for admin dashboard
ALTER TABLE reports ADD COLUMN IF NOT EXISTS resolved BOOLEAN DEFAULT FALSE;

-- Add type column to reports for comment reporting
ALTER TABLE reports ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'user';
ALTER TABLE reports ADD COLUMN IF NOT EXISTS reported_comment_id UUID REFERENCES comments(id) ON DELETE CASCADE;

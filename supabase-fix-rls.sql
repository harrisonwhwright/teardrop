-- ============================================
-- TEARDROP: Fix RLS policies for reports, comments, admin
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- ============================================

-- 1. Fix: Allow users to delete their own comments
CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE USING (user_id = auth.uid());

-- 2. Fix: Allow admin to see ALL reports (not just their own)
-- Drop the restrictive policy first
DROP POLICY IF EXISTS "Users can view own reports" ON reports;

-- Allow users to see their own reports + admin sees all
CREATE POLICY "Users and admin can view reports" ON reports
  FOR SELECT USING (
    auth.uid() = reporter_id
    OR auth.jwt()->>'email' = 'harrisonwhwright@gmail.com'
  );

-- 3. Fix: Allow admin to update reports (resolve)
CREATE POLICY "Admin can update reports" ON reports
  FOR UPDATE USING (
    auth.jwt()->>'email' = 'harrisonwhwright@gmail.com'
  );

-- 4. Fix: Allow admin to delete reports (dismiss)
CREATE POLICY "Admin can delete reports" ON reports
  FOR DELETE USING (
    auth.jwt()->>'email' = 'harrisonwhwright@gmail.com'
  );

-- 5. Fix: Drop the unique constraint so users can report same person multiple times
-- (e.g. reporting different posts from the same user)
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_reporter_id_reported_user_id_key;

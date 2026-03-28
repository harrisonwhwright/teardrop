-- ============================================
-- TEARDROP: Fix RLS policies for reports, comments, admin
-- Run this ENTIRE script in Supabase SQL Editor
-- (Dashboard > SQL Editor > New Query > paste > Run)
-- ============================================

-- 1. Allow users to delete their own comments
-- (This policy was missing, causing comment deletion to silently fail)
DO $$ BEGIN
  CREATE POLICY "Users can delete own comments"
    ON comments FOR DELETE USING (user_id = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Create admin check function for reuse
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
    AND email = 'harrisonwhwright@gmail.com'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 3. Fix reports SELECT: admin sees all, users see own
DROP POLICY IF EXISTS "Users can view own reports" ON reports;
DROP POLICY IF EXISTS "Users and admin can view reports" ON reports;
CREATE POLICY "Users and admin can view reports" ON reports
  FOR SELECT USING (
    auth.uid() = reporter_id OR is_admin()
  );

-- 4. Fix reports UPDATE: admin can resolve reports
DROP POLICY IF EXISTS "Admin can update reports" ON reports;
CREATE POLICY "Admin can update reports" ON reports
  FOR UPDATE USING (is_admin());

-- 5. Fix reports DELETE: admin can dismiss reports
DROP POLICY IF EXISTS "Admin can delete reports" ON reports;
CREATE POLICY "Admin can delete reports" ON reports
  FOR DELETE USING (is_admin());

-- 6. Admin can also delete any cries (for content moderation)
DO $$ BEGIN
  CREATE POLICY "Admin can delete any cries"
    ON cries FOR DELETE USING (user_id = auth.uid() OR is_admin());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- If the above fails because a delete policy already exists, update it:
-- DROP POLICY IF EXISTS "Users can delete own cries" ON cries;
-- CREATE POLICY "Users and admin can delete cries"
--   ON cries FOR DELETE USING (user_id = auth.uid() OR is_admin());

-- 7. Drop unique constraint so same user can be reported multiple times
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_reporter_id_reported_user_id_key;

-- Verify: list all policies on reports table
-- SELECT * FROM pg_policies WHERE tablename = 'reports';

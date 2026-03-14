-- ============================================
-- TEARDROP: Delete Account Function
-- Run this in Supabase SQL Editor
-- ============================================

-- Function to delete user account and all associated data
-- Called from client via supabase.rpc('delete_user_account')
CREATE OR REPLACE FUNCTION delete_user_account()
RETURNS VOID AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Delete in order to respect foreign keys
  DELETE FROM public.notifications WHERE user_id = uid OR from_user_id = uid;
  DELETE FROM public.comments WHERE user_id = uid;
  DELETE FROM public.hugs WHERE user_id = uid;
  DELETE FROM public.cries WHERE user_id = uid;
  DELETE FROM public.friendships WHERE requester_id = uid OR addressee_id = uid;
  DELETE FROM public.custom_triggers WHERE user_id = uid;
  DELETE FROM public.hidden_triggers WHERE user_id = uid;
  DELETE FROM public.user_settings WHERE user_id = uid;
  DELETE FROM public.profiles WHERE id = uid;

  -- Delete the auth user (this cascades but we cleaned up manually first)
  DELETE FROM auth.users WHERE id = uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

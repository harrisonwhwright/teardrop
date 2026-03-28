import { getSupabase } from './supabase';
import { sanitizeText, sanitizeName, sanitizeComment, sanitizeLocation, validateIntensity } from './sanitize';

// ---- Retry wrapper for Supabase calls ----
async function withRetry(fn, maxRetries = 3, baseDelay = 500) {
  let lastError;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries - 1) {
        await new Promise(r => setTimeout(r, baseDelay * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

// ---- Helper: get current auth user ID ----
async function getAuthUserId() {
  const { data: { user } } = await getSupabase().auth.getUser();
  return user?.id ?? null;
}

// ---- USER / PROFILE ----

export async function getUser() {
  return withRetry(async () => {
    const userId = await getAuthUserId();
    if (!userId) return null;
    const { data } = await getSupabase()
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (!data) return null;
    return {
      id: data.id,
      name: data.name,
      emoji: data.emoji,
      friendCode: data.friend_code,
      createdAt: data.created_at,
      bio: data.bio || '',
    };
  });
}

export async function saveUser(updates) {
  const userId = await getAuthUserId();
  if (!userId) return;
  const payload = { name: sanitizeName(updates.name), emoji: updates.emoji };
  if (updates.bio !== undefined) payload.bio = sanitizeText(updates.bio, 300);
  await getSupabase()
    .from('profiles')
    .update(payload)
    .eq('id', userId);
}

export async function clearUser() {
  await getSupabase().auth.signOut();
}

// ---- CRIES ----

function mapCryFromDb(row) {
  return {
    id: row.id,
    userName: row.profiles?.name ?? 'Unknown',
    userEmoji: row.profiles?.emoji ?? '😢',
    userFriendCode: row.profiles?.friend_code ?? '',
    userId: row.user_id,
    intensity: row.intensity,
    trigger: row.trigger,
    triggerLabel: row.trigger_label,
    triggerNote: row.trigger_note,
    duration: row.duration,
    moodAfter: row.mood_after,
    location: row.location,
    visibility: row.visibility,
    photo: row.photo_url,
    hugs: row.hug_count || 0,
    commentCount: row.comments?.[0]?.count ?? 0,
    createdAt: row.created_at,
  };
}

export async function getCries(limit = 20, offset = 0) {
  return withRetry(async () => {
    const userId = await getAuthUserId();
    if (!userId) return [];
    const { data, error } = await getSupabase()
      .from('cries')
      .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code), comments(count)')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    return (data || []).map(mapCryFromDb);
  });
}

export async function getMyCries() {
  return withRetry(async () => {
    const userId = await getAuthUserId();
    if (!userId) return [];
    const { data, error } = await getSupabase()
      .from('cries')
      .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code), comments(count)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data || []).map(mapCryFromDb);
  });
}

export async function addCry(cry) {
  const userId = await getAuthUserId();
  if (!userId) return null;
  const supabase = getSupabase();

  let photoUrl = null;
  if (cry.photoFile) {
    const ext = cry.photoFile.name?.split('.').pop() || 'jpg';
    const filename = `${userId}/${Date.now()}.${ext}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('cry-photos')
      .upload(filename, cry.photoFile, { contentType: cry.photoFile.type });
    if (uploadError) {
      console.error('Photo upload failed:', uploadError);
      // Continue creating the cry without a photo — user is notified below
    } else if (uploadData) {
      const { data: urlData } = supabase.storage
        .from('cry-photos')
        .getPublicUrl(uploadData.path);
      photoUrl = urlData.publicUrl;
    }
  }

  const payload = {
    user_id: userId,
    intensity: validateIntensity(cry.intensity),
    trigger: cry.trigger || null,
    trigger_label: cry.triggerLabel ? sanitizeText(cry.triggerLabel, 100) : null,
    trigger_note: cry.triggerNote ? sanitizeText(cry.triggerNote, 1000) : null,
    duration: cry.duration || 'minutes',
    mood_after: cry.moodAfter || 'neutral',
    location: cry.location ? sanitizeLocation(cry.location) : null,
    visibility: ['public', 'friends', 'private'].includes(cry.visibility) ? cry.visibility : 'friends',
    photo_url: photoUrl,
    created_at: cry.createdAt || new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('cries')
    .insert(payload)
    .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code), comments(count)')
    .single();

  if (error) {
    console.error('[addCry] error:', error);
    return null;
  }
  const result = data ? mapCryFromDb(data) : null;
  if (result && cry.photoFile && !photoUrl) {
    result._photoFailed = true;
  }
  return result;
}

export async function getCry(id) {
  const { data, error } = await getSupabase()
    .from('cries')
    .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code), comments(count)')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  return mapCryFromDb(data);
}

export async function updateCry(id, updates) {
  const userId = await getAuthUserId();
  if (!userId) return null;
  const payload = {};
  if (updates.intensity !== undefined) payload.intensity = validateIntensity(updates.intensity);
  if (updates.trigger !== undefined) payload.trigger = updates.trigger;
  if (updates.triggerLabel !== undefined) payload.trigger_label = updates.triggerLabel ? sanitizeText(updates.triggerLabel, 100) : null;
  if (updates.triggerNote !== undefined) payload.trigger_note = updates.triggerNote ? sanitizeText(updates.triggerNote, 1000) : null;
  if (updates.duration !== undefined) payload.duration = updates.duration;
  if (updates.moodAfter !== undefined) payload.mood_after = updates.moodAfter;
  if (updates.location !== undefined) payload.location = updates.location ? sanitizeLocation(updates.location) : null;
  if (updates.visibility !== undefined) payload.visibility = ['public', 'friends', 'private'].includes(updates.visibility) ? updates.visibility : 'friends';

  const { data, error } = await getSupabase()
    .from('cries')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code), comments(count)')
    .single();
  if (error) { console.error('[updateCry] error:', error); return null; }
  return data ? mapCryFromDb(data) : null;
}

export async function deleteCry(id) {
  const userId = await getAuthUserId();
  if (!userId) return false;
  const { error } = await getSupabase().from('cries').delete().eq('id', id).eq('user_id', userId);
  return !error;
}

// ---- REPORTS / BLOCKS ----

export async function reportUser(reportedUserId, reason) {
  const userId = await getAuthUserId();
  if (!userId) return { error: 'Not logged in' };
  if (!reportedUserId) return { error: 'No user to report' };
  const { error } = await getSupabase().from('reports').insert({
    reporter_id: userId,
    reported_user_id: reportedUserId,
    reason: sanitizeText(reason, 500),
  });
  if (error) {
    console.error('[reportUser] error:', error);
    return { error: error.message };
  }
  return { error: null };
}

export async function blockUser(blockedUserId) {
  const userId = await getAuthUserId();
  if (!userId) return { error: 'Not logged in' };
  const { error } = await getSupabase().from('blocks').insert({
    blocker_id: userId,
    blocked_id: blockedUserId,
  });
  if (error) return { error: error.message };
  // Also remove friendship if it exists (both directions)
  await getSupabase().from('friendships').delete()
    .eq('requester_id', userId).eq('addressee_id', blockedUserId);
  await getSupabase().from('friendships').delete()
    .eq('requester_id', blockedUserId).eq('addressee_id', userId);
  return { error: null };
}

export async function getBlockedUsers() {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const { data } = await getSupabase()
    .from('blocks')
    .select('blocked_id, profiles!blocks_blocked_id_fkey(name, emoji, friend_code)')
    .eq('blocker_id', userId);
  return (data || []).map(b => ({
    id: b.blocked_id,
    name: b.profiles?.name ?? 'Unknown',
    emoji: b.profiles?.emoji ?? '😢',
    friendCode: b.profiles?.friend_code ?? '',
  }));
}

export async function unblockUser(blockedUserId) {
  const userId = await getAuthUserId();
  if (!userId) return;
  await getSupabase().from('blocks').delete()
    .eq('blocker_id', userId)
    .eq('blocked_id', blockedUserId);
}

// ---- USER PROFILES (view others) ----

export async function getProfileByFriendCode(friendCode) {
  const { data } = await getSupabase()
    .from('profiles')
    .select('id, name, emoji, friend_code, created_at')
    .eq('friend_code', friendCode)
    .single();
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    emoji: data.emoji,
    friendCode: data.friend_code,
    createdAt: data.created_at,
    bio: data.bio || '',
  };
}

export async function getUserCries(userId) {
  const { data, error } = await getSupabase()
    .from('cries')
    .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code), comments(count)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return [];
  return (data || []).map(mapCryFromDb);
}

// ---- HUGS ----

export async function getHugs() {
  return withRetry(async () => {
    const userId = await getAuthUserId();
    if (!userId) return {};
    const { data } = await getSupabase()
      .from('hugs')
      .select('cry_id')
      .eq('user_id', userId);
    const map = {};
    (data || []).forEach(h => { map[h.cry_id] = true; });
    return map;
  });
}

export async function toggleHug(cryId) {
  const userId = await getAuthUserId();
  if (!userId) return {};
  const supabase = getSupabase();

  try {
    const { data: existing } = await supabase
      .from('hugs')
      .select('cry_id')
      .eq('user_id', userId)
      .eq('cry_id', cryId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('hugs').delete()
        .eq('user_id', userId)
        .eq('cry_id', cryId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('hugs').insert({ user_id: userId, cry_id: cryId });
      if (error) throw error;
    }
  } catch (err) {
    console.error('toggleHug failed:', err);
  }

  return getHugs();
}

// ---- FRIENDS ----

export async function getFriends() {
  return withRetry(async () => {
    const userId = await getAuthUserId();
    if (!userId) return [];
    const { data } = await getSupabase()
      .from('friendships')
      .select('*, requester:profiles!friendships_requester_id_fkey(*), addressee:profiles!friendships_addressee_id_fkey(*)')
      .eq('status', 'accepted')
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
    return (data || []).map(f => {
      const friend = f.requester_id === userId ? f.addressee : f.requester;
      return {
        friendCode: friend.friend_code,
        name: friend.name,
        emoji: friend.emoji,
        addedAt: f.created_at,
        status: 'accepted',
      };
    });
  });
}

export async function getFriendActivity() {
  const userId = await getAuthUserId();
  if (!userId) return {};
  const friends = await getFriends();
  if (friends.length === 0) return {};

  // Get friend user IDs by looking up their profiles
  const friendCodes = friends.map(f => f.friendCode);
  const { data: friendProfiles } = await getSupabase()
    .from('profiles')
    .select('id, friend_code')
    .in('friend_code', friendCodes);

  if (!friendProfiles || friendProfiles.length === 0) return {};

  const friendIds = friendProfiles.map(p => p.id);
  const idToCode = {};
  friendProfiles.forEach(p => { idToCode[p.id] = p.friend_code; });

  // Fetch only cries from friends, limited and ordered
  const { data } = await getSupabase()
    .from('cries')
    .select('user_id, created_at')
    .in('user_id', friendIds)
    .in('visibility', ['public', 'friends'])
    .order('created_at', { ascending: false })
    .limit(friendIds.length * 3);

  const activity = {};
  (data || []).forEach(cry => {
    const code = idToCode[cry.user_id];
    if (code && !activity[code]) {
      activity[code] = cry.created_at;
    }
  });
  return activity;
}

export async function removeFriend(friendCode) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const supabase = getSupabase();

  const { data: friendProfile } = await supabase
    .from('profiles')
    .select('id')
    .eq('friend_code', friendCode)
    .single();

  if (friendProfile) {
    const fid = friendProfile.id;
    // Delete both directions of the friendship
    await supabase.from('friendships').delete()
      .eq('requester_id', userId).eq('addressee_id', fid);
    await supabase.from('friendships').delete()
      .eq('requester_id', fid).eq('addressee_id', userId);
  }

  return getFriends();
}

export async function isFriend(friendCode) {
  const friends = await getFriends();
  return friends.some(f => f.friendCode === friendCode);
}

// ---- FRIEND REQUESTS ----

export async function getFriendRequests() {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const { data } = await getSupabase()
    .from('friendships')
    .select('*, requester:profiles!friendships_requester_id_fkey(*), addressee:profiles!friendships_addressee_id_fkey(*)')
    .eq('status', 'pending')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  return (data || []).map(f => {
    const isIncoming = f.addressee_id === userId;
    const other = isIncoming ? f.requester : f.addressee;
    return {
      id: f.id,
      friendCode: other.friend_code,
      name: other.name,
      emoji: other.emoji,
      direction: isIncoming ? 'incoming' : 'outgoing',
      status: 'pending',
      sentAt: f.created_at,
    };
  });
}

export async function sendFriendRequest(friendCode) {
  const userId = await getAuthUserId();
  if (!userId) return { requests: [], error: 'Not logged in' };
  const supabase = getSupabase();

  // Look up addressee by friend code
  const { data: addressee } = await supabase
    .from('profiles')
    .select('id')
    .eq('friend_code', friendCode)
    .single();

  if (!addressee) return { requests: await getFriendRequests(), error: 'No user found with that code' };
  if (addressee.id === userId) return { requests: await getFriendRequests(), error: "That's your own code!" };

  // Check if friendship already exists
  const { data: existing } = await supabase
    .from('friendships')
    .select('id, status')
    .or(`and(requester_id.eq.${userId},addressee_id.eq.${addressee.id}),and(requester_id.eq.${addressee.id},addressee_id.eq.${userId})`)
    .maybeSingle();

  if (existing) {
    if (existing.status === 'accepted') return { requests: await getFriendRequests(), error: 'Already friends!' };
    return { requests: await getFriendRequests(), error: 'Request already exists!' };
  }

  const { error } = await supabase.from('friendships').insert({
    requester_id: userId,
    addressee_id: addressee.id,
    status: 'pending',
  });

  if (error) return { requests: await getFriendRequests(), error: error.message };
  return { requests: await getFriendRequests(), error: null };
}

export async function acceptFriendRequest(friendCode) {
  const userId = await getAuthUserId();
  if (!userId) return { friends: [], requests: [] };
  const supabase = getSupabase();

  const { data: requester } = await supabase
    .from('profiles')
    .select('id')
    .eq('friend_code', friendCode)
    .single();

  if (requester) {
    await supabase.from('friendships')
      .update({ status: 'accepted' })
      .eq('requester_id', requester.id)
      .eq('addressee_id', userId);
  }

  return { friends: await getFriends(), requests: await getFriendRequests() };
}

export async function declineFriendRequest(friendCode) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const supabase = getSupabase();

  const { data: requester } = await supabase
    .from('profiles')
    .select('id')
    .eq('friend_code', friendCode)
    .single();

  if (requester) {
    await supabase.from('friendships').delete()
      .eq('requester_id', requester.id)
      .eq('addressee_id', userId);
  }

  return getFriendRequests();
}

export async function cancelFriendRequest(friendCode) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const supabase = getSupabase();

  const { data: addressee } = await supabase
    .from('profiles')
    .select('id')
    .eq('friend_code', friendCode)
    .single();

  if (addressee) {
    await supabase.from('friendships').delete()
      .eq('requester_id', userId)
      .eq('addressee_id', addressee.id);
  }

  return getFriendRequests();
}

// ---- COMMENTS ----

export async function getComments(cryId, limit = 50, offset = 0) {
  return withRetry(async () => {
    const { data } = await getSupabase()
      .from('comments')
      .select('*, profiles(name, emoji), comment_likes(count)')
      .eq('cry_id', cryId)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1);
    return (data || []).map(c => ({
      id: c.id,
      userId: c.user_id,
      userName: c.profiles?.name ?? 'Unknown',
      userEmoji: c.profiles?.emoji ?? '😢',
      text: c.text,
      createdAt: c.created_at,
      likes: c.comment_likes?.[0]?.count ?? 0,
    }));
  });
}

export async function deleteComment(commentId) {
  const userId = await getAuthUserId();
  if (!userId) return false;
  const { error } = await getSupabase().from('comments').delete().eq('id', commentId).eq('user_id', userId);
  if (error) console.error('[deleteComment] error:', error);
  return !error;
}

export async function reportComment(commentId, reason) {
  const userId = await getAuthUserId();
  if (!userId) return { error: 'Not logged in' };
  // Look up the comment's author so the report links to a user (reported_user_id is NOT NULL)
  const { data: comment } = await getSupabase()
    .from('comments')
    .select('user_id')
    .eq('id', commentId)
    .single();
  if (!comment?.user_id) return { error: 'Comment not found' };
  const { error } = await getSupabase().from('reports').insert({
    reporter_id: userId,
    reported_user_id: comment.user_id,
    reason: reason || 'Inappropriate comment',
  });
  if (error) {
    console.error('[reportComment] error:', error);
    return { error: error.message };
  }
  return { success: true };
}

export async function addComment(cryId, comment) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const cleanText = sanitizeComment(comment.text);
  if (!cleanText) return getComments(cryId);
  await getSupabase().from('comments').insert({
    cry_id: cryId,
    user_id: userId,
    text: cleanText,
  });
  return getComments(cryId);
}

export async function toggleCommentLike(commentId) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const supabase = getSupabase();

  try {
    const { data: existing } = await supabase
      .from('comment_likes')
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await supabase.from('comment_likes').delete().eq('id', existing.id);
    } else {
      await supabase.from('comment_likes').insert({ comment_id: commentId, user_id: userId });
    }
  } catch (err) {
    console.error('toggleCommentLike failed:', err);
  }

  return getCommentLikes(commentId);
}

export async function getCommentLikes(commentId) {
  const { data } = await getSupabase()
    .from('comment_likes')
    .select('user_id')
    .eq('comment_id', commentId);
  return (data || []).map(l => l.user_id);
}

// ---- CUSTOM TRIGGERS ----

export async function getCustomTriggers() {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const { data } = await getSupabase()
    .from('custom_triggers')
    .select('*')
    .eq('user_id', userId);
  return (data || []).map(t => ({
    id: t.trigger_key,
    label: t.label,
    emoji: t.emoji,
    custom: true,
  }));
}

export async function addCustomTrigger(label) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const triggerKey = label.toLowerCase().replace(/[^a-z0-9]/g, '_');
  await getSupabase().from('custom_triggers').upsert({
    user_id: userId,
    label,
    emoji: '🏷️',
    trigger_key: triggerKey,
  }, { onConflict: 'user_id,trigger_key' });
  return getCustomTriggers();
}

export async function removeCustomTrigger(id) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  await getSupabase().from('custom_triggers').delete()
    .eq('user_id', userId)
    .eq('trigger_key', id);
  return getCustomTriggers();
}

// ---- HIDDEN TRIGGERS ----

export async function getHiddenTriggers() {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const { data } = await getSupabase()
    .from('hidden_triggers')
    .select('trigger_id')
    .eq('user_id', userId);
  return (data || []).map(h => h.trigger_id);
}

export async function hideTrigger(id) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  await getSupabase().from('hidden_triggers')
    .upsert({ user_id: userId, trigger_id: id });
  return getHiddenTriggers();
}

export async function unhideTrigger(id) {
  const userId = await getAuthUserId();
  if (!userId) return [];
  await getSupabase().from('hidden_triggers').delete()
    .eq('user_id', userId)
    .eq('trigger_id', id);
  return getHiddenTriggers();
}

// ---- SETTINGS ----

export async function getSettings() {
  const userId = await getAuthUserId();
  if (!userId) return { darkMode: false };
  const { data } = await getSupabase()
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .single();
  return { darkMode: data?.dark_mode ?? false };
}

export async function saveSettings(settings) {
  const userId = await getAuthUserId();
  if (!userId) return;
  await getSupabase()
    .from('user_settings')
    .update({ dark_mode: settings.darkMode })
    .eq('user_id', userId);
}

// ---- NOTIFICATIONS ----

export async function getNotifications() {
  const userId = await getAuthUserId();
  if (!userId) return [];
  const { data } = await getSupabase()
    .from('notifications')
    .select('*, from_user:profiles!notifications_from_user_id_fkey(name, emoji)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  return (data || []).map(n => ({
    id: n.id,
    type: n.type,
    message: n.message,
    read: n.read,
    cryId: n.cry_id,
    fromUser: n.from_user ? { name: n.from_user.name, emoji: n.from_user.emoji } : null,
    createdAt: n.created_at,
  }));
}

export async function getUnreadNotificationCount() {
  const userId = await getAuthUserId();
  if (!userId) return 0;
  const { count } = await getSupabase()
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('read', false);
  return count || 0;
}

export async function markNotificationsRead() {
  const userId = await getAuthUserId();
  if (!userId) return;
  await getSupabase()
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
}

export async function deleteNotification(id) {
  await getSupabase().from('notifications').delete().eq('id', id);
}

// ---- CLEAR ALL / SIGN OUT ----

export async function clearAllData() {
  await getSupabase().auth.signOut();
}

export async function deleteAccount() {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('delete_user_account');
  if (error) {
    console.error('[deleteAccount] error:', error);
    throw error;
  }
  await supabase.auth.signOut();
}

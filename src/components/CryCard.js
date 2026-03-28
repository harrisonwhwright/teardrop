'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { TRIGGERS, DURATIONS, MOODS_AFTER, INTENSITY_LABELS, VISIBILITY_OPTIONS } from '@/lib/stats';
import { getComments, addComment, deleteComment, reportComment, reportUser, toggleCommentLike, getCommentLikes, getFriends } from '@/lib/storage';
import { timeAgo } from '@/lib/timeAgo';
import ConfirmDialog from './ConfirmDialog';
import { toast } from 'sonner';

const APP_URL = typeof window !== 'undefined' ? window.location.origin : 'https://teardrop.community';

function renderCommentText(text, router) {
  const regex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    const name = match[1];
    const code = match[2];
    parts.push(
      <span
        key={match.index}
        className="text-indigo-600 dark:text-indigo-400 font-medium cursor-pointer hover:underline"
        onClick={(e) => { e.stopPropagation(); router.push(`/user/${code}`); }}
      >
        @{name}
      </span>
    );
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

function IntensityDrops({ level }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} className={`text-sm ${i <= level ? 'opacity-100' : 'opacity-20'}`}>
          💧
        </span>
      ))}
    </span>
  );
}

export default function CryCard({ cry, hugged, onHug, isOwn, isFriend, onDelete, currentUserId }) {
  const router = useRouter();
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [localCommentCount, setLocalCommentCount] = useState(cry.commentCount || 0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [hugAnimating, setHugAnimating] = useState(false);
  const [hugPending, setHugPending] = useState(false);
  const [commentLikes, setCommentLikes] = useState({});
  const [showMentions, setShowMentions] = useState(false);
  const [mentionResults, setMentionResults] = useState([]);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [friendsCache, setFriendsCache] = useState(null);
  const commentInputRef = useRef(null);
  const mentionDropdownRef = useRef(null);

  const loadFriendsIfNeeded = useCallback(async () => {
    if (friendsCache) return friendsCache;
    const friends = await getFriends();
    setFriendsCache(friends);
    return friends;
  }, [friendsCache]);

  const handleCommentChange = async (e) => {
    const value = e.target.value;
    const cursorPos = e.target.selectionStart;
    setCommentText(value);

    const beforeCursor = value.substring(0, cursorPos);
    const atMatch = beforeCursor.match(/@([a-zA-Z0-9 ]*)$/);
    if (atMatch) {
      const query = atMatch[1].toLowerCase();
      const friends = await loadFriendsIfNeeded();
      const filtered = friends.filter(f =>
        f.name.toLowerCase().includes(query)
      ).slice(0, 5);
      setMentionResults(filtered);
      setMentionIndex(0);
      setShowMentions(filtered.length > 0);
    } else {
      setShowMentions(false);
    }
  };

  const insertMention = (friend) => {
    const input = commentInputRef.current;
    if (!input) return;
    const cursorPos = input.selectionStart;
    const beforeCursor = commentText.substring(0, cursorPos);
    const afterCursor = commentText.substring(cursorPos);
    const atIndex = beforeCursor.lastIndexOf('@');
    const newText = beforeCursor.substring(0, atIndex) + `@[${friend.name}](${friend.friendCode}) ` + afterCursor;
    setCommentText(newText);
    setShowMentions(false);
    setTimeout(() => {
      const newPos = atIndex + `@[${friend.name}](${friend.friendCode}) `.length;
      input.focus();
      input.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const handleMentionKeyDown = (e) => {
    if (!showMentions) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMentionIndex(i => Math.min(i + 1, mentionResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMentionIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && mentionResults.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      insertMention(mentionResults[mentionIndex]);
    } else if (e.key === 'Escape') {
      setShowMentions(false);
    }
  };

  const triggerMatch = TRIGGERS.find(t => t.id === cry.trigger);
  const trigger = triggerMatch || (cry.triggerLabel ? { id: cry.trigger, label: cry.triggerLabel, emoji: '🏷️' } : (cry.trigger ? { id: cry.trigger, label: cry.trigger.replace(/^custom_/, '').replace(/_/g, ' '), emoji: '🏷️' } : null));
  const duration = DURATIONS.find(d => d.id === cry.duration);
  const moodAfter = MOODS_AFTER.find(m => m.id === cry.moodAfter);
  const visibilityInfo = VISIBILITY_OPTIONS.find(v => v.id === cry.visibility);
  const hugCount = cry.hugs || 0;

  const [commentPage, setCommentPage] = useState(0);
  const [hasMoreComments, setHasMoreComments] = useState(false);
  const COMMENT_LIMIT = 50;

  const toggleComments = async () => {
    if (!showComments) {
      setLoadingComments(true);
      setFriendsCache(null);
      setCommentPage(0);
      const fetched = await getComments(cry.id, COMMENT_LIMIT, 0);
      setComments(fetched);
      setLocalCommentCount(fetched.length);
      setHasMoreComments(fetched.length === COMMENT_LIMIT);
      // Load like state for each comment
      const likesMap = {};
      await Promise.all(fetched.map(async (c) => {
        const likes = await getCommentLikes(c.id);
        likesMap[c.id] = Array.isArray(likes) ? likes : [];
      }));
      setCommentLikes(likesMap);
      setLoadingComments(false);
    }
    setShowComments(!showComments);
  };

  const loadMoreComments = async () => {
    const nextPage = commentPage + 1;
    const more = await getComments(cry.id, COMMENT_LIMIT, nextPage * COMMENT_LIMIT);
    setComments(prev => [...prev, ...more]);
    setCommentPage(nextPage);
    setHasMoreComments(more.length === COMMENT_LIMIT);
  };

  const handleDeleteComment = async (commentId) => {
    const success = await deleteComment(commentId);
    if (!success) {
      toast.error('Failed to delete comment');
      return;
    }
    const updated = comments.filter(c => c.id !== commentId);
    setComments(updated);
    setLocalCommentCount(updated.length);
    toast.success('Comment deleted');
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!commentText.trim()) return;
    const updated = await addComment(cry.id, { text: commentText.trim() });
    setComments(updated);
    setLocalCommentCount(updated.length);
    setCommentText('');
    toast.success('Comment added');
  };

  const handleDelete = () => {
    setShowDeleteConfirm(false);
    onDelete?.(cry.id);
    toast.success('Cry deleted');
  };

  const handleHug = async (e) => {
    e.stopPropagation();
    if (hugPending) return;
    setHugPending(true);
    setHugAnimating(true);
    setTimeout(() => setHugAnimating(false), 600);
    if (!hugged) toast('🤗 Hug sent!', { duration: 1500 });
    try {
      await onHug?.(cry.id);
    } finally {
      setHugPending(false);
    }
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    const triggerText = trigger ? `${trigger.emoji} ${trigger.label}` : '';
    const lines = [
      `💧 ${cry.userName} cried on Teardrop`,
      `Intensity: ${'💧'.repeat(cry.intensity)} ${INTENSITY_LABELS[cry.intensity]}`,
      triggerText ? `Trigger: ${triggerText}` : '',
      cry.triggerNote ? `"${cry.triggerNote.slice(0, 80)}${cry.triggerNote.length > 80 ? '...' : ''}"` : '',
      '',
      `${APP_URL}/cry/${cry.id}`,
    ].filter(Boolean).join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      toast.success('Copied to clipboard!');
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleUserClick = (e) => {
    e.stopPropagation();
    if (!isOwn && cry.userFriendCode) {
      router.push(`/user/${cry.userFriendCode}`);
    }
  };

  return (
    <>
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden cursor-pointer"
        onClick={toggleComments}
      >
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span
                onClick={handleUserClick}
                className={`w-9 h-9 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center text-lg ${!isOwn ? 'cursor-pointer hover:ring-2 hover:ring-indigo-300 transition-all' : ''}`}
              >
                {cry.userEmoji || '😢'}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <p
                    onClick={handleUserClick}
                    className={`font-semibold text-sm text-slate-800 dark:text-slate-200 ${!isOwn ? 'cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors' : ''}`}
                  >
                    {cry.userName}
                  </p>
                  {visibilityInfo && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                        cry.visibility === 'public'
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                          : cry.visibility === 'friends'
                          ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                      title={visibilityInfo.desc}
                    >
                      {visibilityInfo.emoji} {visibilityInfo.label}
                    </span>
                  )}
                  {cry.visibility === 'public' && isFriend && !isOwn && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300">
                      👥 Friend
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">{timeAgo(cry.createdAt)}</p>
              </div>
            </div>
            <div className="text-right">
              <IntensityDrops level={cry.intensity} />
              <p className="text-xs text-slate-500 mt-0.5">{INTENSITY_LABELS[cry.intensity]}</p>
            </div>
          </div>

          {/* Note */}
          {cry.triggerNote && (
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
              {renderCommentText(cry.triggerNote, router)}
            </p>
          )}

          {/* Location */}
          {cry.location && (
            <p className="text-xs text-slate-500 mb-3">📍 {cry.location}</p>
          )}
        </div>

        {/* Photo */}
        {cry.photo && (
          <div className="relative w-full max-h-96 bg-slate-50 dark:bg-slate-900">
            <Image
              src={cry.photo}
              alt="Cry photo"
              width={600}
              height={400}
              className="w-full object-contain max-h-96"
              loading="lazy"
              sizes="(max-width: 512px) 100vw, 512px"
            />
          </div>
        )}

        <div className="px-4 pb-4">
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mt-3 mb-2">
            {trigger && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-medium">
                {trigger.emoji} {trigger.label}
              </span>
            )}
            {duration && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full text-xs">
                {duration.emoji} {duration.label}
              </span>
            )}
            {moodAfter && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-full text-xs">
                {moodAfter.emoji} Felt {moodAfter.label.toLowerCase()}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-50 dark:border-slate-700" onClick={e => e.stopPropagation()}>
            {isOwn ? (
              hugCount > 0 && (
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500">
                  ❤️ {hugCount}
                </span>
              )
            ) : (
              <button
                onClick={handleHug}
                disabled={hugPending}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${
                  hugged
                    ? 'bg-pink-100 dark:bg-pink-900/50 text-pink-600 dark:text-pink-400'
                    : 'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-pink-50 hover:text-pink-500'
                } ${hugPending ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <span className={hugAnimating ? 'animate-bounce' : ''}>{hugged ? '❤️' : '♡'}</span>
                <span>{hugCount}</span>
                {hugAnimating && (
                  <span className="absolute -top-2 -right-1 text-lg animate-ping">💗</span>
                )}
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); toggleComments(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-blue-50 hover:text-blue-500 transition-all"
            >
              💬{localCommentCount > 0 && <span>{localCommentCount}</span>}
            </button>
            {isOwn ? (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); router.push(`/cry/${cry.id}/edit`); }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-sm text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 hover:text-indigo-500 transition-all"
                >
                  ✏️
                </button>
                <button
                  onClick={handleShare}
                  className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-full text-sm text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 hover:text-indigo-500 transition-all"
                >
                  🔗 Share
                </button>
                <button
                  onClick={e => { e.stopPropagation(); setShowDeleteConfirm(true); }}
                  className="flex items-center px-2 py-1.5 rounded-full text-sm text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all"
                >
                  🗑️
                </button>
              </>
            ) : (
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  const result = await reportUser(cry.userId, 'Reported post');
                  if (result.error) { toast.error(result.error); } else { toast.success('Post reported'); }
                }}
                className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-full text-sm text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all"
                title="Report post"
              >
                🚩
              </button>
            )}
          </div>

          {/* Comments */}
          {showComments && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700" onClick={e => e.stopPropagation()}>
              {loadingComments ? (
                <div className="space-y-2 mb-3">
                  {[1, 2].map(i => (
                    <div key={i} className="flex items-start gap-2 animate-pulse">
                      <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700" />
                      <div className="flex-1 space-y-1">
                        <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
                        <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : comments.length > 0 && (
                <div className="space-y-2 mb-3">
                  {comments.map(c => (
                    <div key={c.id} className="flex items-start gap-2 group">
                      <span className="text-sm">{c.userEmoji}</span>
                      <div className="flex-1">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{c.userName}</span>
                        <span className="text-xs text-slate-400 ml-1.5">{timeAgo(c.createdAt)}</span>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{renderCommentText(c.text, router)}</p>
                      </div>
                      <button
                        onClick={async () => {
                          const likes = await toggleCommentLike(c.id);
                          const likeArr = Array.isArray(likes) ? likes : [];
                          setCommentLikes(prev => ({ ...prev, [c.id]: likeArr }));
                          setComments(prev => prev.map(comment =>
                            comment.id === c.id ? { ...comment, likes: likeArr.length } : comment
                          ));
                        }}
                        className={`text-xs px-1 transition-all ${
                          (commentLikes[c.id] || []).includes(currentUserId)
                            ? 'text-pink-500'
                            : 'opacity-0 group-hover:opacity-100 text-slate-400 hover:text-pink-500'
                        }`}
                        title="Like comment"
                      >
                        {(commentLikes[c.id] || []).includes(currentUserId) ? '❤️' : '♡'}
                        {(c.likes || 0) > 0 && ` ${c.likes}`}
                      </button>
                      {c.userId === currentUserId && (
                        <button
                          onClick={() => handleDeleteComment(c.id)}
                          className="opacity-0 group-hover:opacity-100 text-xs text-slate-400 hover:text-red-500 transition-all px-1"
                          title="Delete comment"
                        >
                          🗑️
                        </button>
                      )}
                      {c.userId !== currentUserId && (
                        <button
                          onClick={async () => { const res = await reportComment(c.id, 'inappropriate'); if (res?.error) { toast.error(res.error); } else { toast.success('Comment reported'); } }}
                          className="opacity-0 group-hover:opacity-100 text-xs text-slate-400 hover:text-amber-500 transition-all px-1"
                          title="Report comment"
                        >
                          🚩
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {hasMoreComments && (
                <button
                  onClick={loadMoreComments}
                  className="w-full py-2 text-xs text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors mb-2"
                >
                  Load more comments
                </button>
              )}
              <form onSubmit={handleAddComment} className="flex gap-2">
                <div className="flex-1 relative">
                  {showMentions && mentionResults.length > 0 && (
                    <div
                      ref={mentionDropdownRef}
                      className="absolute bottom-full left-0 right-0 mb-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg overflow-hidden z-10"
                    >
                      {mentionResults.map((friend, i) => (
                        <button
                          key={friend.friendCode}
                          type="button"
                          onClick={() => insertMention(friend)}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                            i === mentionIndex
                              ? 'bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="text-base">{friend.emoji}</span>
                          <span className="font-medium">{friend.name}</span>
                          <span className="text-xs text-slate-400 ml-auto">{friend.friendCode}</span>
                        </button>
                      ))}
                      <div className="px-3 py-1 text-[10px] text-slate-400 bg-slate-50 dark:bg-slate-700/50">
                        Type @ to mention a friend
                      </div>
                    </div>
                  )}
                  <input
                    ref={commentInputRef}
                    type="text"
                    value={commentText}
                    onChange={handleCommentChange}
                    onKeyDown={handleMentionKeyDown}
                    onBlur={() => setTimeout(() => setShowMentions(false), 200)}
                    placeholder="Send some support... (@ to mention)"
                    maxLength={500}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200 placeholder:text-slate-400"
                  />
                  {commentText.length > 0 && (
                    <span className={`absolute right-2 top-1/2 -translate-y-1/2 text-[10px] ${commentText.length > 450 ? 'text-amber-500' : 'text-slate-400'}`}>
                      {commentText.length}/500
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete this cry?"
        message="This will permanently remove this cry from your log. This action cannot be undone."
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
}

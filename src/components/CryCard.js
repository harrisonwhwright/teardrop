'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TRIGGERS, DURATIONS, MOODS_AFTER, INTENSITY_LABELS, VISIBILITY_OPTIONS } from '@/lib/stats';
import { getComments, addComment, deleteComment, reportComment, toggleCommentLike } from '@/lib/storage';
import ConfirmDialog from './ConfirmDialog';
import { toast } from 'sonner';

const APP_URL = typeof window !== 'undefined' ? window.location.origin : 'https://teardrop.community';

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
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

  const triggerMatch = TRIGGERS.find(t => t.id === cry.trigger);
  const trigger = triggerMatch || (cry.triggerLabel ? { id: cry.trigger, label: cry.triggerLabel, emoji: '🏷️' } : (cry.trigger ? { id: cry.trigger, label: cry.trigger.replace(/^custom_/, '').replace(/_/g, ' '), emoji: '🏷️' } : null));
  const duration = DURATIONS.find(d => d.id === cry.duration);
  const moodAfter = MOODS_AFTER.find(m => m.id === cry.moodAfter);
  const visibilityInfo = VISIBILITY_OPTIONS.find(v => v.id === cry.visibility);
  const hugCount = cry.hugs || 0;

  const toggleComments = async () => {
    if (!showComments) {
      setLoadingComments(true);
      const fetched = await getComments(cry.id);
      setComments(fetched);
      setLocalCommentCount(fetched.length);
      setLoadingComments(false);
    }
    setShowComments(!showComments);
  };

  const handleDeleteComment = async (commentId) => {
    await deleteComment(commentId);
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
                <p className="text-xs text-slate-400">{timeAgo(cry.createdAt)}</p>
              </div>
            </div>
            <div className="text-right">
              <IntensityDrops level={cry.intensity} />
              <p className="text-xs text-slate-400 mt-0.5">{INTENSITY_LABELS[cry.intensity]}</p>
            </div>
          </div>

          {/* Note */}
          {cry.triggerNote && (
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
              {cry.triggerNote}
            </p>
          )}

          {/* Location */}
          {cry.location && (
            <p className="text-xs text-slate-400 mb-3">📍 {cry.location}</p>
          )}
        </div>

        {/* Photo */}
        {cry.photo && (
          <img src={cry.photo} alt="Cry photo" className="w-full object-contain max-h-96 bg-slate-50 dark:bg-slate-900" />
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
            {isOwn && (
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
                        <p className="text-sm text-slate-600 dark:text-slate-300">{c.text}</p>
                      </div>
                      <button
                        onClick={async () => {
                          const likes = await toggleCommentLike(c.id);
                          setCommentLikes(prev => ({ ...prev, [c.id]: likes }));
                          setComments(prev => prev.map(comment =>
                            comment.id === c.id ? { ...comment, likes: likes.length } : comment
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
                          onClick={() => { reportComment(c.id, 'inappropriate'); toast.success('Comment reported'); }}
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
              <form onSubmit={handleAddComment} className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    placeholder="Send some support..."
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

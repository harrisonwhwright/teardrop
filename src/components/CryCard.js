'use client';

import { useState } from 'react';
import { TRIGGERS, DURATIONS, MOODS_AFTER, INTENSITY_LABELS, VISIBILITY_OPTIONS } from '@/lib/stats';
import { getComments, addComment, getUser } from '@/lib/storage';
import ConfirmDialog from './ConfirmDialog';

const APP_URL = typeof window !== 'undefined' ? window.location.origin : 'https://teardrop-pi.vercel.app';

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

export default function CryCard({ cry, hugged, onHug, isOwn, isFriend, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [shared, setShared] = useState(false);

  const triggerMatch = TRIGGERS.find(t => t.id === cry.trigger);
  const trigger = triggerMatch || (cry.triggerLabel ? { id: cry.trigger, label: cry.triggerLabel, emoji: '🏷️' } : (cry.trigger ? { id: cry.trigger, label: cry.trigger.replace(/^custom_/, '').replace(/_/g, ' '), emoji: '🏷️' } : null));
  const duration = DURATIONS.find(d => d.id === cry.duration);
  const moodAfter = MOODS_AFTER.find(m => m.id === cry.moodAfter);
  const visibilityInfo = VISIBILITY_OPTIONS.find(v => v.id === cry.visibility);
  const hugCount = cry.hugs || 0;

  const toggleComments = async (e) => {
    e.stopPropagation();
    if (!showComments) {
      setComments(await getComments(cry.id));
    }
    setShowComments(!showComments);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!commentText.trim()) return;
    const updated = await addComment(cry.id, {
      text: commentText.trim(),
    });
    setComments(updated);
    setCommentText('');
  };

  const handleDelete = () => {
    setShowDeleteConfirm(false);
    onDelete?.(cry.id);
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    const triggerText = trigger ? `${trigger.emoji} ${trigger.label}` : '';
    const lines = [
      `💧 ${cry.userName} cried on Teardrop`,
      `Intensity: ${'💧'.repeat(cry.intensity)}${' ·'.repeat(0)} ${INTENSITY_LABELS[cry.intensity]}`,
      triggerText ? `Trigger: ${triggerText}` : '',
      cry.triggerNote ? `"${cry.triggerNote.slice(0, 80)}${cry.triggerNote.length > 80 ? '...' : ''}"` : '',
      '',
      `${APP_URL}/cry/${cry.id}`,
    ].filter(Boolean).join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch {
      // Fallback for older browsers
    }
  };

  return (
    <>
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow cursor-pointer overflow-hidden"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center text-lg">
                {cry.userEmoji || '😢'}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">{cry.userName}</p>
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
            <p className={`text-sm text-slate-600 dark:text-slate-300 mb-3 ${expanded ? '' : 'line-clamp-3'}`}>
              {cry.triggerNote}
            </p>
          )}

          {/* Expanded details */}
          {expanded && cry.location && (
            <p className="text-xs text-slate-400 mb-3">📍 {cry.location}</p>
          )}
        </div>

        {/* Photo */}
        {cry.photo && (
          <img src={cry.photo} alt="" className="w-full object-contain max-h-96 bg-slate-50 dark:bg-slate-900" />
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
          <div className="flex items-center gap-2 pt-2 border-t border-slate-50 dark:border-slate-700">
            <button
              onClick={e => { e.stopPropagation(); onHug?.(cry.id); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${
                hugged
                  ? 'bg-pink-100 dark:bg-pink-900/50 text-pink-600 dark:text-pink-400'
                  : 'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-pink-50 hover:text-pink-500'
              }`}
            >
              🤗 <span>{hugCount + (hugged ? 1 : 0)}</span>
            </button>
            <button
              onClick={toggleComments}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-blue-50 hover:text-blue-500 transition-all"
            >
              💬 {comments.length || ''}
            </button>
            {isOwn && (
              <>
                <button
                  onClick={handleShare}
                  className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-full text-sm text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 hover:text-indigo-500 transition-all"
                >
                  {shared ? '✓ Copied' : '🔗 Share'}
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
              {comments.length > 0 && (
                <div className="space-y-2 mb-3">
                  {comments.map(c => (
                    <div key={c.id} className="flex items-start gap-2">
                      <span className="text-sm">{c.userEmoji}</span>
                      <div>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{c.userName}</span>
                        <span className="text-xs text-slate-400 ml-1.5">{timeAgo(c.createdAt)}</span>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{c.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Send some support..."
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200 placeholder:text-slate-400"
                />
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

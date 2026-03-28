'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getMyCries, getUser, getFriends, saveUser } from '@/lib/storage';
import { calculateStats, getCryCalendarData, TRIGGERS, DURATIONS, MOODS_AFTER, INTENSITY_LABELS, VISIBILITY_OPTIONS } from '@/lib/stats';
import StatsPanel from '@/components/StatsPanel';
import CryCalendar from '@/components/CryCalendar';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import { getUnlockedAchievements, getLockedAchievements } from '@/lib/achievements';
import { ProfileSkeleton } from '@/components/Skeleton';
import Link from 'next/link';
import { toast } from 'sonner';
import { timeAgo } from '@/lib/timeAgo';

const EMOJI_OPTIONS = ['😢', '🥺', '💧', '🌸', '🌙', '🦋', '🎭', '🌊', '🎵', '💜', '🌧️', '✨'];

function resolveTrigger(cry) {
  const match = TRIGGERS.find(t => t.id === cry.trigger);
  if (match) return match;
  if (cry.triggerLabel) return { id: cry.trigger, label: cry.triggerLabel, emoji: '🏷️' };
  if (cry.trigger) return { id: cry.trigger, label: cry.trigger.replace(/^custom_/, '').replace(/_/g, ' '), emoji: '🏷️' };
  return null;
}

function HistoryItem({ cry }) {
  const [expanded, setExpanded] = useState(false);
  const trigger = resolveTrigger(cry);
  const duration = DURATIONS.find(d => d.id === cry.duration);
  const moodAfter = MOODS_AFTER.find(m => m.id === cry.moodAfter);
  const vis = VISIBILITY_OPTIONS.find(v => v.id === cry.visibility);

  return (
    <div
      className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden cursor-pointer hover:shadow-sm transition-shadow"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="p-3 flex items-center gap-3">
        <span className="text-lg">{trigger?.emoji || '💭'}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
              {trigger?.label || 'Other'} — {INTENSITY_LABELS[cry.intensity]}
            </p>
            {vis && (
              <span className="text-xs" title={vis.desc}>{vis.emoji}</span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {new Date(cry.createdAt).toLocaleDateString()} at{' '}
            {new Date(cry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        {cry.photo && <span className="text-xs">📷</span>}
        <span className="flex gap-0.5">
          {[1, 2, 3, 4, 5].map(i => (
            <span key={i} className={`text-xs ${i <= cry.intensity ? '' : 'opacity-20'}`}>💧</span>
          ))}
        </span>
        <span className={`text-slate-400 text-xs transition-transform ${expanded ? 'rotate-180' : ''}`}>▼</span>
      </div>

      {expanded && (
        <div className="px-3 pb-3 border-t border-slate-50 dark:border-slate-700">
          {cry.triggerNote && (
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 mb-2">{cry.triggerNote}</p>
          )}
          {cry.photo && (
            <div className="relative w-full max-h-64 bg-slate-50 dark:bg-slate-900 my-2 rounded-lg overflow-hidden">
              <Image
                src={cry.photo}
                alt=""
                width={600}
                height={300}
                className="w-full object-contain max-h-64"
                loading="lazy"
                sizes="(max-width: 512px) 100vw, 512px"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2 mt-2">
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
          {cry.location && (
            <p className="text-xs text-slate-400 mt-2">📍 {cry.location}</p>
          )}
          <p className="text-xs text-slate-400 mt-2">{timeAgo(cry.createdAt)}</p>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [calendarData, setCalendarData] = useState({});
  const [cries, setCries] = useState([]);
  const [friendCount, setFriendCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileCopied, setProfileCopied] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('');
  const [editBio, setEditBio] = useState('');
  const [calendarDateFilter, setCalendarDateFilter] = useState(null);
  const [celebratingAchievement, setCelebratingAchievement] = useState(null);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
        return;
      }
      setUser(u);
      const userCries = await getMyCries();
      setCries(userCries);
      setStats(calculateStats(userCries));
      setCalendarData(getCryCalendarData(userCries));
      const friends = await getFriends();
      setFriendCount(friends.length);

      // Check for new achievement unlocks
      const unlocked = getUnlockedAchievements(userCries);
      const prevUnlocked = JSON.parse(localStorage.getItem('teardrop_achievements') || '[]');
      const newAchievements = unlocked.filter(a => !prevUnlocked.includes(a.id));
      if (newAchievements.length > 0) {
        localStorage.setItem('teardrop_achievements', JSON.stringify(unlocked.map(a => a.id)));
        // Show celebration for the first new achievement
        setCelebratingAchievement(newAchievements[0]);
        // Queue remaining achievements
        newAchievements.slice(1).forEach((a, i) => {
          setTimeout(() => setCelebratingAchievement(a), (i + 1) * 3500);
        });
        setTimeout(() => setCelebratingAchievement(null), newAchievements.length * 3500);
      }

      setReady(true);
    }
    init();
  }, [router]);

  if (!ready || !stats) return (
    <div className="min-h-screen pb-24">
      <PageHeader
        title="Profile"
        rightContent={
          <Link href="/settings" className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            ⚙️
          </Link>
        }
      />
      <div className="max-w-lg mx-auto px-4 py-6"><ProfileSkeleton /></div>
      <Navbar />
    </div>
  );

  const filteredCries = cries.filter(c => {
    if (calendarDateFilter) {
      const d = new Date(c.createdAt);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (dateStr !== calendarDateFilter) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (c.triggerNote?.toLowerCase().includes(q) ||
              c.trigger?.toLowerCase().includes(q) ||
              c.triggerLabel?.toLowerCase().includes(q) ||
              c.location?.toLowerCase().includes(q));
    }
    return true;
  });

  const visibleCries = showAll ? filteredCries : filteredCries.slice(0, 5);
  const hasMore = filteredCries.length > 5;

  return (
    <div className="min-h-screen pb-24">
      <PageHeader
        title="Profile"
        rightContent={
          <Link href="/settings" className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            ⚙️
          </Link>
        }
      />

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <span
            onClick={() => { setEditingProfile(true); setEditName(user.name); setEditEmoji(user.emoji); setEditBio(user.bio || ''); }}
            className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center text-3xl shadow-sm cursor-pointer hover:ring-2 hover:ring-indigo-300 transition-all"
          >
            {user.emoji}
          </span>
          <div>
            <h2
              onClick={() => { setEditingProfile(true); setEditName(user.name); setEditEmoji(user.emoji); setEditBio(user.bio || ''); }}
              className="text-xl font-bold text-slate-800 dark:text-slate-200 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {user.name} <span className="text-xs text-slate-400 font-normal">✏️</span>
            </h2>
            <p className="text-sm text-slate-500">
              Member since {new Date(user.createdAt).toLocaleDateString()}
            </p>
            {user.bio && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{user.bio}</p>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-mono bg-indigo-50 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-md">
                {user.friendCode}
              </span>
              <span className="text-xs text-slate-400">{friendCount} friend{friendCount !== 1 ? 's' : ''}</span>
              <button
                onClick={async () => {
                  const text = `💧 Add me on Teardrop!\nFriend Code: ${user.friendCode}\n${window.location.origin}/add/${user.friendCode}`;
                  await navigator.clipboard.writeText(text);
                  setProfileCopied(true);
                  toast.success('Profile link copied!');
                  setTimeout(() => setProfileCopied(false), 2000);
                }}
                className="text-xs px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-200 dark:hover:bg-indigo-800/50 transition-colors"
              >
                {profileCopied ? '✓ Copied!' : '🔗 Share'}
              </button>
            </div>
          </div>
        </div>

        {/* Inline Profile Editor */}
        {editingProfile && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-indigo-200 dark:border-indigo-800 space-y-3">
            <input
              type="text"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              placeholder="Display name"
              maxLength={50}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200"
            />
            <textarea
              value={editBio}
              onChange={e => setEditBio(e.target.value)}
              placeholder="Write a short bio..."
              maxLength={300}
              rows={2}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200 resize-none"
            />
            <div className="grid grid-cols-6 gap-2">
              {EMOJI_OPTIONS.map(e => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEditEmoji(e)}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                    editEmoji === e
                      ? 'bg-indigo-100 dark:bg-indigo-900 ring-2 ring-indigo-400 scale-110'
                      : 'bg-slate-50 dark:bg-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setEditingProfile(false)}
                className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!editName.trim()) return;
                  try {
                    await saveUser({ name: editName.trim(), emoji: editEmoji, bio: editBio.trim() });
                    setUser(prev => ({ ...prev, name: editName.trim(), emoji: editEmoji, bio: editBio.trim() }));
                    setEditingProfile(false);
                    toast.success('Profile updated!');
                  } catch {
                    toast.error('Failed to save profile. Please try again.');
                  }
                }}
                className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        )}

        <StatsPanel stats={stats} />
        <CryCalendar calendarData={calendarData} onDateClick={(date) => { setCalendarDateFilter(date); setShowAll(false); }} />

        <div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Achievements ({getUnlockedAchievements(cries).length}/{getUnlockedAchievements(cries).length + getLockedAchievements(cries).length})
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {getUnlockedAchievements(cries).map(a => (
              <div key={a.id} className="bg-white dark:bg-slate-800 rounded-xl p-2.5 border border-indigo-100 dark:border-indigo-800 text-center group relative">
                <span className="text-2xl block">{a.emoji}</span>
                <p className="text-[10px] font-medium text-slate-700 dark:text-slate-300 mt-1 truncate">{a.title}</p>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-10">
                  {a.desc}
                </div>
              </div>
            ))}
            {getLockedAchievements(cries).map(a => (
              <div key={a.id} className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-2.5 border border-slate-100 dark:border-slate-700 text-center opacity-40 group relative">
                <span className="text-2xl block grayscale">🔒</span>
                <p className="text-[10px] font-medium text-slate-400 mt-1 truncate">{a.title}</p>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-10">
                  {a.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Recent History</h3>
          </div>

          {cries.length > 0 && (
            <input
              type="text"
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setShowAll(false); }}
              placeholder="Search your cries..."
              className="w-full mb-3 px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200 placeholder:text-slate-400"
            />
          )}

          {cries.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No cries logged yet. Start tracking your emotions!
            </p>
          ) : filteredCries.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No results for &quot;{searchQuery}&quot;
            </p>
          ) : (
            <div className="space-y-2">
              {visibleCries.map(cry => (
                <HistoryItem key={cry.id} cry={cry} />
              ))}
              {hasMore && !showAll && (
                <button
                  onClick={() => setShowAll(true)}
                  className="w-full py-3 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                >
                  Show More ({filteredCries.length - 5} more)
                </button>
              )}
              {showAll && hasMore && (
                <button
                  onClick={() => setShowAll(false)}
                  className="w-full py-3 text-sm font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Show Less
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <Navbar />

      {/* Achievement Celebration Overlay */}
      {celebratingAchievement && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-300"
          onClick={() => setCelebratingAchievement(null)}
        >
          <div className="relative" onClick={e => e.stopPropagation()}>
            {/* Particle burst */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="absolute text-2xl animate-ping"
                  style={{
                    animationDelay: `${i * 100}ms`,
                    animationDuration: '1.5s',
                    transform: `rotate(${i * 30}deg) translateY(-60px)`,
                  }}
                >
                  {['✨', '🎉', '🌟', '💫'][i % 4]}
                </span>
              ))}
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-2xl text-center max-w-xs mx-4 border-2 border-indigo-200 dark:border-indigo-700 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              <p className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider mb-2">Achievement Unlocked!</p>
              <span className="text-6xl block mb-3 animate-bounce">{celebratingAchievement.emoji}</span>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-1">{celebratingAchievement.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{celebratingAchievement.desc}</p>
              <button
                onClick={() => setCelebratingAchievement(null)}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Awesome!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

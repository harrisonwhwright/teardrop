'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getUser, getProfileByFriendCode, getUserCries, getFriends, getHugs, toggleHug, sendFriendRequest, removeFriend, reportUser, blockUser } from '@/lib/storage';
import { calculateStats, getCryCalendarData } from '@/lib/stats';
import CryCard from '@/components/CryCard';
import CryCalendar from '@/components/CryCalendar';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import { toast } from 'sonner';

export default function UserProfilePage() {
  const router = useRouter();
  const params = useParams();
  const code = params.code?.toUpperCase();

  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [cries, setCries] = useState([]);
  const [stats, setStats] = useState(null);
  const [calendarData, setCalendarData] = useState({});
  const [hugs, setHugs] = useState({});
  const [isFriend, setIsFriend] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }
      setCurrentUser(u);

      if (code === u.friendCode) {
        router.replace('/profile');
        return;
      }

      const profileData = await getProfileByFriendCode(code);
      if (!profileData) {
        toast.error('User not found');
        router.replace('/friends');
        return;
      }
      setProfile(profileData);

      const friends = await getFriends();
      const friendMatch = friends.some(f => f.friendCode === code);
      setIsFriend(friendMatch);

      if (friendMatch) {
        const userCries = await getUserCries(profileData.id);
        const visibleCries = userCries.filter(c => c.visibility !== 'private');
        setCries(visibleCries);
        setStats(calculateStats(visibleCries));
        setCalendarData(getCryCalendarData(visibleCries));
        setHugs(await getHugs());
      }

      setLoading(false);
    }
    init();
  }, [code, router]);

  const handleHug = async (cryId) => {
    const wasHugged = !!hugs[cryId];
    const updated = await toggleHug(cryId);
    setHugs(updated);
    setCries(prev => prev.map(c => {
      if (c.id === cryId) {
        const newHugs = wasHugged ? Math.max(0, c.hugs - 1) : c.hugs + 1;
        return { ...c, hugs: newHugs };
      }
      return c;
    }));
  };

  const handleSendRequest = async () => {
    const result = await sendFriendRequest(code);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Friend request sent!');
      setRequestSent(true);
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim() || !profile) return;
    const result = await reportUser(profile.id, reportReason.trim());
    if (result.error) {
      toast.error('Failed to submit report');
    } else {
      toast.success('Report submitted. Thank you.');
    }
    setShowReport(false);
    setReportReason('');
  };

  const handleBlock = async () => {
    if (!profile) return;
    const result = await blockUser(profile.id);
    if (result.error) {
      toast.error('Failed to block user');
    } else {
      toast.success('User blocked');
      router.replace('/friends');
    }
  };

  if (loading) return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Profile" backHref="/friends" />
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="text-4xl animate-pulse">💧</div>
      </div>
      <Navbar />
    </div>
  );

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title={`${profile.name}'s Profile`} backHref="/friends" />

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Profile header */}
        <div className="flex items-center gap-4">
          <span className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center text-3xl shadow-sm">
            {profile.emoji}
          </span>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">{profile.name}</h2>
            <p className="text-sm text-slate-400">
              Member since {new Date(profile.createdAt).toLocaleDateString()}
            </p>
            <span className="text-xs font-mono bg-indigo-50 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-md mt-1 inline-block">
              {profile.friendCode}
            </span>
            {profile.bio && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{profile.bio}</p>
            )}
          </div>
        </div>

        {/* Actions */}
        {!isFriend && !requestSent && (
          <button
            onClick={handleSendRequest}
            className="w-full py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors"
          >
            👋 Send Friend Request
          </button>
        )}
        {requestSent && (
          <div className="text-center py-3 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl text-sm font-medium">
            ✓ Friend request sent!
          </div>
        )}
        {isFriend && (
          <div className="flex items-center gap-2">
            <div className="flex-1 text-center py-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl text-sm font-medium">
              🤝 You&apos;re friends
            </div>
            <button
              onClick={async () => {
                await removeFriend(code);
                toast.success('Friend removed');
                setIsFriend(false);
                setCries([]);
                setStats(null);
              }}
              className="px-4 py-3 bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 rounded-xl text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
            >
              Unfriend
            </button>
          </div>
        )}

        {/* Friend-only content */}
        {isFriend && stats ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
                <span className="text-2xl">💧</span>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-200 mt-1">{stats.totalCries}</p>
                <p className="text-xs text-slate-400">Total Cries</p>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
                <span className="text-2xl">🔥</span>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-200 mt-1">{stats.streak}</p>
                <p className="text-xs text-slate-400">Day Streak</p>
              </div>
            </div>

            <CryCalendar calendarData={calendarData} />

            <div>
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Recent Cries</h3>
              {cries.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No visible cries yet.</p>
              ) : (
                <div className="space-y-3">
                  {cries.slice(0, 10).map(cry => (
                    <CryCard
                      key={cry.id}
                      cry={cry}
                      hugged={!!hugs[cry.id]}
                      onHug={handleHug}
                      isOwn={false}
                      isFriend={true}
                      currentUserId={currentUser?.id}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : !isFriend ? (
          <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
            <span className="text-5xl block mb-4">🔒</span>
            <p className="text-slate-500 dark:text-slate-400">
              Become friends to see their stats and cries
            </p>
          </div>
        ) : null}

        {/* Report / Block */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex gap-2">
            <button
              onClick={() => setShowReport(!showReport)}
              className="flex-1 py-2.5 text-sm text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 rounded-xl transition-colors"
            >
              🚩 Report
            </button>
            <button
              onClick={handleBlock}
              className="flex-1 py-2.5 text-sm text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 rounded-xl transition-colors"
            >
              🚫 Block
            </button>
          </div>

          {showReport && (
            <div className="mt-3 space-y-2">
              <textarea
                value={reportReason}
                onChange={e => setReportReason(e.target.value)}
                placeholder="Why are you reporting this user?"
                rows={2}
                maxLength={500}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-200 dark:text-slate-200 placeholder:text-slate-400"
              />
              <button
                onClick={handleReport}
                disabled={!reportReason.trim()}
                className="w-full py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 disabled:opacity-40 transition-colors"
              >
                Submit Report
              </button>
            </div>
          )}
        </div>
      </div>

      <Navbar />
    </div>
  );
}

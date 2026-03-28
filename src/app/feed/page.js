'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getCries, getUser, getHugs, toggleHug, getFriends, deleteCry, getMyCries } from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';
import { calculateStats } from '@/lib/stats';
import CryCard from '@/components/CryCard';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import { FeedSkeleton } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import { toast } from 'sonner';

export default function FeedPage() {
  const router = useRouter();
  const [allCries, setAllCries] = useState([]);
  const [hugs, setHugs] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState('mine');
  const [user, setUser] = useState(null);
  const [friendCodes, setFriendCodes] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [streakInfo, setStreakInfo] = useState(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const touchStartY = useRef(0);
  const feedRef = useRef(null);
  const PAGE_SIZE = 20;

  const loadData = useCallback(async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setRefreshing(true);
    const cries = await getCries(PAGE_SIZE, 0);
    setAllCries(cries);
    setHasMore(cries.length === PAGE_SIZE);
    setHugs(await getHugs());
    if (showRefreshIndicator) {
      setRefreshing(false);
      toast.success('Feed refreshed', { duration: 1500 });
    }
  }, []);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }

      // Check for pending friend code from deep link
      let pendingCode = null;
      try { pendingCode = localStorage.getItem('pendingFriendCode'); } catch {}
      if (pendingCode) {
        try { localStorage.removeItem('pendingFriendCode'); } catch {}
        router.replace(`/friends?add=${encodeURIComponent(pendingCode)}&prompt=1`);
        return;
      }

      setUser(u);
      const friends = await getFriends();
      setFriendCodes(new Set(friends.map(f => f.friendCode)));
      await loadData();

      // Check streak status
      const myCries = await getMyCries();
      const stats = calculateStats(myCries);
      const todayDate = new Date();
      const today = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
      const criedToday = myCries.some(c => {
        const d = new Date(c.createdAt);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === today;
      });
      if (stats.streak > 0 && !criedToday) {
        setStreakInfo({ streak: stats.streak, atRisk: true });
      } else if (stats.streak > 0) {
        setStreakInfo({ streak: stats.streak, atRisk: false });
      }

      setLoaded(true);

      // Welcome back nudge after 24+ hours
      const lastVisit = localStorage.getItem('teardrop_last_visit');
      const now = Date.now();
      if (lastVisit && now - parseInt(lastVisit) > 86400000) {
        toast('Welcome back! How are you feeling today? 💧', { duration: 4000 });
      }
      localStorage.setItem('teardrop_last_visit', String(now));
    }
    init();
  }, [router, loadData]);

  // Real-time feed updates via Supabase subscription
  useEffect(() => {
    if (!loaded || !user) return;
    const channel = getSupabase()
      .channel('feed-cries')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'cries',
      }, () => {
        loadData(false);
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, [loaded, user, loadData]);

  // Refresh on tab focus
  useEffect(() => {
    if (!loaded) return;
    const handleFocus = () => loadData(false);
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loaded, loadData]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const more = await getCries(PAGE_SIZE, allCries.length);
    setAllCries(prev => [...prev, ...more]);
    setHasMore(more.length === PAGE_SIZE);
    setLoadingMore(false);
  };

  const handleHug = async (cryId) => {
    const wasHugged = !!hugs[cryId];
    const updated = await toggleHug(cryId);
    setHugs({ ...updated });
    // Adjust count locally: the DB trigger updates hug_count but we haven't refetched cries
    setAllCries(prev => prev.map(c => {
      if (c.id === cryId) {
        const newHugs = wasHugged ? Math.max(0, c.hugs - 1) : c.hugs + 1;
        return { ...c, hugs: newHugs };
      }
      return c;
    }));
  };

  const handleDelete = async (cryId) => {
    const success = await deleteCry(cryId);
    if (success === false) {
      toast.error('Failed to delete cry');
      return;
    }
    setAllCries(prev => prev.filter(c => c.id !== cryId));
  };

  const handleTouchStart = (e) => {
    if (window.scrollY === 0) {
      touchStartY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  };

  const handleTouchMove = (e) => {
    if (!isPulling) return;
    const diff = e.touches[0].clientY - touchStartY.current;
    if (diff > 0 && window.scrollY === 0) {
      setPullDistance(Math.min(diff * 0.5, 80));
    }
  };

  const handleTouchEnd = async () => {
    if (pullDistance > 60) {
      await loadData(true);
    }
    setPullDistance(0);
    setIsPulling(false);
  };

  const handleFilterChange = (id) => {
    setFilter(id);
    if (id !== 'mine') setSearchQuery('');
  };

  if (!loaded) return (
    <div className="min-h-screen pb-20">
      <PageHeader title="💧 Teardrop" subtitle="Your crying community" />
      <div className="max-w-lg mx-auto px-4 py-4"><FeedSkeleton /></div>
      <Navbar />
    </div>
  );

  const filteredCries = useMemo(() => allCries.filter(cry => {
    const uid = user?.id;
    const ufc = user?.friendCode;
    const isOwn = (uid && cry.userId === uid) || (ufc && cry.userFriendCode === ufc);
    const isFriend = friendCodes.has(cry.userFriendCode);

    if (filter === 'all') {
      if (cry.visibility !== 'public') return false;
    } else if (filter === 'friends') {
      if (!isOwn && !isFriend) return false;
      if (!isOwn && cry.visibility === 'private') return false;
    } else if (filter === 'mine') {
      if (!isOwn) return false;
    }

    if (filter === 'mine' && searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNote = cry.triggerNote?.toLowerCase().includes(q);
      const matchTrigger = cry.trigger?.toLowerCase().includes(q);
      const matchTriggerLabel = cry.triggerLabel?.toLowerCase().includes(q);
      const matchLocation = cry.location?.toLowerCase().includes(q);
      if (!matchNote && !matchTrigger && !matchTriggerLabel && !matchLocation) return false;
    }

    return true;
  }), [allCries, user, friendCodes, filter, searchQuery]);

  const filters = [
    { id: 'mine', label: 'Mine' },
    { id: 'friends', label: 'Friends' },
    { id: 'all', label: 'Everyone' },
  ];

  return (
    <div className="min-h-screen pb-20" ref={feedRef} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
      <PageHeader title="💧 Teardrop" subtitle="Your crying community">
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 mt-3">
          {filters.map(f => (
            <button
              key={f.id}
              onClick={() => handleFilterChange(f.id)}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                filter === f.id
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filter === 'mine' && (
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search your cries..."
            className="w-full mt-3 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200 placeholder:text-slate-400"
          />
        )}
      </PageHeader>

        {pullDistance > 0 && (
          <div className="flex justify-center py-2 transition-all" style={{ height: pullDistance }}>
            <span className={`text-2xl ${pullDistance > 60 ? 'animate-spin' : ''}`}>💧</span>
          </div>
        )}

      <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {/* Pull to refresh button */}
        <button
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="w-full py-2 text-xs text-indigo-500 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-xl transition-colors disabled:opacity-50"
        >
          {refreshing ? '↻ Refreshing...' : '↻ Tap to refresh'}
        </button>

        {/* Streak reminder */}
        {streakInfo && streakInfo.atRisk && filter === 'mine' && (
          <button
            onClick={() => router.push('/log')}
            className="w-full p-3 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-3 hover:shadow-sm transition-all"
          >
            <span className="text-2xl">🔥</span>
            <div className="text-left flex-1">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                {streakInfo.streak}-day streak at risk!
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Log a cry today to keep your streak going
              </p>
            </div>
            <span className="text-amber-400">→</span>
          </button>
        )}
        {streakInfo && !streakInfo.atRisk && streakInfo.streak >= 3 && filter === 'mine' && (
          <div className="w-full p-3 bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/30 dark:to-green-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-3">
            <span className="text-2xl">🔥</span>
            <div>
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                {streakInfo.streak}-day streak!
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">Keep it up!</p>
            </div>
          </div>
        )}

        {filteredCries.length === 0 ? (
          <EmptyState
            emoji={searchQuery ? '🔍' : filter === 'mine' ? '📝' : filter === 'friends' ? '👥' : '🌍'}
            title={searchQuery ? `No results for "${searchQuery}"` :
               filter === 'mine' ? 'No cries logged yet' :
               filter === 'friends' ? 'No friend activity yet' :
               'No public cries yet'}
            subtitle={searchQuery ? 'Try a different search term.' :
               filter === 'mine' ? 'Tap the + button to log your first cry' :
               filter === 'friends' ? 'Add friends to see their cries here' :
               'Be the first to share publicly!'}
          />
        ) : (
          <>
            {filteredCries.map(cry => {
              const isOwn = cry.userId === user?.id || cry.userFriendCode === user?.friendCode;
              const isFriend = friendCodes.has(cry.userFriendCode);
              return (
                <CryCard
                  key={cry.id}
                  cry={cry}
                  hugged={hugs[cry.id]}
                  onHug={handleHug}
                  isOwn={isOwn}
                  isFriend={isFriend}
                  onDelete={handleDelete}
                  currentUserId={user?.id}
                />
              );
            })}
            {hasMore && (
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="w-full py-3 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors disabled:opacity-50"
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            )}
          </>
        )}
      </div>

      <Navbar />
    </div>
  );
}

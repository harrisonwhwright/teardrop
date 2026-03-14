'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCries, getUser, getHugs, toggleHug, getFriends, deleteCry } from '@/lib/storage';
import CryCard from '@/components/CryCard';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import { FeedSkeleton } from '@/components/Skeleton';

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
  const PAGE_SIZE = 20;

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
        return;
      }

      // Check for pending friend code from deep link (survives OAuth flow)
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

      const cries = await getCries(PAGE_SIZE, 0);
      setAllCries(cries);
      setHasMore(cries.length === PAGE_SIZE);
      setHugs(await getHugs());
      setLoaded(true);
    }
    init();
  }, [router]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const more = await getCries(PAGE_SIZE, allCries.length);
    setAllCries(prev => [...prev, ...more]);
    setHasMore(more.length === PAGE_SIZE);
    setLoadingMore(false);
  };

  const handleHug = async (cryId) => {
    const updated = await toggleHug(cryId);
    setHugs({ ...updated });
    // Update hug count locally instead of refetching everything
    setAllCries(prev => prev.map(c => {
      if (c.id === cryId) {
        return { ...c, hugs: updated[cryId] ? c.hugs + 1 : Math.max(0, c.hugs - 1) };
      }
      return c;
    }));
  };

  const handleDelete = async (cryId) => {
    await deleteCry(cryId);
    setAllCries(prev => prev.filter(c => c.id !== cryId));
  };

  const handleFilterChange = (id) => {
    setFilter(id);
    if (id !== 'mine') {
      setSearchQuery('');
    }
  };

  if (!loaded) return (
    <div className="min-h-screen pb-20">
      <PageHeader title="💧 Teardrop" subtitle="Your crying community" />
      <div className="max-w-lg mx-auto px-4 py-4"><FeedSkeleton /></div>
      <Navbar />
    </div>
  );

  const filteredCries = allCries.filter(cry => {
    const isOwn = cry.userId === user?.id || cry.userFriendCode === user?.friendCode;
    const isFriend = friendCodes.has(cry.userFriendCode);

    if (filter === 'all') {
      // "Everyone" tab: only show posts with public/everyone visibility
      if (cry.visibility !== 'public') return false;
    } else if (filter === 'friends') {
      // "Friends" tab: only show own posts + friend posts, exclude private posts from friends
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
  });

  const filters = [
    { id: 'mine', label: 'Mine' },
    { id: 'friends', label: 'Friends' },
    { id: 'all', label: 'Everyone' },
  ];

  return (
    <div className="min-h-screen pb-20">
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

      <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {filteredCries.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">{searchQuery ? '🔍' : '🌤️'}</span>
            <p className="text-slate-500 dark:text-slate-400">
              {searchQuery ? `No results for "${searchQuery}"` :
               filter === 'mine' ? 'No cries logged yet.' :
               filter === 'friends' ? 'No friend cries to show. Add some friends!' :
               'No cries to show yet.'}
            </p>
            <p className="text-sm text-slate-400">
              {searchQuery ? 'Try a different search term.' :
               filter === 'mine' ? 'Tap Log below to log your first cry.' :
               filter === 'friends' ? 'Go to Friends to add people.' :
               'Be the first to share!'}
            </p>
          </div>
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

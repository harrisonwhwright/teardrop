'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCries, getUser, getHugs, toggleHug, getFriends, deleteCry } from '@/lib/storage';
import CryCard from '@/components/CryCard';
import Navbar from '@/components/Navbar';

export default function FeedPage() {
  const router = useRouter();
  const [allCries, setAllCries] = useState([]);
  const [hugs, setHugs] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState('mine');
  const [user, setUser] = useState(null);
  const [friendCodes, setFriendCodes] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
        return;
      }
      setUser(u);

      const friends = await getFriends();
      setFriendCodes(new Set(friends.map(f => f.friendCode)));

      const cries = await getCries();
      setAllCries(cries);
      setHugs(await getHugs());
      setLoaded(true);
    }
    init();
  }, [router]);

  const handleHug = async (cryId) => {
    const updated = await toggleHug(cryId);
    setHugs({ ...updated });
    const cries = await getCries();
    setAllCries(cries);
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

  if (!loaded) return null;

  const filteredCries = allCries.filter(cry => {
    const isOwn = cry.userId === user?.id || cry.userFriendCode === user?.friendCode;
    const isFriend = friendCodes.has(cry.userFriendCode);

    if (filter === 'friends' && !isOwn && !isFriend) return false;
    if (filter === 'mine' && !isOwn) return false;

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
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 pt-4 pb-3">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-0.5">
            💧 Teardrop
          </h1>
          <p className="text-xs text-slate-400 mb-3">Your crying community</p>

          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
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
        </div>
      </div>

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
          filteredCries.map(cry => {
            const isOwn = cry.userId === user?.id || cry.userFriendCode === user?.friendCode;
            return (
              <CryCard
                key={cry.id}
                cry={cry}
                hugged={hugs[cry.id]}
                onHug={handleHug}
                isOwn={isOwn}
                onDelete={handleDelete}
              />
            );
          })
        )}
      </div>

      <Navbar />
    </div>
  );
}

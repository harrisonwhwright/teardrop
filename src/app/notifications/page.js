'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, getNotifications, markNotificationsRead, deleteNotification } from '@/lib/storage';
import Navbar from '@/components/Navbar';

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

const TYPE_CONFIG = {
  friend_request: { emoji: '👋', color: 'bg-blue-50 dark:bg-blue-900/30 border-blue-100 dark:border-blue-800', link: '/friends' },
  friend_accepted: { emoji: '🤝', color: 'bg-green-50 dark:bg-green-900/30 border-green-100 dark:border-green-800', link: '/friends' },
  hug: { emoji: '🤗', color: 'bg-pink-50 dark:bg-pink-900/30 border-pink-100 dark:border-pink-800', link: '/feed' },
  comment: { emoji: '💬', color: 'bg-purple-50 dark:bg-purple-900/30 border-purple-100 dark:border-purple-800', link: '/feed' },
};

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }
      const notifs = await getNotifications();
      setNotifications(notifs);
      await markNotificationsRead();
      setReady(true);
    }
    init();
  }, [router]);

  const handleDelete = async (id) => {
    await deleteNotification(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleTap = (notif) => {
    const config = TYPE_CONFIG[notif.type];
    if (config?.link) router.push(config.link);
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">Notifications</h1>
          <p className="text-xs text-slate-400">Stay in the loop</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-2">
        {notifications.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">🔔</span>
            <p className="text-slate-500 dark:text-slate-400">No notifications yet</p>
            <p className="text-sm text-slate-400">When friends interact with you, you&apos;ll see it here</p>
          </div>
        ) : (
          notifications.map(notif => {
            const config = TYPE_CONFIG[notif.type] || { emoji: '🔔', color: 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700' };
            return (
              <div
                key={notif.id}
                onClick={() => handleTap(notif)}
                className={`rounded-xl p-3 border cursor-pointer transition-all hover:shadow-sm ${config.color} ${!notif.read ? 'ring-2 ring-indigo-200 dark:ring-indigo-800' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-lg shrink-0 shadow-sm">
                    {notif.fromUser?.emoji || config.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 dark:text-slate-200">{notif.message}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{timeAgo(notif.createdAt)}</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(notif.id); }}
                    className="text-slate-300 hover:text-red-400 transition-colors text-sm shrink-0"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Navbar />
    </div>
  );
}

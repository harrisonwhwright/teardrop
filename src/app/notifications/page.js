'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, getNotifications, markNotificationsRead, deleteNotification } from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';
import { showLocalNotification, isPushSupported } from '@/lib/pushNotifications';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { toast } from 'sonner';
import { timeAgo } from '@/lib/timeAgo';

const TYPE_CONFIG = {
  friend_request: { emoji: '👋', color: 'bg-blue-50 dark:bg-blue-900/30 border-blue-100 dark:border-blue-800' },
  friend_accepted: { emoji: '🤝', color: 'bg-green-50 dark:bg-green-900/30 border-green-100 dark:border-green-800' },
  hug: { emoji: '🤗', color: 'bg-pink-50 dark:bg-pink-900/30 border-pink-100 dark:border-pink-800' },
  comment: { emoji: '💬', color: 'bg-purple-50 dark:bg-purple-900/30 border-purple-100 dark:border-purple-800' },
};

function getNotificationLink(notif) {
  if (notif.type === 'friend_request' || notif.type === 'friend_accepted') return '/friends';
  if ((notif.type === 'hug' || notif.type === 'comment') && notif.cryId) return `/cry/${notif.cryId}`;
  return '/feed';
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [ready, setReady] = useState(false);

  const filterNotifs = useCallback((notifs) => {
    const prefs = {
      friend_request: localStorage.getItem('notif_friend_request') !== 'false',
      friend_accepted: localStorage.getItem('notif_friend_accepted') !== 'false',
      hug: localStorage.getItem('notif_hug') !== 'false',
      comment: localStorage.getItem('notif_comment') !== 'false',
    };
    return notifs.filter(n => prefs[n.type] !== false);
  }, []);

  const loadNotifications = useCallback(async () => {
    const notifs = await getNotifications();
    setNotifications(filterNotifs(notifs));
    await markNotificationsRead();
  }, [filterNotifs]);

  useEffect(() => {
    let channel = null;

    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }

      await loadNotifications();
      setReady(true);

      // Subscribe to real-time notifications
      channel = getSupabase()
        .channel('notifications')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${u.id}`,
        }, (payload) => {
          loadNotifications();
          // Show local notification if tab is hidden
          if (document.hidden && isPushSupported() && Notification.permission === 'granted') {
            const msg = payload.new?.message || 'You have a new notification';
            showLocalNotification('Teardrop', {
              body: msg,
              icon: '/apple-touch-icon.png',
              tag: 'teardrop-notification',
            });
          }
        })
        .subscribe();
    }
    init();

    // Refresh on tab focus as fallback
    const handleFocus = () => {
      loadNotifications();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      if (channel) channel.unsubscribe();
      window.removeEventListener('focus', handleFocus);
    };
  }, [router, loadNotifications]);

  const handleDelete = async (id) => {
    await deleteNotification(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    toast.success('Notification removed');
  };

  const handleTap = (notif) => {
    router.push(getNotificationLink(notif));
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Notifications" subtitle="Stay in the loop" backHref="/feed" />

      <div className="max-w-lg mx-auto px-4 py-4 space-y-2">
        {notifications.length === 0 ? (
          <EmptyState
            emoji="🔔"
            title="No notifications yet"
            subtitle="When friends interact with you, you'll see it here"
          />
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

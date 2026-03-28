'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getFriendRequests, getUnreadNotificationCount } from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';

const navItems = [
  { href: '/feed', label: 'Feed', icon: '💧' },
  { href: '/friends', label: 'Friends', icon: '👥', badge: 'friendRequests' },
  { href: '/log', label: 'Log', icon: '✏️', fab: true },
  { href: '/insights', label: 'Insights', icon: '📊' },
  { href: '/profile', label: 'Profile', icon: '👤' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [requestCount, setRequestCount] = useState(0);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  useEffect(() => {
    async function check() {
      try {
        const requests = await getFriendRequests();
        const incoming = requests.filter(r => r.direction === 'incoming' && r.status === 'pending');
        setRequestCount(incoming.length);
        // Clear badge instantly when visiting notifications
        if (pathname === '/notifications') {
          setUnreadNotifCount(0);
        } else {
          const count = await getUnreadNotificationCount();
          setUnreadNotifCount(count);
        }
      } catch {
        // Not logged in
      }
    }
    check();
  }, [pathname]);

  // Real-time subscription for notification badge
  useEffect(() => {
    let channel = null;

    async function setupRealtime() {
      try {
        const { data: { user } } = await getSupabase().auth.getUser();
        if (!user) return;

        channel = getSupabase()
          .channel('navbar-notifications')
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          }, async () => {
            const count = await getUnreadNotificationCount();
            setUnreadNotifCount(count);
          })
          .subscribe();
      } catch {
        // Not logged in
      }
    }
    setupRealtime();

    return () => {
      if (channel) channel.unsubscribe();
    };
  }, []);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-t border-slate-200 dark:border-slate-700 z-40">
      <div className="max-w-lg mx-auto flex justify-around items-center h-16">
        {navItems.map(item => {
          const isActive = pathname === item.href;
          const badgeCount = item.badge === 'friendRequests' ? requestCount : 0;
          const showBadge = badgeCount > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 px-2 py-2 rounded-xl transition-all ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 scale-110'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <span className={`text-lg ${item.fab ? 'bg-indigo-600 text-white w-10 h-10 rounded-full flex items-center justify-center -mt-5 shadow-lg shadow-indigo-200 dark:shadow-indigo-900 text-base' : ''}`}>
                {item.icon}
              </span>
              {showBadge && (
                <span className="absolute -top-0.5 right-0 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {badgeCount}
                </span>
              )}
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

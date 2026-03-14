'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getUnreadNotificationCount } from '@/lib/storage';

export default function PageHeader({ title, subtitle, backHref, rightContent, children }) {
  const pathname = usePathname();
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    async function check() {
      try {
        const count = await getUnreadNotificationCount();
        setNotifCount(count);
      } catch {
        // Not logged in
      }
    }
    check();
  }, [pathname]);

  return (
    <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-0.5">
          <div className="flex items-center gap-3">
            {backHref && (
              <Link href={backHref} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                ←
              </Link>
            )}
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            {rightContent}
            <Link
              href="/notifications"
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              🔔
              {notifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {notifCount > 9 ? '9+' : notifCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

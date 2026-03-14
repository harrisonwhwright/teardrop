'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser } from '@/lib/storage';
import CryForm from '@/components/CryForm';
import Navbar from '@/components/Navbar';

export default function LogPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
      } else {
        setReady(true);
      }
    }
    init();
  }, [router]);

  if (!ready) return null;

  return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">Log a Cry</h1>
          <p className="text-xs text-slate-400">It&apos;s okay to let it out</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6">
        <CryForm />
      </div>

      <Navbar />
    </div>
  );
}

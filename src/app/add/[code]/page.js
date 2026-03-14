'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';

export default function AddFriendPage() {
  const router = useRouter();
  const params = useParams();
  const code = params.code?.toUpperCase();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      const { data: { session } } = await getSupabase().auth.getSession();
      if (session) {
        // Logged in — go to friends page with the code pre-filled
        router.replace(`/friends?add=${encodeURIComponent(code)}&prompt=1`);
      } else {
        // Store the friend code so it survives the OAuth login flow
        try {
          localStorage.setItem('pendingFriendCode', code);
        } catch {}
        setLoading(false);
      }
    }
    check();
  }, [router, code]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-4xl animate-pulse">💧</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex flex-col items-center justify-center px-4">
      <div className="text-6xl mb-4">💧</div>
      <h1 className="text-3xl font-bold text-white mb-2">Teardrop</h1>
      <p className="text-indigo-300 mb-8">Someone wants to share their tears with you</p>

      <div className="w-full max-w-sm bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 text-center">
        <p className="text-white text-sm mb-2">Friend Code</p>
        <p className="text-2xl font-bold font-mono text-indigo-300 tracking-wider mb-6">{code}</p>
        <a
          href="/login"
          className="block w-full px-4 py-3 bg-white rounded-xl text-slate-800 font-medium text-sm hover:bg-slate-50 transition-colors text-center"
        >
          Sign in to add them
        </a>
      </div>

      <p className="text-indigo-400/40 text-xs mt-8">Every tear tells a story</p>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        // Check if there's a pending friend code from a deep link
        let pendingCode = null;
        try { pendingCode = localStorage.getItem('pendingFriendCode'); } catch {}
        if (pendingCode) {
          try { localStorage.removeItem('pendingFriendCode'); } catch {}
          router.replace(`/friends?add=${encodeURIComponent(pendingCode)}&prompt=1`);
        } else {
          router.replace('/feed');
        }
      } else {
        setLoading(false);
      }
    });

    // Check for error in URL
    const params = new URLSearchParams(window.location.search);
    if (params.get('error')) {
      setError('Sign in failed. Please try again.');
    }
  }, [router]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError('');
    const supabase = getSupabase();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-4xl animate-pulse">💧</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="mb-8 text-center">
        <div className="text-6xl mb-4">💧</div>
        <h1 className="text-4xl font-bold text-white mb-2">Teardrop</h1>
        <p className="text-indigo-300 text-lg">Every tear tells a story</p>
      </div>

      {/* Sign in card */}
      <div className="w-full max-w-sm bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
        <h2 className="text-xl font-semibold text-white text-center mb-6">Welcome</h2>

        <button
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white rounded-xl text-slate-800 font-medium text-sm hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          {signingIn ? 'Redirecting...' : 'Sign in with Google'}
        </button>

        {error && (
          <p className="text-red-400 text-xs text-center mt-4">{error}</p>
        )}

        <p className="text-indigo-400/60 text-xs text-center mt-6">
          By signing in, you agree to our{' '}
          <a href="/terms" className="underline hover:text-indigo-300">Terms</a> and{' '}
          <a href="/privacy" className="underline hover:text-indigo-300">Privacy Policy</a>.
        </p>
      </div>

      <p className="text-indigo-400/40 text-xs mt-8">
        Teardrop v1.0
      </p>
    </div>
  );
}

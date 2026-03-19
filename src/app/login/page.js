'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import Script from 'next/script';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [gsiLoaded, setGsiLoaded] = useState(false);
  const buttonRef = useRef(null);

  const handlePostLogin = useCallback(() => {
    let pendingCode = null;
    try { pendingCode = localStorage.getItem('pendingFriendCode'); } catch {}
    if (pendingCode) {
      try { localStorage.removeItem('pendingFriendCode'); } catch {}
      router.replace(`/friends?add=${encodeURIComponent(pendingCode)}&prompt=1`);
    } else {
      router.replace('/feed');
    }
  }, [router]);

  // Called by Google with the ID token after user picks an account
  const handleCredentialResponse = useCallback(async (response) => {
    setSigningIn(true);
    setError('');
    try {
      const supabase = getSupabase();
      const { error: authError } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: response.credential,
      });
      if (authError) {
        setError(authError.message);
        setSigningIn(false);
      } else {
        handlePostLogin();
      }
    } catch {
      setError('Sign in failed. Please try again.');
      setSigningIn(false);
    }
  }, [handlePostLogin]);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        handlePostLogin();
      } else {
        setLoading(false);
      }
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get('error')) {
      setError('Sign in failed. Please try again.');
    }
  }, [router, handlePostLogin]);

  // Render the Google button once GSI script is loaded and the ref is available
  useEffect(() => {
    if (!gsiLoaded || !GOOGLE_CLIENT_ID || !buttonRef.current) return;
    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleCredentialResponse,
    });

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: 'outline',
      size: 'large',
      width: 340,
      text: 'signin_with',
      shape: 'pill',
    });
  }, [gsiLoaded, handleCredentialResponse]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-4xl animate-pulse">💧</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex flex-col items-center justify-center px-4">
      {GOOGLE_CLIENT_ID && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGsiLoaded(true)}
        />
      )}

      {/* Logo */}
      <div className="mb-8 text-center">
        <div className="text-6xl mb-4">💧</div>
        <h1 className="text-4xl font-bold text-white mb-2">Teardrop</h1>
        <p className="text-indigo-300 text-lg">Every tear tells a story</p>
      </div>

      {/* Sign in card */}
      <div className="w-full max-w-sm bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
        <h2 className="text-xl font-semibold text-white text-center mb-6">Welcome</h2>

        {signingIn ? (
          <div className="flex items-center justify-center gap-3 px-4 py-3 bg-white/80 rounded-xl text-slate-600 font-medium text-sm">
            <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
            Signing in...
          </div>
        ) : GOOGLE_CLIENT_ID && gsiLoaded ? (
          /* Google's own rendered button — opens accounts.google.com popup, never shows Supabase URL */
          <div ref={buttonRef} className="flex justify-center" />
        ) : GOOGLE_CLIENT_ID && !gsiLoaded ? (
          /* Google script still loading */
          <div className="flex items-center justify-center gap-3 px-4 py-3 bg-white rounded-xl text-slate-400 font-medium text-sm">
            <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-400 rounded-full animate-spin" />
            Loading...
          </div>
        ) : (
          /* No Google Client ID configured — show error */
          <p className="text-red-400 text-sm text-center">Google sign-in is not configured.</p>
        )}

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

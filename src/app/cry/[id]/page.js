'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import CryCard from '@/components/CryCard';
import { toggleHug, getHugs, deleteCry } from '@/lib/storage';
import Navbar from '@/components/Navbar';

export default function SingleCryPage() {
  const router = useRouter();
  const params = useParams();
  const cryId = params.id;
  const [cry, setCry] = useState(null);
  const [hugs, setHugs] = useState({});
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function init() {
      const supabase = getSupabase();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setLoading(false);
        return;
      }

      setUserId(session.user.id);

      const { data, error } = await supabase
        .from('cries')
        .select('*, profiles!cries_user_id_fkey(name, emoji, friend_code)')
        .eq('id', cryId)
        .single();

      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setCry({
        id: data.id,
        userName: data.profiles?.name ?? 'Unknown',
        userEmoji: data.profiles?.emoji ?? '😢',
        userFriendCode: data.profiles?.friend_code ?? '',
        userId: data.user_id,
        intensity: data.intensity,
        trigger: data.trigger,
        triggerLabel: data.trigger_label,
        triggerNote: data.trigger_note,
        duration: data.duration,
        moodAfter: data.mood_after,
        location: data.location,
        visibility: data.visibility,
        photo: data.photo_url,
        hugs: data.hug_count || 0,
        createdAt: data.created_at,
      });

      setHugs(await getHugs());
      setLoading(false);
    }
    init();
  }, [cryId]);

  const handleHug = async (id) => {
    const updated = await toggleHug(id);
    setHugs(updated);
  };

  const handleDelete = async (id) => {
    await deleteCry(id);
    router.replace('/feed');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-4xl animate-pulse">💧</div>
      </div>
    );
  }

  // Not logged in — show landing
  if (!userId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex flex-col items-center justify-center px-4">
        <div className="text-6xl mb-4">💧</div>
        <h1 className="text-3xl font-bold text-white mb-2">Teardrop</h1>
        <p className="text-indigo-300 mb-8">Someone shared a moment with you</p>

        <div className="w-full max-w-sm bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 text-center">
          <p className="text-white text-lg mb-6">Sign in to see this cry</p>
          <a
            href="/login"
            className="block w-full px-4 py-3 bg-white rounded-xl text-slate-800 font-medium text-sm hover:bg-slate-50 transition-colors text-center"
          >
            Sign in with Google
          </a>
        </div>

        <p className="text-indigo-400/40 text-xs mt-8">Every tear tells a story</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen pb-24">
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <p className="text-4xl mb-4">😢</p>
          <p className="text-slate-600 dark:text-slate-400">This cry doesn't exist or you don't have permission to see it.</p>
          <a href="/feed" className="inline-block mt-4 text-sm text-indigo-600 dark:text-indigo-400 font-medium">Back to feed</a>
        </div>
        <Navbar />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => router.back()} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
            ← Back
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6">
        {cry && (
          <CryCard
            cry={cry}
            hugged={!!hugs[cry.id]}
            onHug={handleHug}
            isOwn={cry.userId === userId}
            onDelete={handleDelete}
            currentUserId={userId}
          />
        )}
      </div>

      <Navbar />
    </div>
  );
}

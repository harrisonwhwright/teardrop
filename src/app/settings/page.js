'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, saveUser, clearAllData } from '@/lib/storage';
import ConfirmDialog from '@/components/ConfirmDialog';
import Navbar from '@/components/Navbar';

const EMOJI_OPTIONS = ['😢', '🥺', '💧', '🌸', '🌙', '🦋', '🎭', '🌊', '🎵', '💜', '🌧️', '✨'];

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [settings, setSettings] = useState({ darkMode: false });
  const [saved, setSaved] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
        return;
      }
      setUser(u);
      setName(u.name);
      setEmoji(u.emoji);
      const darkMode = localStorage.getItem('teardrop_dark_mode') === 'true';
      setSettings({ darkMode });
      setReady(true);
    }
    init();
  }, [router]);

  const handleSaveProfile = async () => {
    if (!name.trim()) return;
    await saveUser({ name: name.trim(), emoji });
    setUser(prev => ({ ...prev, name: name.trim(), emoji }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleDarkMode = () => {
    const next = { ...settings, darkMode: !settings.darkMode };
    setSettings(next);
    localStorage.setItem('teardrop_dark_mode', String(next.darkMode));
    document.documentElement.classList.toggle('dark', next.darkMode);
  };

  const handleLogout = async () => {
    setShowLogout(false);
    await clearAllData();
    router.replace('/login');
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <a href="/profile" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">←</a>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">Settings</h1>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Edit Profile */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Edit Profile</h2>

          <div className="mb-4">
            <label className="block text-xs text-slate-500 mb-1.5">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="mb-4">
            <label className="block text-xs text-slate-500 mb-1.5">Avatar</label>
            <div className="grid grid-cols-6 gap-2">
              {EMOJI_OPTIONS.map(e => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEmoji(e)}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                    emoji === e
                      ? 'bg-indigo-100 dark:bg-indigo-900 ring-2 ring-indigo-400 scale-110'
                      : 'bg-slate-50 dark:bg-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs text-slate-500 mb-1.5">Friend Code</label>
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-mono text-slate-500">
              {user?.friendCode} <span className="text-xs text-slate-400">(cannot be changed)</span>
            </div>
          </div>

          <button
            onClick={handleSaveProfile}
            className="w-full py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors"
          >
            {saved ? '✓ Saved!' : 'Save Profile'}
          </button>
        </div>

        {/* Appearance */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Appearance</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-700 dark:text-slate-300">Dark Mode</p>
              <p className="text-xs text-slate-400">Easier on the eyes at night</p>
            </div>
            <button
              onClick={toggleDarkMode}
              className={`relative w-12 h-7 rounded-full transition-colors ${
                settings.darkMode ? 'bg-indigo-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${
                  settings.darkMode ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* About */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">About Teardrop</h2>
          <p className="text-sm text-slate-500 mb-1">Version 1.0</p>
          <p className="text-sm text-slate-500">Every tear tells a story. 💧</p>
        </div>

        {/* Sign Out */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <button
            onClick={() => setShowLogout(true)}
            className="w-full py-3 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors"
          >
            Sign Out
          </button>
          <p className="text-xs text-slate-400 text-center mt-2">Your data is saved securely in the cloud.</p>
        </div>
      </div>

      <Navbar />

      <ConfirmDialog
        open={showLogout}
        title="Sign out?"
        message="You can sign back in anytime — your data will be right here waiting."
        confirmLabel="Sign Out"
        danger
        onConfirm={handleLogout}
        onCancel={() => setShowLogout(false)}
      />
    </div>
  );
}

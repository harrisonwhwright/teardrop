'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, saveUser, clearAllData, deleteAccount, getMyCries } from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';
import { exportAsCSV, exportAsJSON } from '@/lib/export';
import { requestPushPermission, isPushSupported } from '@/lib/pushNotifications';
import ConfirmDialog from '@/components/ConfirmDialog';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import Link from 'next/link';
import { toast } from 'sonner';

const EMOJI_OPTIONS = ['😢', '🥺', '💧', '🌸', '🌙', '🦋', '🎭', '🌊', '🎵', '💜', '🌧️', '✨'];

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [bio, setBio] = useState('');
  const [settings, setSettings] = useState({ darkMode: false });
  const [saved, setSaved] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [ready, setReady] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [notifPrefs, setNotifPrefs] = useState({
    notif_friend_request: true,
    notif_friend_accepted: true,
    notif_hug: true,
    notif_comment: true,
  });
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushPermission, setPushPermission] = useState('default');
  const [exporting, setExporting] = useState(false);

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
      setBio(u.bio || '');
      const { data: { user: authUser } } = await getSupabase().auth.getUser();
      setUserEmail(authUser?.email || '');
      const darkMode = localStorage.getItem('teardrop_dark_mode') === 'true';
      setSettings({ darkMode });
      setNotifPrefs({
        notif_friend_request: localStorage.getItem('notif_friend_request') !== 'false',
        notif_friend_accepted: localStorage.getItem('notif_friend_accepted') !== 'false',
        notif_hug: localStorage.getItem('notif_hug') !== 'false',
        notif_comment: localStorage.getItem('notif_comment') !== 'false',
      });
      if (isPushSupported()) {
        setPushPermission(Notification.permission);
        setPushEnabled(localStorage.getItem('teardrop_push_enabled') === 'true');
      }
      setReady(true);
    }
    init();
  }, [router]);

  const handleSaveProfile = async () => {
    if (!name.trim()) return;
    await saveUser({ name: name.trim(), emoji, bio: bio.trim() });
    setUser(prev => ({ ...prev, name: name.trim(), emoji, bio: bio.trim() }));
    setSaved(true);
    toast.success('Profile saved!');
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

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount();
      router.replace('/login');
    } catch {
      toast.error('Failed to delete account. Please try again.');
    }
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Settings" backHref="/profile" />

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
            <label className="block text-xs text-slate-500 mb-1.5">Bio</label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Tell others a bit about yourself..."
              maxLength={300}
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
            />
            <p className="text-xs text-slate-400 text-right mt-1">{bio.length}/300</p>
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

        {/* Notification Preferences */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Notifications</h2>
          <div className="space-y-3">
            {[
              { key: 'notif_friend_request', label: 'Friend requests', desc: 'When someone sends you a request' },
              { key: 'notif_friend_accepted', label: 'Friend accepted', desc: 'When your request is accepted' },
              { key: 'notif_hug', label: 'Hugs', desc: 'When someone hugs your cry' },
              { key: 'notif_comment', label: 'Comments', desc: 'When someone comments on your cry' },
            ].map(pref => {
              const enabled = notifPrefs[pref.key];
              return (
                <div key={pref.key} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{pref.label}</p>
                    <p className="text-xs text-slate-400">{pref.desc}</p>
                  </div>
                  <button
                    onClick={() => {
                      const next = !enabled;
                      localStorage.setItem(pref.key, String(next));
                      setNotifPrefs(prev => ({ ...prev, [pref.key]: next }));
                      toast.success(`${pref.label} notifications ${next ? 'enabled' : 'disabled'}`);
                    }}
                    className={`relative w-12 h-7 rounded-full transition-colors ${
                      enabled ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${
                        enabled ? 'translate-x-5' : ''
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Push Notifications */}
        {isPushSupported() && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Push Notifications</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-700 dark:text-slate-300">Browser Notifications</p>
                <p className="text-xs text-slate-500">
                  {pushPermission === 'granted' ? 'Enabled — you\'ll get alerts when the app is in the background' :
                   pushPermission === 'denied' ? 'Blocked — enable in browser settings' :
                   'Get notified even when the app is closed'}
                </p>
              </div>
              <button
                onClick={async () => {
                  if (pushPermission === 'denied') {
                    toast.error('Notifications blocked. Please enable in browser settings.');
                    return;
                  }
                  if (!pushEnabled) {
                    const granted = await requestPushPermission();
                    if (granted) {
                      setPushEnabled(true);
                      setPushPermission('granted');
                      localStorage.setItem('teardrop_push_enabled', 'true');
                      // Register service worker
                      if ('serviceWorker' in navigator) {
                        navigator.serviceWorker.register('/sw.js').catch(() => {});
                      }
                      toast.success('Push notifications enabled!');
                    } else {
                      setPushPermission(Notification.permission);
                      toast.error('Permission not granted');
                    }
                  } else {
                    setPushEnabled(false);
                    localStorage.setItem('teardrop_push_enabled', 'false');
                    toast.success('Push notifications disabled');
                  }
                }}
                disabled={pushPermission === 'denied'}
                className={`relative w-12 h-7 rounded-full transition-colors ${
                  pushEnabled && pushPermission === 'granted' ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-600'
                } ${pushPermission === 'denied' ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${
                    pushEnabled && pushPermission === 'granted' ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* Your Data */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Your Data</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Download all your cry data</p>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                setExporting(true);
                try {
                  const cries = await getMyCries();
                  if (cries.length === 0) { toast('No data to export'); return; }
                  exportAsCSV(cries);
                  toast.success('CSV downloaded!');
                } finally { setExporting(false); }
              }}
              disabled={exporting}
              className="flex-1 py-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl text-sm font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors disabled:opacity-50"
            >
              Export CSV
            </button>
            <button
              onClick={async () => {
                setExporting(true);
                try {
                  const cries = await getMyCries();
                  if (cries.length === 0) { toast('No data to export'); return; }
                  exportAsJSON(cries);
                  toast.success('JSON downloaded!');
                } finally { setExporting(false); }
              }}
              disabled={exporting}
              className="flex-1 py-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl text-sm font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors disabled:opacity-50"
            >
              Export JSON
            </button>
          </div>
        </div>

        {/* About */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">About Teardrop</h2>
          <p className="text-sm text-slate-500 mb-1">Version 1.0</p>
          <p className="text-sm text-slate-500">Every tear tells a story. 💧</p>
        </div>

        {userEmail === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'harrisonwhwright@gmail.com') && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-amber-100 dark:border-amber-900">
            <h2 className="text-sm font-semibold text-amber-600 dark:text-amber-400 mb-2">Admin</h2>
            <Link href="/admin" className="block text-sm text-indigo-600 dark:text-indigo-400 hover:underline">
              View Reports Dashboard
            </Link>
          </div>
        )}

        {/* Links */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Legal</h2>
          <div className="space-y-2">
            <a href="/privacy" className="block text-sm text-indigo-600 dark:text-indigo-400 hover:underline">Privacy Policy</a>
            <a href="/terms" className="block text-sm text-indigo-600 dark:text-indigo-400 hover:underline">Terms of Service</a>
          </div>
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

        {/* Delete Account */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-red-100 dark:border-red-900">
          <h2 className="text-sm font-semibold text-red-600 dark:text-red-400 mb-2">Danger Zone</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Permanently delete your account and all data. This cannot be undone.
          </p>
          <button
            onClick={() => setShowDeleteAccount(true)}
            className="w-full py-3 bg-white dark:bg-slate-700 border-2 border-red-500 text-red-600 dark:text-red-400 rounded-xl text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            Delete My Account
          </button>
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

      {/* Delete Account Modal */}
      {showDeleteAccount && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-xl border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-red-600 dark:text-red-400 mb-2">Delete Account</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
              This will <strong>permanently</strong> delete your account, all cries, photos, friends, and comments. This action cannot be undone.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
              Type <strong>DELETE</strong> to confirm:
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-200 mb-4"
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setShowDeleteAccount(false); setDeleteConfirmText(''); }}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'DELETE'}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

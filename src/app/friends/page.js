'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getUser, getFriends, removeFriend, getFriendRequests, sendFriendRequest, acceptFriendRequest, declineFriendRequest, cancelFriendRequest, getFriendActivity } from '@/lib/storage';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import ConfirmDialog from '@/components/ConfirmDialog';
import { toast } from 'sonner';
import Link from 'next/link';

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function FriendsPage() {
  return (
    <Suspense fallback={null}>
      <FriendsContent />
    </Suspense>
  );
}

function FriendsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [friendCode, setFriendCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [ready, setReady] = useState(false);
  const [removingFriend, setRemovingFriend] = useState(null);
  const [deepLinkPrompt, setDeepLinkPrompt] = useState(null);
  const [activity, setActivity] = useState({});

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
        return;
      }
      setUser(u);
      const currentFriends = await getFriends();
      setFriends(currentFriends);
      const currentRequests = await getFriendRequests();
      setRequests(currentRequests);
      setActivity(await getFriendActivity());
      setReady(true);

      // Handle deep link ?add=TD-XXXX
      const addCode = searchParams.get('add');
      const isPrompt = searchParams.get('prompt') === '1';
      if (addCode) {
        const raw = addCode.toUpperCase().replace('TD-', '').replace(/[^A-Z0-9]/g, '');
        if (raw.length === 4) {
          const fullCode = 'TD-' + raw;
          const alreadyFriend = currentFriends.some(f => f.friendCode === fullCode);
          const alreadyRequested = currentRequests.some(r => r.friendCode === fullCode);
          const isSelf = fullCode === u?.friendCode;

          if (isPrompt && !alreadyFriend && !alreadyRequested && !isSelf) {
            setDeepLinkPrompt(fullCode);
          }
          setFriendCode(raw);
        }
      }

      // Clear any pending friend code from localStorage
      try { localStorage.removeItem('pendingFriendCode'); } catch {}
    }
    init();
  }, [router, searchParams]);

  const handleSendRequest = async () => {
    setError('');
    setSuccess('');
    const raw = friendCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (!raw) return;

    const code = 'TD-' + raw;

    if (code === user?.friendCode) {
      setError("That's your own code!");
      return;
    }

    if (raw.length !== 4) {
      setError('Enter 4 characters (e.g. A1B2)');
      return;
    }

    const result = await sendFriendRequest(code);

    if (result.error) {
      setError(result.error);
      toast.error(result.error);
    } else {
      setRequests(result.requests);
      setFriendCode('');
      setSuccess('Friend request sent!');
      toast.success('Friend request sent!');
      setTimeout(() => setSuccess(''), 4000);
    }
  };

  const handleAccept = async (friendCode) => {
    const result = await acceptFriendRequest(friendCode);
    setFriends(result.friends);
    setRequests(result.requests);
    toast.success('Friend request accepted!');
  };

  const handleDecline = async (friendCode) => {
    const updated = await declineFriendRequest(friendCode);
    setRequests(updated);
    toast('Request declined');
  };

  const handleCancel = async (friendCode) => {
    const updated = await cancelFriendRequest(friendCode);
    setRequests(updated);
    toast('Request cancelled');
  };

  const handleRemoveFriend = async () => {
    if (!removingFriend) return;
    const updated = await removeFriend(removingFriend);
    setFriends(updated);
    setRemovingFriend(null);
    toast.success('Friend removed');
  };

  const copyCode = async () => {
    const text = `💧 Add me on Teardrop!\nFriend Code: ${user?.friendCode}\n${window.location.origin}/add/${user?.friendCode}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  if (!ready) return null;

  const incomingRequests = requests.filter(r => r.direction === 'incoming' && r.status === 'pending');
  const outgoingRequests = requests.filter(r => r.direction === 'outgoing' && r.status === 'pending');

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Friends" subtitle="Share your tears with people who care" />

      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Deep link friend request prompt */}
        {deepLinkPrompt && (
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-5 text-white shadow-lg animate-in">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">👋</span>
              <div>
                <p className="font-semibold text-sm">Someone invited you!</p>
                <p className="text-indigo-100 text-xs">They shared their friend code with you</p>
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-xl px-4 py-3 text-center mb-4">
              <p className="text-xs text-indigo-100 mb-1">Friend Code</p>
              <p className="text-xl font-bold font-mono tracking-wider">{deepLinkPrompt}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const result = await sendFriendRequest(deepLinkPrompt);
                  if (result.error) {
                    setError(result.error);
                  } else {
                    setRequests(result.requests);
                    setFriendCode('');
                    setSuccess('Friend request sent!');
                    setTimeout(() => setSuccess(''), 4000);
                  }
                  setDeepLinkPrompt(null);
                }}
                className="flex-1 py-2.5 bg-white text-indigo-600 rounded-xl font-semibold text-sm hover:bg-indigo-50 transition-colors"
              >
                Send Friend Request
              </button>
              <button
                onClick={() => setDeepLinkPrompt(null)}
                className="px-4 py-2.5 bg-white/20 text-white rounded-xl text-sm font-medium hover:bg-white/30 transition-colors"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* Your Friend Code */}
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950 rounded-2xl p-5 border border-indigo-100 dark:border-indigo-800">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Your Friend Code</p>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl px-4 py-3 font-mono text-lg font-bold text-indigo-600 dark:text-indigo-400 tracking-wider text-center border border-indigo-100 dark:border-indigo-800">
              {user?.friendCode}
            </div>
            <button
              onClick={copyCode}
              className="px-4 py-3 bg-indigo-600 text-white rounded-xl font-medium text-sm hover:bg-indigo-700 transition-colors"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Share this code with friends so they can add you</p>
        </div>

        {/* Add Friend */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Send Friend Request</p>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-400 dark:text-slate-500 pointer-events-none">TD-</span>
              <input
                type="text"
                value={friendCode}
                onChange={e => setFriendCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="XXXX"
                className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-mono uppercase placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200"
                maxLength={4}
              />
            </div>
            <button
              onClick={handleSendRequest}
              className="px-5 py-3 bg-indigo-600 text-white rounded-xl font-medium text-sm hover:bg-indigo-700 transition-colors"
            >
              Send
            </button>
          </div>
          {error && <p className="text-xs text-red-500 mt-2">{error}</p>}
          {success && <p className="text-xs text-green-600 dark:text-green-400 mt-2">{success}</p>}
        </div>

        {/* Incoming Friend Requests */}
        {incomingRequests.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Friend Requests ({incomingRequests.length})
            </p>
            <div className="space-y-2">
              {incomingRequests.map(req => (
                <div
                  key={req.friendCode}
                  className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-indigo-100 dark:border-indigo-800 flex items-center gap-3"
                >
                  <span className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center text-lg">
                    {req.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{req.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{req.friendCode}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleAccept(req.friendCode)}
                      className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs font-medium hover:bg-green-600 transition-colors"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleDecline(req.friendCode)}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Outgoing Requests */}
        {outgoingRequests.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Pending Sent Requests ({outgoingRequests.length})
            </p>
            <div className="space-y-2">
              {outgoingRequests.map(req => (
                <div
                  key={req.friendCode}
                  className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 flex items-center gap-3"
                >
                  <span className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-full flex items-center justify-center text-lg">
                    {req.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{req.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{req.friendCode}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-amber-500 dark:text-amber-400">Pending</span>
                    <button
                      onClick={() => handleCancel(req.friendCode)}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Friends List */}
        <div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Your Friends {friends.length > 0 && `(${friends.length})`}
          </p>
          {friends.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No friends yet. Send a friend request above!
            </p>
          ) : (
            <div className="space-y-2">
              {friends.map(friend => (
                <div
                  key={friend.friendCode}
                  className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 flex items-center gap-3"
                >
                  <Link href={`/user/${friend.friendCode}`} className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center text-lg hover:ring-2 hover:ring-indigo-300 transition-all">
                    {friend.emoji}
                  </Link>
                  <Link href={`/user/${friend.friendCode}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{friend.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{friend.friendCode}</p>
                    {activity[friend.friendCode] && (
                      <p className="text-xs text-indigo-400">
                        Last cried {timeAgo(activity[friend.friendCode])}
                      </p>
                    )}
                  </Link>
                  <button
                    onClick={() => setRemovingFriend(friend.friendCode)}
                    className="px-3 py-1.5 bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 rounded-lg text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Navbar />

      <ConfirmDialog
        open={!!removingFriend}
        title="Remove friend?"
        message="They won't be able to see your friends-only cries anymore."
        confirmLabel="Remove"
        danger
        onConfirm={handleRemoveFriend}
        onCancel={() => setRemovingFriend(null)}
      />
    </div>
  );
}

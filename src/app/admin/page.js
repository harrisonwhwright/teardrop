'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser } from '@/lib/storage';
import { getSupabase } from '@/lib/supabase';
import PageHeader from '@/components/PageHeader';
import { toast } from 'sonner';

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'harrisonwhwright@gmail.com';

export default function AdminPage() {
  const router = useRouter();
  const [reports, setReports] = useState([]);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }

      // Check if user is admin
      const { data: { user: authUser } } = await getSupabase().auth.getUser();
      if (authUser?.email !== ADMIN_EMAIL) {
        router.replace('/feed');
        return;
      }
      setIsAdmin(true);

      // Fetch reports (no FK join — reports references auth.users, not profiles)
      const { data: rawReports, error: fetchError } = await getSupabase()
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (fetchError) {
        console.error('Failed to fetch reports:', fetchError);
        toast.error('Failed to load reports: ' + fetchError.message);
      }

      // Look up profile info for reporter and reported user IDs
      const userIds = new Set();
      (rawReports || []).forEach(r => {
        if (r.reporter_id) userIds.add(r.reporter_id);
        if (r.reported_user_id) userIds.add(r.reported_user_id);
      });
      const profileMap = {};
      if (userIds.size > 0) {
        const { data: profiles } = await getSupabase()
          .from('profiles')
          .select('id, name, emoji, friend_code')
          .in('id', [...userIds]);
        (profiles || []).forEach(p => { profileMap[p.id] = p; });
      }

      // Attach profile info to reports
      const enrichedReports = (rawReports || []).map(r => ({
        ...r,
        reporter: profileMap[r.reporter_id] || null,
        reported: profileMap[r.reported_user_id] || null,
      }));
      setReports(enrichedReports);
      setReady(true);
    }
    init();
  }, [router]);

  const handleResolve = async (id) => {
    await getSupabase().from('reports').update({ resolved: true }).eq('id', id);
    setReports(prev => prev.map(r => r.id === id ? { ...r, resolved: true } : r));
    toast.success('Report resolved');
  };

  const handleDelete = async (id) => {
    await getSupabase().from('reports').delete().eq('id', id);
    setReports(prev => prev.filter(r => r.id !== id));
    toast.success('Report deleted');
  };

  const handleBlockUser = async (report) => {
    const reportedUserId = report.reported_user_id;
    if (!reportedUserId) { toast.error('No user to block'); return; }
    // Insert block record (admin-level block)
    const { error } = await getSupabase()
      .from('blocks')
      .upsert({ blocker_id: report.reporter_id, blocked_id: reportedUserId });
    if (error) {
      toast.error('Failed to block user');
      return;
    }
    await handleResolve(report.id);
    toast.success(`Blocked ${report.reported?.name || 'user'}`);
  };

  const handleDeleteContent = async (report) => {
    const reportedUserId = report.reported_user_id;
    if (!reportedUserId) { toast.error('No content to delete'); return; }
    // Delete all cries from the reported user
    const { error } = await getSupabase()
      .from('cries')
      .delete()
      .eq('user_id', reportedUserId);
    if (error) {
      toast.error('Failed to delete content');
      return;
    }
    await handleResolve(report.id);
    toast.success(`Deleted all content from ${report.reported?.name || 'user'}`);
  };

  if (!ready || !isAdmin) return null;

  const pending = reports.filter(r => !r.resolved);
  const resolved = reports.filter(r => r.resolved);

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Admin Dashboard" subtitle={`${pending.length} pending reports`} backHref="/feed" />

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {pending.length === 0 && (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">✅</span>
            <p className="text-slate-500 dark:text-slate-400">No pending reports</p>
          </div>
        )}

        {pending.map(report => (
          <div key={report.id} className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-red-100 dark:border-red-900 shadow-sm">
            <div className="flex items-start gap-3 mb-3">
              <span className="text-2xl">🚩</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {report.reporter?.emoji} {report.reporter?.name}
                  <span className="text-slate-400 font-normal"> reported </span>
                  {report.reported?.emoji} {report.reported?.name}
                </p>
                <p className="text-xs text-slate-400 font-mono">
                  Reporter: {report.reporter?.friend_code} → Reported: {report.reported?.friend_code}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(report.created_at).toLocaleString()}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 rounded-lg p-3 mb-3">
              {report.reason}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => handleResolve(report.id)}
                className="flex-1 py-2 bg-green-500 text-white rounded-xl text-sm font-medium hover:bg-green-600 transition-colors"
              >
                Resolve
              </button>
              <button
                onClick={() => handleBlockUser(report)}
                className="flex-1 py-2 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 transition-colors"
              >
                Block User
              </button>
              <button
                onClick={() => handleDeleteContent(report)}
                className="flex-1 py-2 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600 transition-colors"
              >
                Delete Content
              </button>
            </div>
            <button
              onClick={() => handleDelete(report.id)}
              className="w-full mt-2 py-1.5 text-xs text-slate-400 hover:text-red-500 transition-colors"
            >
              Dismiss Report
            </button>
          </div>
        ))}

        {resolved.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3 mt-6">Resolved ({resolved.length})</h3>
            {resolved.map(report => (
              <div key={report.id} className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 border border-slate-100 dark:border-slate-700 mb-2 opacity-60">
                <p className="text-xs text-slate-500">
                  {report.reporter?.name} reported {report.reported?.name} — {report.reason}
                </p>
                <p className="text-xs text-slate-400">{new Date(report.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

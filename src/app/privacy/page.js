'use client';

import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link href="/login" className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline">&larr; Back</Link>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mt-4 mb-6">Privacy Policy</h1>
        <div className="prose prose-slate dark:prose-invert prose-sm max-w-none space-y-4">
          <p className="text-slate-600 dark:text-slate-300"><strong>Last updated:</strong> March 2026</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">What We Collect</h2>
          <p className="text-slate-600 dark:text-slate-300">When you sign in with Google, we receive your name, email address, and profile picture. We use this only for authentication and to create your Teardrop profile.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">What You Share</h2>
          <p className="text-slate-600 dark:text-slate-300">Any cries you log, photos you upload, comments, and friend connections are stored securely in our database. You control the visibility of each cry (private, friends-only, or public).</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">How We Store Data</h2>
          <p className="text-slate-600 dark:text-slate-300">Your data is stored in Supabase (PostgreSQL) with row-level security. Photos are stored in Supabase Storage. All data is transmitted over HTTPS.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Data Sharing</h2>
          <p className="text-slate-600 dark:text-slate-300">We do not sell, share, or provide your personal data to third parties. Your data is only visible to you and, where you choose, your friends on Teardrop.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Data Deletion</h2>
          <p className="text-slate-600 dark:text-slate-300">You can delete your account at any time from Settings. This permanently removes all your data including cries, photos, comments, and friend connections.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Cookies</h2>
          <p className="text-slate-600 dark:text-slate-300">We use essential cookies only for authentication. We do not use tracking cookies or analytics.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Contact</h2>
          <p className="text-slate-600 dark:text-slate-300">For privacy questions, reach out via the project&apos;s GitHub repository.</p>
        </div>
      </div>
    </div>
  );
}

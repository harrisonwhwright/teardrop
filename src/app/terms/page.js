'use client';

import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link href="/login" className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline">&larr; Back</Link>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mt-4 mb-6">Terms of Service</h1>
        <div className="prose prose-slate dark:prose-invert prose-sm max-w-none space-y-4">
          <p className="text-slate-600 dark:text-slate-300"><strong>Last updated:</strong> March 2026</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Acceptance</h2>
          <p className="text-slate-600 dark:text-slate-300">By using Teardrop, you agree to these terms. If you don&apos;t agree, please don&apos;t use the service.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">What Teardrop Is</h2>
          <p className="text-slate-600 dark:text-slate-300">Teardrop is a social platform for logging and sharing emotional experiences. It is not a substitute for professional mental health support. If you are in crisis, please contact a mental health professional or crisis helpline.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Your Content</h2>
          <p className="text-slate-600 dark:text-slate-300">You own everything you post. By posting, you grant Teardrop a license to display your content to the audience you choose. You can delete your content at any time.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Community Standards</h2>
          <p className="text-slate-600 dark:text-slate-300">Be kind and supportive. Do not post harmful, abusive, or illegal content. Do not harass other users. Violations may result in account removal.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Account</h2>
          <p className="text-slate-600 dark:text-slate-300">You are responsible for your account. One account per person. You can delete your account at any time from Settings.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Availability</h2>
          <p className="text-slate-600 dark:text-slate-300">Teardrop is provided &quot;as is&quot;. We don&apos;t guarantee uptime or that the service will always be available. We may modify or discontinue the service at any time.</p>

          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Liability</h2>
          <p className="text-slate-600 dark:text-slate-300">Teardrop is not liable for any damages arising from your use of the service. Use at your own risk.</p>
        </div>
      </div>
    </div>
  );
}

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <span className="text-7xl block mb-6">💧</span>
        <h1 className="text-3xl font-bold text-white mb-3">Page Not Found</h1>
        <p className="text-indigo-200 mb-8">
          Looks like this tear got lost. Let&apos;s get you back.
        </p>
        <Link
          href="/feed"
          className="inline-block px-8 py-3 bg-white text-indigo-900 font-semibold rounded-2xl hover:bg-indigo-50 transition-all shadow-xl"
        >
          Back to Feed
        </Link>
      </div>
    </div>
  );
}

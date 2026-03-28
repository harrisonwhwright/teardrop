'use client';

export default function ErrorFallback({ error, reset }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-900">
      <div className="max-w-sm w-full bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-8 text-center">
        <span className="text-5xl block mb-4">😢</span>
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">
          Something went wrong
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          An unexpected error occurred. Don&apos;t worry, your data is safe.
        </p>
        {process.env.NODE_ENV === 'development' && error?.message && (
          <pre className="text-xs text-left bg-slate-50 dark:bg-slate-900 text-red-500 rounded-xl p-3 mb-4 overflow-auto max-h-32 border border-slate-200 dark:border-slate-700">
            {error.message}
          </pre>
        )}
        <button
          onClick={reset}
          className="w-full py-3 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}

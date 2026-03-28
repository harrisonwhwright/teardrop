export default function EmptyState({ emoji, title, subtitle, action }) {
  return (
    <div className="text-center py-16">
      {emoji && <span className="text-5xl block mb-4">{emoji}</span>}
      <p className="text-slate-500 dark:text-slate-400 font-medium">{title}</p>
      {subtitle && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

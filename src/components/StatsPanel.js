'use client';

export default function StatsPanel({ stats }) {
  const statCards = [
    { label: 'Total Cries', value: stats.totalCries, emoji: '💧' },
    { label: 'Day Streak', value: stats.streak, emoji: '🔥' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {statCards.map(card => (
        <div
          key={card.label}
          className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700"
        >
          <span className="text-2xl">{card.emoji}</span>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-200 mt-1">{card.value}</p>
          <p className="text-xs text-slate-400">{card.label}</p>
        </div>
      ))}
    </div>
  );
}

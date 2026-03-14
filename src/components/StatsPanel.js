'use client';

import { useState, useEffect } from 'react';
import { TRIGGERS } from '@/lib/stats';
import { getCustomTriggers } from '@/lib/storage';

export default function StatsPanel({ stats }) {
  const [customTriggers, setCustomTriggers] = useState([]);

  useEffect(() => {
    getCustomTriggers().then(t => setCustomTriggers(t || []));
  }, []);

  // Check default triggers first, then custom triggers
  let triggerInfo = TRIGGERS.find(t => t.id === stats.topTrigger);
  if (!triggerInfo) {
    triggerInfo = customTriggers.find(t => t.id === stats.topTrigger);
  }
  // Handle custom "other" triggers (custom_something)
  if (!triggerInfo && stats.topTrigger && stats.topTrigger.startsWith('custom_')) {
    const label = stats.topTrigger.replace(/^custom_/, '').replace(/_/g, ' ');
    triggerInfo = { label: label.charAt(0).toUpperCase() + label.slice(1), emoji: '🏷️' };
  }

  const statCards = [
    { label: 'Total Cries', value: stats.totalCries, emoji: '💧' },
    { label: 'Day Streak', value: stats.streak, emoji: '🔥' },
    { label: 'Avg Intensity', value: stats.avgIntensity, emoji: '📊' },
    { label: 'Top Trigger', value: triggerInfo?.label || stats.topTrigger || '-', emoji: triggerInfo?.emoji || '💭' },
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

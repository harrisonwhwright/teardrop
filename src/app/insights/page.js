'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getMyCries, getUser } from '@/lib/storage';
import { TRIGGERS, MOODS_AFTER, INTENSITY_LABELS, DURATIONS } from '@/lib/stats';
import Navbar from '@/components/Navbar';
import { InsightsSkeleton } from '@/components/Skeleton';

function BarChart({ data, colorClass = 'bg-indigo-500' }) {
  if (!data.length) return null;
  const max = Math.max(...data.map(d => d.value));
  return (
    <div className="space-y-2">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="text-xs w-20 text-slate-500 dark:text-slate-400 truncate text-right">{item.label}</span>
          <div className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-full h-5 overflow-hidden">
            <div
              className={`${colorClass} h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2`}
              style={{ width: max > 0 ? `${Math.max((item.value / max) * 100, 8)}%` : '0%' }}
            >
              <span className="text-[10px] font-bold text-white">{item.value}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function WeekdayChart({ cries }) {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const counts = new Array(7).fill(0);
  cries.forEach(c => {
    const day = new Date(c.createdAt).getDay();
    counts[day]++;
  });
  const max = Math.max(...counts);
  return (
    <div className="flex items-end justify-between gap-1 h-24">
      {dayNames.map((name, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full flex flex-col items-center justify-end h-16">
            <div
              className="w-full max-w-[24px] bg-indigo-400 dark:bg-indigo-500 rounded-t-md transition-all duration-500"
              style={{ height: max > 0 ? `${Math.max((counts[i] / max) * 100, 4)}%` : '4%' }}
            />
          </div>
          <span className="text-[10px] text-slate-400">{name}</span>
        </div>
      ))}
    </div>
  );
}

function TimeOfDayChart({ cries }) {
  const periods = [
    { label: 'Morning', range: [6, 12], emoji: '🌅' },
    { label: 'Afternoon', range: [12, 17], emoji: '☀️' },
    { label: 'Evening', range: [17, 21], emoji: '🌆' },
    { label: 'Night', range: [21, 6], emoji: '🌙' },
  ];
  const counts = periods.map(p => {
    const count = cries.filter(c => {
      const hour = new Date(c.createdAt).getHours();
      if (p.label === 'Night') return hour >= 21 || hour < 6;
      return hour >= p.range[0] && hour < p.range[1];
    }).length;
    return { label: `${p.emoji} ${p.label}`, value: count };
  });
  return <BarChart data={counts} colorClass="bg-purple-500" />;
}

export default function InsightsPage() {
  const router = useRouter();
  const [cries, setCries] = useState([]);
  const [ready, setReady] = useState(false);
  const [timeRange, setTimeRange] = useState('all');

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }
      setCries(await getMyCries());
      setReady(true);
    }
    init();
  }, [router]);

  if (!ready) return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 pt-4 pb-3">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">📊 Insights</h1>
          <p className="text-xs text-slate-400 mb-3">Understand your emotional patterns</p>
        </div>
      </div>
      <div className="max-w-lg mx-auto px-4 py-4"><InsightsSkeleton /></div>
      <Navbar />
    </div>
  );

  const now = Date.now();
  const filteredCries = cries.filter(c => {
    if (timeRange === 'all') return true;
    const age = now - new Date(c.createdAt).getTime();
    if (timeRange === '7d') return age < 7 * 86400000;
    if (timeRange === '30d') return age < 30 * 86400000;
    if (timeRange === '90d') return age < 90 * 86400000;
    return true;
  });

  const triggerCounts = {};
  filteredCries.forEach(c => { triggerCounts[c.trigger] = (triggerCounts[c.trigger] || 0) + 1; });
  const triggerData = Object.entries(triggerCounts).map(([id, count]) => {
    const known = TRIGGERS.find(t => t.id === id);
    const label = known ? `${known.emoji} ${known.label}` : `🏷️ ${id.replace(/^custom_/, '').replace(/_/g, ' ')}`;
    return { label, value: count };
  }).filter(d => d.value > 0).sort((a, b) => b.value - a.value);

  const intensityCounts = [0, 0, 0, 0, 0, 0];
  filteredCries.forEach(c => { intensityCounts[c.intensity] = (intensityCounts[c.intensity] || 0) + 1; });
  const intensityData = [1, 2, 3, 4, 5].map(i => ({
    label: `💧${i} ${INTENSITY_LABELS[i]}`,
    value: intensityCounts[i] || 0,
  }));

  const moodCounts = {};
  filteredCries.forEach(c => { moodCounts[c.moodAfter] = (moodCounts[c.moodAfter] || 0) + 1; });
  const moodData = MOODS_AFTER.map(m => ({
    label: `${m.emoji} ${m.label}`,
    value: moodCounts[m.id] || 0,
  })).filter(d => d.value > 0);

  const durationCounts = {};
  filteredCries.forEach(c => { durationCounts[c.duration] = (durationCounts[c.duration] || 0) + 1; });
  const durationData = DURATIONS.map(d => ({
    label: `${d.emoji} ${d.label}`,
    value: durationCounts[d.id] || 0,
  })).filter(d => d.value > 0);

  const avgIntensity = filteredCries.length > 0
    ? (filteredCries.reduce((s, c) => s + c.intensity, 0) / filteredCries.length).toFixed(1)
    : '0';
  const topTrigger = triggerData[0];
  const photoCount = filteredCries.filter(c => c.photo).length;
  const photoPct = filteredCries.length > 0 ? Math.round((photoCount / filteredCries.length) * 100) : 0;

  const ranges = [
    { id: 'all', label: 'All Time' },
    { id: '7d', label: '7 Days' },
    { id: '30d', label: '30 Days' },
    { id: '90d', label: '90 Days' },
  ];

  return (
    <div className="min-h-screen pb-24">
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800 z-40">
        <div className="max-w-lg mx-auto px-4 pt-4 pb-3">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">📊 Insights</h1>
          <p className="text-xs text-slate-400 mb-3">Understand your emotional patterns</p>
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
            {ranges.map(r => (
              <button
                key={r.id}
                onClick={() => setTimeRange(r.id)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                  timeRange === r.id
                    ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-5">
        {filteredCries.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">📊</span>
            <p className="text-slate-500 dark:text-slate-400">No data yet for this period.</p>
            <p className="text-sm text-slate-400">Log some cries to see your emotional patterns!</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 text-center">
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{filteredCries.length}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Total Cries</p>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 text-center">
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{avgIntensity}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Avg Intensity</p>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 text-center">
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{photoPct}%</p>
                <p className="text-[10px] text-slate-400 mt-0.5">With Photos</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">What Makes You Cry</h3>
              <BarChart data={triggerData} colorClass="bg-indigo-500 dark:bg-indigo-600" />
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Intensity Levels</h3>
              <BarChart data={intensityData} colorClass="bg-blue-500 dark:bg-blue-600" />
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">When You Cry (Day)</h3>
              <WeekdayChart cries={filteredCries} />
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">When You Cry (Time)</h3>
              <TimeOfDayChart cries={filteredCries} />
            </div>

            {moodData.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">How You Feel After</h3>
                <BarChart data={moodData} colorClass="bg-emerald-500 dark:bg-emerald-600" />
              </div>
            )}

            {durationData.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Cry Duration</h3>
                <BarChart data={durationData} colorClass="bg-amber-500 dark:bg-amber-600" />
              </div>
            )}

            {topTrigger && (
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950 rounded-2xl p-5 border border-indigo-100 dark:border-indigo-800 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-300">Your top cry trigger is</p>
                <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">{topTrigger.label}</p>
                <p className="text-xs text-slate-400 mt-1">{topTrigger.value} time{topTrigger.value !== 1 ? 's' : ''}</p>
              </div>
            )}
          </>
        )}
      </div>

      <Navbar />
    </div>
  );
}

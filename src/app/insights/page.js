'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { getMyCries, getUser } from '@/lib/storage';
import { TRIGGERS, MOODS_AFTER, INTENSITY_LABELS, DURATIONS } from '@/lib/stats';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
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

function TrendCard({ label, current, previous, emoji, suffix = '' }) {
  if (previous === 0 && current === 0) return null;
  const diff = previous > 0 ? Math.round(((current - previous) / previous) * 100) : current > 0 ? 100 : 0;
  const isUp = diff > 0;
  const isDown = diff < 0;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700">
      <div className="flex items-center justify-between mb-1">
        <span className="text-lg">{emoji}</span>
        {diff !== 0 && (
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
            isUp ? 'bg-red-50 dark:bg-red-900/30 text-red-500' : 'bg-green-50 dark:bg-green-900/30 text-green-500'
          }`}>
            {isUp ? '↑' : '↓'} {Math.abs(diff)}%
          </span>
        )}
      </div>
      <p className="text-xl font-bold text-slate-800 dark:text-slate-200">{current}{suffix}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
      {previous > 0 && (
        <p className="text-[10px] text-slate-400 mt-0.5">
          vs {previous}{suffix} prev period
        </p>
      )}
    </div>
  );
}

export default function InsightsPage() {
  const router = useRouter();
  const [cries, setCries] = useState([]);
  const [ready, setReady] = useState(false);
  const [timeRange, setTimeRange] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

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
      <PageHeader title="📊 Insights" subtitle="Understand your emotional patterns" />
      <div className="max-w-lg mx-auto px-4 py-4"><InsightsSkeleton /></div>
      <Navbar />
    </div>
  );

  const insights = useMemo(() => {
    const now = Date.now();
    const getWindowMs = (range) => {
      if (range === '7d') return 7 * 86400000;
      if (range === '30d') return 30 * 86400000;
      if (range === '90d') return 90 * 86400000;
      return Infinity;
    };

    const windowMs = getWindowMs(timeRange);
    const filteredCries = cries.filter(c => {
      if (timeRange === 'all') return true;
      if (timeRange === 'custom') {
        const d = new Date(c.createdAt);
        if (customStart && d < new Date(customStart)) return false;
        if (customEnd && d > new Date(customEnd + 'T23:59:59')) return false;
        return true;
      }
      return now - new Date(c.createdAt).getTime() < windowMs;
    });

    const previousCries = cries.filter(c => {
      const age = now - new Date(c.createdAt).getTime();
      if (timeRange === 'all' || timeRange === 'custom') return false;
      return age >= windowMs && age < windowMs * 2;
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
    const prevAvgIntensity = previousCries.length > 0
      ? parseFloat((previousCries.reduce((s, c) => s + c.intensity, 0) / previousCries.length).toFixed(1))
      : 0;
    const topTrigger = triggerData[0];
    const photoCount = filteredCries.filter(c => c.photo).length;
    const photoPct = filteredCries.length > 0 ? Math.round((photoCount / filteredCries.length) * 100) : 0;

    const cryDays = new Set(filteredCries.map(c => new Date(c.createdAt).toISOString().split('T')[0]));
    let longestGap = 0;
    if (filteredCries.length > 1) {
      const sorted = [...cryDays].sort();
      for (let i = 1; i < sorted.length; i++) {
        const gap = Math.floor((new Date(sorted[i]) - new Date(sorted[i - 1])) / 86400000);
        longestGap = Math.max(longestGap, gap - 1);
      }
    }

    return { filteredCries, previousCries, triggerData, intensityData, moodData, durationData, avgIntensity, prevAvgIntensity, topTrigger, photoCount, photoPct, longestGap, cryDays };
  }, [cries, timeRange, customStart, customEnd]);

  const { filteredCries, previousCries, triggerData, intensityData, moodData, durationData, avgIntensity, prevAvgIntensity, topTrigger, photoCount, photoPct, longestGap, cryDays } = insights;

  const ranges = [
    { id: 'all', label: 'All Time' },
    { id: '7d', label: '7 Days' },
    { id: '30d', label: '30 Days' },
    { id: '90d', label: '90 Days' },
    { id: 'custom', label: 'Custom' },
  ];

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="📊 Insights" subtitle="Understand your emotional patterns">
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 mt-3">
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
        {timeRange === 'custom' && (
          <div className="flex gap-2 mt-2 px-1">
            <input
              type="date"
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
              max={customEnd || new Date().toISOString().split('T')[0]}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <span className="text-xs text-slate-400 self-center">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
              min={customStart}
              max={new Date().toISOString().split('T')[0]}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        )}
      </PageHeader>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-5">
        {filteredCries.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">📊</span>
            <p className="text-slate-500 dark:text-slate-400">No data yet for this period.</p>
            <p className="text-sm text-slate-400">Log some cries to see your emotional patterns!</p>
          </div>
        ) : (
          <>
            {/* Trend comparison cards */}
            {timeRange !== 'all' && previousCries.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                <TrendCard
                  label="Total Cries"
                  current={filteredCries.length}
                  previous={previousCries.length}
                  emoji="💧"
                />
                <TrendCard
                  label="Avg Intensity"
                  current={parseFloat(avgIntensity)}
                  previous={prevAvgIntensity}
                  emoji="📊"
                />
                <TrendCard
                  label="With Photos"
                  current={photoPct}
                  previous={previousCries.length > 0 ? Math.round((previousCries.filter(c => c.photo).length / previousCries.length) * 100) : 0}
                  emoji="📷"
                  suffix="%"
                />
              </div>
            ) : (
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
            )}

            {/* Extra stats row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 flex items-center gap-3">
                <span className="text-2xl">🌤️</span>
                <div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{longestGap}d</p>
                  <p className="text-[10px] text-slate-400">Longest dry spell</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 flex items-center gap-3">
                <span className="text-2xl">📅</span>
                <div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{cryDays.size}</p>
                  <p className="text-[10px] text-slate-400">Days with cries</p>
                </div>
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

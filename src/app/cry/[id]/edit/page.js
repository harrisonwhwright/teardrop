'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getCry, updateCry, getUser } from '@/lib/storage';
import { TRIGGERS, DURATIONS, MOODS_AFTER, INTENSITY_LABELS, VISIBILITY_OPTIONS } from '@/lib/stats';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import { toast } from 'sonner';

export default function EditCryPage() {
  const router = useRouter();
  const params = useParams();
  const [cry, setCry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [intensity, setIntensity] = useState(3);
  const [trigger, setTrigger] = useState('');
  const [triggerNote, setTriggerNote] = useState('');
  const [duration, setDuration] = useState('');
  const [moodAfter, setMoodAfter] = useState('');
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState('friends');
  const [triggerLabel, setTriggerLabel] = useState('');

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) { router.replace('/login'); return; }

      const data = await getCry(params.id);
      if (!data || data.userId !== u.id) {
        toast.error('Cry not found or not yours');
        router.replace('/feed');
        return;
      }

      setCry(data);
      setIntensity(data.intensity);
      setTrigger(data.trigger || '');
      setTriggerNote(data.triggerNote || '');
      setDuration(data.duration || '');
      setMoodAfter(data.moodAfter || '');
      setLocation(data.location || '');
      setVisibility(data.visibility || 'friends');
      setTriggerLabel(data.triggerLabel || '');
      setLoading(false);
    }
    init();
  }, [params.id, router]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    const result = await updateCry(params.id, {
      intensity,
      trigger: trigger || 'other',
      triggerLabel: triggerLabel || null,
      triggerNote,
      duration: duration || 'minutes',
      moodAfter: moodAfter || 'neutral',
      location,
      visibility,
    });

    if (result) {
      toast.success('Cry updated!');
      router.push('/feed');
    } else {
      toast.error('Failed to save changes');
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Edit Cry" backHref="/feed" />
      <div className="max-w-lg mx-auto px-4 py-8 text-center">
        <div className="text-4xl animate-pulse">💧</div>
      </div>
      <Navbar />
    </div>
  );

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Edit Cry" backHref="/feed" />

      <div className="max-w-lg mx-auto px-4 py-6">
        <form onSubmit={handleSave} className="space-y-6">
          {/* Visibility */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Who can see this?</label>
            <div className="flex gap-2">
              {VISIBILITY_OPTIONS.map(v => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVisibility(v.id)}
                  className={`flex-1 px-3 py-2.5 rounded-xl text-sm text-center transition-all ${
                    visibility === v.id
                      ? v.id === 'private' ? 'bg-slate-700 text-white shadow-sm'
                        : v.id === 'friends' ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {v.emoji}<br />{v.label}
                </button>
              ))}
            </div>
          </div>

          {/* Intensity */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              How intense? <span className="text-indigo-500">{INTENSITY_LABELS[intensity]}</span>
            </label>
            <div className="flex justify-between gap-2">
              {[1, 2, 3, 4, 5].map(level => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setIntensity(level)}
                  className={`flex-1 py-3 rounded-xl text-2xl transition-all ${
                    intensity >= level
                      ? 'bg-indigo-100 dark:bg-indigo-900/50 scale-105 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-700 opacity-40 hover:opacity-70'
                  }`}
                >
                  💧
                </button>
              ))}
            </div>
          </div>

          {/* Trigger */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">What triggered it?</label>
            <div className="flex flex-wrap gap-2">
              {TRIGGERS.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrigger(t.id)}
                  className={`px-3 py-2 rounded-xl text-sm transition-all ${
                    trigger === t.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {t.emoji} {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Tell us more (optional)</label>
            <textarea
              value={triggerNote}
              onChange={e => setTriggerNote(e.target.value)}
              placeholder="What happened? How did it feel?"
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">How long?</label>
            <div className="flex gap-2">
              {DURATIONS.map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDuration(d.id)}
                  className={`flex-1 px-3 py-2.5 rounded-xl text-sm text-center transition-all ${
                    duration === d.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {d.emoji}<br />{d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mood After */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">How do you feel now?</label>
            <div className="flex gap-2">
              {MOODS_AFTER.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMoodAfter(m.id)}
                  className={`flex-1 px-3 py-2.5 rounded-xl text-sm text-center transition-all ${
                    moodAfter === m.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {m.emoji}<br />{m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Where? (optional)</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="couch, car, shower..."
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          {/* Photo note */}
          {cry?.photo && (
            <p className="text-xs text-slate-400 text-center">Photo cannot be changed after posting.</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all text-lg disabled:opacity-50"
          >
            {saving ? 'Saving...' : '💧 Save Changes'}
          </button>
        </form>
      </div>

      <Navbar />
    </div>
  );
}

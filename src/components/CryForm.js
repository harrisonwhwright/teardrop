'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { addCry, getUser, getCustomTriggers, addCustomTrigger, removeCustomTrigger, getHiddenTriggers, hideTrigger, unhideTrigger, getFriends } from '@/lib/storage';
import { DEFAULT_TRIGGERS, DURATIONS, MOODS_AFTER, INTENSITY_LABELS, VISIBILITY_OPTIONS } from '@/lib/stats';
import { compressImage } from '@/lib/imageCompress';
import { checkRateLimit } from '@/lib/rateLimit';
import { toast } from 'sonner';

export default function CryForm() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  const [intensity, setIntensity] = useState(3);
  const [trigger, setTrigger] = useState('');
  const [customOtherText, setCustomOtherText] = useState('');
  const [triggerNote, setTriggerNote] = useState('');
  const [duration, setDuration] = useState('');
  const [moodAfter, setMoodAfter] = useState('');
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState('friends');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [useCustomDate, setUseCustomDate] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('');

  // Trigger management
  const [customTriggers, setCustomTriggers] = useState([]);
  const [hiddenTriggers, setHiddenTriggers] = useState([]);
  const [showManageTriggers, setShowManageTriggers] = useState(false);
  const [newTriggerName, setNewTriggerName] = useState('');

  // Mention state
  const [showMentions, setShowMentions] = useState(false);
  const [mentionResults, setMentionResults] = useState([]);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [friendsCache, setFriendsCache] = useState(null);
  const noteRef = useRef(null);

  useEffect(() => {
    async function loadTriggers() {
      setCustomTriggers(await getCustomTriggers());
      setHiddenTriggers(await getHiddenTriggers());
    }
    loadTriggers();
  }, []);

  const loadFriendsIfNeeded = useCallback(async () => {
    if (friendsCache) return friendsCache;
    const friends = await getFriends();
    setFriendsCache(friends);
    return friends;
  }, [friendsCache]);

  const handleNoteChange = async (e) => {
    const value = e.target.value;
    const cursorPos = e.target.selectionStart;
    setTriggerNote(value);

    const beforeCursor = value.substring(0, cursorPos);
    const atMatch = beforeCursor.match(/@([a-zA-Z0-9 ]*)$/);
    if (atMatch) {
      const query = atMatch[1].toLowerCase();
      const friends = await loadFriendsIfNeeded();
      const filtered = friends.filter(f =>
        f.name.toLowerCase().includes(query)
      ).slice(0, 5);
      setMentionResults(filtered);
      setMentionIndex(0);
      setShowMentions(filtered.length > 0);
    } else {
      setShowMentions(false);
    }
  };

  const insertNoteMention = (friend) => {
    const input = noteRef.current;
    if (!input) return;
    const cursorPos = input.selectionStart;
    const beforeCursor = triggerNote.substring(0, cursorPos);
    const afterCursor = triggerNote.substring(cursorPos);
    const atIndex = beforeCursor.lastIndexOf('@');
    const newText = beforeCursor.substring(0, atIndex) + `@[${friend.name}](${friend.friendCode}) ` + afterCursor;
    setTriggerNote(newText);
    setShowMentions(false);
    setTimeout(() => {
      const newPos = atIndex + `@[${friend.name}](${friend.friendCode}) `.length;
      input.focus();
      input.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const handleMentionKeyDown = (e) => {
    if (!showMentions) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMentionIndex(i => Math.min(i + 1, mentionResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMentionIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && mentionResults.length > 0) {
      e.preventDefault();
      insertNoteMention(mentionResults[mentionIndex]);
    } else if (e.key === 'Escape') {
      setShowMentions(false);
    }
  };

  // Warn before navigating away with unsaved data
  const hasUnsavedData = trigger || triggerNote || photoFile || location || duration || moodAfter;
  useEffect(() => {
    if (!hasUnsavedData || submitted) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedData, submitted]);

  const visibleDefaults = DEFAULT_TRIGGERS.filter(t => t.id !== 'other' && !hiddenTriggers.includes(t.id));
  const allTriggers = [...visibleDefaults, ...customTriggers, DEFAULT_TRIGGERS.find(t => t.id === 'other')];

  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif'];

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|gif|webp|heic|heif)$/i)) {
      toast.error('Please select an image file (JPEG, PNG, GIF, or WebP)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Photo must be under 10MB');
      return;
    }
    // Compress before storing
    try {
      const compressed = await compressImage(file);
      setPhotoFile(compressed);
      const reader = new FileReader();
      reader.onload = (ev) => setPhotoPreview(ev.target.result);
      reader.readAsDataURL(compressed);
    } catch {
      toast.error('Failed to process image. Try a different file.');
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddCustomTrigger = async () => {
    const cleaned = newTriggerName.trim().replace(/[^a-zA-Z0-9 ]/g, '').trim();
    if (!cleaned || cleaned.length < 1 || cleaned.length > 20) return;
    const updated = await addCustomTrigger(cleaned);
    setCustomTriggers(updated);
    setNewTriggerName('');
  };

  const handleRemoveCustomTrigger = async (id) => {
    const updated = await removeCustomTrigger(id);
    setCustomTriggers(updated);
    if (trigger === id) setTrigger('');
  };

  const handleHideDefault = async (id) => {
    const updated = await hideTrigger(id);
    setHiddenTriggers(updated);
    if (trigger === id) setTrigger('');
  };

  const handleUnhideDefault = async (id) => {
    const updated = await unhideTrigger(id);
    setHiddenTriggers(updated);
  };

  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    if (submitting) return;

    // Inline validation
    if (!trigger) {
      setValidationError('Please select what triggered your cry');
      return;
    }

    if (!checkRateLimit('addCry', 5000)) {
      toast('Please wait a moment before logging again', { duration: 2000 });
      return;
    }

    // Duplicate detection: check if a very similar cry was logged in the last 2 minutes
    const lastCryTime = localStorage.getItem('teardrop_last_cry_time');
    const lastCryTrigger = localStorage.getItem('teardrop_last_cry_trigger');
    if (lastCryTime && Date.now() - parseInt(lastCryTime) < 120000 && lastCryTrigger === (trigger || 'other')) {
      const confirmed = window.confirm('You just logged a similar cry. Log another one?');
      if (!confirmed) return;
    }

    setSubmitting(true);

    let createdAt = null;
    if (useCustomDate && customDate) {
      const time = customTime || '12:00';
      createdAt = new Date(`${customDate}T${time}`).toISOString();
    }

    const finalTrigger = trigger === 'other' && customOtherText.trim()
      ? 'custom_' + customOtherText.trim().toLowerCase().replace(/[^a-z0-9]/g, '_')
      : (trigger || 'other');

    const triggerLabel = trigger === 'other' && customOtherText.trim()
      ? customOtherText.trim()
      : null;

    const result = await addCry({
      intensity,
      trigger: finalTrigger,
      triggerLabel,
      triggerNote,
      duration: duration || 'minutes',
      moodAfter: moodAfter || 'neutral',
      location,
      visibility,
      photoFile: photoFile || null,
      ...(createdAt ? { createdAt } : {}),
    });

    if (result) {
      if (result._photoFailed) {
        toast.success('Cry logged, but photo failed to upload.', { duration: 4000 });
      } else {
        toast.success('Cry logged! 💧');
      }
    } else {
      toast.error('Failed to save. Please try again.');
      setSubmitting(false);
      return;
    }

    // Track for duplicate detection
    localStorage.setItem('teardrop_last_cry_time', String(Date.now()));
    localStorage.setItem('teardrop_last_cry_trigger', finalTrigger);

    setSubmitted(true);
    setTimeout(() => router.push('/feed'), 1000);
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
        <span className="text-6xl mb-4">💧</span>
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-2">Logged!</h2>
        <p className="text-slate-500">Thanks for sharing. You&apos;re not alone.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
        <p className="text-xs text-slate-400 mt-1.5 text-center">
          {VISIBILITY_OPTIONS.find(v => v.id === visibility)?.desc}
        </p>
      </div>

      {/* When */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">When?</label>
          <button
            type="button"
            onClick={() => setUseCustomDate(!useCustomDate)}
            className="text-xs text-indigo-500 hover:text-indigo-700 transition-colors"
          >
            {useCustomDate ? 'Use current time' : 'Log a past cry'}
          </button>
        </div>
        {useCustomDate && (
          <div className="flex gap-2">
            <input
              type="date"
              value={customDate}
              onChange={e => setCustomDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              type="time"
              value={customTime}
              onChange={e => setCustomTime(e.target.value)}
              className="px-3 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        )}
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
        <div className="flex items-center justify-between mb-3">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">What triggered it?</label>
          <button
            type="button"
            onClick={() => setShowManageTriggers(!showManageTriggers)}
            className="text-xs text-indigo-500 hover:text-indigo-700 transition-colors"
          >
            {showManageTriggers ? 'Done editing' : 'Edit triggers'}
          </button>
        </div>

        {showManageTriggers && (
          <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600 space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newTriggerName}
                onChange={e => setNewTriggerName(e.target.value.replace(/[^a-zA-Z0-9 ]/g, ''))}
                placeholder="New trigger name..."
                maxLength={20}
                className="flex-1 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:text-slate-200 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={handleAddCustomTrigger}
                disabled={!newTriggerName.trim()}
                className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 disabled:opacity-40 transition-colors"
              >
                + Add
              </button>
            </div>

            {customTriggers.length > 0 && (
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Your custom triggers:</p>
                <div className="flex flex-wrap gap-1.5">
                  {customTriggers.map(t => (
                    <span key={t.id} className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full text-xs">
                      🏷️ {t.label}
                      <button type="button" onClick={() => handleRemoveCustomTrigger(t.id)} className="ml-0.5 text-indigo-400 hover:text-red-500">×</button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Default triggers (tap to hide/show):</p>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_TRIGGERS.filter(t => t.id !== 'other').map(t => {
                  const isHidden = hiddenTriggers.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => isHidden ? handleUnhideDefault(t.id) : handleHideDefault(t.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-all ${
                        isHidden
                          ? 'bg-slate-200 dark:bg-slate-600 text-slate-400 line-through'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t.emoji} {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {allTriggers.map(t => (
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

        {trigger === 'other' && (
          <input
            type="text"
            value={customOtherText}
            onChange={e => setCustomOtherText(e.target.value.replace(/[^a-zA-Z0-9 ]/g, ''))}
            placeholder="Type what triggered it..."
            maxLength={30}
            className="w-full mt-2 px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        )}
      </div>

      {/* Note */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Tell us more (optional)</label>
          {triggerNote.length > 0 && (
            <span className={`text-xs ${triggerNote.length > 900 ? 'text-amber-500' : 'text-slate-400'}`}>
              {triggerNote.length}/1000
            </span>
          )}
        </div>
        <div className="relative">
          {showMentions && mentionResults.length > 0 && (
            <div className="absolute bottom-full left-0 right-0 mb-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg overflow-hidden z-10">
              {mentionResults.map((friend, i) => (
                <button
                  key={friend.friendCode}
                  type="button"
                  onClick={() => insertNoteMention(friend)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                    i === mentionIndex
                      ? 'bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="text-base">{friend.emoji}</span>
                  <span className="font-medium">{friend.name}</span>
                  <span className="text-xs text-slate-400 ml-auto">{friend.friendCode}</span>
                </button>
              ))}
              <div className="px-3 py-1 text-[10px] text-slate-400 bg-slate-50 dark:bg-slate-700/50">
                Type @ to mention a friend
              </div>
            </div>
          )}
          <textarea
            ref={noteRef}
            value={triggerNote}
            onChange={handleNoteChange}
            onKeyDown={handleMentionKeyDown}
            onBlur={() => setTimeout(() => setShowMentions(false), 200)}
            placeholder="What happened? How did it feel? (@ to mention)"
            rows={3}
            maxLength={1000}
            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
          />
        </div>
      </div>

      {/* Photo */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Add a photo (optional)</label>
        {photoPreview ? (
          <div className="relative">
            <img src={photoPreview} alt="Preview" className="w-full h-48 object-cover rounded-xl" />
            <button
              type="button"
              onClick={removePhoto}
              className="absolute top-2 right-2 w-8 h-8 bg-black/60 text-white rounded-full flex items-center justify-center text-sm hover:bg-black/80 transition-colors"
            >
              &times;
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-8 border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-xl text-slate-400 hover:border-indigo-300 hover:text-indigo-500 transition-colors flex flex-col items-center gap-1"
          >
            <span className="text-2xl">📷</span>
            <span className="text-sm">Tap to add a photo</span>
          </button>
        )}
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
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

      {/* Submit */}
      {validationError && (
        <p className="text-sm text-red-500 text-center font-medium">{validationError}</p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all text-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? 'Saving...' : '💧 Log My Cry'}
      </button>
    </form>
  );
}

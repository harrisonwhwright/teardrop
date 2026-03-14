export function calculateStats(cries) {
  if (!cries.length) {
    return {
      totalCries: 0,
      streak: 0,
      avgIntensity: 0,
      topTrigger: '-',
      totalHugs: 0,
    };
  }

  const totalCries = cries.length;
  const avgIntensity = (cries.reduce((sum, c) => sum + c.intensity, 0) / totalCries).toFixed(1);

  const triggerCounts = {};
  cries.forEach(c => {
    triggerCounts[c.trigger] = (triggerCounts[c.trigger] || 0) + 1;
  });
  const topTrigger = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

  const streak = calculateStreak(cries);
  const totalHugs = cries.reduce((sum, c) => sum + (c.hugs || 0), 0);

  return { totalCries, streak, avgIntensity, topTrigger, totalHugs };
}

function calculateStreak(cries) {
  if (!cries.length) return 0;

  const days = new Set(
    cries.map(c => new Date(c.createdAt).toISOString().split('T')[0])
  );

  const sortedDays = [...days].sort().reverse();
  const today = new Date().toISOString().split('T')[0];

  if (sortedDays[0] !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (sortedDays[0] !== yesterday) return 0;
  }

  let streak = 1;
  for (let i = 0; i < sortedDays.length - 1; i++) {
    const current = new Date(sortedDays[i]);
    const next = new Date(sortedDays[i + 1]);
    const diffDays = (current - next) / 86400000;
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

export function getCryCalendarData(cries) {
  const data = {};
  cries.forEach(cry => {
    const day = new Date(cry.createdAt).toISOString().split('T')[0];
    data[day] = (data[day] || 0) + 1;
  });
  return data;
}

export const DEFAULT_TRIGGERS = [
  { id: 'movie', label: 'Movie/TV', emoji: '🎬' },
  { id: 'music', label: 'Music', emoji: '🎵' },
  { id: 'stress', label: 'Stress', emoji: '😰' },
  { id: 'happy', label: 'Happy Tears', emoji: '🥹' },
  { id: 'breakup', label: 'Breakup', emoji: '💔' },
  { id: 'work', label: 'Work', emoji: '💼' },
  { id: 'nostalgia', label: 'Nostalgia', emoji: '📸' },
  { id: 'family', label: 'Family', emoji: '👨‍👩‍👧' },
  { id: 'other', label: 'Other', emoji: '💭' },
];

// TRIGGERS kept as alias for backward compat in lookups (CryCard, Profile, etc)
export const TRIGGERS = DEFAULT_TRIGGERS;

export const DURATIONS = [
  { id: 'seconds', label: 'A few seconds', emoji: '⚡' },
  { id: 'minutes', label: 'A few minutes', emoji: '⏱️' },
  { id: 'session', label: 'Full-on session', emoji: '🌧️' },
];

export const MOODS_AFTER = [
  { id: 'relieved', label: 'Relieved', emoji: '😌' },
  { id: 'cathartic', label: 'Cathartic', emoji: '✨' },
  { id: 'neutral', label: 'Neutral', emoji: '😐' },
  { id: 'worse', label: 'Worse', emoji: '😞' },
];

export const INTENSITY_LABELS = ['', 'Misty', 'Teary', 'Crying', 'Sobbing', 'Flooding'];

export const VISIBILITY_OPTIONS = [
  { id: 'private', label: 'Private', emoji: '🔒', desc: 'Only you can see' },
  { id: 'friends', label: 'Friends', emoji: '👥', desc: 'Only friends can see' },
  { id: 'public', label: 'Public', emoji: '🌍', desc: 'Everyone can see' },
];

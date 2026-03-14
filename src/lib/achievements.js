export const ACHIEVEMENTS = [
  {
    id: 'first_cry',
    title: 'First Tear',
    desc: 'Log your first cry',
    emoji: '💧',
    check: (cries) => cries.length >= 1,
  },
  {
    id: 'five_cries',
    title: 'Emotional Explorer',
    desc: 'Log 5 cries',
    emoji: '🌊',
    check: (cries) => cries.length >= 5,
  },
  {
    id: 'ten_cries',
    title: 'Open Book',
    desc: 'Log 10 cries',
    emoji: '📖',
    check: (cries) => cries.length >= 10,
  },
  {
    id: 'twenty_five_cries',
    title: 'Tear Veteran',
    desc: 'Log 25 cries',
    emoji: '🏆',
    check: (cries) => cries.length >= 25,
  },
  {
    id: 'all_triggers',
    title: 'Full Spectrum',
    desc: 'Experience every trigger type',
    emoji: '🌈',
    check: (cries) => {
      const triggers = new Set(cries.map(c => c.trigger));
      return triggers.size >= 9;
    },
  },
  {
    id: 'happy_tears',
    title: 'Tears of Joy',
    desc: 'Log a happy cry',
    emoji: '🥹',
    check: (cries) => cries.some(c => c.trigger === 'happy'),
  },
  {
    id: 'flooding',
    title: 'Maximum Release',
    desc: 'Log a level 5 (Flooding) cry',
    emoji: '🌧️',
    check: (cries) => cries.some(c => c.intensity === 5),
  },
  {
    id: 'photo_cry',
    title: 'Picture Worth 1000 Tears',
    desc: 'Add a photo to a cry',
    emoji: '📷',
    check: (cries) => cries.some(c => c.photo),
  },
  {
    id: 'night_owl',
    title: 'Night Owl',
    desc: 'Log a cry after midnight',
    emoji: '🦉',
    check: (cries) => cries.some(c => {
      const hour = new Date(c.createdAt).getHours();
      return hour >= 0 && hour < 5;
    }),
  },
  {
    id: 'cathartic',
    title: 'Sweet Relief',
    desc: 'Feel cathartic after a cry',
    emoji: '✨',
    check: (cries) => cries.some(c => c.moodAfter === 'cathartic'),
  },
  {
    id: 'three_day_streak',
    title: 'Consistency',
    desc: 'Log cries 3 days in a row',
    emoji: '🔥',
    check: (cries) => {
      const days = [...new Set(cries.map(c => new Date(c.createdAt).toISOString().split('T')[0]))].sort().reverse();
      let streak = 1;
      for (let i = 0; i < days.length - 1; i++) {
        const diff = (new Date(days[i]) - new Date(days[i + 1])) / 86400000;
        if (diff === 1) { streak++; if (streak >= 3) return true; }
        else streak = 1;
      }
      return false;
    },
  },
  {
    id: 'long_note',
    title: 'Deep Thinker',
    desc: 'Write a note longer than 100 characters',
    emoji: '📝',
    check: (cries) => cries.some(c => c.triggerNote && c.triggerNote.length > 100),
  },
];

export function getUnlockedAchievements(cries) {
  return ACHIEVEMENTS.filter(a => a.check(cries));
}

export function getLockedAchievements(cries) {
  return ACHIEVEMENTS.filter(a => !a.check(cries));
}

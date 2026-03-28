'use client';

import { useEffect } from 'react';

export default function DarkModeInit() {
  useEffect(() => {
    const darkMode = localStorage.getItem('teardrop_dark_mode') === 'true';
    document.documentElement.classList.toggle('dark', darkMode);

    const handleStorage = (e) => {
      if (e.key === 'teardrop_dark_mode') {
        document.documentElement.classList.toggle('dark', e.newValue === 'true');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return null;
}

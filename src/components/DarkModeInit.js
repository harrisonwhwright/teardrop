'use client';

import { useEffect } from 'react';

export default function DarkModeInit() {
  useEffect(() => {
    const darkMode = localStorage.getItem('teardrop_dark_mode') === 'true';
    document.documentElement.classList.toggle('dark', darkMode);
  }, []);

  return null;
}

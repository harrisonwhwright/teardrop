'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function SettingsError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

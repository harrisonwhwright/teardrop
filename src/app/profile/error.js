'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function ProfileError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

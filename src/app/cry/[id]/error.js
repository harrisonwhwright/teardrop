'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function CryError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

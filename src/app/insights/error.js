'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function InsightsError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function AdminError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function UserError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

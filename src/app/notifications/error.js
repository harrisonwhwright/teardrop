'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function NotificationsError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

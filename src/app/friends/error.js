'use client';

import ErrorFallback from '@/components/ErrorFallback';

export default function FriendsError({ error, reset }) {
  return <ErrorFallback error={error} reset={reset} />;
}

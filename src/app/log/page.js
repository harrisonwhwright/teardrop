'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser } from '@/lib/storage';
import CryForm from '@/components/CryForm';
import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';

export default function LogPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      const u = await getUser();
      if (!u) {
        router.replace('/login');
      } else {
        setReady(true);
      }
    }
    init();
  }, [router]);

  if (!ready) return null;

  return (
    <div className="min-h-screen pb-24">
      <PageHeader title="Log a Cry" subtitle="It's okay to let it out" />

      <div className="max-w-lg mx-auto px-4 py-6">
        <CryForm />
      </div>

      <Navbar />
    </div>
  );
}

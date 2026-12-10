'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function BookingRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams ? searchParams.toString() : '';
    router.replace(`/appointment${query ? `?${query}` : ''}`);
  }, [router, searchParams]);

  return null;
}

export default function BookingPage() {
  return (
    <Suspense fallback={null}>
      <BookingRedirect />
    </Suspense>
  );
}

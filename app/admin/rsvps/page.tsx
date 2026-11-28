import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { RsvpAdminInbox } from '@/components/rsvp/RsvpAdminInbox';

export const metadata: Metadata = { title: 'Получени отговори' };

export default function AdminRsvpsPage({
  searchParams,
}: PageProps<'/admin/rsvps'>) {
  return (
    <main className="site-shell document-page">
      <Link href="/" prefetch={false}>
        ← Обратно към поканата
      </Link>
      <h1>Получени отговори</h1>
      <Suspense fallback={<p>Зареждане…</p>}>
        <RsvpAdminInbox searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

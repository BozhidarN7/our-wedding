import type { Metadata } from 'next';
import { Suspense } from 'react';

import { RsvpAdminLogin } from '@/components/rsvp/RsvpAdminLogin';

export const metadata: Metadata = { title: 'Административен вход' };

export default function AdminLoginPage({
  searchParams,
}: PageProps<'/admin/login'>) {
  return (
    <main className="site-shell document-page">
      <h1>Административен вход</h1>
      <Suspense fallback={<p>Зареждане…</p>}>
        <RsvpAdminLogin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

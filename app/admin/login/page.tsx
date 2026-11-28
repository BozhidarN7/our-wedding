import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { RsvpAdminLogin } from '@/components/rsvp/RsvpAdminLogin';

export const metadata: Metadata = { title: 'Административен вход' };

export default function AdminLoginPage({
  searchParams,
}: PageProps<'/admin/login'>) {
  return (
    <main className="site-shell document-page">
      <Link href="/" prefetch={false}>
        ← Обратно към поканата
      </Link>
      <h1>Административен вход</h1>
      <Suspense fallback={<p>Зареждане…</p>}>
        <RsvpAdminLogin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

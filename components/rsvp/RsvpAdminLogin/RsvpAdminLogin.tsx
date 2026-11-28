import { headers } from 'next/headers';

import { RsvpAdminAuthButton } from '@/components/rsvp/RsvpAdminAuthButton';
import {
  getRsvpAdminConfig,
  isRsvpAdminOrigin,
} from '@/components/rsvp/server/rsvpAdminAuth';

type RsvpAdminLoginProps = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export async function RsvpAdminLogin({ searchParams }: RsvpAdminLoginProps) {
  const requestHeaders = await headers();
  const config = getRsvpAdminConfig();
  if (!config || !isRsvpAdminOrigin(requestHeaders, config)) {
    return <p>Административният вход не е наличен.</p>;
  }

  const { error } = await searchParams;
  return (
    <>
      <p>Достъпът до получените отговори е само за одобрени администратори.</p>
      {error !== undefined && (
        <p role="alert">
          {error === 'AccessDenied'
            ? 'Този профил няма достъп до получените отговори.'
            : 'Входът не бе завършен. Опитайте отново.'}
        </p>
      )}
      <RsvpAdminAuthButton mode="login" />
    </>
  );
}

'use client';

import { Button } from '@ui-sdk/react/button';
import { signIn, signOut } from 'next-auth/react';
import { useState } from 'react';

type RsvpAdminAuthButtonProps =
  { mode: 'login' } | { mode: 'logout'; logoutUrl: string };

export function RsvpAdminAuthButton(props: RsvpAdminAuthButtonProps) {
  const [failed, setFailed] = useState(false);
  const login = props.mode === 'login';

  async function authenticate() {
    setFailed(false);
    try {
      if (props.mode === 'login') {
        await signIn('cognito', { callbackUrl: '/admin/rsvps' });
      } else {
        const result = await signOut({
          redirect: false,
          callbackUrl: '/admin/login',
        });
        // NextAuth also returns a URL on CSRF rejection, but it is not the login return URL.
        if (result.url !== `${window.location.origin}/admin/login`) {
          setFailed(true);
          return;
        }
        window.location.replace(props.logoutUrl);
      }
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <Button
        className="button-primary"
        onClick={authenticate}
        pendingAnnouncement="Моля, изчакайте."
      >
        {login ? 'Вход през Cognito' : 'Изход'}
      </Button>
      {failed && (
        <p role="alert">
          {login
            ? 'Входът не бе завършен. Опитайте отново.'
            : 'Изходът не бе завършен. Опитайте отново.'}
        </p>
      )}
    </>
  );
}

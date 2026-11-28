import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, expect, it, vi } from 'vitest';

import { RsvpAdminAuthButton } from './RsvpAdminAuthButton';

const { signIn, signOut } = vi.hoisted(() => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('next-auth/react', () => ({ signIn, signOut }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it('starts Cognito sign-in with a fixed inbox return when the named button is pressed', async () => {
  const agent = createAgent();
  render(<RsvpAdminAuthButton mode="login" />);
  expect(agent.snapshot().map(({ label }) => label)).toContain(
    'Вход през Cognito',
  );
  const result = await agent.act({
    steps: [{ ref: 'Вход през Cognito', action: 'press' }],
  });
  expect(result.ok).toBe(true);
  expect(signIn).toHaveBeenCalledExactlyOnceWith('cognito', {
    callbackUrl: '/admin/rsvps',
  });
});

it('requests NextAuth sign-out first and treats its CSRF rejection as an error', async () => {
  render(
    <RsvpAdminAuthButton
      mode="logout"
      logoutUrl="https://cognito.example/logout"
    />,
  );
  signOut.mockResolvedValue({
    url: `${window.location.origin}/api/auth/signout?csrf=true`,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Изход' }));
  expect(signOut).toHaveBeenCalledExactlyOnceWith({
    redirect: false,
    callbackUrl: '/admin/login',
  });
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /Изходът не бе завършен/,
  );
});

it('navigates to the configured logout destination only after NextAuth succeeds', async () => {
  const response = Promise.withResolvers<{ url: string }>();
  signOut.mockReturnValue(response.promise);

  // jsdom supports same-document redirects, so a fragment represents the configured destination.
  const logoutUrl = `${window.location.href}#cognito-logout`;
  render(<RsvpAdminAuthButton mode="logout" logoutUrl={logoutUrl} />);
  fireEvent.click(screen.getByRole('button', { name: 'Изход' }));
  expect(window.location.hash).toBe('');

  try {
    response.resolve({ url: `${window.location.origin}/admin/login` });
    await waitFor(() => expect(window.location.hash).toBe('#cognito-logout'));
  } finally {
    window.history.replaceState(null, '', window.location.pathname);
  }
});

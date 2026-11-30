import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import AdminLoginPage from './login/page';
import AdminRsvpsPage from './rsvps/page';

vi.mock('@/components/rsvp/RsvpAdminLogin', () => ({
  RsvpAdminLogin: () => null,
}));
vi.mock('@/components/rsvp/RsvpAdminInbox', () => ({
  RsvpAdminInbox: () => null,
}));

afterEach(cleanup);

test.each([AdminLoginPage, AdminRsvpsPage])(
  'admin page links back to the invitation',
  (Page) => {
    render(
      <Page params={Promise.resolve({})} searchParams={Promise.resolve({})} />,
    );

    expect(
      screen
        .getByRole('link', { name: /Обратно към поканата/ })
        .getAttribute('href'),
    ).toBe('/');
  },
);

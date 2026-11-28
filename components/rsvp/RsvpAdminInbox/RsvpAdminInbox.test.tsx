import { TextEncoder } from 'node:util';
import { cleanup, render, screen, within } from '@testing-library/react';
import { encode } from 'next-auth/jwt';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { RsvpAdminInbox } from './RsvpAdminInbox';

import type { StoredRsvpSubmission } from '@/components/rsvp/server/rsvpStorage';

const { list, readCookies, readHeaders, reject } = vi.hoisted(() => ({
  list: vi.fn(),
  readCookies: vi.fn(),
  readHeaders: vi.fn(),
  reject: new Error('redirect to admin login'),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ cookies: readCookies, headers: readHeaders }));
vi.mock('next/navigation', () => ({
  redirect: (destination: string) => {
    expect(destination).toBe('/admin/login');
    throw reject;
  },
}));
vi.mock('@/components/rsvp/server/rsvpStorage', () => ({
  listRsvpSubmissions: list,
  InvalidRsvpCursorError: class InvalidRsvpCursorError extends Error {},
}));

const approved = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const secret = 'synthetic-non-production-rsvp-secret';

const submission: StoredRsvpSubmission = {
  submissionId: '00000000-0000-4000-8000-000000000001',
  createdAt: '2026-11-27T13:20:00.000Z',
  expiresAt: 1_800_000_000,
  eventKey: 'WEDDING',
  submittedOrder:
    '2026-11-27T13:20:00.000Z#00000000-0000-4000-8000-000000000001',
  submitterName: 'Тестов подател',
  guests: [
    { name: 'Тестов гост', attendance: 'no' },
    {
      name: 'Тестов гост',
      attendance: 'yes',
      accommodation: 'yes',
      diet: 'other',
      other: 'Тестово меню',
    },
  ],
};

beforeEach(() => {
  // The Node jose entry checks arrays returned by Node crypto against this constructor.
  vi.stubGlobal('Uint8Array', new TextEncoder().encode().constructor);
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('NEXTAUTH_URL', 'https://wedding.example');
  vi.stubEnv('NEXTAUTH_SECRET', secret);
  vi.stubEnv(
    'COGNITO_ISSUER',
    'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_Synthetic',
  );
  vi.stubEnv(
    'COGNITO_DOMAIN',
    'https://wedding.auth.eu-central-1.amazoncognito.com',
  );
  vi.stubEnv('COGNITO_CLIENT_ID', 'synthetic-client');
  vi.stubEnv('COGNITO_CLIENT_SECRET', 'synthetic-client-secret');
  vi.stubEnv('RSVP_ADMIN_SUBJECTS', approved);
  readHeaders.mockResolvedValue(
    new Headers({ host: 'wedding.example', 'x-forwarded-proto': 'https' }),
  );
  readCookies.mockResolvedValue({ get: () => undefined });
  list.mockResolvedValue({ submissions: [] });
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

async function setSession(
  sub: string,
  absoluteExpiresAt = Date.now() + 60_000,
) {
  const value = await encode({
    secret,
    token: { sub, absoluteExpiresAt },
    maxAge: 3_600,
  });
  readCookies.mockResolvedValue({
    get: (name: string) =>
      name === '__Host-rsvp-admin' ? { value } : undefined,
  });
}

function getInbox(cursor?: string | string[]) {
  return RsvpAdminInbox({ searchParams: Promise.resolve({ cursor }) });
}

it('redirects before reading storage without a session or with a tampered session', async () => {
  await expect(getInbox('cursor')).rejects.toBe(reject);
  readCookies.mockResolvedValue({ get: () => ({ value: 'tampered-token' }) });
  await expect(getInbox('cursor')).rejects.toBe(reject);
  expect(list).not.toHaveBeenCalled();
});

it('rejects removed subjects and absolute expiry even when the JWE itself is still valid', async () => {
  await setSession(approved);
  vi.stubEnv('RSVP_ADMIN_SUBJECTS', 'replacement-subject');
  await expect(getInbox()).rejects.toBe(reject);
  vi.stubEnv('RSVP_ADMIN_SUBJECTS', approved);
  await setSession(approved, Date.now());
  await expect(getInbox()).rejects.toBe(reject);
  expect(list).not.toHaveBeenCalled();
});

it('never queries from a prefetch, alias or preview even with an approved session', async () => {
  await setSession(approved);
  for (const headers of [
    { host: 'generated-deployment.example', 'x-forwarded-proto': 'https' },
    {
      host: 'wedding.example',
      'x-forwarded-proto': 'https',
      'next-router-prefetch': '1',
    },
    {
      host: 'wedding.example',
      'x-forwarded-proto': 'https',
      'sec-purpose': 'prefetch;prerender',
    },
  ]) {
    readHeaders.mockResolvedValue(
      new Headers(Object.entries(headers) as [string, string][]),
    );
    await expect(getInbox()).rejects.toBe(reject);
  }
  readHeaders.mockResolvedValue(
    new Headers({ host: 'wedding.example', 'x-forwarded-proto': 'https' }),
  );
  vi.stubEnv('VERCEL_ENV', 'preview');
  await expect(getInbox()).rejects.toBe(reject);
  expect(list).not.toHaveBeenCalled();
});

it('renders the approved, cursor-bound read with Sofia time and ordered duplicate guests', async () => {
  await setSession(approved);
  list.mockResolvedValue({ submissions: [submission], nextCursor: 'next+c' });
  render(await getInbox('current'));
  expect(list).toHaveBeenCalledExactlyOnceWith('current');
  expect(
    screen.getByRole('heading', {
      name: `Подадено от ${submission.submitterName}`,
    }),
  ).toBeTruthy();
  expect(screen.getByText(/15:20/).getAttribute('datetime')).toBe(
    submission.createdAt,
  );
  const [first, second] = screen.getAllByRole('heading', {
    name: 'Тестов гост',
  });
  expect(within(first.parentElement!).queryByText('Настаняване')).toBeNull();
  expect(within(second.parentElement!).getByText('Тестово меню')).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: 'Най-нови отговори' })
      .getAttribute('href'),
  ).toBe('/admin/rsvps');
  expect(
    screen
      .getByRole('link', { name: 'По-стари отговори' })
      .getAttribute('href'),
  ).toBe('/admin/rsvps?cursor=next%2Bc');
});

it('keeps pagination on an empty filtered page and hides data on pagehide', async () => {
  await setSession(approved);
  list.mockResolvedValue({ submissions: [], nextCursor: 'next' });
  render(await getInbox());
  expect(
    screen.getByText('На тази страница няма налични отговори.'),
  ).toBeTruthy();
  expect(screen.getByRole('link', { name: 'По-стари отговори' })).toBeTruthy();
  window.dispatchEvent(
    new PageTransitionEvent('pagehide', { persisted: true }),
  );
  expect(screen.queryByRole('link', { name: 'По-стари отговори' })).toBeNull();
});

it('does not query repeated cursor parameters and does not expose storage failures', async () => {
  await setSession(approved);
  render(await getInbox(['one', 'two']));
  expect(list).not.toHaveBeenCalled();
  expect(screen.getByRole('alert').textContent).toMatch(/невалидна/);
  cleanup();

  list.mockRejectedValue(new Error('synthetic internal infrastructure detail'));
  render(await getInbox());
  expect(screen.getByRole('alert').textContent).toMatch(
    /не могат да бъдат заредени/,
  );
  expect(
    screen.queryByText(/synthetic internal infrastructure detail/),
  ).toBeNull();
});

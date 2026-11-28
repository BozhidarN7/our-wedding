// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { GET, POST } from './route';

const { nextAuth, handle } = vi.hoisted(() => ({
  nextAuth: vi.fn(),
  handle: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next-auth', () => ({ default: nextAuth }));

const origin = 'https://wedding.example';

beforeEach(() => {
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('NEXTAUTH_URL', origin);
  vi.stubEnv('NEXTAUTH_SECRET', 'synthetic-non-production-rsvp-secret');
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
  vi.stubEnv('RSVP_ADMIN_SUBJECTS', 'approved-subject');
  nextAuth.mockReturnValue(handle);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

function request(
  method: 'GET' | 'POST',
  action: string,
  headers?: HeadersInit,
) {
  const inputHeaders = new Headers(headers);
  if (!inputHeaders.has('host')) inputHeaders.set('host', 'wedding.example');
  inputHeaders.set('x-forwarded-proto', 'https');
  if (!inputHeaders.has('origin')) inputHeaders.set('origin', origin);
  const req = new NextRequest(`${origin}/api/auth/${action}`, {
    method,
    headers: inputHeaders,
  });
  const context = {
    params: Promise.resolve({ nextauth: action.split('?')[0].split('/') }),
  };
  return method === 'GET' ? GET(req, context) : POST(req, context);
}

it.each([
  ['GET', 'session'],
  ['GET', 'signout'],
  ['POST', 'signin/external'],
  ['POST', 'signin/cognito?identity_provider=External'],
  ['POST', 'signin/cognito?redirect_uri=https://external.example'],
  ['POST', 'callback/cognito'],
] as const)('does not expose %s /%s', async (method, action) => {
  const response = await request(method, action);
  expect(response.status).toBe(404);
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(nextAuth).not.toHaveBeenCalled();
});

it('rejects cross-origin POSTs, aliases and previews before delegating', async () => {
  expect(
    (await request('POST', 'signout', { origin: 'https://outside.example' }))
      .status,
  ).toBe(404);
  expect((await request('GET', 'csrf', { host: 'alias.example' })).status).toBe(
    404,
  );
  vi.stubEnv('VERCEL_ENV', 'preview');
  expect((await request('GET', 'csrf')).status).toBe(404);
  expect(nextAuth).not.toHaveBeenCalled();
});

it('delegates sign-out to the NextAuth CSRF handler and preserves its cookie deletion', async () => {
  const cookie =
    '__Host-rsvp-admin=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
  handle.mockResolvedValue(
    new Response(JSON.stringify({ url: `${origin}/admin/login` }), {
      headers: { 'Set-Cookie': cookie },
    }),
  );
  const response = await request('POST', 'signout');
  expect(nextAuth).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ useSecureCookies: true }),
  );
  expect(handle).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ method: 'POST' }),
    {
      params: expect.any(Promise),
    },
  );
  expect(response.headers.get('set-cookie')).toBe(cookie);
  expect(response.headers.get('cache-control')).toBe(
    'private, no-store, max-age=0',
  );
  expect(await response.json()).toEqual({ url: `${origin}/admin/login` });
});

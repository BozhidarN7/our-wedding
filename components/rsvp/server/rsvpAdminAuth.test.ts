// @vitest-environment node
import type { Account } from 'next-auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getRsvpAdminConfig, rsvpAdminAuthOptions } from './rsvpAdminAuth';

vi.mock('server-only', () => ({}));

const issuer =
  'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_Synthetic';
const subject = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const account: Account = {
  provider: 'cognito',
  type: 'oauth',
  providerAccountId: subject,
};
const profile = { iss: issuer, sub: subject, token_use: 'id' };

beforeEach(() => {
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('NEXTAUTH_URL', 'https://wedding.example');
  vi.stubEnv('NEXTAUTH_SECRET', 'synthetic-non-production-rsvp-secret');
  vi.stubEnv('COGNITO_ISSUER', issuer);
  vi.stubEnv(
    'COGNITO_DOMAIN',
    'https://wedding.auth.eu-central-1.amazoncognito.com',
  );
  vi.stubEnv('COGNITO_CLIENT_ID', 'synthetic-client');
  vi.stubEnv('COGNITO_CLIENT_SECRET', 'synthetic-client-secret');
  vi.stubEnv('RSVP_ADMIN_SUBJECTS', ` ${subject} `);
});

afterEach(() => vi.unstubAllEnvs());

describe('Cognito admin configuration', () => {
  it.each([
    ['VERCEL_ENV', 'preview'],
    ['VERCEL_ENV', 'Production'],
    ['VERCEL_ENV', 'production '],
    ['VERCEL_ENV', undefined],
    ['NEXTAUTH_URL', 'https://wedding.example/api/auth'],
    ['NEXTAUTH_URL', 'http://wedding.example'],
    ['NEXTAUTH_SECRET', ''],
    ['COGNITO_ISSUER', 'https://identity.example/eu-central-1_Synthetic'],
    [
      'COGNITO_DOMAIN',
      'https://wedding.auth.eu-central-1.amazoncognito.com.example',
    ],
    ['RSVP_ADMIN_SUBJECTS', 'allowed-subject,,another-subject'],
  ])('fails closed for invalid %s = %s', (name, value) => {
    vi.stubEnv(name, value);
    expect(getRsvpAdminConfig()).toBeUndefined();
  });

  it('fixes the scope, secure cookie, login destination and Cognito logout return', async () => {
    const config = getRsvpAdminConfig()!;
    const options = rsvpAdminAuthOptions(config);
    expect(options.providers).toMatchObject([
      {
        id: 'cognito',
        idToken: true,
        options: {
          checks: ['pkce', 'state', 'nonce'],
          authorization: {
            params: {
              scope: 'openid profile email',
              identity_provider: 'COGNITO',
            },
          },
        },
      },
    ]);
    expect(options.session).toEqual({ strategy: 'jwt', maxAge: 3_600 });
    expect(options.cookies?.sessionToken).toEqual({
      name: '__Host-rsvp-admin',
      options: { httpOnly: true, sameSite: 'lax', path: '/', secure: true },
    });
    const validateRedirect = options.callbacks!.redirect!;
    const baseUrl = config.origin;
    expect(
      await validateRedirect({ baseUrl, url: 'https://external.example' }),
    ).toBe(`${baseUrl}/admin/rsvps`);
    expect(await validateRedirect({ baseUrl, url: '/admin/login' })).toBe(
      `${baseUrl}/admin/login`,
    );

    const logout = new URL(config.logoutUrl);
    expect(logout.origin).toBe(
      'https://wedding.auth.eu-central-1.amazoncognito.com',
    );
    expect(logout.pathname).toBe('/logout');
    expect(Object.fromEntries(logout.searchParams)).toEqual({
      client_id: 'synthetic-client',
      logout_uri: 'https://wedding.example/admin/login',
    });
  });

  it('approves only the allowlisted subject from the configured Cognito ID token', async () => {
    const signIn = rsvpAdminAuthOptions(getRsvpAdminConfig()!).callbacks!
      .signIn!;
    const user = { id: subject };
    expect(await signIn({ user, account, profile })).toBe(true);
    for (const invalid of [
      { ...profile, sub: 'unapproved' },
      { ...profile, iss: 'https://other.example' },
      { ...profile, token_use: 'access' },
      { ...profile, identities: [{ providerName: 'external' }] },
      { sub: subject },
    ]) {
      expect(await signIn({ user, account, profile: invalid })).toBe(false);
    }
    const unapproved = { ...profile, sub: 'unapproved' };
    expect(
      await signIn({
        user,
        account: { ...account, providerAccountId: unapproved.sub },
        profile: unapproved,
      }),
    ).toBe(false);
  });

  it.each([undefined, '', '   '])(
    'starts Cognito enrollment but denies sessions with an empty allowlist (%s)',
    async (allowlist) => {
      vi.stubEnv('RSVP_ADMIN_SUBJECTS', allowlist);
      const config = getRsvpAdminConfig()!;
      expect(config.subjects.size).toBe(0);
      const options = rsvpAdminAuthOptions(config);
      expect(options.providers).toHaveLength(1);
      expect(
        await options.callbacks!.signIn!({
          user: { id: subject },
          account,
          profile,
        }),
      ).toBe(false);
    },
  );

  it('keeps only the subject and an immutable absolute expiry, including on updates', async () => {
    const jwt = rsvpAdminAuthOptions(getRsvpAdminConfig()!).callbacks!.jwt!;
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
    try {
      const token = await jwt({
        token: {
          name: 'Synthetic Name',
          email: 'admin@example.test',
          sub: subject,
        },
        account: {
          ...account,
          access_token: 'access',
          refresh_token: 'refresh',
        },
        user: { id: subject },
      });
      expect(token).toEqual({ sub: subject, absoluteExpiresAt: 3_601_000 });
      now.mockReturnValue(2_000_000);
      expect(
        await jwt({
          token,
          account: null,
          user: { id: subject },
          trigger: 'update',
          session: { sub: 'other', absoluteExpiresAt: 99_999_999 },
        }),
      ).toEqual(token);
    } finally {
      now.mockRestore();
    }
  });
});

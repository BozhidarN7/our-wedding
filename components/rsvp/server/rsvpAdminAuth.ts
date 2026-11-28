import 'server-only';

import type { NextAuthOptions } from 'next-auth';
import { decode } from 'next-auth/jwt';
import Cognito from 'next-auth/providers/cognito';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

const sessionCookie = '__Host-rsvp-admin';
const sessionMaxAge = 60 * 60;
const loginPath = '/admin/login';
const inboxPath = '/admin/rsvps';

function httpsOrigin(value: string | undefined) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (
      url.protocol === 'https:' &&
      (value === url.origin || value === `${url.origin}/`)
    ) {
      return url.origin;
    }
  } catch {
    return;
  }
}

export function getRsvpAdminConfig() {
  if (
    (process.env.VERCEL !== undefined ||
      process.env.VERCEL_ENV !== undefined) &&
    process.env.VERCEL_ENV !== 'production'
  ) {
    return;
  }

  const origin = httpsOrigin(process.env.NEXTAUTH_URL);
  const secret = process.env.NEXTAUTH_SECRET;
  const issuer = process.env.COGNITO_ISSUER;
  const domain = httpsOrigin(process.env.COGNITO_DOMAIN);
  const clientId = process.env.COGNITO_CLIENT_ID;
  const clientSecret = process.env.COGNITO_CLIENT_SECRET;
  const allowlist = process.env.RSVP_ADMIN_SUBJECTS?.trim();
  const subjects = allowlist
    ? allowlist.split(',').map((subject) => subject.trim())
    : [];

  if (
    !origin ||
    !secret ||
    secret.trim().length < 32 ||
    !issuer ||
    !domain ||
    !clientId?.trim() ||
    !clientSecret?.trim() ||
    !subjects.every((subject) => /^[a-zA-Z0-9_-]{1,128}$/.test(subject)) ||
    !/^https:\/\/cognito-idp\.eu-central-1\.amazonaws\.com\/eu-central-1_[a-zA-Z0-9]+$/.test(
      issuer,
    ) ||
    !/^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.auth\.eu-central-1\.amazoncognito\.com$/.test(
      domain,
    )
  ) {
    return;
  }

  const logout = new URL('/logout', domain);
  logout.searchParams.set('client_id', clientId);
  logout.searchParams.set('logout_uri', `${origin}${loginPath}`);

  return {
    origin,
    secret,
    issuer,
    clientId,
    clientSecret,
    subjects: new Set(subjects),
    logoutUrl: logout.href,
  };
}

type RsvpAdminConfig = NonNullable<ReturnType<typeof getRsvpAdminConfig>>;

export function isRsvpAdminOrigin(
  requestHeaders: Pick<Headers, 'get'>,
  config: RsvpAdminConfig,
) {
  return (
    requestHeaders.get('host') === new URL(config.origin).host &&
    requestHeaders.get('x-forwarded-proto') === 'https'
  );
}

export function rsvpAdminAuthOptions(config: RsvpAdminConfig): NextAuthOptions {
  return {
    secret: config.secret,
    useSecureCookies: true,
    session: { strategy: 'jwt', maxAge: sessionMaxAge },
    cookies: {
      sessionToken: {
        name: sessionCookie,
        options: { httpOnly: true, sameSite: 'lax', path: '/', secure: true },
      },
    },
    pages: { signIn: loginPath, signOut: loginPath, error: loginPath },
    providers: [
      Cognito({
        issuer: config.issuer,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        checks: ['pkce', 'state', 'nonce'],
        authorization: {
          params: {
            scope: 'openid profile email',
            identity_provider: 'COGNITO',
          },
        },
        profile: (profile) => ({ id: profile.sub }),
      }),
    ],
    callbacks: {
      signIn({ account, profile }) {
        return (
          account?.provider === 'cognito' &&
          profile?.sub === account.providerAccountId &&
          'iss' in profile &&
          profile.iss === config.issuer &&
          'token_use' in profile &&
          profile.token_use === 'id' &&
          !('identities' in profile) &&
          config.subjects.has(account.providerAccountId)
        );
      },
      jwt({ token, account }) {
        return account
          ? {
              sub: account.providerAccountId,
              absoluteExpiresAt: Date.now() + sessionMaxAge * 1_000,
            }
          : { sub: token.sub, absoluteExpiresAt: token.absoluteExpiresAt };
      },
      redirect({ url }) {
        if (url === loginPath || url === `${config.origin}${loginPath}`)
          return `${config.origin}${loginPath}`;
        return `${config.origin}${inboxPath}`;
      },
    },
    // OAuth error metadata can include submitted codes or token details.
    logger: { error: (code) => console.error(`[rsvp-admin] ${code}`) },
  };
}

export async function requireRsvpAdmin() {
  const requestHeaders = await headers();
  const config = getRsvpAdminConfig();
  if (
    !config ||
    !isRsvpAdminOrigin(requestHeaders, config) ||
    requestHeaders.has('next-router-prefetch') ||
    requestHeaders.has('next-router-segment-prefetch') ||
    /prefetch|prerender/i.test(
      `${requestHeaders.get('sec-purpose')} ${requestHeaders.get('purpose')}`,
    )
  )
    redirect(loginPath);

  const cookie = (await cookies()).get(sessionCookie)?.value;
  if (!cookie) redirect(loginPath);

  // Decode the cookie directly so reading the inbox never rolls the session.
  const token = await decode({ token: cookie, secret: config.secret }).catch(
    () => null,
  );
  if (
    typeof token?.sub !== 'string' ||
    !config.subjects.has(token.sub) ||
    typeof token.absoluteExpiresAt !== 'number' ||
    !Number.isSafeInteger(token.absoluteExpiresAt) ||
    token.absoluteExpiresAt <= Date.now()
  )
    redirect(loginPath);

  return config;
}

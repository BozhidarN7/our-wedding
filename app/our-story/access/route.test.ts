// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, HEAD } from './route';
import {
  hasStoryAccess,
  storySessionCookie,
  storySessionMaxAge,
} from '@/components/our-story/server/storyAccess';

vi.mock('server-only', () => ({}));

const origin = 'https://wedding.example';
const invite = 'a'.repeat(43);
const signing = 'b'.repeat(43);
const start = new Date('2026-01-01T12:00:00Z');
const headers = new Headers({
  host: 'wedding.example',
  'x-forwarded-proto': 'https',
});

function request(query = '', requestHeaders = headers) {
  return new NextRequest(`${origin}/our-story/access${query}`, {
    headers: requestHeaders,
  });
}

// Synthetic protected resource, using the same guard as future album and images.
function fixture(cookie?: string, requestHeaders = headers) {
  return hasStoryAccess(requestHeaders, cookie)
    ? new Response('Our Story test fixture')
    : new Response(null, { status: 404 });
}

function authenticate(secret = invite) {
  return GET(request(`?key=${secret}`)).cookies.get(storySessionCookie)?.value;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('OUR_STORY_ENABLED', 'true');
  vi.stubEnv('OUR_STORY_ORIGIN', origin);
  vi.stubEnv('OUR_STORY_INVITE_SECRET', invite);
  vi.stubEnv('OUR_STORY_SESSION_SECRET', signing);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('Our Story gateway', () => {
  it.each(['', '?key=', '?key=wrong', `?key=${invite}&key=${invite}`])(
    'redirects an unauthorized visit to the ordinary invitation (%s)',
    (query) => {
      const response = GET(request(query));
      expect(response.status).toBe(303);
      expect(response.headers.get('location')).toBe('/');
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(fixture().status).toBe(404);
    },
  );

  it('issues a host-only secure cookie and clean, uncacheable redirect without rendering the secret', async () => {
    const response = GET(
      request(`?key=${invite}&return=https://external.example`),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/');
    expect(response.headers.get('cache-control')).toBe(
      'private, no-store, max-age=0',
    );
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(await response.text()).toBe('');
    const cookie = response.cookies.get(storySessionCookie)!;
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 86400,
    });
    expect(cookie.domain).toBeUndefined();
    expect(cookie.value).not.toContain(invite);
    expect(cookie.value).not.toContain(signing);
    expect(await fixture(cookie.value).text()).toBe('Our Story test fixture');
    expect(HEAD().headers.get('set-cookie')).toBeNull();
  });

  it('expires at exactly 24 hours and never renews by reading', () => {
    const cookie = authenticate();
    vi.setSystemTime(start.getTime() + storySessionMaxAge * 1000 - 1);
    expect(fixture(cookie).status).toBe(200);
    vi.setSystemTime(start.getTime() + storySessionMaxAge * 1000);
    expect(fixture(cookie).status).toBe(404);
    expect(fixture(authenticate()).status).toBe(200);
  });

  it('rejects tampered, malformed and future-dated sessions', () => {
    const cookie = authenticate()!;
    expect(
      fixture(cookie.slice(0, -1) + (cookie.endsWith('a') ? 'b' : 'a')).status,
    ).toBe(404);
    expect(
      fixture(
        cookie.replace(String(start.getTime()), String(start.getTime() + 1)),
      ).status,
    ).toBe(404);
    expect(fixture(`bogus.${cookie}`).status).toBe(404);
    vi.setSystemTime(start.getTime() - 1);
    expect(fixture(cookie).status).toBe(404);
  });

  it('rotates the link and invalidates prior sessions even with the same signing secret', () => {
    const cookie = authenticate();
    const replacement = 'c'.repeat(43);
    vi.stubEnv('OUR_STORY_INVITE_SECRET', replacement);
    expect(authenticate()).toBeUndefined();
    expect(fixture(cookie).status).toBe(404);
    expect(fixture(authenticate(replacement)).status).toBe(200);
  });

  it('disables new and existing sessions and permanently revokes them with signing key rotation', () => {
    const cookie = authenticate();
    vi.stubEnv('OUR_STORY_ENABLED', 'false');
    expect(authenticate()).toBeUndefined();
    expect(fixture(cookie).status).toBe(404);
    vi.stubEnv('OUR_STORY_SESSION_SECRET', 'd'.repeat(43));
    vi.stubEnv('OUR_STORY_ENABLED', 'true');
    expect(fixture(cookie).status).toBe(404);
    expect(fixture(authenticate()).status).toBe(200);
  });

  it.each([
    ['VERCEL_ENV', 'preview'],
    ['VERCEL_ENV', 'development'],
    ['VERCEL', undefined],
    ['OUR_STORY_ENABLED', undefined],
    ['OUR_STORY_ENABLED', '1'],
    ['OUR_STORY_ORIGIN', 'https://wedding.example/path'],
    ['OUR_STORY_ORIGIN', 'http://wedding.example'],
    ['OUR_STORY_INVITE_SECRET', 'short'],
    ['OUR_STORY_SESSION_SECRET', undefined],
    ['OUR_STORY_SESSION_SECRET', invite],
  ])('fails closed with %s = %s', (name, value) => {
    const cookie = authenticate();
    vi.stubEnv(name, value);
    expect(authenticate()).toBeUndefined();
    expect(fixture(cookie).status).toBe(404);
  });

  it.each<Record<string, string>>([
    { host: 'old-deployment.vercel.app', 'x-forwarded-proto': 'https' },
    { host: 'wedding.example', 'x-forwarded-proto': 'http' },
    {
      host: 'old-deployment.vercel.app',
      'x-forwarded-host': 'wedding.example',
      'x-forwarded-proto': 'https',
    },
  ])(
    'rejects generated deployment URLs, insecure traffic and forwarded host overrides',
    (values) => {
      const cookie = authenticate();
      const alternate = new Headers(values);
      expect(
        GET(request(`?key=${invite}`, alternate)).cookies.get(
          storySessionCookie,
        ),
      ).toBeUndefined();
      expect(fixture(cookie, alternate).status).toBe(404);
    },
  );

  it('permits explicit HTTPS loopback fixture configuration only in local development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('VERCEL', undefined);
    vi.stubEnv('VERCEL_ENV', undefined);
    vi.stubEnv('OUR_STORY_LOCAL_FIXTURE', 'true');
    vi.stubEnv('OUR_STORY_ORIGIN', 'https://localhost:3000');
    const localHeaders = new Headers({
      host: 'localhost:3000',
      'x-forwarded-proto': 'https',
    });
    const session = GET(request(`?key=${invite}`, localHeaders)).cookies.get(
      storySessionCookie,
    )?.value;
    expect(fixture(session, localHeaders).status).toBe(200);
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(fixture(session, localHeaders).status).toBe(404);
    vi.stubEnv('VERCEL_ENV', undefined);
    vi.stubEnv('NODE_ENV', 'production');
    expect(fixture(session, localHeaders).status).toBe(404);
  });
});

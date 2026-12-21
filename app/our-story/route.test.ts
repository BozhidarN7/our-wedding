// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { GET } from './route';
import { GET as status } from './session/route';
import { GET as runtime } from './runtime/[file]/route';
import { GET as portrait } from '@/app/invitation-portrait/route';
import {
  issueStorySession,
  storySessionCookie,
  storySessionMaxAge,
} from '@/components/our-story/server/storyAccess';
import { storyMediaManifest } from '@/components/our-story/server/storyMediaManifest';

vi.mock('server-only', () => ({}));
vi.mock('@/components/our-story/server/storyMediaManifest', () => ({
  storyMediaManifest: vi.fn(),
}));
vi.mock('node:fs/promises', () => ({
  readFile: vi.fn(async () => Buffer.from('protected script fixture')),
}));

const origin = 'https://wedding.example';
const invite = 'a'.repeat(43);
const hash = 'd'.repeat(64);
const headers = { host: 'wedding.example', 'x-forwarded-proto': 'https' };
function request(cookie?: string) {
  return new NextRequest(`${origin}/our-story`, {
    headers: {
      ...headers,
      ...(cookie ? { cookie: `${storySessionCookie}=${cookie}` } : {}),
    },
  });
}
function session() {
  return issueStorySession(new Headers(headers), invite)!;
}
const context = { params: Promise.resolve({ file: 'story.js' }) };

beforeEach(() => {
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('OUR_STORY_ENABLED', 'true');
  vi.stubEnv('OUR_STORY_ORIGIN', origin);
  vi.stubEnv('OUR_STORY_INVITE_SECRET', invite);
  vi.stubEnv('OUR_STORY_SESSION_SECRET', 'b'.repeat(43));
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
  vi.mocked(storyMediaManifest).mockClear();
  const variants = ['display', 'film'] as const;
  vi.mocked(storyMediaManifest).mockReturnValue({
    schemaVersion: 1,
    mode: 'fixture',
    version: 'private-release',
    entries: variants.map((variant) => ({
      assetId: 'fixture-photo',
      variant,
      width: 400,
      height: 300,
      contentType: 'image/webp',
      bytes: 42,
      sha256: hash,
      etag: 'etag',
      objectKey: 'private-bucket-path',
    })),
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

test('denies HTML, runtime and session before reading private data', async () => {
  const response = GET(request());
  expect(response.status).toBe(404);
  expect(await response.text()).not.toContain('story-config');
  expect(status(request()).status).toBe(404);
  expect((await portrait(request())).status).toBe(404);
  expect((await runtime(request(), context)).status).toBe(404);
  expect(storyMediaManifest).not.toHaveBeenCalled();
});

test('authorized HTML contains only versioned URL mappings and no storage details', async () => {
  const cookie = session();
  const response = GET(request(cookie));
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toContain('no-store');
  const html = await response.text();
  expect(html).toContain('blocking="render" src="/our-story/runtime/story.js"');
  expect(html).not.toContain('<h1>');
  expect(html).toContain(`/our-story/media/fixture-photo/display/${hash}`);
  expect(html).toContain(`/our-story/media/fixture-photo/film/${hash}`);
  expect(html).not.toContain('private-bucket-path');
  expect(html).not.toContain('private-release');
  expect(html).not.toContain(cookie);
  expect(status(request(cookie)).status).toBe(204);
  const script = await runtime(request(cookie), context);
  expect(script.headers.get('cache-control')).toContain('no-store');
  expect(await script.text()).toBe('protected script fixture');
  const traversal = { params: Promise.resolve({ file: '../story.js' }) };
  expect((await runtime(request(cookie), traversal)).status).toBe(404);
});

test.each(['expired', 'rotated', 'disabled'])(
  'denies all protected reader surfaces when %s',
  async (reason) => {
    const cookie = session();
    if (reason === 'expired') vi.advanceTimersByTime(storySessionMaxAge * 1000);
    if (reason === 'rotated')
      vi.stubEnv('OUR_STORY_INVITE_SECRET', 'c'.repeat(43));
    if (reason === 'disabled') vi.stubEnv('OUR_STORY_ENABLED', 'false');
    expect(GET(request(cookie)).status).toBe(404);
    expect(status(request(cookie)).status).toBe(404);
    expect((await portrait(request(cookie))).status).toBe(404);
    expect((await runtime(request(cookie), context)).status).toBe(404);
    expect(storyMediaManifest).not.toHaveBeenCalled();
  },
);

test('manifest failure has a Bulgarian fallback and invitation return', async () => {
  vi.mocked(storyMediaManifest).mockImplementationOnce(() => {
    throw new Error('private configuration');
  });
  const response = GET(request(session()));
  expect(response.status).toBe(503);
  expect(await response.text()).toContain('Обратно към поканата');
});

test('local chapter and manual shortcuts are projected only for the local review manifest', async () => {
  const productionRequest = new NextRequest(
    `${origin}/our-story?chapter=5&manual`,
    { headers: { ...headers, cookie: `${storySessionCookie}=${session()}` } },
  );
  expect(await GET(productionRequest).text()).not.toContain('localReview');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('VERCEL', undefined);
  vi.stubEnv('VERCEL_ENV', undefined);
  vi.stubEnv('OUR_STORY_LOCAL_REVIEW', 'true');
  vi.stubEnv('OUR_STORY_ORIGIN', 'https://localhost:3000');
  vi.mocked(storyMediaManifest).mockReturnValue({
    ...storyMediaManifest(),
    mode: 'review',
  });
  const localHeaders = new Headers({
    host: 'localhost:3000',
    'x-forwarded-proto': 'https',
  });
  const cookie = issueStorySession(localHeaders, invite)!;
  localHeaders.set('cookie', `${storySessionCookie}=${cookie}`);
  const local = new NextRequest(
    'https://localhost:3000/our-story?chapter=5&manual',
    { headers: localHeaders },
  );
  expect(await GET(local).text()).toContain(
    '"localReview":{"chapter":5,"manual":true}',
  );
  const invalid = new NextRequest(
    'https://localhost:3000/our-story?chapter=99',
    { headers: localHeaders },
  );
  expect(await GET(invalid).text()).toContain('"localReview":{"manual":false}');
});

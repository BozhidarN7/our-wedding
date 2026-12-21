// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { GET, HEAD } from './route';
import {
  issueStorySession,
  storySessionCookie,
  storySessionMaxAge,
} from '@/components/our-story/server/storyAccess';
import type {
  StoryMediaEntry,
  StoryPublication,
} from '@/components/our-story/server/storyMediaManifest';
import {
  createFixture,
  preparePublication,
} from '@/tools/our-story/preparePublication.mjs';
import {
  createManifest,
  jsonBytes,
  manifestEntryFromHash,
} from '@/tools/our-story/publicationFormat.mjs';

vi.mock('server-only', () => ({}));
const { send, provider } = vi.hoisted(() => ({
  send: vi.fn(),
  provider: vi.fn(),
}));
vi.mock('@aws-sdk/client-s3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@aws-sdk/client-s3')>();
  return {
    ...actual,
    S3Client: class {
      send = send;
    },
  };
});
vi.mock('@vercel/oidc-aws-credentials-provider', () => ({
  awsCredentialsProvider: provider,
}));

const origin = 'https://wedding.example';
const invite = 'a'.repeat(43);
const signing = 'b'.repeat(43);
const start = new Date('2026-01-01T12:00:00Z');
const requestHeaders = {
  host: 'wedding.example',
  'x-forwarded-proto': 'https',
};
let root: string;
let publication: string;
let manifest: StoryPublication;
let entry: StoryMediaEntry;
let bytes: Buffer;
let cookie: string;

function pack(value: unknown) {
  return gzipSync(jsonBytes(value)).toString('base64url');
}
function context(
  overrides: Partial<{ assetId: string; variant: string; hash: string }> = {},
) {
  return {
    params: Promise.resolve({
      assetId: entry.assetId,
      variant: entry.variant,
      hash: entry.sha256,
      ...overrides,
    }),
  };
}
function request(
  session: string | null = cookie,
  validator?: string,
  method: 'GET' | 'HEAD' = 'GET',
) {
  const headers = new Headers(requestHeaders);
  if (session) headers.set('cookie', `${storySessionCookie}=${session}`);
  if (validator) headers.set('if-none-match', validator);
  return new NextRequest(
    `${origin}/our-story/media/${entry.assetId}/${entry.variant}/${entry.sha256}`,
    { headers, method },
  );
}
function metadata() {
  return {
    ContentLength: entry.bytes,
    ContentType: entry.contentType,
    ChecksumSHA256: Buffer.from(entry.sha256, 'hex').toString('base64'),
    ServerSideEncryption: 'AES256',
  };
}
function response() {
  return {
    ...metadata(),
    Body: {
      transformToWebStream: () => new Blob([new Uint8Array(bytes)]).stream(),
    },
  };
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'story-media-test-'));
  const input = join(root, 'input');
  publication = join(root, 'publication');
  await createFixture(input);
  manifest = (await preparePublication(
    input,
    publication,
    'fixture',
  )) as StoryPublication;
  entry = manifest.entries[0];
  bytes = await readFile(join(publication, 'objects', entry.objectKey));
}, 30_000);
afterAll(async () => {
  if (root) await rm(root, { recursive: true, force: true });
});
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('OUR_STORY_ENABLED', 'true');
  vi.stubEnv('OUR_STORY_ORIGIN', origin);
  vi.stubEnv('OUR_STORY_INVITE_SECRET', invite);
  vi.stubEnv('OUR_STORY_SESSION_SECRET', signing);
  vi.stubEnv('OUR_STORY_MEDIA_MODE', 'fixture');
  vi.stubEnv('OUR_STORY_MEDIA_MANIFEST_VERSION', manifest.version);
  vi.stubEnv('OUR_STORY_MEDIA_MANIFEST', pack(manifest));
  vi.stubEnv('OUR_STORY_MEDIA_BUCKET', 'fixture-bucket');
  vi.stubEnv(
    'OUR_STORY_MEDIA_ROLE_ARN',
    'arn:aws:iam::123456789012:role/fixture-reader',
  );
  cookie = issueStorySession(new Headers(requestHeaders), invite)!;
  send.mockReset();
  send.mockImplementation((command) =>
    command instanceof HeadObjectCommand ? metadata() : response(),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function expectDenied(response: Response, status = 404) {
  expect(response.status).toBe(status);
  expect(response.headers.get('etag')).toBeNull();
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(await response.text()).toBe('');
  expect(send).not.toHaveBeenCalled();
}

describe('versioned Our Story media', () => {
  it('authorizes before resolving even a known conditional request', async () => {
    vi.stubEnv('OUR_STORY_MEDIA_MANIFEST', 'broken');
    const unresolved = { params: new Promise<never>(() => {}) };
    await expectDenied(await GET(request(null, entry.etag), unresolved));
    await expectDenied(
      await HEAD(request(null, entry.etag, 'HEAD'), unresolved),
    );
  });

  it.each([
    'expired',
    'rotated-link',
    'rotated-session',
    'disabled',
    'tampered',
    'preview',
  ])('rejects %s access including matching validators', async (state) => {
    if (state === 'expired')
      vi.setSystemTime(start.getTime() + storySessionMaxAge * 1000);
    if (state === 'rotated-link')
      vi.stubEnv('OUR_STORY_INVITE_SECRET', 'c'.repeat(43));
    if (state === 'rotated-session')
      vi.stubEnv('OUR_STORY_SESSION_SECRET', 'c'.repeat(43));
    if (state === 'disabled') vi.stubEnv('OUR_STORY_ENABLED', 'false');
    if (state === 'tampered') cookie += 'x';
    if (state === 'preview') vi.stubEnv('VERCEL_ENV', 'preview');
    await expectDenied(await GET(request(cookie, entry.etag), context()));
    await expectDenied(
      await HEAD(request(cookie, entry.etag, 'HEAD'), context()),
    );
  });

  it('streams the exact approved fixture image and uses only the manifest key with OIDC', async () => {
    const result = await GET(request(), context());
    expect(result.status).toBe(200);
    expect(result.headers.get('content-type')).toBe('image/webp');
    expect(result.headers.get('content-length')).toBe(String(entry.bytes));
    expect(result.headers.get('cache-control')).toContain('private, no-cache');
    expect(result.headers.get('cdn-cache-control')).toBe('no-store');
    expect(result.headers.get('vercel-cdn-cache-control')).toBe('no-store');
    expect(result.headers.get('vary')).toBe('Cookie');
    expect(result.headers.get('etag')).toBe(entry.etag);
    const resultBytes = Buffer.from(await result.arrayBuffer());
    expect(resultBytes).toEqual(bytes);
    expect(await sharp(resultBytes).metadata()).toMatchObject({
      width: entry.width,
      height: entry.height,
      format: 'webp',
    });
    expect(send).toHaveBeenCalledTimes(1);
    const command = send.mock.calls[0][0];
    expect(command).toBeInstanceOf(GetObjectCommand);
    expect(command.input).toEqual({
      Bucket: 'fixture-bucket',
      Key: entry.objectKey,
      ExpectedBucketOwner: '123456789012',
      ChecksumMode: 'ENABLED',
    });
    expect(provider).toHaveBeenCalledWith(
      expect.objectContaining({
        roleArn: 'arn:aws:iam::123456789012:role/fixture-reader',
      }),
    );
  });

  it('resolves a film strip independently of the display variant for the same asset', async () => {
    const film = manifest.entries.find(
      (candidate) => candidate.variant === 'film',
    )!;
    const filmBytes = await readFile(
      join(publication, 'objects', film.objectKey),
    );
    const filmContext = context({
      assetId: film.assetId,
      variant: film.variant,
      hash: film.sha256,
    });
    const display = manifest.entries.find(
      (candidate) =>
        candidate.assetId === film.assetId && candidate.variant === 'display',
    )!;
    await expectDenied(
      await GET(
        request(cookie, '*'),
        context({
          assetId: film.assetId,
          variant: 'film',
          hash: display.sha256,
        }),
      ),
    );
    send.mockResolvedValue({
      ContentLength: film.bytes,
      ContentType: film.contentType,
      ChecksumSHA256: Buffer.from(film.sha256, 'hex').toString('base64'),
      ServerSideEncryption: 'AES256',
      Body: {
        transformToWebStream: () =>
          new Blob([new Uint8Array(filmBytes)]).stream(),
      },
    });
    const result = await GET(request(), filmContext);
    expect(result.status).toBe(200);
    expect(result.headers.get('etag')).toBe(film.etag);
    expect(
      await sharp(Buffer.from(await result.arrayBuffer())).metadata(),
    ).toMatchObject({ width: film.width, height: film.height, format: 'webp' });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].input.Key).toBe(film.objectKey);
  });

  it('returns a fresh HEAD without downloading the body', async () => {
    const result = await HEAD(request(cookie, undefined, 'HEAD'), context());
    expect(result.status).toBe(200);
    expect(result.headers.get('content-length')).toBe(String(entry.bytes));
    expect(result.headers.get('etag')).toBe(entry.etag);
    expect(await result.text()).toBe('');
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand);
  });

  it('handles matching strong, weak, listed and wildcard validators without any S3 requests', async () => {
    for (const tag of [
      entry.etag,
      `W/${entry.etag}`,
      `"a,b", W/${entry.etag}`,
      '*',
    ]) {
      for (const handler of [GET, HEAD]) {
        const result = await handler(request(cookie, tag), context());
        expect(result.status).toBe(304);
        expect(result.headers.get('etag')).toBe(entry.etag);
        expect(result.headers.get('cache-control')).toContain(
          'private, no-cache',
        );
        expect(result.headers.get('content-length')).toBeNull();
        expect(await result.text()).toBe('');
      }
    }
    expect(send).not.toHaveBeenCalled();
  });

  it.each(['"previous"', 'invalid', '"previous", invalid', `"a,b"`])(
    'fetches the current representation for a different or malformed validator (%s)',
    async (tag) => {
      const result = await GET(request(cookie, tag), context());
      expect(result.status).toBe(200);
      expect(await result.arrayBuffer()).toHaveProperty(
        'byteLength',
        entry.bytes,
      );
      expect(send).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    { assetId: 'unknown' },
    { assetId: '../private' },
    { variant: 'original' },
    { variant: '../display' },
    { hash: 'f'.repeat(64) },
    { hash: '../manifest.json' },
  ])('denies a non-allowlisted version or path (%j)', async (override) => {
    await expectDenied(await GET(request(cookie, '*'), context(override)));
  });

  it('fails closed when the manifest version or trusted key is altered', async () => {
    vi.stubEnv('OUR_STORY_MEDIA_MANIFEST_VERSION', '0'.repeat(64));
    await expectDenied(await GET(request(cookie, entry.etag), context()), 503);
    vi.stubEnv('OUR_STORY_MEDIA_MANIFEST_VERSION', manifest.version);
    const changed = structuredClone(manifest);
    changed.entries[0].objectKey = 'private/original.jpg';
    vi.stubEnv('OUR_STORY_MEDIA_MANIFEST', pack(changed));
    await expectDenied(await GET(request(cookie, entry.etag), context()), 503);
  });

  it('returns a controlled failure when S3 cannot serve the image', async () => {
    send.mockRejectedValue(new Error('private storage detail'));
    for (const handler of [GET, HEAD]) {
      const result = await handler(request(), context());
      expect(result.status).toBe(503);
      expect(result.headers.get('etag')).toBeNull();
      expect(result.headers.get('cache-control')).toContain('no-store');
      expect(await result.text()).toBe('');
    }
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('refuses mismatched stored metadata and cancels the download', async () => {
    const cancel = vi.fn();
    send.mockResolvedValue({
      ...metadata(),
      ChecksumSHA256: 'changed',
      Body: { transformToWebStream: () => new ReadableStream({ cancel }) },
    });
    const result = await GET(request(), context());
    expect(result.status).toBe(503);
    expect(result.headers.get('etag')).toBeNull();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(await result.text()).toBe('');
  });

  it('serves verified local fixture bytes without any S3 access outside Vercel development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('VERCEL', undefined);
    vi.stubEnv('VERCEL_ENV', undefined);
    vi.stubEnv('OUR_STORY_LOCAL_FIXTURE', 'true');
    vi.stubEnv('OUR_STORY_LOCAL_PUBLICATION_DIR', publication);
    vi.stubEnv('OUR_STORY_ORIGIN', 'https://localhost:3000');
    const headers = new Headers({
      host: 'localhost:3000',
      'x-forwarded-proto': 'https',
    });
    const session = issueStorySession(headers, invite)!;
    headers.set('cookie', `${storySessionCookie}=${session}`);
    const result = await GET(
      new NextRequest('https://localhost:3000/our-story/media/fixture', {
        headers,
      }),
      context(),
    );
    expect(result.status).toBe(200);
    expect(Buffer.from(await result.arrayBuffer())).toEqual(bytes);
    expect(send).not.toHaveBeenCalled();
  });
});

it('review media is authorized only in loopback HTTPS local development', async () => {
  const review = createManifest(
    'review',
    manifest.entries.map(({ assetId, variant, width, height, bytes, sha256 }) =>
      manifestEntryFromHash(
        'review',
        assetId,
        variant,
        { width, height },
        bytes,
        sha256,
      ),
    ),
  );
  const reviewEntry = review.entries[0];
  const directory = join(root, 'review');
  const file = join(directory, 'objects', reviewEntry.objectKey);
  await mkdir(join(file, '..'), { recursive: true });
  await writeFile(file, bytes);
  vi.stubEnv('OUR_STORY_MEDIA_MODE', 'review');
  vi.stubEnv('OUR_STORY_MEDIA_MANIFEST_VERSION', review.version);
  vi.stubEnv('OUR_STORY_MEDIA_MANIFEST', pack(review));
  vi.stubEnv('OUR_STORY_LOCAL_REVIEW', 'true');
  vi.stubEnv('OUR_STORY_LOCAL_PUBLICATION_DIR', directory);
  expect((await GET(request(), context())).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('VERCEL', undefined);
  vi.stubEnv('VERCEL_ENV', undefined);
  vi.stubEnv('OUR_STORY_ORIGIN', 'https://localhost:3000');
  const headers = new Headers({
    host: 'localhost:3000',
    'x-forwarded-proto': 'https',
  });
  const url = 'https://localhost:3000/our-story/media/fixture';
  expect((await GET(new NextRequest(url, { headers }), context())).status).toBe(
    404,
  );
  const session = issueStorySession(headers, invite)!;
  headers.set('cookie', `${storySessionCookie}=${session}`);
  const response = await GET(new NextRequest(url, { headers }), context());
  expect(response.status).toBe(200);
  expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
  expect(send).not.toHaveBeenCalled();
  vi.stubEnv('OUR_STORY_LOCAL_REVIEW', 'false');
  expect((await GET(new NextRequest(url, { headers }), context())).status).toBe(
    404,
  );
});

import 'server-only';

import { gunzipSync } from 'node:zlib';
import { isLocalStoryDevelopment } from './storyAccess';
import { validateManifest } from '@/tools/our-story/publicationFormat.mjs';

export type StoryMediaEntry = {
  assetId: string;
  variant: 'display' | 'film';
  width: number;
  height: number;
  contentType: 'image/webp';
  bytes: number;
  objectKey: string;
  sha256: string;
  etag: string;
};

export type StoryPublication = {
  schemaVersion: 1;
  mode: 'fixture' | 'approved' | 'review';
  entries: StoryMediaEntry[];
  version: string;
};

let cached:
  | {
      packed: string;
      version: string;
      mode: string;
      manifest: StoryPublication;
    }
  | undefined;

// The packed manifest is private deployment configuration, never a build input.
export function storyMediaManifest(): StoryPublication {
  const packed = process.env.OUR_STORY_MEDIA_MANIFEST;
  const version = process.env.OUR_STORY_MEDIA_MANIFEST_VERSION;
  const mode = process.env.OUR_STORY_MEDIA_MODE;
  const localReview =
    isLocalStoryDevelopment() && process.env.OUR_STORY_LOCAL_REVIEW === 'true';
  if (
    !packed ||
    packed.length > 48_000 ||
    !/^[A-Za-z0-9_-]+$/.test(packed) ||
    !version ||
    !/^[a-f0-9]{64}$/.test(version) ||
    (mode !== 'fixture' &&
      mode !== 'approved' &&
      !(localReview && mode === 'review')) ||
    (mode === 'approved' &&
      !(process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production'))
  ) {
    throw new Error('Story media configuration unavailable');
  }
  if (
    cached?.packed === packed &&
    cached.version === version &&
    cached.mode === mode
  )
    return cached.manifest;
  const raw = JSON.parse(
    gunzipSync(Buffer.from(packed, 'base64url'), {
      maxOutputLength: 256_000,
    }).toString('utf8'),
  );
  const manifest = validateManifest(raw, mode, localReview) as StoryPublication;
  if (manifest.version !== version)
    throw new Error('Story media version mismatch');
  cached = { packed, version, mode, manifest };
  return manifest;
}

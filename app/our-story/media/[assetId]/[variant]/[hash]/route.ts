import { NextRequest } from 'next/server';
import {
  hasStoryAccess,
  storySessionCookie,
} from '@/components/our-story/server/storyAccess';
import { storyMediaManifest } from '@/components/our-story/server/storyMediaManifest';
import { readStoryMedia } from '@/components/our-story/server/storyMediaStorage';

const privateHeaders = {
  'Cache-Control': 'private, no-cache, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

function unavailable(status: number) {
  return new Response(null, {
    status,
    headers: {
      ...privateHeaders,
      'Cache-Control': 'private, no-store, max-age=0',
    },
  });
}

// Compare entity-tags weakly for GET/HEAD, accepting a comma-separated list
// or wildcard. Reject malformed lists as a whole; quoted tags may contain commas.
function matchesValidator(value: string | null, etag: string) {
  if (!value) return false;
  if (value.trim() === '*') return true;
  const tag = '(?:W/)?"[\\x21\\x23-\\x7e\\x80-\\xff]*"';
  if (!new RegExp(`^\\s*${tag}(?:\\s*,\\s*${tag})*\\s*$`).test(value))
    return false;
  return [...value.matchAll(new RegExp(tag, 'g'))].some(
    ([candidate]) => candidate.replace(/^W\//, '') === etag,
  );
}

type Context = {
  params: Promise<{ assetId: string; variant: string; hash: string }>;
};

async function serve(request: NextRequest, context: Context, head: boolean) {
  if (
    !hasStoryAccess(
      request.headers,
      request.cookies.get(storySessionCookie)?.value,
    )
  )
    return unavailable(404);
  const { assetId, variant, hash } = await context.params;
  try {
    const manifest = storyMediaManifest();
    const entry = manifest.entries.find(
      (candidate) =>
        candidate.assetId === assetId &&
        candidate.variant === variant &&
        candidate.sha256 === hash,
    );
    if (!entry) return unavailable(404);
    const headers = { ...privateHeaders, ETag: entry.etag };
    if (matchesValidator(request.headers.get('if-none-match'), entry.etag))
      return new Response(null, { status: 304, headers });
    const body = await readStoryMedia(
      entry,
      manifest.mode,
      head,
      request.signal,
    );
    return new Response(body, {
      headers: {
        ...headers,
        'Content-Type': entry.contentType,
        'Content-Length': String(entry.bytes),
      },
    });
  } catch {
    // Do not expose S3 details, keys, credentials or manifest content to guests.
    return unavailable(503);
  }
}

export function GET(request: NextRequest, context: Context) {
  return serve(request, context, false);
}

export function HEAD(request: NextRequest, context: Context) {
  return serve(request, context, true);
}

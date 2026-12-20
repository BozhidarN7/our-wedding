import 'server-only';
import type { NextRequest } from 'next/server';
import { hasStoryAccess, storySessionCookie } from './storyAccess';

export const storyPrivateHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export function authorizedStorySession(request: NextRequest) {
  const cookie = request.cookies.get(storySessionCookie)?.value;
  return cookie && hasStoryAccess(request.headers, cookie) ? cookie : undefined;
}

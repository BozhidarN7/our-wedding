import { NextRequest, NextResponse } from 'next/server';
import {
  issueStorySession,
  storySessionCookie,
  storySessionMaxAge,
} from '@/components/our-story/server/storyAccess';

function cleanRedirect() {
  return new NextResponse(null, {
    status: 303,
    headers: {
      Location: '/',
      'Cache-Control': 'private, no-store, max-age=0',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export function GET(request: NextRequest) {
  const response = cleanRedirect();
  const secrets = request.nextUrl.searchParams.getAll('key');
  const session =
    secrets.length === 1
      ? issueStorySession(request.headers, secrets[0])
      : undefined;
  if (session) {
    response.cookies.set(storySessionCookie, session, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: storySessionMaxAge,
    });
  }
  return response;
}

export function HEAD() {
  return cleanRedirect();
}

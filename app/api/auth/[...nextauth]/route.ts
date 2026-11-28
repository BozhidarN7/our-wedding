import NextAuth from 'next-auth';
import type { NextRequest } from 'next/server';

import {
  getRsvpAdminConfig,
  isRsvpAdminOrigin,
  rsvpAdminAuthOptions,
} from '@/components/rsvp/server/rsvpAdminAuth';

const cacheControl = 'private, no-store, max-age=0';

async function handleAuth(
  request: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> },
) {
  const config = getRsvpAdminConfig();
  if (!config || !isRsvpAdminOrigin(request.headers, config)) {
    return new Response(null, {
      status: 404,
      headers: { 'Cache-Control': cacheControl },
    });
  }

  const action = (await context.params).nextauth.join('/');
  const supported =
    request.method === 'POST'
      ? ['signin/cognito', 'signout'].includes(action) &&
        !request.nextUrl.search &&
        request.headers.get('origin') === config.origin
      : ['providers', 'csrf', 'signin', 'error', 'callback/cognito'].includes(
          action,
        );
  if (!supported) {
    return new Response(null, {
      status: 404,
      headers: { 'Cache-Control': cacheControl },
    });
  }

  const response: Response = await NextAuth(rsvpAdminAuthOptions(config))(
    request,
    context,
  );
  response.headers.set('Cache-Control', cacheControl);
  return response;
}

export { handleAuth as GET, handleAuth as POST };

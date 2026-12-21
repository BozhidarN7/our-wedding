import 'server-only';

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const storySessionCookie = '__Host-our-story';
export const storySessionMaxAge = 24 * 60 * 60;

// Both independent credentials are generated from 32 random bytes.
const credentialPattern = /^[A-Za-z0-9_-]{43}$/;

function isCredential(value: string | undefined | null): value is string {
  return value?.length === 43 && credentialPattern.test(value);
}

export function isLocalStoryDevelopment() {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.VERCEL !== undefined ||
    process.env.VERCEL_ENV !== undefined
  )
    return false;
  try {
    const origin = new URL(process.env.OUR_STORY_ORIGIN ?? '');
    return (
      origin.protocol === 'https:' &&
      origin.origin === process.env.OUR_STORY_ORIGIN &&
      ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
    );
  } catch {
    return false;
  }
}

function accessConfig() {
  if (process.env.OUR_STORY_ENABLED !== 'true') return;

  const origin = process.env.OUR_STORY_ORIGIN;
  const inviteSecret = process.env.OUR_STORY_INVITE_SECRET;
  const signingSecret = process.env.OUR_STORY_SESSION_SECRET;
  if (
    !origin ||
    !isCredential(inviteSecret) ||
    !isCredential(signingSecret) ||
    inviteSecret === signingSecret
  ) {
    return;
  }

  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.origin !== origin) return;

    const production =
      process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production';
    const local =
      isLocalStoryDevelopment() &&
      (process.env.OUR_STORY_LOCAL_FIXTURE === 'true' ||
        process.env.OUR_STORY_LOCAL_REVIEW === 'true');
    if (!production && !local) return;

    // Rotating either secret invalidates every session. Include the origin to
    // bind the signing key to the intended invitation domain.
    const signingKey = createHmac('sha256', signingSecret)
      .update(`our-story:v1:${origin}:${inviteSecret}`)
      .digest();
    return { host: url.host, inviteSecret, signingKey };
  } catch {
    return;
  }
}

type AccessConfig = NonNullable<ReturnType<typeof accessConfig>>;
type RequestHeaders = Pick<Headers, 'get'>;

function isAllowedOrigin(headers: RequestHeaders, config: AccessConfig) {
  return (
    headers.get('host') === config.host &&
    headers.get('x-forwarded-proto') === 'https'
  );
}

function equalSecret(actual: string, expected: string) {
  return timingSafeEqual(
    createHash('sha256').update(actual).digest(),
    createHash('sha256').update(expected).digest(),
  );
}

function signature(issuedAt: number, config: AccessConfig) {
  return createHmac('sha256', config.signingKey)
    .update(`session:v1:${issuedAt}`)
    .digest('base64url');
}

export function issueStorySession(
  headers: RequestHeaders,
  secret: string | null,
) {
  const config = accessConfig();
  if (
    !config ||
    !isAllowedOrigin(headers, config) ||
    !isCredential(secret) ||
    !equalSecret(secret, config.inviteSecret)
  ) {
    return;
  }

  const issuedAt = Date.now();
  return `v1.${issuedAt}.${signature(issuedAt, config)}`;
}

// Call on every protected request, before reading story data or considering
// conditional cache headers. Validation never extends the original expiry.
export function hasStoryAccess(
  headers: RequestHeaders,
  cookie: string | undefined,
) {
  const config = accessConfig();
  if (!config || !isAllowedOrigin(headers, config) || !cookie) return false;

  const parts = /^v1\.(\d{1,15})\.([A-Za-z0-9_-]{43})$/.exec(cookie);
  if (!parts || parts[0] !== cookie) return false;
  const issuedAt = Number(parts[1]);
  const now = Date.now();
  return (
    Number.isSafeInteger(issuedAt) &&
    String(issuedAt) === parts[1] &&
    issuedAt <= now &&
    now - issuedAt < storySessionMaxAge * 1_000 &&
    equalSecret(parts[2], signature(issuedAt, config))
  );
}

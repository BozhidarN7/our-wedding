import { createHmac } from 'node:crypto';
import { privateInput, sha256 } from './publicationFiles.mjs';
import { publicationModes, verifyPublication } from './publicationManifest.mjs';

const cookieName = '__Host-our-story';
const day = 86_400_000;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function credential(name) {
  const value = process.env[name];
  check(/^[A-Za-z0-9_-]{43}$/.test(value ?? ''), `Set ${name} locally`);
  return value;
}

function session(origin, invite, signing, issuedAt) {
  const key = createHmac('sha256', signing)
    .update(`our-story:v1:${origin}:${invite}`)
    .digest();
  const signature = createHmac('sha256', key)
    .update(`session:v1:${issuedAt}`)
    .digest('base64url');
  return `${cookieName}=v1.${issuedAt}.${signature}`;
}

function mediaPath(entry) {
  return `/our-story/media/${entry.assetId}/${entry.variant}/${entry.sha256}`;
}

async function run() {
  const [phase, mode, directory] = process.argv.slice(2);
  check(
    [
      'enabled',
      'initial-disabled',
      'disabled',
      'rotated',
      'reenabled',
    ].includes(phase) &&
      publicationModes.includes(mode) &&
      directory,
    'Usage: rehearsal.mjs enabled|initial-disabled|disabled|rotated|reenabled fixture|approved <publication-directory>',
  );
  const origin = process.env.OUR_STORY_ORIGIN;
  check(
    origin &&
      new URL(origin).origin === origin &&
      origin.startsWith('https://'),
    'Set the exact HTTPS OUR_STORY_ORIGIN',
  );
  const invite = credential('OUR_STORY_INVITE_SECRET');
  const signing = credential('OUR_STORY_SESSION_SECRET');
  const manifest = await verifyPublication(await privateInput(directory), mode);
  const first = manifest.entries[0];
  const firstPath = mediaPath(first);
  let requests = 0;
  let imageBytes = 0;

  async function request(path, { cookie, validator, method = 'GET' } = {}) {
    requests++;
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (validator) headers['If-None-Match'] = validator;
    try {
      return await fetch(origin + path, {
        method,
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new Error(
        'HTTPS request failed (check deployment, TLS and connectivity)',
      );
    }
  }
  async function gateway(secret, allowed) {
    const response = await request(`/our-story/access?key=${secret}`);
    check(
      response.status === 303 && response.headers.get('location') === '/',
      'Gateway did not redirect to clean invitation',
    );
    check(
      response.headers.get('cache-control')?.includes('no-store') &&
        response.headers.get('referrer-policy') === 'no-referrer',
      'Unsafe gateway headers',
    );
    const cookie = response.headers.get('set-cookie');
    await response.arrayBuffer();
    if (!allowed) {
      check(!cookie?.includes(cookieName), 'Rejected link issued a session');
      return;
    }
    check(
      cookie?.startsWith(`${cookieName}=`) &&
        /;\s*Max-Age=86400(?:;|$)/i.test(cookie) &&
        /;\s*HttpOnly(?:;|$)/i.test(cookie) &&
        /;\s*Secure(?:;|$)/i.test(cookie) &&
        /;\s*Path=\/(?:;|$)/i.test(cookie) &&
        /;\s*SameSite=Lax(?:;|$)/i.test(cookie) &&
        !/;\s*Domain=/i.test(cookie),
      'Invalid session cookie attributes',
    );
    return cookie.split(';')[0];
  }
  async function denied(cookie, description) {
    for (const method of ['GET', 'HEAD']) {
      for (const validator of [undefined, first.etag]) {
        const response = await request(firstPath, {
          cookie,
          validator,
          method,
        });
        check(
          response.status === 404 &&
            !response.headers.has('etag') &&
            response.headers.get('cache-control')?.includes('no-store') &&
            (await response.arrayBuffer()).byteLength === 0,
          `${description}: media ${method} not denied`,
        );
      }
    }
    for (const path of [
      '/our-story',
      '/our-story/session',
      '/our-story/runtime/story.js',
      '/our-story/runtime/story.css',
    ]) {
      const response = await request(path, { cookie });
      check(
        response.status === 404 &&
          response.headers.get('cache-control')?.includes('no-store'),
        `${description}: protected route not denied`,
      );
      await response.arrayBuffer();
    }
  }
  await denied(undefined, 'Signed out');
  await gateway(
    invite === 'a'.repeat(43) ? 'b'.repeat(43) : 'a'.repeat(43),
    false,
  );
  if (phase === 'initial-disabled') {
    await gateway(invite, false);
    await denied(
      session(origin, invite, signing, Date.now() - 60_000),
      'Correctly signed session while disabled',
    );
    console.log(JSON.stringify({ phase, mode, requests, result: 'pass' }));
    return;
  }
  if (phase !== 'enabled') {
    const oldInvite = credential('OUR_STORY_PREVIOUS_INVITE_SECRET');
    const oldSigning = credential('OUR_STORY_PREVIOUS_SESSION_SECRET');
    if (phase === 'rotated') {
      check(oldInvite !== invite, 'Invitation secret was not rotated');
      await gateway(oldInvite, false);
    } else {
      check(oldSigning !== signing, 'Session signing secret was not rotated');
      if (phase === 'disabled') await gateway(oldInvite, false);
    }
    await denied(
      session(origin, oldInvite, oldSigning, Date.now() - 60_000),
      'Previous session',
    );
    if (phase === 'disabled') {
      await gateway(invite, false);
      console.log(JSON.stringify({ phase, mode, requests, result: 'pass' }));
      return;
    }
  }
  const cookie = await gateway(invite, true);
  const issuedAt = Number(cookie.split('.')[1]);
  check(
    Number.isSafeInteger(issuedAt) &&
      Math.abs(Date.now() - issuedAt) < 60_000 &&
      session(origin, invite, signing, issuedAt) === cookie,
    'Session does not match the configured credentials and issue time',
  );
  await denied(
    session(origin, invite, signing, Date.now() - day - 60_000),
    'Expired session',
  );
  await denied(
    `${cookie.slice(0, -1)}${cookie.endsWith('a') ? 'b' : 'a'}`,
    'Altered session',
  );
  const available = await request('/our-story/session', { cookie });
  check(available.status === 204, 'Valid session rejected');
  const reader = await request('/our-story', { cookie });
  const html = await reader.text();
  check(
    reader.status === 200 &&
      reader.headers.get('cache-control')?.includes('no-store') &&
      html.includes('id="story-config"'),
    'Protected reader unavailable',
  );
  check(
    manifest.entries.every((entry) => html.includes(mediaPath(entry))),
    'Reader does not reference the complete release',
  );
  for (const file of ['story.js', 'story.css']) {
    const runtime = await request(`/our-story/runtime/${file}`, { cookie });
    check(
      runtime.status === 200 &&
        runtime.headers.get('cache-control')?.includes('no-store') &&
        (await runtime.arrayBuffer()).byteLength > 0,
      `Authorized reader runtime unavailable: ${file}`,
    );
  }
  for (const entry of manifest.entries) {
    const path = mediaPath(entry);
    const response = await request(path, { cookie });
    const body = Buffer.from(await response.arrayBuffer());
    const description = `${entry.assetId}/${entry.variant}`;
    check(
      response.status === 200 &&
        response.headers.get('content-type') === entry.contentType &&
        response.headers.get('etag') === entry.etag &&
        body.length === entry.bytes &&
        sha256(body) === entry.sha256,
      `Fresh image differs from manifest: ${description}`,
    );
    check(
      ['private', 'no-cache', 'must-revalidate'].every((value) =>
        response.headers.get('cache-control')?.includes(value),
      ) &&
        response.headers.get('vary')?.toLowerCase().includes('cookie') &&
        !/hit|stale/i.test(response.headers.get('x-vercel-cache') ?? ''),
      `Unsafe cache policy: ${description}`,
    );
    imageBytes += body.length;
    const conditional = await request(path, { cookie, validator: entry.etag });
    check(
      conditional.status === 304 &&
        conditional.headers.get('etag') === entry.etag &&
        conditional.headers.get('cache-control')?.includes('private') &&
        !/hit|stale/i.test(conditional.headers.get('x-vercel-cache') ?? '') &&
        (await conditional.arrayBuffer()).byteLength === 0,
      `Conditional request failed: ${description}`,
    );
  }
  const head = await request(firstPath, { cookie, method: 'HEAD' });
  // The Vercel edge can omit Content-Length on a bodyless HEAD response.
  // If it supplies the header, it must describe the corresponding GET body.
  const headLength = head.headers.get('content-length');
  check(
    head.status === 200 &&
      head.headers.get('content-type') === first.contentType &&
      head.headers.get('etag') === first.etag &&
      (headLength === null || Number(headLength) === first.bytes) &&
      (await head.arrayBuffer()).byteLength === 0,
    'Authorized HEAD failed',
  );
  const changedValidator = await request(firstPath, {
    cookie,
    validator: '"sha256-' + '0'.repeat(64) + '"',
  });
  check(
    changedValidator.status === 200 &&
      changedValidator.headers.get('etag') === first.etag &&
      sha256(Buffer.from(await changedValidator.arrayBuffer())) ===
        first.sha256,
    'Changed conditional validator did not retrieve the current image',
  );
  const conditionalHead = await request(firstPath, {
    cookie,
    method: 'HEAD',
    validator: first.etag,
  });
  check(
    conditionalHead.status === 304 &&
      conditionalHead.headers.get('etag') === first.etag &&
      (await conditionalHead.arrayBuffer()).byteLength === 0,
    'Authorized conditional HEAD failed',
  );
  const unknown = await request(
    firstPath.replace(first.sha256, '0'.repeat(64)),
    {
      cookie,
      validator: first.etag,
    },
  );
  check(
    unknown.status === 404 && (await unknown.arrayBuffer()).byteLength === 0,
    'Unknown content hash was accepted',
  );
  await denied(undefined, 'Signed out after authorized cache population');
  console.log(
    JSON.stringify({
      phase,
      mode,
      manifestVersion: manifest.version,
      requests,
      images: manifest.entries.length,
      imageBytes,
      result: 'pass',
    }),
  );
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

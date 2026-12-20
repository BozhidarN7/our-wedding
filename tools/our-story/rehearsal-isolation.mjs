import { createHmac } from 'node:crypto';
import { privateInput } from './publicationFiles.mjs';
import { verifyPublication } from './publicationManifest.mjs';

const origin = process.env.OUR_STORY_ORIGIN;
const oldOrigin = process.env.OUR_STORY_OLD_DEPLOYMENT_ORIGIN;
const oldId = process.env.OUR_STORY_OLD_DEPLOYMENT_ID;
const oldInvite = process.env.OUR_STORY_PREVIOUS_INVITE_SECRET;
const oldSigning = process.env.OUR_STORY_PREVIOUS_SESSION_SECRET;
const currentInvite = process.env.OUR_STORY_INVITE_SECRET;
const currentSigning = process.env.OUR_STORY_SESSION_SECRET;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function validOrigin(value) {
  return value?.startsWith('https://') && new URL(value).origin === value;
}

function storyCookie(invite, signing, issuedAt) {
  const key = createHmac('sha256', signing)
    .update(`our-story:v1:${origin}:${invite}`)
    .digest();
  const signature = createHmac('sha256', key)
    .update(`session:v1:${issuedAt}`)
    .digest('base64url');
  return `__Host-our-story=v1.${issuedAt}.${signature}`;
}

async function run() {
  const [mode, directory] = process.argv.slice(2);
  check(
    validOrigin(origin) && validOrigin(oldOrigin) && origin !== oldOrigin,
    'Provide distinct exact HTTPS canonical and old deployment origins',
  );
  check(
    /^(?:dpl_)?[A-Za-z0-9]+$/.test(oldId ?? ''),
    'Provide the old deployment ID',
  );
  check(
    /^[A-Za-z0-9_-]{43}$/.test(oldInvite ?? '') &&
      /^[A-Za-z0-9_-]{43}$/.test(oldSigning ?? ''),
    'Provide previous fixture credentials locally',
  );
  const manifest = await verifyPublication(await privateInput(directory), mode);
  const entry = manifest.entries[0];
  const path = `/our-story/media/${entry.assetId}/${entry.variant}/${entry.sha256}`;
  const cookie = storyCookie(oldInvite, oldSigning, Date.now() - 60_000);
  const variants = [];
  const rawId = oldId.replace(/^dpl_/, '');
  for (const id of new Set([rawId, `dpl_${rawId}`])) {
    variants.push({
      label: `${id.startsWith('dpl_') ? 'prefixed' : 'raw'} query`,
      query: `dpl=${id}`,
    });
    variants.push({
      label: `${id.startsWith('dpl_') ? 'prefixed' : 'raw'} header`,
      headers: { 'x-deployment-id': id },
    });
    variants.push({
      label: `${id.startsWith('dpl_') ? 'prefixed' : 'raw'} cookie`,
      pinCookie: `__vdpl=${id}`,
    });
  }
  let requests = 0;
  async function request(
    target,
    {
      route,
      query,
      headers = {},
      pinCookie,
      signedIn,
      method = 'GET',
      conditional,
    },
  ) {
    const requestHeaders = { ...headers };
    if (signedIn || pinCookie)
      requestHeaders.Cookie = [signedIn && cookie, pinCookie]
        .filter(Boolean)
        .join('; ');
    if (conditional) requestHeaders['If-None-Match'] = entry.etag;
    const url =
      target +
      route +
      (query ? `${route.includes('?') ? '&' : '?'}${query}` : '');
    requests++;
    try {
      return await fetch(url, {
        method,
        headers: requestHeaders,
        redirect: 'manual',
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new Error('HTTPS deployment-isolation request failed');
    }
  }
  const rejected = new Set([400, 401, 403, 404, 410]);
  function isDenied(response) {
    if (rejected.has(response.status)) return true;
    if (![302, 307].includes(response.status)) return false;
    // Vercel Authentication can redirect to its sign-in endpoint instead of
    // returning an HTTP denial status. Never follow the redirect.
    const location = response.headers.get('location');
    return (
      location?.startsWith('https://vercel.com/sso-api?') &&
      !response.headers.get('set-cookie')?.includes('__Host-our-story=')
    );
  }
  const reports = [];
  async function verify(target, variant) {
    const statuses = new Set();
    for (const signedIn of [false, true]) {
      for (const route of [
        '/our-story',
        '/our-story/session',
        '/our-story/runtime/story.js',
        '/our-story/runtime/story.css',
        path,
      ]) {
        const response = await request(target, {
          ...variant,
          route,
          signedIn,
          conditional: route === path,
        });
        statuses.add(response.status);
        check(
          isDenied(response),
          `Protected content reachable via ${variant.label}`,
        );
        if (route === path)
          check(
            !response.headers.get('content-type')?.includes('image/webp'),
            `Photo bytes returned via ${variant.label}`,
          );
        await response.arrayBuffer();
      }
      const head = await request(target, {
        ...variant,
        route: path,
        signedIn,
        conditional: true,
        method: 'HEAD',
      });
      check(isDenied(head), `Conditional HEAD reachable via ${variant.label}`);
      await head.arrayBuffer();
    }
    const gateway = await request(target, {
      ...variant,
      route: `/our-story/access?key=${oldInvite}`,
    });
    const newSession = gateway.headers
      .get('set-cookie')
      ?.match(
        /(?:^|,\s*)(__Host-our-story=v1\.(\d{1,15})\.[A-Za-z0-9_-]{43})(?:;|$)/,
      );
    let gatewaySession = 'none';
    if (newSession) {
      // Re-enabling preserves the link, but it must only issue a session with
      // the replacement signing key. An old generated origin must always deny.
      const issuedAt = Number(newSession[2]);
      check(
        target === origin &&
          currentInvite === oldInvite &&
          /^[A-Za-z0-9_-]{43}$/.test(currentSigning ?? '') &&
          currentSigning !== oldSigning &&
          Math.abs(Date.now() - issuedAt) < 60_000 &&
          gateway.status === 303 &&
          gateway.headers.get('location') === '/' &&
          newSession[1] ===
            storyCookie(currentInvite, currentSigning, issuedAt) &&
          newSession[1] !== storyCookie(oldInvite, oldSigning, issuedAt),
        `A previous-policy session was established via ${variant.label}`,
      );
      gatewaySession = 'current signing key';
    } else {
      check(
        (isDenied(gateway) ||
          (gateway.status === 303 &&
            gateway.headers.get('location') === '/')) &&
          !gateway.headers.get('set-cookie')?.includes('__Host-our-story='),
        `Previous link established access via ${variant.label}`,
      );
    }
    await gateway.arrayBuffer();
    reports.push({
      route: variant.label,
      denialStatuses: [...statuses],
      gatewayStatus: gateway.status,
      gatewaySession,
    });
  }
  const root = await request(oldOrigin, { route: '/' });
  check(isDenied(root), 'Old generated deployment remains publicly accessible');
  await root.arrayBuffer();
  await verify(oldOrigin, { label: 'old generated deployment' });
  for (const variant of variants) await verify(origin, variant);
  console.log(
    JSON.stringify(
      {
        mode,
        requests,
        oldGeneratedStatus: root.status,
        reports,
        result: 'pass',
      },
      null,
      2,
    ),
  );
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

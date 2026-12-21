import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { lstat, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { regularFile, writePrivateFile } from './publicationFiles.mjs';
import {
  inspectWebp,
  prepareDisplay,
  prepareFilm,
} from './publicationImages.mjs';
import { publicationInventory } from './publicationInventory.mjs';
import { createManifest, manifestEntry } from './publicationManifest.mjs';
import { validateManifest } from './publicationFormat.mjs';

const source = fileURLToPath(
  new URL('../../.local-our-story/', import.meta.url),
);
const root = fileURLToPath(new URL('../..', import.meta.url));
const next = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const args = process.argv.slice(2);
const secret = () => randomBytes(32).toString('base64url');

function optionValue(long, short) {
  for (let index = args.length - 1; index >= 0; index--) {
    const arg = args[index];
    if (arg === long || arg === short) return args[index + 1];
    if (arg.startsWith(`${long}=`)) return arg.slice(long.length + 1);
    if (arg.startsWith(short) && arg.length > short.length) {
      return arg.slice(short.length).replace(/^=/, '');
    }
  }
}

const hostname = optionValue('--hostname', '-H') ?? 'localhost';
const port = optionValue('--port', '-p') ?? process.env.PORT ?? '3000';
const loopback = ['localhost', '127.0.0.1', '::1'].includes(hostname);
const reviewAllowed =
  loopback &&
  /^\d+$/.test(port) &&
  Number(port) > 0 &&
  Number(port) <= 65535 &&
  process.env.VERCEL === undefined &&
  process.env.VERCEL_ENV === undefined &&
  process.env.OUR_STORY_LOCAL_FIXTURE !== 'true' &&
  process.env.OUR_STORY_LOCAL_REVIEW !== 'false' &&
  !args.includes('--help') &&
  !args.includes('-h');

async function hasLocalPhotos() {
  const files = await Promise.all(
    publicationInventory.map(async ({ assetId }) => {
      try {
        return (await lstat(join(source, `${assetId}.webp`))).isFile();
      } catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
      }
    }),
  );
  const count = files.filter(Boolean).length;
  if (count === files.length) return true;
  console.log(
    `Our Story local review skipped: ${count}/${files.length} private photos available.`,
  );
  return false;
}

async function prepareLocalReview(directory, origin) {
  const entries = [];
  for (const target of publicationInventory) {
    const { assetId, film } = target;
    const display = await prepareDisplay(
      await regularFile(join(source, `${assetId}.webp`)),
      target,
    );
    const variants = [['display', display]];
    if (film) variants.push(['film', await prepareFilm(display)]);
    for (const [variant, bytes] of variants) {
      const entry = manifestEntry(
        'review',
        assetId,
        variant,
        await inspectWebp(bytes),
        bytes,
      );
      await writePrivateFile(
        join(directory, 'objects', entry.objectKey),
        bytes,
      );
      entries.push(entry);
    }
  }
  const manifest = validateManifest(
    createManifest('review', entries),
    'review',
    true,
  );
  const invite = secret();
  console.log(
    `Prepared ${entries.length} local image variants.\nOpen this disposable local access link after Next.js is ready:\n${origin}/our-story/access?key=${invite}\nThen open ${origin}/our-story (optional ?chapter=1–6 and &manual).`,
  );
  return {
    OUR_STORY_ENABLED: 'true',
    OUR_STORY_ORIGIN: origin,
    OUR_STORY_INVITE_SECRET: invite,
    OUR_STORY_SESSION_SECRET: secret(),
    OUR_STORY_LOCAL_FIXTURE: 'false',
    OUR_STORY_LOCAL_REVIEW: 'true',
    OUR_STORY_MEDIA_MODE: 'review',
    OUR_STORY_MEDIA_MANIFEST_VERSION: manifest.version,
    OUR_STORY_MEDIA_MANIFEST: gzipSync(JSON.stringify(manifest)).toString(
      'base64url',
    ),
    OUR_STORY_LOCAL_PUBLICATION_DIR: directory,
  };
}

async function runNext(options, env) {
  const child = spawn(
    process.execPath,
    [next, 'dev', '--experimental-https', ...options],
    {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, ...env },
    },
  );
  const stop = () => child.kill('SIGTERM');
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  try {
    return await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code) => resolve(code ?? 0));
    });
  } finally {
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
  }
}

let directory;
try {
  let options = args;
  let env = {};
  if (reviewAllowed && (await hasLocalPhotos())) {
    directory = await mkdtemp(join(tmpdir(), 'our-story-local-'));
    const originHost = hostname === '::1' ? '[::1]' : hostname;
    const origin = new URL(`https://${originHost}:${Number(port)}`).origin;
    try {
      env = await prepareLocalReview(directory, origin);
      // An explicit port prevents Next from selecting a different origin when the port is busy.
      options = [
        ...args,
        '--hostname',
        hostname,
        '--port',
        String(Number(port)),
      ];
    } catch (error) {
      console.warn(`Our Story local review skipped: ${error.message}`);
    }
  }
  process.exitCode = await runNext(options, env);
} finally {
  if (directory) await rm(directory, { recursive: true, force: true });
}

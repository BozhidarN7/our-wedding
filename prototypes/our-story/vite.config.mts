import { existsSync, readFile } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const mediaRoot = new URL('../../.local-our-story/', import.meta.url);
const mediaRoute = '/_local-story-media';

const reviewImages = [
  ['a01-note', 1050, 700],
  ['a01-portrait', 480, 640],
  ['a01-cake', 480, 640],
  ['a02-birthday-close', 1200, 795],
  ['a02-birthday-portrait', 795, 1200],
  ['a02-cake', 1400, 927],
  ['a02-snow', 1500, 1113],
  ['a02-forehead', 489, 1000],
  ['a02-hearts', 489, 1000],
  ['a02-pizza', 1000, 489],
  ['a02-prom', 560, 1000],
] as const;

export default defineConfig(({ command, isPreview }) => {
  const localFiles = new Map<string, URL>();
  const manifest = Object.fromEntries(
    command === 'serve' && !isPreview
      ? reviewImages.flatMap(([id, width, height]) => {
          const name = `${id}.webp`;
          const file = new URL(name, mediaRoot);
          if (!existsSync(file)) return [];
          localFiles.set(`/${name}`, file);
          return [[id, { src: `${mediaRoute}/${name}`, width, height }]];
        })
      : [],
  );

  return {
    root,
    appType: 'mpa',
    publicDir: false,
    cacheDir: '../../node_modules/.vite-our-story',
    define: { __LOCAL_STORY_IMAGES__: JSON.stringify(manifest) },
    plugins: [
      react(),
      {
        name: 'local-story-review-media',
        configureServer(server) {
          server.middlewares.use(mediaRoute, (request, response) => {
            const file = localFiles.get(request.url ?? '');
            const { host, 'sec-fetch-site': site } = request.headers;
            const localPeer = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(
              request.socket.remoteAddress ?? '',
            );
            const localHost = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/;
            if (
              !file ||
              request.method !== 'GET' ||
              !localPeer ||
              !localHost.test(host ?? '') ||
              (site && site !== 'same-origin' && site !== 'none')
            ) {
              response.writeHead(404).end();
              return;
            }
            readFile(file, (error, bytes) => {
              if (error) {
                response.writeHead(404).end();
                return;
              }
              response
                .writeHead(200, {
                  'Content-Type': 'image/webp',
                  'Content-Length': bytes.length,
                  'Cache-Control': 'private, max-age=300',
                  'Cross-Origin-Resource-Policy': 'same-origin',
                })
                .end(bytes);
            });
          });
        },
      },
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('../..', import.meta.url)) },
    },
    server: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: true,
      cors: false,
      fs: {
        allow: [
          root,
          fileURLToPath(new URL('../../app/globals.css', import.meta.url)),
          fileURLToPath(new URL('../../components/our-story', import.meta.url)),
          fileURLToPath(new URL('../../node_modules', import.meta.url)),
        ],
      },
    },
  };
});

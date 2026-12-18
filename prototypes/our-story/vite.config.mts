import { existsSync, readFile } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const mediaRoot = new URL('../../.local-our-story/', import.meta.url);
const mediaRoute = '/_local-story-media';
const allowedHosts = ['30dc-87-97-202-57.ngrok-free.app'];

const reviewImages = [
  ['a01-note', 1050, 700],
  ['a01-first-new-year', 586, 1200],
  ['a01-christmas-gifts', 1200, 540],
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
  ['a02-devin-platform', 900, 1200],
  ['a03-devin-ridge', 960, 720],
  ['a03-devin-boardwalk', 720, 960],
  ['a03-devin-trail', 960, 720],
  ['a03-devin-kiss', 720, 960],
  ['a03-devin-tree', 720, 960],
  ['a03-devin-lookout', 960, 540],
  ['a03-devin-gorge', 720, 960],
  ['a03-devin-valley', 720, 960],
  ['a03-new-year', 499, 960],
  ['a03-february-snow', 720, 960],
  ['a03-snowball', 720, 960],
  ['a03-snowman', 1265, 1500],
  ['a03-fruit-basket', 720, 960],
  ['a03-candles', 720, 960],
  ['a03-fruit-plate', 720, 960],
  ['a03-snow-at-night', 719, 960],
  ['a03-snow-by-day', 1048, 1400],
  ['a03-small-tree', 720, 960],
  ['a03-school-mirror', 720, 960],
  ['a03-school-evergreen', 720, 960],
  ['a03-prom-mirror', 720, 960],
  ['a03-prom-hands', 767, 960],
  ['a03-prom-fountain', 720, 960],
  ['a03-prom-rail', 768, 960],
  ['a03-prom-portrait', 1198, 1500],
  ['a03-diploma', 720, 960],
  ['a03-sea-fridge', 540, 960],
  ['a03-beach', 960, 720],
  ['a03-sea-sunrise', 718, 960],
  ['a03-sand-initials', 1500, 844],
  ['a03-musala-hands', 1122, 1500],
  ['a03-musala-summit', 718, 960],
  ['a03-kutra', 960, 540],
  ['a03-zabcheto', 1048, 1400],
  ['a03-rock-ledge', 1400, 630],
  ['a03-rila-facing', 1500, 844],
  ['a03-rila-lakeward', 1500, 844],
  ['a03-malyovitsa', 960, 540],
  ['a04-window', 720, 1600],
  ['a04-clouds', 432, 960],
  ['a04-paris', 720, 1600],
  ['a04-naples', 720, 960],
  ['a04-vesuvius', 960, 720],
  ['a04-pompeii', 960, 721],
  ['a04-rome', 721, 960],
  ['a04-barcelona', 721, 960],
  ['a04-milan', 721, 960],
  ['a04-vihren-ridges', 960, 720],
  ['a04-vihren-summit', 721, 960],
  ['a04-cherni-vrah', 720, 960],
  ['a04-plitvice', 960, 720],
  ['a04-bled', 960, 540],
  ['a04-corfu', 960, 720],
  ['a04-zadar-together', 960, 721],
  ['a04-zadar-sunset', 960, 720],
  ['a04-sandanski', 960, 720],
  ['a04-lugano', 960, 720],
  ['a04-zagreb', 720, 960],
  ['a04-venice', 720, 960],
  ['a04-alpine-heart', 960, 720],
  ['a04-como', 960, 720],
  ['a04-sea-reflection', 540, 960],
  ['a04-sea-heart', 540, 960],
  ['a04-august-sunrise', 721, 960],
  ['a04-sea-surf', 960, 720],
  ['a04-lakes-together', 960, 720],
  ['a04-ray-hut', 720, 960],
  ['a04-bezbog', 721, 960],
  ['a04-polezhan', 720, 960],
  ['a04-haramiyata', 721, 960],
  ['a04-snowman-2024', 720, 960],
  ['a04-snowman-2025', 960, 648],
  ['a04-snowman-2026', 721, 960],
  ['a05-bedroom-before', 1100, 825],
  ['a05-blue-room', 825, 1100],
  ['a05-kitchen-before', 1202, 1600],
  ['a05-kitchen-after', 1600, 1200],
  ['a05-bedroom-ready', 1050, 1400],
  ['a05-graduation', 825, 1100],
  ['a03-june-birthday', 540, 960],
  ['a06-proposal', 1600, 1200],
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
          localFiles.set(`/film/${name}`, file);
          return [
            [
              id,
              {
                src: `${mediaRoute}/${name}`,
                filmSrc: `${mediaRoute}/film/${name}`,
                width,
                height,
              },
            ],
          ];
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
            const allowedHost =
              localHost.test(host ?? '') || allowedHosts.includes(host ?? '');
            if (
              !file ||
              request.method !== 'GET' ||
              !localPeer ||
              !allowedHost ||
              (site && site !== 'same-origin' && site !== 'none')
            ) {
              response.writeHead(404).end();
              return;
            }
            readFile(file, async (error, bytes) => {
              if (error) {
                response.writeHead(404).end();
                return;
              }
              if (request.url?.startsWith('/film/')) {
                try {
                  bytes = await sharp(bytes)
                    .resize(420, 420, { fit: 'inside' })
                    .webp({ quality: 78 })
                    .toBuffer();
                } catch {
                  response.writeHead(404).end();
                  return;
                }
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
      allowedHosts,
      cors: false,
      fs: {
        allow: [
          root,
          fileURLToPath(new URL('../../app/globals.css', import.meta.url)),
          fileURLToPath(new URL('../../components/our-story', import.meta.url)),
          fileURLToPath(
            new URL(
              '../../components/invitation/WeddingCountdown',
              import.meta.url,
            ),
          ),
          fileURLToPath(
            new URL(
              '../../components/invitation/wedding-content.ts',
              import.meta.url,
            ),
          ),
          fileURLToPath(new URL('../../node_modules', import.meta.url)),
        ],
      },
    },
  };
});

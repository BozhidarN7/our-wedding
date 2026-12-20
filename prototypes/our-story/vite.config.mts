import { existsSync, readFile } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { reviewImages } from '../../tools/our-story/reviewImages.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const mediaRoot = new URL('../../.local-our-story/', import.meta.url);
const mediaRoute = '/_local-story-media';
const allowedHosts = ['localhost'];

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

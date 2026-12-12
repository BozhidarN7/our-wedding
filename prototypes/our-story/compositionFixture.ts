import type {
  StoryAlbum,
  StoryBeat,
  StoryPrint,
} from '@/components/our-story/content';
import { openingAlbumFixture } from '@/components/our-story/openingAlbumFixture';

const labels = [
  'Тестова карта А',
  'Тестова карта Б',
  'Тестова карта В',
  'Тестова карта Г',
];
const colors = ['#a8b5a0', '#d9a6ae', '#c7bb9f', '#9dafb4'];
const assets = labels.map(
  (label, index) =>
    ({
      id: `chart-${index + 1}`,
      kind: 'photo',
      approval: 'approved',
      matchGroup: index < 2 ? 'synthetic-alignment-chart' : undefined,
      printLabel: label,
      description: `${label}, геометричен образец, не е архивна снимка.`,
    }) as const,
);

export function resolvePreviewImage(id: string) {
  const index = assets.findIndex((asset) => asset.id === id);
  if (index < 0) return undefined;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="${colors[index]}"/><path d="M50 120V50H120M680 50H750V120M750 480V550H680M120 550H50V480" fill="none" stroke="#552f3a" stroke-width="4"/><circle cx="400" cy="300" r="84" fill="none" stroke="#552f3a" stroke-width="4"/><text x="400" y="318" text-anchor="middle" font-size="50" font-family="Georgia" fill="#552f3a">${index + 1}</text></svg>`;
  return {
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width: 800,
    height: 600,
  };
}

export function resolvePreviewAudio(id: string, durationMs: number) {
  if (id !== 'a01-score') return;

  // A quiet synthetic 400 Hz tone, not the invitation score or an editorial asset.
  const sampleRate = 8000;
  const samples = Math.ceil((durationMs / 1000) * sampleRate);
  const wav = new ArrayBuffer(44 + samples + (samples % 2));
  const header = new DataView(wav);
  header.setUint32(0, 0x52494646); // RIFF
  header.setUint32(4, wav.byteLength - 8, true);
  header.setUint32(8, 0x57415645); // WAVE
  header.setUint32(12, 0x666d7420); // fmt
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate, true);
  header.setUint16(32, 1, true);
  header.setUint16(34, 8, true);
  header.setUint32(36, 0x64617461); // data
  header.setUint32(40, samples, true);
  const pcm = new Uint8Array(wav, 44, samples);
  const wave = Array.from({ length: 20 }, (_, i) =>
    Math.round(128 + 8 * Math.sin((i * Math.PI) / 10)),
  );
  for (let i = 0; i < samples; i++) pcm[i] = wave[i % wave.length];
  const src = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
  return { src, release: () => URL.revokeObjectURL(src) };
}

function print(
  index: number,
  role: StoryPrint['role'] = 'hero',
  inspect = true,
): StoryPrint {
  if (role === 'artifact')
    throw new Error('This fixture uses geometric test prints only.');
  return { assetId: assets[index].id, role, inspect: inspect || undefined };
}

function beat(
  id: string,
  layout: Exclude<StoryBeat['composition']['layout'], 'text' | 'date-card'>,
  prints: readonly StoryPrint[],
  durationMs: number,
  options: Partial<
    Pick<StoryBeat, 'date' | 'transition' | 'revealMs' | 'reducedMotion'>
  > = {},
): StoryBeat {
  return {
    id,
    durationMs,
    reducedMotion: 'cut',
    composition: { layout, prints },
    ...options,
  };
}

export const compositionPreviewFixture: StoryAlbum = {
  ...openingAlbumFixture,
  id: 'local-composition-proof',
  assets: [...openingAlbumFixture.assets, ...assets],
  chapters: [
    ...openingAlbumFixture.chapters,
    {
      id: 'technical-proof',
      title: 'Технически образци',
      pages: [
        {
          id: 'proof-hero',
          title: 'Голям кадър',
          date: 'Тестова дата',
          beats: [
            beat(
              'proof-hero.push',
              'single',
              [{ ...print(0), role: 'hero', motion: 'ken-burns' }],
              5200,
              { date: null, transition: 'cut' },
            ),
            beat('proof-hero.date', 'single', [print(0, 'hero', false)], 2000, {
              revealMs: 500,
              reducedMotion: 'fade',
            }),
          ],
        },
        {
          id: 'proof-scrapbook',
          title: 'Последователно подреждане',
          beats: [
            beat(
              'proof-scrapbook.one',
              'scrapbook',
              [print(0, 'collective')],
              1000,
            ),
            beat(
              'proof-scrapbook.two',
              'scrapbook',
              [print(0, 'collective', false), print(1, 'collective')],
              1500,
              { revealMs: 400 },
            ),
            beat(
              'proof-scrapbook.full',
              'scrapbook',
              [
                print(0, 'collective', false),
                print(1, 'collective', false),
                print(2, 'collective'),
                print(3, 'collective'),
              ],
              3000,
              { revealMs: 500 },
            ),
          ],
        },
        {
          id: 'proof-montage',
          title: 'Бърз монтаж',
          caption: 'Един надпис остава под всички кадри.',
          beats: [
            beat(
              'proof-montage.first',
              'montage',
              [print(0, 'montage')],
              1000,
              { transition: 'cut' },
            ),
            beat(
              'proof-montage.match',
              'montage',
              [print(1, 'montage')],
              1200,
              { transition: 'match-cut' },
            ),
            beat('proof-montage.last', 'montage', [print(2, 'montage')], 950, {
              transition: 'cut',
            }),
          ],
        },
        {
          id: 'proof-sequence',
          title: 'Два последователни кадъра',
          beats: [
            beat('proof-sequence.first', 'sequence', [print(2)], 3500),
            beat('proof-sequence.second', 'sequence', [print(3)], 4800, {
              revealMs: 700,
              transition: 'dissolve',
            }),
          ],
        },
        {
          id: 'proof-support',
          title: 'Водещ кадър',
          beats: [
            beat(
              'proof-support.hero',
              'hero-with-support',
              [{ ...print(0), role: 'hero', motion: 'parallax' }],
              3400,
            ),
            beat(
              'proof-support.pair',
              'hero-with-support',
              [print(0, 'hero', false), print(1, 'supporting')],
              1400,
              { revealMs: 450 },
            ),
            beat(
              'proof-support.complete',
              'hero-with-support',
              [
                print(0, 'hero', false),
                print(1, 'supporting', false),
                print(2, 'supporting'),
              ],
              2600,
              { revealMs: 450 },
            ),
          ],
        },
        {
          id: 'proof-years',
          title: 'Годините минават',
          beats: [
            beat('proof-years.first', 'time-passage', [print(0)], 2100, {
              date: '2021',
              transition: 'cut',
            }),
            beat('proof-years.second', 'time-passage', [print(1)], 2500, {
              date: '2022',
              transition: 'match-cut',
            }),
          ],
        },
        {
          id: 'proof-before-after',
          title: 'Преди и след',
          beats: [
            beat(
              'proof-before-after.before',
              'before-after',
              [print(2)],
              3500,
              { date: 'Преди' },
            ),
            beat('proof-before-after.after', 'before-after', [print(3)], 5500, {
              date: 'След',
              transition: 'cut',
            }),
          ],
        },
        {
          id: 'proof-date-first',
          date: '15 май 2019',
          dateTime: '2019-05-15',
          beats: [
            {
              id: 'proof-date-first.hold',
              durationMs: 4000,
              reducedMotion: 'still',
              composition: { layout: 'date-card' },
            },
          ],
        },
        {
          id: 'proof-date-last',
          date: '15 май 2027',
          dateTime: '2027-05-15',
          beats: [
            {
              id: 'proof-date-last.hold',
              durationMs: 2500,
              reducedMotion: 'still',
              composition: { layout: 'date-card' },
            },
            {
              id: 'proof-date-last.reply',
              caption: 'Място за одобрения отговор.',
              durationMs: 2900,
              revealMs: 600,
              reducedMotion: 'cut',
              composition: { layout: 'date-card' },
              audioCues: [
                {
                  id: 'proof-score-out',
                  assetId: 'a01-score',
                  action: 'fade-out',
                  offsetMs: 500,
                  durationMs: 2400,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

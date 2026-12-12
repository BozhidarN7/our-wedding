import type { StoryAlbum, StoryAsset } from './content';

export const chapterOneFixture = {
  id: 'our-story-chapter-1-fixture',
  title: 'Нашата история',
  assets: [
    {
      id: 'a01-note',
      kind: 'artifact',
      approval: 'pending',
      description: 'Зелена училищна бележка с две сгъвки.',
      transcript: 'Здравей\nС.',
      placeholderLabel: 'Архивната бележка не е налична',
    },
    {
      id: 'a01-portrait',
      kind: 'photo',
      approval: 'pending',
      description: 'Божидар и Сиси пред розова стена на рождения ѝ ден.',
      placeholderLabel: 'Архивната снимка не е налична',
    },
    {
      id: 'a01-cake',
      kind: 'photo',
      approval: 'pending',
      description:
        'Божидар и Сиси на балкона с готовата торта и запалените свещи.',
      placeholderLabel: 'Архивната снимка не е налична',
    },
    { id: 'a01-score', kind: 'audio', approval: 'pending' },
  ],
  opening: {
    id: 'c01-cover.open',
    durationMs: 1400,
    reducedMotion: 'hold-and-cut',
  },
  chapters: [
    {
      id: 'c01',
      title: 'Здравей!',
      pages: [
        {
          id: 'c01-p01-note',
          title: 'Здравей!',
          date: '29 март 2019',
          beats: [
            {
              id: 'c01-p01-note.land',
              durationMs: 1600,
              revealMs: 1600,
              composition: {
                layout: 'artifact',
                prints: [{ assetId: 'a01-note', role: 'artifact' }],
              },
              reducedMotion: 'cut',
            },
            {
              id: 'c01-p01-note.read',
              durationMs: 7000,
              composition: {
                layout: 'artifact',
                prints: [{ assetId: 'a01-note', role: 'artifact' }],
              },
              reducedMotion: 'still',
            },
          ],
          turn: {
            id: 'c01-p01-note.turn',
            durationMs: 1000,
            reducedMotion: 'hold-and-cut',
          },
        },
        {
          id: 'c01-p02-walk',
          date: '16 април 2019',
          caption: 'След училище се разходихме. Изпратих те до вкъщи.',
          beats: [
            {
              id: 'c01-p02-walk.read',
              durationMs: 7000,
              revealMs: 500,
              composition: { layout: 'text' },
              reducedMotion: 'cut',
            },
          ],
          turn: {
            id: 'c01-p02-walk.turn',
            durationMs: 800,
            reducedMotion: 'hold-and-cut',
          },
        },
        {
          id: 'c01-p03-kiss',
          date: '15 май 2019',
          caption: 'Целунахме се за първи път. От този ден сме заедно.',
          beats: [
            {
              id: 'c01-p03-kiss.read',
              durationMs: 6700,
              revealMs: 500,
              composition: { layout: 'text' },
              reducedMotion: 'cut',
            },
          ],
          turn: {
            id: 'c01-p03-kiss.turn',
            durationMs: 1000,
            reducedMotion: 'hold-and-cut',
          },
        },
        {
          id: 'c01-p04-birthday',
          date: 'Юни 2019',
          title: 'Рожденият ти ден',
          beats: [
            {
              id: 'c01-p04-birthday.portrait',
              durationMs: 5000,
              revealMs: 600,
              composition: {
                layout: 'single',
                prints: [
                  {
                    assetId: 'a01-portrait',
                    role: 'supporting',
                    inspect: true,
                  },
                ],
              },
              reducedMotion: 'cut',
            },
            {
              id: 'c01-p04-birthday.cake',
              durationMs: 6300,
              revealMs: 600,
              composition: {
                layout: 'pair',
                prints: [
                  {
                    assetId: 'a01-portrait',
                    role: 'supporting',
                    wideOnly: true,
                  },
                  { assetId: 'a01-cake', role: 'hero', inspect: true },
                ],
              },
              reducedMotion: 'cut',
              audioCues: [
                {
                  id: 'q01-score-in',
                  assetId: 'a01-score',
                  offsetMs: 0,
                  action: 'start',
                },
              ],
            },
            {
              id: 'c01-p04-birthday.pair',
              durationMs: 3000,
              revealMs: 400,
              composition: {
                layout: 'pair',
                prints: [
                  { assetId: 'a01-portrait', role: 'supporting' },
                  { assetId: 'a01-cake', role: 'hero' },
                ],
              },
              reducedMotion: 'cut',
            },
          ],
          turn: {
            id: 'c01-p04-birthday.turn',
            durationMs: 800,
            reducedMotion: 'hold-and-cut',
          },
        },
      ],
    },
    // A destination for the approved outgoing turn, not authored Chapter 2 content.
    {
      id: 'synthetic-after-chapter-1',
      title: 'Тестово продължение',
      pages: [
        {
          id: 'synthetic-destination',
          beats: [
            {
              id: 'synthetic-destination.hold',
              caption: 'Тестова страница',
              durationMs: 1000,
              composition: { layout: 'text' },
              reducedMotion: 'still',
            },
          ],
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;

function syntheticPhoto(id: string): StoryAsset {
  return {
    id,
    kind: 'photo',
    approval: 'placeholder',
    description: 'Тестова композиция без архивна снимка',
    placeholderLabel: 'Тестова снимка',
  };
}

const montageFrames = [
  { assetId: 'frame-a', durationMs: 1000 },
  { assetId: 'frame-b', durationMs: 1200 },
  { assetId: 'frame-c', durationMs: 1300 },
];

export const montageFixture = {
  id: 'synthetic-montage',
  title: 'Тестов монтаж',
  assets: montageFrames.map(({ assetId }) => syntheticPhoto(assetId)),
  chapters: [
    {
      id: 'montage-chapter',
      title: 'Монтаж',
      pages: [
        {
          id: 'montage-page',
          caption: 'Един надпис за целия тестов монтаж.',
          beats: montageFrames.map(({ assetId, durationMs }) => ({
            id: `montage.${assetId}`,
            durationMs,
            revealMs: 200,
            composition: {
              layout: 'montage',
              prints: [{ assetId, role: 'montage', inspect: true }],
            },
            reducedMotion: 'cut',
          })),
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;

export const groupedPhotosFixture = {
  id: 'synthetic-grouped-photos',
  title: 'Тестова група снимки',
  assets: ['group-a', 'group-b', 'group-c'].map(syntheticPhoto),
  chapters: [
    {
      id: 'grouped-chapter',
      title: 'Групирани снимки',
      pages: [
        {
          id: 'grouped-page',
          beats: [
            {
              id: 'grouped-page.reveal',
              durationMs: 2800,
              revealMs: 300,
              composition: {
                layout: 'scrapbook',
                prints: [
                  { assetId: 'group-a', role: 'collective', inspect: true },
                  { assetId: 'group-b', role: 'collective', inspect: true },
                  { assetId: 'group-c', role: 'collective', inspect: true },
                ],
              },
              reducedMotion: 'cut',
            },
            {
              id: 'grouped-page.hold',
              durationMs: 1000,
              composition: {
                layout: 'scrapbook',
                prints: [
                  { assetId: 'group-a', role: 'collective' },
                  { assetId: 'group-b', role: 'collective' },
                  { assetId: 'group-c', role: 'collective' },
                ],
              },
              reducedMotion: 'still',
            },
          ],
        },
        {
          id: 'grouped-encore',
          beats: [
            {
              id: 'grouped-encore.reveal',
              durationMs: 2000,
              composition: {
                layout: 'single',
                prints: [{ assetId: 'group-a', role: 'hero', inspect: true }],
              },
              reducedMotion: 'cut',
            },
          ],
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;

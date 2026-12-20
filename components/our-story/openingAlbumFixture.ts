import type { StoryAlbum } from './content';

export const openingAlbumFixture = {
  id: 'our-story-chapter-1-fixture',
  title: 'Нашата история',
  cover: {
    titleAccent: 'история',
    names: 'Божидар и Сиси',
    monogram: 'Б·С',
    introduction: 'Един албум с наши спомени.',
  },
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
      printLabel: 'Портрет',
      placeholderLabel: 'Архивната снимка не е налична',
    },
    {
      id: 'a01-cake',
      kind: 'photo',
      approval: 'pending',
      description:
        'Божидар и Сиси на балкона с готовата торта и запалените свещи.',
      printLabel: 'Снимка с тортата',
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
          dateTime: '2019-03-29',
          desktopSpread: 'note-detail',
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
          id: 'c01-p04-birthday',
          date: 'Юни 2019',
          dateTime: '2019-06',
          title: 'Рожденият ден на Сиси',
          desktopSpread: 'photo-pair',
          beats: [
            {
              id: 'c01-p04-birthday.portrait',
              durationMs: 5000,
              revealMs: 600,
              composition: {
                layout: 'single',
                prints: [
                  { assetId: 'a01-portrait', role: 'hero', inspect: true },
                ],
              },
              reducedMotion: 'cut',
            },
            {
              id: 'c01-p04-birthday.cake',
              durationMs: 6300,
              revealMs: 600,
              composition: {
                layout: 'single',
                prints: [{ assetId: 'a01-cake', role: 'hero', inspect: true }],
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
          ],
        },
      ],
    },
  ],
} as const satisfies StoryAlbum;

export const cinematicOpeningFixture = openingAlbumFixture;

export const openingOutgoingTurn = {
  id: 'c01-p04-birthday.turn',
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const;

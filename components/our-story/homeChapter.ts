import type {
  StoryAsset,
  StoryChapter,
  StoryPage,
  StoryPrint,
} from './content';

const photos = {
  'kitchen-before': {
    description:
      'Кухнята преди ремонта, с бял хладилник с магнити и висяща лампа.',
    printLabel: 'Преди ремонта',
  },
  'bedroom-before': {
    description: 'Розовата спалня с недовършен под и отвор без врата.',
    printLabel: 'Преди ремонта',
  },
  'blue-room': {
    description: 'Синя стая с недовършен под и малка стълба до прозореца.',
  },
  'kitchen-after': {
    description:
      'Готовата кухня със сини долни шкафове, бели горни шкафове и тъмен плот.',
    printLabel: 'След ремонта',
  },
  'bedroom-ready': {
    description: 'Готовата розова спалня с бял гардероб и легло.',
    printLabel: 'След ремонта',
  },
};

export const homeAssets: readonly StoryAsset[] = Object.entries(photos).map(
  ([id, photo]) => ({
    ...photo,
    id: `a05-${id}`,
    kind: 'photo',
    approval: 'pending',
    placeholderLabel: 'Архивната снимка не е налична',
  }),
);

const chapter = 'c05';
const caption =
  'Сиси, още сред голите стени „вкъщи“ вече означаваше „при теб“.';

function print(
  photo: keyof typeof photos,
  role: 'hero' | 'supporting',
): StoryPrint {
  return { assetId: `a05-${photo}`, role, inspect: true };
}

export const homeOutgoingTurn = {
  id: `${chapter}.turn`,
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const satisfies NonNullable<StoryPage['turn']>;

export const homeChapter = {
  id: chapter,
  title: 'Нашият дом',
  pages: [
    {
      id: chapter,
      desktopSpread: 'chapter',
      caption,
      beats: [
        {
          id: 'c05.kitchen-before',
          durationMs: 3000,
          date: 'Септември 2023',
          dateTime: '2023-09',
          leftPrints: 0,
          composition: {
            layout: 'hero-with-support',
            prints: [print('kitchen-before', 'hero')],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
        {
          id: 'c05.unfinished-rooms',
          durationMs: 3400,
          date: 'Септември 2023',
          dateTime: '2023-09',
          leftPrints: 2,
          composition: {
            layout: 'hero-with-support',
            prints: [
              print('bedroom-before', 'supporting'),
              print('blue-room', 'supporting'),
              { assetId: 'a05-kitchen-before', role: 'hero' },
            ],
          },
          revealMs: 560,
          reducedMotion: 'cut',
        },
        {
          id: 'c05.kitchen-comparison',
          durationMs: 4600,
          date: 'Кухнята · декември 2023',
          dateTime: '2023-12',
          leftPrints: 1,
          composition: {
            layout: 'pair',
            prints: [
              { assetId: 'a05-kitchen-before', role: 'supporting' },
              print('kitchen-after', 'hero'),
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
        {
          id: 'c05.bedroom-comparison',
          durationMs: 4300,
          date: 'Розовата спалня',
          leftPrints: 1,
          composition: {
            layout: 'pair',
            prints: [
              { assetId: 'a05-bedroom-before', role: 'supporting' },
              print('bedroom-ready', 'hero'),
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
      ],
    },
  ],
} as const satisfies StoryChapter;

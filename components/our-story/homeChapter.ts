import type { StoryAsset, StoryChapter, StoryPage } from './content';

const photoDescriptions = {
  'bedroom-before': 'Розовата спалня с недовършен под и отвор без врата.',
  'blue-room': 'Синя стая с недовършен под и малка стълба до прозореца.',
  'kitchen-before':
    'Кухнята преди ремонта, с бял хладилник с магнити и висяща лампа.',
  'kitchen-after':
    'Готовата кухня със сини долни шкафове, бели горни шкафове и тъмен плот.',
  'bedroom-ready': 'Готовата розова спалня с бял гардероб и легло.',
  graduation: 'Божидар пред университета с вдигната шапка и диплома в ръка.',
};

export const homeAssets: readonly StoryAsset[] = Object.entries(
  photoDescriptions,
).map(([id, description]) => ({
  id: `a05-${id}`,
  kind: 'photo',
  approval: 'pending',
  description,
  placeholderLabel: 'Архивната снимка не е налична',
}));

const renovation = 'c05-p01-renovation';
const together = 'c05-p02-together';

export const homeOutgoingTurn = {
  id: `${together}.turn`,
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const satisfies NonNullable<StoryPage['turn']>;

export const homeChapter = {
  id: 'c05',
  title: 'Вкъщи',
  pages: [
    {
      id: renovation,
      title: 'Вкъщи',
      beats: [
        {
          id: `${renovation}.rooms`,
          durationMs: 4500,
          caption:
            'С теб започнахме ремонта на първия ни дом през септември 2023.',
          composition: {
            layout: 'scrapbook',
            prints: [
              {
                assetId: 'a05-bedroom-before',
                role: 'supporting',
                inspect: true,
              },
              { assetId: 'a05-blue-room', role: 'supporting', inspect: true },
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
        {
          id: `${renovation}.kitchen-before`,
          durationMs: 5500,
          composition: {
            layout: 'before-after',
            prints: [
              { assetId: 'a05-kitchen-before', role: 'hero', inspect: true },
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
        {
          id: `${renovation}.kitchen-after`,
          durationMs: 8000,
          caption: 'През декември 2023 кухнята ни вече беше готова.',
          composition: {
            layout: 'before-after',
            prints: [
              { assetId: 'a05-kitchen-after', role: 'hero', inspect: true },
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
      ],
      turn: {
        id: `${renovation}.turn`,
        durationMs: 800,
        reducedMotion: 'hold-and-cut',
      },
    },
    {
      id: together,
      title: 'Заедно',
      beats: [
        {
          id: `${together}.bedroom`,
          durationMs: 7000,
          caption: 'През януари 2024 се нанесохме в първия ни дом.',
          composition: {
            layout: 'single',
            prints: [
              { assetId: 'a05-bedroom-ready', role: 'hero', inspect: true },
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
        {
          id: `${together}.graduation`,
          durationMs: 3500,
          caption: 'През март 2025 завърших университета.',
          composition: {
            layout: 'hero-with-support',
            prints: [
              { assetId: 'a05-bedroom-ready', role: 'hero' },
              { assetId: 'a05-graduation', role: 'supporting', inspect: true },
            ],
          },
          transition: 'cut',
          reducedMotion: 'cut',
        },
      ],
    },
  ],
} as const satisfies StoryChapter;

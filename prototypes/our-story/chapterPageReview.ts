import type {
  StoryAlbum,
  StoryAsset,
  StoryBeat,
  StoryPrint,
} from '@/components/our-story/content';
import { openingAlbumFixture } from '@/components/our-story/openingAlbumFixture';
import { marchBirthdayAssets } from '@/components/our-story/reunionChapter';

const extras = [
  {
    id: 'a03-fruit-plate',
    kind: 'photo',
    approval: 'pending',
    description: 'Чиния с плодове, оградена от свещи.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
  {
    id: 'a03-candles',
    kind: 'photo',
    approval: 'pending',
    description: 'Стая, осветена от свещи.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
  {
    id: 'a03-fruit-basket',
    kind: 'photo',
    approval: 'pending',
    description: 'Плетена кошница с грозде, банани и други плодове.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
  {
    id: 'a03-new-year',
    kind: 'photo',
    approval: 'pending',
    description: 'Двамата пред огледало със златни балони над тях.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
  {
    id: 'a03-small-tree',
    kind: 'photo',
    approval: 'pending',
    description: 'Малка коледна елха с подаръци.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
  {
    id: 'a01-first-new-year',
    kind: 'photo',
    approval: 'pending',
    description: 'Първата Нова година, която посрещнахме заедно.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
  {
    id: 'a01-christmas-gifts',
    kind: 'photo',
    approval: 'pending',
    description: 'Подаръци и голям червен чувал до коледната елха.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
] as const satisfies readonly StoryAsset[];

const photo = (assetId: string): StoryPrint => ({
  assetId,
  role: 'collective',
  inspect: true,
});

const held = (assetId: string): StoryPrint => ({ assetId, role: 'collective' });

function shot(
  id: string,
  durationMs: number,
  caption: string,
  prints: readonly StoryPrint[],
  leftPrints: number,
  layout:
    'artifact' | 'single' | 'scrapbook' | 'hero-with-support' = 'scrapbook',
): StoryBeat {
  return {
    id: `c01.${id}`,
    durationMs,
    caption,
    leftPrints,
    revealMs: 650,
    reducedMotion: 'cut',
    composition: { layout, prints },
  };
}

const note = 'Анонимната бележка, от която започна всичко';
const birthdays = 'Първите рождени дни, които празнувахме заедно.';
const surprises = 'Изненадвахме се с любими плодове и вечери на свещи.';
const holidays = 'Коледни подаръци и новогодишни нощи заедно.';

const firstMemories: readonly StoryBeat[] = [
  shot(
    'note',
    6500,
    note,
    [{ assetId: 'a01-note', role: 'artifact' }],
    0,
    'artifact',
  ),
  {
    ...shot(
      'birthdays.sisi',
      4900,
      birthdays,
      [photo('a01-portrait'), photo('a01-cake')],
      1,
    ),
    audioCues: [
      {
        id: 'q01-score-in',
        assetId: 'a01-score',
        offsetMs: 0,
        action: 'start',
      },
    ],
  },
  shot(
    'birthdays.bozhidar',
    2600,
    birthdays,
    [
      photo('a02-cake'),
      photo('a02-birthday-close'),
      photo('a02-birthday-portrait'),
    ],
    1,
  ),
  shot(
    'birthdays.fruit',
    2200,
    birthdays,
    [
      held('a02-cake'),
      held('a02-birthday-close'),
      held('a02-birthday-portrait'),
      photo('a03-fruit-basket'),
    ],
    1,
  ),
  shot(
    'surprises.basket',
    2400,
    surprises,
    [photo('a03-fruit-basket')],
    0,
    'single',
  ),
  shot(
    'surprises.candles',
    2100,
    surprises,
    [held('a03-fruit-basket'), photo('a03-candles')],
    1,
  ),
  shot(
    'surprises.plate',
    3600,
    surprises,
    [
      held('a03-fruit-basket'),
      held('a03-candles'),
      { ...photo('a03-fruit-plate'), role: 'hero' },
    ],
    2,
    'hero-with-support',
  ),
  shot(
    'holidays.christmas',
    2300,
    holidays,
    [
      photo('a03-small-tree'),
      photo('a01-christmas-gifts'),
      photo('a01-first-new-year'),
    ],
    2,
  ),
  shot(
    'holidays.new-year',
    4400,
    holidays,
    [
      held('a03-small-tree'),
      held('a01-christmas-gifts'),
      held('a01-first-new-year'),
      photo('a03-new-year'),
    ],
    2,
  ),
];

export function chapterPageReview<Cover extends StoryAlbum['cover']>(
  album: StoryAlbum & { cover: Cover },
) {
  const openingIds = new Set(
    firstMemories.flatMap(
      ({ composition }) =>
        composition.prints?.map(({ assetId }) => assetId) ?? [],
    ),
  );
  openingIds.add('a01-score');
  const assets = new Map(album.assets.map((asset) => [asset.id, asset]));
  if (album.chapters.some(({ id }) => id === 'c01')) {
    for (const asset of [
      ...openingAlbumFixture.assets,
      ...marchBirthdayAssets,
      ...extras,
    ]) {
      if (openingIds.has(asset.id) && !assets.has(asset.id))
        assets.set(asset.id, asset);
    }
  }

  return {
    ...album,
    assets: [...assets.values()],
    chapters: album.chapters.map(({ id, title, pages }) => ({
      id,
      title: id === 'c01' ? 'Първи спомени' : title,
      pages: [
        {
          id,
          desktopSpread: 'chapter',
          turn: pages.at(-1)?.turn,
          beats:
            id === 'c01'
              ? firstMemories
              : pages.flatMap((page) =>
                  page.beats.map((beat) => ({
                    ...beat,
                    caption:
                      beat.caption === undefined ? page.caption : beat.caption,
                    date: beat.date === undefined ? page.date : beat.date,
                    dateTime:
                      beat.dateTime ??
                      (beat.date === undefined ? page.dateTime : undefined),
                    emphasizeDate: page.emphasizeDate,
                  })),
                ),
        },
      ],
    })),
  } satisfies StoryAlbum;
}

import type {
  StoryAlbum,
  StoryAsset,
  StoryBeat,
  StoryPrint,
} from '@/components/our-story/content';
import { openingAlbumFixture } from '@/components/our-story/openingAlbumFixture';
import { marchBirthdayAssets } from '@/components/our-story/reunionChapter';

const extraPhoto = (id: string, description: string): StoryAsset => ({
  id,
  kind: 'photo',
  approval: 'pending',
  description,
  placeholderLabel: 'Архивната снимка не е налична',
});

const extras = [
  extraPhoto(
    'a03-june-birthday',
    'Сиси с червена шапка пред сини балони на рождения си ден.',
  ),
  extraPhoto('a03-fruit-plate', 'Чиния с плодове, оградена от свещи.'),
  extraPhoto('a03-candles', 'Стая, осветена от свещи.'),
  extraPhoto('a03-fruit-basket', 'Кошница с грозде, малини и други плодове.'),
  extraPhoto(
    'a03-surprise-gifts',
    'Подаръци за изненада сред топли светлинки.',
  ),
  extraPhoto(
    'a03-new-year',
    'Двамата пред огледало със златни балони над тях.',
  ),
  extraPhoto(
    'a03-small-tree',
    'Снежен човек и подаръци до коледната елха отблизо.',
  ),
  extraPhoto(
    'a01-first-new-year',
    'Първата Нова година, която посрещнахме заедно.',
  ),
  extraPhoto(
    'a01-christmas-gifts',
    'Коледната елха, снежният човек и подаръците в по-широк план.',
  ),
];

const photo = (assetId: string, frame: NonNullable<StoryPrint['frame']>) => ({
  assetId,
  role: 'hero' as const,
  inspect: true as const,
  frame,
});

const held = (
  assetId: string,
  frame: NonNullable<StoryPrint['frame']>,
): StoryPrint => ({
  assetId,
  role: 'supporting',
  wideOnly: true,
  frame,
});

const basketFrame = [50, 46, 88, 82] as const;
const basket = held('a03-fruit-basket', basketFrame);
const surpriseAperture = [50, 48, 94, 94] as const;
const marchCake = held('a02-cake', [51, 48, 72, 84]);
const tree = held('a03-small-tree', [36, 24, 64, 38]);
const giftsFrame = [50, 48, 82, 88] as const;
const gifts = held('a01-christmas-gifts', giftsFrame);
const captionIn = (toMs: number) => ({ fromMs: 0, toMs, fadeInMs: 200 });

function shot(
  id: string,
  durationMs: number,
  caption: string | null,
  prints: readonly StoryPrint[],
  leftPrints: number,
  layout: 'artifact' | 'scrapbook' = 'scrapbook',
): StoryBeat {
  return {
    id: `c01.${id}`,
    durationMs,
    caption,
    leftPrints,
    transition: 'cut',
    reducedMotion: 'cut',
    composition: { layout, prints },
  };
}

const note = 'Анонимната бележка, от която започна всичко';
const birthdays = 'Рождените дни, които празнувахме заедно.';
const surprises = 'Малки подаръци, любими плодове и вечери на свещи.';
const holidays = 'Коледни подаръци и новогодишни нощи заедно.';

const firstMemories: readonly StoryBeat[] = [
  shot(
    'note',
    6500,
    note,
    [{ assetId: 'a01-note', role: 'artifact', frame: [50, 48, 88, 78] }],
    0,
    'artifact',
  ),
  {
    ...shot(
      'birthdays.sisi',
      1600,
      birthdays,
      [photo('a01-portrait', [52, 48, 90, 90])],
      0,
    ),
    captionWindow: captionIn(1600),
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
    'birthdays.sisi-cake',
    1450,
    birthdays,
    [
      held('a01-portrait', [48, 52, 86, 62]),
      photo('a01-cake', [52, 48, 92, 94]),
    ],
    1,
  ),
  shot(
    'birthdays.sisi-balloons',
    1250,
    birthdays,
    [
      held('a01-cake', [55, 52, 84, 58]),
      photo('a03-june-birthday', [50, 48, 92, 94]),
    ],
    1,
  ),
  shot(
    'birthdays.bozhidar',
    1600,
    null,
    [
      photo('a02-cake', [51, 48, 92, 90]),
      held('a03-june-birthday', [55, 52, 84, 58]),
    ],
    1,
  ),
  shot(
    'birthdays.bozhidar-close',
    1400,
    null,
    [marchCake, photo('a02-birthday-close', [50, 47, 96, 92])],
    1,
  ),
  shot(
    'birthdays.bozhidar-portrait',
    1600,
    null,
    [marchCake, photo('a02-birthday-portrait', [50, 48, 94, 94])],
    1,
  ),
  {
    ...shot(
      'surprises.basket',
      1200,
      surprises,
      [
        photo('a03-fruit-basket', basketFrame),
        held('a02-birthday-portrait', [55, 51, 86, 58]),
      ],
      1,
    ),
    captionWindow: { fromMs: 600, toMs: 1200, fadeInMs: 200 },
  },
  shot(
    'surprises.gifts',
    1000,
    surprises,
    [basket, photo('a03-surprise-gifts', surpriseAperture)],
    1,
  ),
  {
    ...shot(
      'surprises.candles',
      3000,
      surprises,
      [
        held('a03-surprise-gifts', surpriseAperture),
        {
          ...photo('a03-candles', surpriseAperture),
          reframe: { fromMs: 500, toMs: 2500, scale: 1.045, focus: [51, 33] },
        },
      ],
      1,
    ),
    captionWindow: { fromMs: 0, toMs: 2300, fadeOutMs: 200 },
  },
  shot(
    'surprises.plate',
    3600,
    null,
    [basket, photo('a03-fruit-plate', surpriseAperture)],
    1,
  ),
  {
    ...shot(
      'holidays.christmas',
      1600,
      holidays,
      [photo('a03-small-tree', [42, 48, 82, 88])],
      1,
    ),
    captionSide: 'right',
    captionWindow: captionIn(1600),
  },
  {
    ...shot(
      'holidays.gifts',
      1500,
      holidays,
      [tree, photo(gifts.assetId, giftsFrame)],
      2,
    ),
    captionSide: 'right',
  },
  {
    ...shot(
      'holidays.first-new-year',
      1300,
      holidays,
      [tree, gifts, photo('a01-first-new-year', [49, 47, 90, 87])],
      2,
    ),
    captionSide: 'right',
  },
  shot(
    'holidays.new-year',
    2400,
    null,
    [
      tree,
      gifts,
      held('a01-first-new-year', [19, 60, 29, 50]),
      photo('a03-new-year', [65, 48, 62, 94]),
    ],
    2,
  ),
];

export function composeStoryAlbum<Cover extends StoryAlbum['cover']>(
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

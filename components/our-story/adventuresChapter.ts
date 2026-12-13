import type {
  StoryAsset,
  StoryBeat,
  StoryChapter,
  StoryPrint,
} from './content';
import { travelArchiveAssets } from './travelChapter';

const descriptions = {
  'a03-sea-fridge': 'Отворено хладилниче с диня и провизии за почивката.',
  'a03-beach': 'Брегът на Созопол с плажуващи край водата.',
  'a03-sand-initials': 'Б и С със сърце между тях, изписани в мокрия пясък.',
  'a03-sea-sunrise': 'Изгрев над морето с бяла пяна по пясъка.',
  'a03-musala-hands': 'Сиси води Божидар за ръка по пътеката към Мусала.',
  'a03-musala-summit': 'Двамата се прегръщат под табелата на връх Мусала.',
  'a03-malyovitsa': 'Двамата със знаме до табелата на връх Мальовица.',
  'a03-kutra': 'Сиси и Божидар се прегръщат до знамето на връх Кутра.',
  'a03-zabcheto': 'Сиси и Божидар на Зъбчето с язовира зад тях.',
  'a03-rila-facing': 'Сиси и Божидар гледат към камерата над Рилските езера.',
  'a03-rila-lakeward':
    'Сиси и Божидар седят един до друг с поглед към езерото.',
  'a03-rock-ledge': 'Двамата седят на скален ръб над гориста долина.',
  'a03-february-snow': 'Сиси лежи в снега с широко разперени ръце.',
  'a03-snowman': 'Двамата са зад снежен човек с морков и буквите Б, И и С.',
  'a03-snowball': 'Сиси прегръща голяма снежна топка.',
  'a03-snow-at-night': 'Двамата под улична лампа в падащия сняг.',
  'a03-snow-by-day': 'Сиси и Божидар пред широк заснежен склон.',
};

const seaside =
  'Първото ни лято в Созопол — вкус на диня, сол по кожата и две букви, поверени на морето.';
const mountains =
  'Ръка за ръка до върха, където целият свят се побираше в един поглед.';
const winter =
  'Снегът ни стигаше за цялото щастие на света — шепа по шепа му правехме лице.';

const hero = (assetId: string): StoryPrint => ({
  assetId,
  role: 'hero',
  inspect: true,
});

const held = (assetId: string): StoryPrint => ({ assetId, role: 'hero' });
const support = (assetId: string): StoryPrint => ({
  assetId,
  role: 'supporting',
  inspect: true,
});

function beat(
  id: string,
  durationMs: number,
  caption: string,
  layout: 'single' | 'hero-with-support' | 'scrapbook',
  leftPrints: number,
  ...prints: StoryPrint[]
): StoryBeat {
  return {
    id: `c03.${id}`,
    durationMs,
    caption,
    composition: { layout, prints },
    leftPrints,
    revealMs: 480,
    reducedMotion: 'fade',
  };
}

function group(
  id: string,
  durationMs: number,
  caption: string,
  ...assetIds: string[]
): StoryBeat {
  return {
    ...beat(
      id,
      durationMs,
      caption,
      'scrapbook',
      1,
      ...assetIds.map((assetId): StoryPrint => ({
        assetId,
        role: 'collective',
        inspect: true,
      })),
    ),
    transition: 'cut',
    reducedMotion: 'cut',
  };
}

const beats: readonly StoryBeat[] = [
  beat(
    'sea.packing',
    2000,
    seaside,
    'hero-with-support',
    0,
    hero('a03-sea-fridge'),
  ),
  beat(
    'sea.beach',
    1800,
    seaside,
    'hero-with-support',
    1,
    support('a03-beach'),
    held('a03-sea-fridge'),
  ),
  beat('sea.initials', 4000, seaside, 'single', 0, hero('a03-sand-initials')),
  {
    ...beat('sea.dawn', 2300, seaside, 'single', 0, hero('a03-sea-sunrise')),
    transition: 'dissolve',
  },
  group(
    'sea.other-summers',
    3100,
    seaside,
    'a04-sea-heart',
    'a04-august-sunrise',
    'a04-sea-surf',
  ),
  {
    ...beat('sea.sandanski', 3000, seaside, 'single', 0, hero('a04-sandanski')),
    date: 'Сандански',
  },
  beat(
    'mountains.musala-trail',
    3900,
    mountains,
    'hero-with-support',
    0,
    hero('a03-musala-hands'),
  ),
  beat(
    'mountains.musala-summit',
    2300,
    mountains,
    'hero-with-support',
    1,
    support('a03-musala-summit'),
    held('a03-musala-hands'),
  ),
  group(
    'mountains.summits',
    3100,
    mountains,
    'a03-malyovitsa',
    'a03-kutra',
    'a03-zabcheto',
  ),
  group(
    'mountains.vihren',
    3000,
    mountains,
    'a04-vihren-summit',
    'a04-vihren-ridges',
  ),
  group('mountains.pirin', 2600, mountains, 'a04-bezbog', 'a04-polezhan'),
  beat(
    'mountains.rila-facing',
    3200,
    mountains,
    'single',
    0,
    hero('a03-rila-facing'),
  ),
  {
    ...beat(
      'mountains.rila-lakeward',
      3000,
      mountains,
      'single',
      0,
      hero('a03-rila-lakeward'),
    ),
    transition: 'dissolve',
  },
  group(
    'mountains.rila-echo',
    2400,
    mountains,
    'a04-lakes-together',
    'a04-haramiyata',
  ),
  group(
    'mountains.other-trails',
    2900,
    mountains,
    'a03-rock-ledge',
    'a04-ray-hut',
    'a04-cherni-vrah',
  ),
  beat(
    'winter.first-snow',
    2000,
    winter,
    'single',
    0,
    hero('a03-february-snow'),
  ),
  beat(
    'winter.lettered-snowman',
    3300,
    winter,
    'hero-with-support',
    0,
    hero('a03-snowman'),
  ),
  beat(
    'winter.snowball',
    1600,
    winter,
    'hero-with-support',
    1,
    support('a03-snowball'),
    held('a03-snowman'),
  ),
  group(
    'winter.night-and-day',
    2700,
    winter,
    'a03-snow-at-night',
    'a03-snow-by-day',
  ),
  beat(
    'winter.biggest-snowman',
    4000,
    winter,
    'single',
    0,
    hero('a04-snowman-2024'),
  ),
  group(
    'winter.more-snowmen',
    3700,
    winter,
    'a04-snowman-2025',
    'a04-snowman-2026',
  ),
];

const usedAssets = new Set(
  beats.flatMap(
    ({ composition }) =>
      composition.prints?.map(({ assetId }) => assetId) ?? [],
  ),
);

export const adventuresAssets: readonly StoryAsset[] = [
  ...Object.entries(descriptions).map(([id, description]): StoryAsset => ({
    id,
    kind: 'photo',
    approval: 'pending',
    description,
    placeholderLabel: 'Архивната снимка не е налична',
  })),
  ...travelArchiveAssets.filter(({ id }) => usedAssets.has(id)),
];

export const adventuresOutgoingTurn = {
  id: 'c03.turn',
  durationMs: 600,
  reducedMotion: 'hold-and-cut',
} as const;

export const adventuresChapter = {
  id: 'c03',
  title: 'Приключения',
  pages: [{ id: 'c03', desktopSpread: 'chapter', beats }],
} as const satisfies StoryChapter;

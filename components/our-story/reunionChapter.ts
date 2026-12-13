import type {
  StoryAsset,
  StoryBeat,
  StoryChapter,
  StoryPrint,
} from './content';

const photo = (id: string, description: string): StoryAsset => ({
  id,
  kind: 'photo',
  approval: 'pending',
  description,
  placeholderLabel: 'Архивната снимка не е налична',
});

export const marchBirthdayAssets = [
  photo('a02-birthday-close', 'Сиси прегръща Божидар пред зелено дърво.'),
  photo(
    'a02-birthday-portrait',
    'Божидар прегръща Сиси, а двамата гледат към камерата.',
  ),
  photo('a02-cake', 'Торта във формата на числото 19 с ягоди и боровинки.'),
];

const descriptions = {
  'a02-snow': 'Божидар и Сиси лежат един до друг в снега и се смеят.',
  'a02-forehead': 'Божидар целува Сиси по челото.',
  'a02-hearts':
    'Сиси и Божидар са допрели лица, с малки черни сърца на бузите.',
  'a02-pizza': 'Сиси и Божидар до маса с пици, със сърца на бузите.',
  'a02-prom': 'Божидар на училищния си бал, с папийонка и сако през рамо.',
  'a05-graduation':
    'Божидар пред университета с вдигната шапка и диплома в ръка.',
  'a02-devin-platform': 'Двамата застават в края на площадката над гората.',
  'a03-devin-ridge': 'Сиси и Божидар с жълти тениски над гористите склонове.',
  'a03-devin-boardwalk': 'Двамата край дървената пътека над ждрелото.',
  'a03-devin-trail': 'Сиси вдига ръка към боровете, а Божидар стои до нея.',
  'a03-devin-kiss': 'Двамата са под клоните край скалите.',
  'a03-devin-tree': 'Сиси се е облегнала на клон зад Божидар.',
  'a03-devin-lookout': 'Сиси и Божидар до металния парапет над гората.',
  'a03-devin-gorge': 'Бърза вода между стръмните скали на ждрелото.',
  'a03-devin-valley': 'Гориста долина между скалите край Девин.',
  'a03-school-mirror':
    'Двамата пред огледалото, готови за последния учебен ден.',
  'a03-school-evergreen': 'Сиси и Божидар се държат за ръце под голямо дърво.',
  'a03-prom-portrait': 'Сиси разперва полите на тъмносинята си рокля.',
  'a03-prom-mirror': 'Сиси и Божидар в бални дрехи пред огледалото.',
  'a03-prom-hands': 'Двамата се държат за ръце до фонтана.',
  'a03-prom-fountain': 'Сиси в балната си рокля до фонтана.',
  'a03-prom-rail': 'Сиси се обръща през рамо до парапета край фонтана.',
  'a03-diploma': 'Сиси и Божидар държат синята папка с надпис „ДИПЛОМА“.',
};

export const reunionAssets = Object.entries(descriptions).map(
  ([id, description]) => photo(id, description),
);

function print(
  assetId: keyof typeof descriptions,
  role: 'hero' | 'supporting' | 'collective',
): StoryPrint {
  return { assetId, role, inspect: true };
}

const heldHero = (assetId: keyof typeof descriptions): StoryPrint => ({
  assetId,
  role: 'hero',
});

const twoWeeks =
  'Ковид пак ни раздели за месец. После имахме две цели седмици под един покрив и светът ни се събра там.';
const proms =
  'От моя бал до синята рокля на Сиси — две вечери, които още светят в албума ни.';
const graduations =
  'От последния звънец до дипломите — всяко сбогуване правеше място за още едно начало.';
const devin =
  'В Девин за пръв път тръгнахме на път заедно. Три дни, а още чуваме водата между скалите.';

function beat(
  id: string,
  durationMs: number,
  caption: string,
  layout: 'single' | 'scrapbook' | 'hero-with-support',
  leftPrints: number,
  ...prints: StoryPrint[]
): StoryBeat {
  return {
    id: `c02.${id}`,
    durationMs,
    caption,
    composition: { layout, prints },
    leftPrints,
    revealMs: 480,
    reducedMotion: 'fade',
  };
}

export const reunionOutgoingTurn = {
  id: 'c02.turn',
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const;

export const reunionChapter = {
  id: 'c02',
  title: 'Отново заедно',
  pages: [
    {
      id: 'c02',
      desktopSpread: 'chapter',
      beats: [
        beat(
          'april.snow',
          7000,
          'Беше прекрасно да се видим отново след месец разделени заради ковид',
          'single',
          0,
          print('a02-snow', 'hero'),
        ),
        beat(
          'may.forehead',
          2000,
          twoWeeks,
          'hero-with-support',
          0,
          print('a02-forehead', 'hero'),
        ),
        beat(
          'may.together',
          5000,
          twoWeeks,
          'hero-with-support',
          2,
          print('a02-hearts', 'supporting'),
          print('a02-pizza', 'supporting'),
          heldHero('a02-forehead'),
        ),
        beat(
          'proms.bozhidar',
          2400,
          proms,
          'single',
          0,
          print('a02-prom', 'hero'),
        ),
        beat(
          'proms.fountain',
          4800,
          proms,
          'hero-with-support',
          1,
          print('a03-prom-mirror', 'supporting'),
          print('a03-prom-fountain', 'hero'),
        ),
        beat(
          'proms.hands',
          4800,
          proms,
          'hero-with-support',
          1,
          print('a03-prom-rail', 'supporting'),
          print('a03-prom-hands', 'hero'),
        ),
        beat(
          'proms.dress',
          4400,
          proms,
          'single',
          0,
          print('a03-prom-portrait', 'hero'),
        ),
        beat(
          'graduations.last-day',
          3000,
          graduations,
          'scrapbook',
          1,
          print('a03-school-mirror', 'collective'),
          print('a03-school-evergreen', 'collective'),
        ),
        beat(
          'graduations.diplomas',
          4000,
          graduations,
          'scrapbook',
          1,
          print('a03-diploma', 'collective'),
          print('a05-graduation', 'collective'),
        ),
        beat(
          'devin.boardwalk',
          5000,
          devin,
          'hero-with-support',
          0,
          print('a03-devin-boardwalk', 'hero'),
        ),
        beat(
          'devin.paths',
          3300,
          devin,
          'hero-with-support',
          2,
          print('a03-devin-ridge', 'supporting'),
          print('a03-devin-trail', 'supporting'),
          heldHero('a03-devin-boardwalk'),
        ),
        {
          ...beat(
            'devin.lookouts',
            3300,
            devin,
            'scrapbook',
            1,
            print('a03-devin-kiss', 'collective'),
            print('a03-devin-tree', 'collective'),
            print('a03-devin-lookout', 'collective'),
          ),
          transition: 'cut',
        },
        beat(
          'devin.valley',
          5000,
          devin,
          'hero-with-support',
          0,
          print('a03-devin-valley', 'hero'),
        ),
        beat(
          'devin.gorge',
          3000,
          devin,
          'hero-with-support',
          2,
          print('a03-devin-gorge', 'supporting'),
          print('a02-devin-platform', 'supporting'),
          heldHero('a03-devin-valley'),
        ),
      ],
    },
  ],
} as const satisfies StoryChapter;

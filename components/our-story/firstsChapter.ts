import type { StoryAsset, StoryBeat, StoryChapter, StoryPage } from './content';

const photoDescriptions = {
  'new-year': 'Двамата пред огледало със златни балони над тях.',
  'february-snow': 'Сиси лежи в дълбокия сняг с разперени ръце.',
  snowball: 'Сиси е прегърнала голяма топка сняг.',
  snowman: 'Двамата зад снежния човек с буквите Б, И и С.',
  'fruit-basket': 'Плетена кошница с грозде, банани и други плодове.',
  candles: 'Стая, осветена от свещи.',
  'fruit-plate': 'Чиния с плодове, оградена от свещи.',
  'snow-at-night': 'Сиси и Божидар под падащия сняг вечерта.',
  'small-tree': 'Малка коледна елха с подаръци.',
  'sea-fridge': 'Отворено хладилниче с диня и провизии за почивката.',
  beach: 'Брегът с плажуващи край водата.',
  'sand-initials': 'Б ♡ С, изписани в мокрия пясък до пяната.',
  'sea-sunrise': 'Изгрев над морето и пяна по брега.',
  'musala-hands': 'Сиси с раница води Божидар за ръка по пътеката към Мусала.',
  'musala-summit': 'Двамата се прегръщат под табелата „ВРЪХ МУСАЛА“.',
  kutra: 'Сиси и Божидар се прегръщат до знамето на връх Кутра.',
  'june-birthday': 'Сиси с червени очила и шапка пред сини балони.',
  'rila-facing': 'Сиси и Божидар гледат към камерата над Рилските езера.',
  'rila-lakeward': 'Сиси и Божидар седят един до друг с поглед към езерото.',
  malyovitsa: 'Двамата със знаме до табелата на връх Мальовица.',
};

type Photo = keyof typeof photoDescriptions;

export const firstsAssets: readonly StoryAsset[] = Object.entries(
  photoDescriptions,
).map(([id, description]) => ({
  id: `a03-${id}`,
  kind: 'photo',
  approval: 'pending',
  description,
  placeholderLabel: 'Архивната снимка не е налична',
}));

const print = (photo: Photo, role: 'hero' | 'supporting' | 'collective') =>
  ({ assetId: `a03-${photo}`, role, inspect: true }) as const;

const group = (...photos: Photo[]) =>
  ({
    layout: 'scrapbook',
    prints: photos.map((photo) => print(photo, 'collective')),
  }) as const;

const shot = (
  photo: Photo,
  layout: 'single' | 'sequence' = 'single',
  role: 'hero' | 'supporting' = 'hero',
) => ({ layout, prints: [print(photo, role)] }) as const;

const rituals = 'c03-p02-rituals';
const seaAndMusala = 'c03-p04-sea-musala';
const rila = 'c03-p05-rila';

const turn = (page: string): NonNullable<StoryPage['turn']> => ({
  id: `${page}.turn`,
  durationMs: 600,
  reducedMotion: 'hold-and-cut',
});

export const firstsOutgoingTurn = turn(rila);

function cut(
  id: string,
  durationMs: number,
  composition: StoryBeat['composition'],
  date?: StoryBeat['date'],
): StoryBeat {
  return {
    id,
    durationMs,
    composition,
    transition: 'cut',
    reducedMotion: 'cut',
    date,
  };
}

export const firstsChapter = {
  id: 'c03',
  title: 'Първите пъти',
  pages: [
    {
      id: rituals,
      title: 'Малките ни радости',
      beats: [
        cut(
          `${rituals}.winter`,
          1500,
          group('new-year', 'february-snow'),
          'Зима 2020/2021',
        ),
        cut(
          `${rituals}.snowball`,
          800,
          shot('snowball', 'single', 'supporting'),
          'Март 2021',
        ),
        cut(`${rituals}.snowman`, 3900, shot('snowman'), 'Март 2021'),
        cut(
          `${rituals}.fruit-and-candles`,
          1400,
          group('fruit-basket', 'candles', 'fruit-plate'),
        ),
        cut(
          `${rituals}.other-memories`,
          1400,
          group('snow-at-night', 'small-tree'),
        ),
      ],
      turn: turn(rituals),
    },
    {
      id: seaAndMusala,
      title: 'От морето до Мусала',
      date: 'Август 2021',
      dateTime: '2021-08',
      beats: [
        cut(
          `${seaAndMusala}.sea-prints`,
          1700,
          group('sea-fridge', 'beach', 'sea-sunrise'),
        ),
        cut(`${seaAndMusala}.initials`, 3500, shot('sand-initials')),
        cut(
          `${seaAndMusala}.hands`,
          3300,
          shot('musala-hands'),
          'Септември 2021',
        ),
        cut(
          `${seaAndMusala}.summit`,
          1500,
          shot('musala-summit', 'single', 'supporting'),
          'Септември 2021',
        ),
      ],
      turn: turn(seaAndMusala),
    },
    {
      id: rila,
      title: 'По планините',
      date: 'Юли 2022',
      dateTime: '2022-07',
      beats: [
        cut(
          `${rila}.kutra`,
          1600,
          shot('kutra', 'single', 'supporting'),
          'Януари 2022',
        ),
        cut(
          `${rila}.birthday`,
          1600,
          shot('june-birthday', 'single', 'supporting'),
          'Юни 2022',
        ),
        cut(`${rila}.facing`, 4000, shot('rila-facing', 'sequence')),
        cut(`${rila}.lakeward`, 4000, shot('rila-lakeward', 'sequence')),
        cut(
          `${rila}.malyovitsa`,
          1800,
          shot('malyovitsa', 'single', 'supporting'),
          'Август 2022',
        ),
      ],
    },
  ],
} as const satisfies StoryChapter;

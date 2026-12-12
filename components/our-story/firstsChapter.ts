import type { StoryAsset, StoryBeat, StoryChapter, StoryPage } from './content';

const photoDescriptions = {
  'devin-ridge': 'Сиси и Божидар с жълти тениски над гористите склонове.',
  'devin-boardwalk': 'Двамата край дървената пътека над ждрелото.',
  'devin-trail': 'Сиси вдига ръка към боровете, а Божидар стои до нея.',
  'devin-kiss': 'Двамата се целуват под клоните край скалите.',
  'devin-tree': 'Сиси се е облегнала на клон зад Божидар.',
  'devin-lookout': 'Сиси и Божидар до металния парапет над гората.',
  'devin-gorge': 'Бърза вода между стръмните скали на ждрелото.',
  'devin-valley': 'Гориста долина между скалите край Девин.',
  'new-year': 'Двамата пред огледало със златни балони над тях.',
  'february-snow': 'Сиси лежи в дълбокия сняг с разперени ръце.',
  snowball: 'Сиси е прегърнала голяма топка сняг.',
  snowman: 'Двамата зад снежния човек с буквите Б, И и С.',
  'fruit-basket': 'Плетена кошница с грозде, банани и други плодове.',
  candles: 'Стая, осветена от свещи.',
  'fruit-plate': 'Чиния с плодове, оградена от свещи.',
  'snow-at-night': 'Сиси и Божидар под падащия сняг вечерта.',
  'small-tree': 'Малка коледна елха с подаръци.',
  'school-mirror': 'Двамата пред огледалото, готови за последния учебен ден.',
  'school-evergreen': 'Сиси и Божидар се държат за ръце под голямо дърво.',
  'prom-portrait': 'Сиси разперва полите на тъмносинята си рокля.',
  'prom-mirror': 'Сиси и Божидар в бални дрехи пред огледалото.',
  'prom-hands': 'Двамата се държат за ръце до фонтана.',
  'prom-fountain': 'Сиси в балната си рокля до фонтана.',
  'prom-rail': 'Сиси се обръща през рамо до парапета край фонтана.',
  diploma: 'Сиси и Божидар държат синята папка с надпис „ДИПЛОМА“.',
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

const devin = 'c03-p01-devin';
const rituals = 'c03-p02-rituals';
const school = 'c03-p03-school';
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
  copy: Pick<StoryBeat, 'date' | 'caption'> = {},
): StoryBeat {
  return {
    id,
    durationMs,
    composition,
    transition: 'cut',
    reducedMotion: 'cut',
    ...copy,
  };
}

export const firstsChapter = {
  id: 'c03',
  title: 'Първите пъти',
  pages: [
    {
      id: devin,
      title: 'Първите пъти',
      date: 'Септември 2020',
      dateTime: '2020-09',
      caption:
        'Помниш ли Девин? Там отидохме на първото ни тридневно пътуване.',
      beats: [
        cut(
          `${devin}.trails`,
          2600,
          group('devin-ridge', 'devin-boardwalk', 'devin-trail'),
        ),
        cut(
          `${devin}.together`,
          2700,
          group('devin-kiss', 'devin-tree', 'devin-lookout'),
        ),
        cut(`${devin}.gorge`, 2700, group('devin-gorge', 'devin-valley')),
      ],
      turn: turn(devin),
    },
    {
      id: rituals,
      title: 'Малките ни радости',
      beats: [
        cut(`${rituals}.winter`, 1500, group('new-year', 'february-snow'), {
          date: 'Зима 2020/2021',
          caption: 'Посрещнахме 2021 заедно.',
        }),
        cut(
          `${rituals}.snowball`,
          800,
          shot('snowball', 'single', 'supporting'),
          {
            date: 'Март 2021',
            caption: 'С теб направихме снежен човек с нашите букви.',
          },
        ),
        cut(`${rituals}.snowman`, 3900, shot('snowman'), {
          date: 'Март 2021',
          caption: 'С теб направихме снежен човек с нашите букви.',
        }),
        cut(
          `${rituals}.fruit-and-candles`,
          1400,
          group('fruit-basket', 'candles', 'fruit-plate'),
          {
            caption: 'Помниш ли кошницата с плодове? И вечерите на свещи?',
          },
        ),
        cut(
          `${rituals}.other-memories`,
          1400,
          group('snow-at-night', 'small-tree'),
          {
            caption: 'Помниш ли кошницата с плодове? И вечерите на свещи?',
          },
        ),
      ],
      turn: turn(rituals),
    },
    {
      id: school,
      title: 'Последните дни в училище',
      date: 'Май 2021',
      dateTime: '2021-05',
      beats: [
        cut(
          `${school}.last-day`,
          1400,
          group('school-mirror', 'school-evergreen'),
          {
            caption: 'Бях до теб в последния ти учебен ден.',
          },
        ),
        cut(
          `${school}.prom-prints`,
          1200,
          group('prom-mirror', 'prom-hands', 'prom-fountain', 'prom-rail'),
          {
            caption: 'Помня те в синята ти рокля на бала.',
          },
        ),
        cut(`${school}.prom`, 3400, shot('prom-portrait'), {
          caption: 'Помня те в синята ти рокля на бала.',
        }),
        cut(
          `${school}.graduation`,
          2000,
          shot('diploma', 'single', 'supporting'),
          {
            date: 'Юни 2021',
            caption: 'През юни бях до теб и на завършването ти.',
          },
        ),
      ],
      turn: turn(school),
    },
    {
      id: seaAndMusala,
      title: 'От морето до Мусала',
      date: 'Август 2021',
      dateTime: '2021-08',
      caption: 'На първото ни море оставихме буквите си в пясъка.',
      beats: [
        cut(
          `${seaAndMusala}.sea-prints`,
          1700,
          group('sea-fridge', 'beach', 'sea-sunrise'),
        ),
        cut(`${seaAndMusala}.initials`, 3500, shot('sand-initials')),
        cut(`${seaAndMusala}.hands`, 3300, shot('musala-hands'), {
          date: 'Септември 2021',
          caption: 'На път за Мусала ти ме хвана за ръка.',
        }),
        cut(
          `${seaAndMusala}.summit`,
          1500,
          shot('musala-summit', 'single', 'supporting'),
          {
            date: 'Септември 2021',
            caption: 'На път за Мусала ти ме хвана за ръка.',
          },
        ),
      ],
      turn: turn(seaAndMusala),
    },
    {
      id: rila,
      title: 'По планините',
      date: 'Юли 2022',
      dateTime: '2022-07',
      caption: 'С теб на Рилските езера. Още помня гледката.',
      beats: [
        cut(`${rila}.kutra`, 1600, shot('kutra', 'single', 'supporting'), {
          date: 'Януари 2022',
          caption: 'През зимата се качихме на Кутра.',
        }),
        cut(
          `${rila}.birthday`,
          1600,
          shot('june-birthday', 'single', 'supporting'),
          {
            date: 'Юни 2022',
            caption: 'През юни пак празнувахме рождения ти ден.',
          },
        ),
        cut(`${rila}.facing`, 4000, shot('rila-facing', 'sequence')),
        cut(`${rila}.lakeward`, 4000, shot('rila-lakeward', 'sequence')),
        cut(
          `${rila}.malyovitsa`,
          1800,
          shot('malyovitsa', 'single', 'supporting'),
          {
            date: 'Август 2022',
            caption: 'Месец по-късно стигнахме и до Мальовица.',
          },
        ),
      ],
    },
  ],
} as const satisfies StoryChapter;

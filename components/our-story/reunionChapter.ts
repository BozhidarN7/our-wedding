import type { StoryAsset, StoryChapter } from './content';
import { reunionFilmBeats } from './reunionFilm';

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
  'a03-devin-gorge':
    'Дървена пътека през гората и човек, който се изкачва по нея.',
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
      beats: reunionFilmBeats,
    },
  ],
} as const satisfies StoryChapter;

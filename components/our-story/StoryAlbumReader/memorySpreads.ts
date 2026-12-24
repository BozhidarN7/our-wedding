import { home } from './homeSpreads';
import { travel } from './travelSpreads';
import { adventures } from './adventureSpreads';
import {
  proposalAnniversaryLines,
  proposalChapter,
  proposalPhotoId,
} from '@/components/our-story/proposalChapter';
import {
  april,
  devin,
  graduations,
  proms,
  twoWeeks,
} from '@/components/our-story/reunionFilm';

type Mount = 'white' | 'ivory' | 'bare' | 'instant';
// Centre and bounding box in page percentages. Narrow pages can recompose a print.
type Placement = readonly [
  x: number,
  y: number,
  width: number,
  height: number,
  angle: number,
];
type Print = readonly [
  asset: string,
  mount: Mount,
  box: Placement,
  narrow?: Placement,
  location?: string,
];
export type MemorySpread = {
  id: string;
  chapter?: string;
  date?: { label: string; dateTime: string };
  heading?: string;
  closing?: string;
  dedication?: readonly string[];
  endpaper?: boolean;
  caption?: string;
  captionSide?: 'right';
  left: readonly Print[];
  right: readonly Print[];
};

const firstMemories: readonly MemorySpread[] = [
  {
    id: 'beginning',
    chapter: 'I',
    caption: 'Анонимната бележка, от която започна всичко',
    left: [],
    right: [['a01-note', 'ivory', [50, 42, 87, 58, -2]]],
  },
  {
    id: 'birthdays',
    caption: 'Рождените дни, които празнувахме заедно.',
    left: [
      ['a01-portrait', 'ivory', [29, 36, 45, 54, -2], [40, 19, 74, 30, -2]],
      ['a03-june-birthday', 'white', [72, 46, 41, 54, 2], [60, 49, 74, 29, 2]],
    ],
    right: [
      ['a01-cake', 'white', [43, 34, 65, 57, 1.3], [49, 34, 83, 48, 1]],
      ['a02-cake', 'bare', [60, 76, 67, 34, -2], [52, 72, 86, 35, -2]],
    ],
  },
  {
    id: 'together',
    left: [['a02-birthday-close', 'bare', [50, 50, 91, 85, 0]]],
    right: [
      [
        'a02-birthday-portrait',
        'bare',
        [50, 50, 76, 80, 0],
        [50, 50, 89, 80, 0],
      ],
    ],
  },
  {
    id: 'surprises',
    caption: 'Малки подаръци, любими плодове и вечери на свещи.',
    left: [
      ['a03-fruit-basket', 'instant', [42, 25, 72, 37, -2]],
      ['a03-surprise-gifts', 'white', [58, 57, 76, 36, 1.5]],
    ],
    right: [
      ['a03-candles', 'white', [32, 31, 47, 48, -2], [47, 26, 78, 40, -2]],
      ['a03-fruit-plate', 'ivory', [68, 68, 47, 48, 2], [53, 69, 78, 40, 2]],
    ],
  },
  {
    id: 'holidays',
    caption: 'Коледни подаръци и новогодишни нощи заедно.',
    left: [
      ['a03-small-tree', 'white', [31, 25, 54, 40, -1.5]],
      ['a01-christmas-gifts', 'white', [69, 55, 54, 40, 1.5]],
    ],
    right: [
      ['a01-first-new-year', 'bare', [28, 43, 41, 74, 0], [43, 26, 80, 41, -1]],
      ['a03-new-year', 'white', [72, 57, 41, 74, 1.4], [56, 69, 80, 41, 1.4]],
    ],
  },
];

const reunion: readonly MemorySpread[] = [
  {
    id: 'reunion',
    chapter: 'II',
    caption: april,
    left: [],
    right: [['a02-snow', 'ivory', [50, 49, 88, 82, -1.2]]],
  },
  {
    id: 'two-weeks',
    caption: twoWeeks,
    left: [
      [
        'a02-forehead',
        'instant',
        [50, 39, 81, 65, -1.7],
        [50, 35, 81, 58, -1.7],
      ],
    ],
    right: [
      ['a02-hearts', 'white', [39, 35, 48, 57, 1.4], [45, 33, 81, 51, 1.4]],
      ['a02-pizza', 'bare', [57, 77, 70, 30, -1.8], [52, 73, 86, 30, -1.8]],
    ],
  },
  {
    id: 'proms',
    caption: proms,
    left: [
      ['a02-prom', 'ivory', [50, 41, 80, 69, -0.6], [50, 38, 85, 62, -0.6]],
    ],
    right: [
      ['a03-prom-mirror', 'white', [32, 32, 49, 48, -1], [46, 26, 81, 41, -1]],
      ['a03-prom-fountain', 'bare', [68, 68, 49, 48, 1], [54, 70, 81, 41, 1]],
    ],
  },
  {
    id: 'dress',
    left: [['a03-prom-portrait', 'bare', [50, 49, 88, 84, 0]]],
    right: [
      ['a03-prom-rail', 'bare', [28, 41, 41, 70, 0], [47, 26, 81, 41, 0]],
      ['a03-prom-hands', 'ivory', [72, 58, 41, 70, 1], [53, 70, 81, 41, 1]],
    ],
  },
  {
    id: 'graduations',
    caption: graduations,
    captionSide: 'right',
    left: [
      [
        'a03-school-mirror',
        'white',
        [32, 32, 48, 48, -1.3],
        [45, 26, 81, 41, -1],
      ],
      [
        'a03-school-evergreen',
        'bare',
        [68, 68, 48, 48, 1.6],
        [54, 70, 81, 41, 1],
      ],
    ],
    right: [
      ['a03-diploma', 'white', [28, 38, 40, 58, -0.8], [40, 20, 74, 30, -1]],
      ['a05-graduation', 'white', [72, 45, 40, 58, 0.8], [60, 52, 74, 30, 1]],
    ],
  },
  {
    id: 'devin',
    caption: devin,
    left: [
      [
        'a03-devin-boardwalk',
        'ivory',
        [50, 41, 81, 68, -1.2],
        [50, 38, 86, 60, -1],
      ],
    ],
    right: [
      [
        'a03-devin-ridge',
        'white',
        [45, 28, 74, 41, 1.6],
        [48, 30, 84, 37, 1.5],
      ],
      [
        'a03-devin-trail',
        'bare',
        [56, 71, 73, 41, -1.7],
        [52, 69, 84, 37, -1.5],
      ],
    ],
  },
  {
    id: 'branches',
    left: [['a03-devin-kiss', 'white', [50, 49, 85, 82, -1]]],
    right: [
      [
        'a03-devin-tree',
        'bare',
        [41, 31, 62, 50, -1.6],
        [46, 31, 83, 47, -1.6],
      ],
      [
        'a03-devin-lookout',
        'ivory',
        [55, 75, 74, 32, 1.4],
        [52, 73, 86, 30, 1.4],
      ],
    ],
  },
  {
    id: 'platform',
    left: [
      ['a03-devin-valley', 'bare', [30, 34, 44, 55, 0], [46, 26, 82, 41, 0]],
      ['a03-devin-gorge', 'white', [70, 65, 44, 55, -1], [54, 70, 82, 41, -1]],
    ],
    right: [['a02-devin-platform', 'ivory', [50, 49, 88, 85, 0]]],
  },
];

const [proposalPage] = proposalChapter.pages;
const proposal: readonly MemorySpread[] = [
  {
    id: 'proposal',
    chapter: 'VI',
    date: { label: proposalPage.date, dateTime: proposalPage.dateTime },
    dedication: proposalAnniversaryLines,
    left: [],
    right: [[proposalPhotoId, 'ivory', [50, 49, 90, 85, 0]]],
  },
  {
    id: 'next-chapter',
    endpaper: true,
    closing: 'Следващата ни глава',
    caption: 'Затваряме албума, а най-хубавото тепърва ще пишем заедно.',
    left: [],
    right: [],
  },
];

export const spreadsByPage = new Map([
  ['c01', firstMemories],
  ['c02', reunion],
  ['c03', adventures],
  ['c04', travel],
  ['c05', home],
  [proposalChapter.id, proposal],
]);
export const memorySpreads = Array.from(spreadsByPage.values()).flat();
// The standalone album keeps the original page ID. The combined preview uses the chapter ID.
spreadsByPage.set(proposalPage.id, proposal);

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
];
export type MemorySpread = {
  id: string;
  caption?: string;
  left: readonly Print[];
  right: readonly Print[];
};

export const memorySpreads: readonly MemorySpread[] = [
  {
    id: 'beginning',
    caption: 'Анонимната бележка, от която започна всичко',
    left: [],
    right: [['a01-note', 'ivory', [50, 42, 87, 58, -2]]],
  },
  {
    id: 'birthdays',
    caption: 'Първите рождени дни, които празнувахме заедно.',
    left: [['a01-portrait', 'ivory', [50, 42, 82, 70, -1]]],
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
    caption: 'Изненадвахме се с любими плодове и вечери на свещи.',
    left: [['a03-fruit-basket', 'instant', [49, 41, 76, 68, -2.4]]],
    right: [
      ['a03-candles', 'white', [32, 31, 47, 48, -2], [47, 26, 78, 40, -2]],
      ['a03-fruit-plate', 'ivory', [68, 68, 47, 48, 2], [53, 69, 78, 40, 2]],
    ],
  },
  {
    id: 'holidays',
    caption: 'Коледни подаръци и новогодишни нощи заедно.',
    left: [
      ['a03-small-tree', 'white', [47, 28, 58, 45, -1]],
      ['a01-christmas-gifts', 'bare', [50, 64, 84, 26, 1], [50, 55, 89, 20, 1]],
    ],
    right: [
      ['a01-first-new-year', 'bare', [28, 43, 41, 74, 0], [43, 26, 80, 41, -1]],
      ['a03-new-year', 'white', [72, 57, 41, 74, 1.4], [56, 69, 80, 41, 1.4]],
    ],
  },
];

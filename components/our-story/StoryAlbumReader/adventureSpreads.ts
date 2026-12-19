import type { MemorySpread } from './memorySpreads';

export const adventures: readonly MemorySpread[] = [
  {
    id: 'adventures',
    chapter: 'III',
    caption: 'С теб всяка посока се оказа правилната.',
    left: [],
    right: [['a03-musala-hands', 'ivory', [50, 49, 89, 85, -1.2]]],
  },
  {
    id: 'first-summer',
    heading: 'Първото ни лято',
    caption: 'Вкус на диня и сол по кожата.',
    left: [
      ['a03-beach', 'white', [43, 41, 66, 40, -1.5], [47, 34, 82, 32, -1.5]],
      ['a03-sea-fridge', 'ivory', [76, 57, 29, 34, 3], [63, 55, 47, 27, 3]],
    ],
    right: [['a03-sand-initials', 'white', [50, 49, 91, 82, 0.5]]],
  },
  {
    id: 'sunrises',
    left: [
      ['a03-sea-sunrise', 'white', [47, 29, 77, 44, -1]],
      ['a04-sea-surf', 'bare', [52, 73, 81, 37, 0]],
    ],
    right: [['a04-august-sunrise', 'ivory', [50, 49, 88, 84, 1]]],
  },
  {
    id: 'hearts',
    left: [
      ['a04-sea-heart', 'white', [50, 45, 84, 73, -1], undefined, 'Созопол'],
    ],
    right: [
      ['a04-sandanski', 'white', [50, 45, 88, 73, 1], undefined, 'Сандански'],
    ],
  },
  {
    id: 'hand-in-hand',
    caption:
      'Ръка за ръка до върха, където целият свят се побираше в един поглед.',
    left: [
      ['a03-malyovitsa', 'white', [44, 23, 75, 31, 1], [49, 23, 86, 30, 1]],
      ['a03-kutra', 'bare', [55, 57, 75, 30, -1], [51, 51, 86, 24, -1]],
    ],
    right: [['a03-musala-summit', 'ivory', [50, 49, 89, 85, -1.2]]],
  },
  {
    id: 'peaks',
    left: [
      [
        'a04-bezbog',
        'white',
        [30, 34, 44, 55, -1.6],
        [43, 24, 76, 37, -1.6],
        'Безбог',
      ],
      [
        'a04-polezhan',
        'bare',
        [74, 61, 37, 48, 1],
        [57, 68, 69, 34, 1],
        'Полежан',
      ],
    ],
    right: [
      [
        'a04-vihren-summit',
        'ivory',
        [69, 35, 47, 56, 1],
        [56, 25, 76, 39, 1],
        'Вихрен',
      ],
      [
        'a03-zabcheto',
        'white',
        [25, 64, 35, 43, -2],
        [42, 70, 68, 32, -2],
        'Зъбчето',
      ],
    ],
  },
  {
    id: 'ridge',
    left: [['a04-vihren-ridges', 'bare', [50, 49, 92, 84, 0]]],
    right: [
      ['a03-rock-ledge', 'white', [50, 27, 85, 36, -1], [50, 17, 88, 22, -1]],
      ['a04-ray-hut', 'bare', [28, 67, 41, 43, 0], [38, 43, 66, 29, -1]],
      [
        'a04-cherni-vrah',
        'white',
        [72, 68, 40, 42, 1.8],
        [60, 75, 67, 29, 1.8],
      ],
    ],
  },
  {
    id: 'lakes',
    caption: 'Понякога най-красивите гледки бяха тези, които споделяхме.',
    left: [
      ['a03-rila-facing', 'bare', [50, 22, 88, 31, 0]],
      ['a03-rila-lakeward', 'bare', [50, 56, 88, 31, 0], [50, 50, 88, 25, 0]],
    ],
    right: [
      ['a04-haramiyata', 'white', [43, 28, 73, 43, -1.4]],
      ['a04-lakes-together', 'ivory', [54, 71, 79, 39, 1]],
    ],
  },
  {
    id: 'snow-play',
    left: [
      [
        'a03-february-snow',
        'white',
        [34, 34, 52, 54, -3],
        [45, 27, 77, 41, -3],
      ],
      ['a03-snowball', 'instant', [69, 67, 46, 47, 3], [55, 69, 74, 40, 3]],
    ],
    right: [
      ['a03-snowman', 'ivory', [64, 32, 54, 49, 2], [55, 27, 78, 40, 2]],
      ['a04-snowman-2024', 'white', [33, 68, 47, 45, -2], [45, 70, 76, 40, -2]],
    ],
  },
  {
    id: 'small-joys',
    caption: 'Снегът ни стигаше за цялото щастие на света.',
    left: [
      ['a03-snow-by-day', 'white', [41, 25, 67, 37, -1]],
      ['a04-snowman-2025', 'bare', [55, 60, 74, 30, 1], [51, 56, 86, 27, 1]],
    ],
    right: [['a04-snowman-2026', 'ivory', [50, 49, 85, 81, 0.8]]],
  },
  {
    id: 'streetlamp',
    closing: 'Не беше важно къде сме.\nВажно беше, че сме заедно.',
    caption: 'А светът тепърва ни очакваше...',
    left: [],
    right: [['a03-snow-at-night', 'ivory', [50, 49, 81, 77, 0]]],
  },
];

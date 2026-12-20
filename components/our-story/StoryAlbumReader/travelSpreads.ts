import type { MemorySpread } from './memorySpreads';

export const travel: readonly MemorySpread[] = [
  {
    id: 'flight',
    chapter: 'IV',
    date: { label: 'Януари 2023', dateTime: '2023-01' },
    caption: 'Първият ми полет — с теб.',
    left: [],
    right: [['a04-window', 'ivory', [50, 49, 89, 86, -1.2]]],
  },
  {
    id: 'paris',
    heading: 'Всичко започна в Париж',
    caption:
      'В първия ми полет към Париж открих колко по-широк е светът, когато го гледам с теб.',
    left: [
      ['a04-clouds', 'white', [50, 43, 76, 51, -1.5], [50, 41, 82, 42, -1]],
    ],
    right: [
      [
        'a04-paris',
        'ivory',
        [50, 45, 89, 80, 0.6],
        undefined,
        'Париж · Януари 2023',
      ],
    ],
  },
  {
    id: 'bay',
    caption: 'Побрахме Неаполския залив в сърце от пръсти.',
    left: [['a04-naples', 'white', [50, 38, 86, 62, -1], undefined, 'Неапол']],
    right: [
      ['a04-vesuvius', 'white', [50, 41, 89, 70, 1], undefined, 'Везувий'],
    ],
  },
  {
    id: 'ruins',
    caption:
      'Под арките на Колизеума и нашето малко „ние“ си намери място в Рим.',
    left: [
      ['a04-pompeii', 'white', [50, 37, 87, 56, -1.2], undefined, 'Помпей'],
    ],
    right: [['a04-rome', 'ivory', [50, 45, 88, 77, 1], undefined, 'Рим']],
  },
  {
    id: 'coast',
    caption:
      'На Корфу морето беше от онова синьо, което ти се иска да отнесеш със себе си.',
    left: [['a04-corfu', 'bare', [50, 37, 92, 58, 0], undefined, 'Корфу']],
    right: [
      [
        'a04-barcelona',
        'white',
        [50, 45, 89, 79, -0.6],
        undefined,
        'Барселона',
      ],
    ],
  },
  {
    id: 'croatia',
    captionSide: 'right',
    caption:
      'От последната светлина в Задар до тихото зелено на Плитвице, Хърватия ни остана в очите.',
    left: [
      [
        'a04-zadar-sunset',
        'white',
        [46, 27, 79, 41, -1.5],
        [48, 28, 86, 39, -1],
      ],
      [
        'a04-zadar-together',
        'ivory',
        [56, 65, 68, 33, 2],
        [54, 65, 78, 33, 2],
        'Задар',
      ],
    ],
    right: [
      ['a04-plitvice', 'white', [50, 36, 89, 55, 0.6], undefined, 'Плитвице'],
    ],
  },
  {
    id: 'milan',
    caption:
      'Под шпиловете на Милано, край Лугано и Комо, все намирахме път един към друг.',
    left: [
      [
        'a04-milan',
        'ivory',
        [50, 35, 88, 58, -1],
        [50, 33, 86, 54, -1],
        'Милано',
      ],
    ],
    right: [
      [
        'a04-lugano',
        'white',
        [46, 22, 76, 33, 1],
        [48, 23, 85, 33, 1],
        'Лугано',
      ],
      [
        'a04-como',
        'white',
        [54, 66, 79, 35, -1.3],
        [52, 66, 86, 35, -1.3],
        'Комо',
      ],
    ],
  },
  {
    id: 'venice',
    captionSide: 'right',
    caption:
      'На мост във Венеция пак ми се прииска пътят ни да има още много завои.',
    left: [
      ['a04-zagreb', 'white', [43, 26, 72, 41, -2], undefined, 'Загреб'],
      ['a04-bled', 'bare', [54, 70, 81, 27, 0], undefined, 'Блед'],
    ],
    right: [
      [
        'a04-venice',
        'ivory',
        [50, 35, 89, 59, 1],
        [50, 33, 87, 54, 1],
        'Венеция · 2026',
      ],
    ],
  },
  {
    id: 'alps',
    closing: 'Толкова много места по света...',
    caption: 'Но имаше едно място, което искахме да създадем сами.',
    left: [],
    right: [['a04-alpine-heart', 'ivory', [50, 49, 90, 85, 1.2]]],
  },
];

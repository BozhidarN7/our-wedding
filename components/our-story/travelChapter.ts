import type { StoryAsset, StoryBeat, StoryChapter, StoryPage } from './content';

const photoDescriptions = {
  window: 'Крилото на самолета и облаците през овалния прозорец.',
  clouds: 'Слънчеви облаци под синьото небе и двигателят на самолета в ъгъла.',
  paris: 'Сиси и Божидар се държат за ръце пред Айфеловата кула.',
  naples: 'Ръце очертават сърце около гледката към Неаполския залив.',
  vesuvius: 'Двамата правят сърце с ръце над гледката от Везувий.',
  pompeii: 'Сиси с червена шапка пред руините в Помпей.',
  rome: 'Сиси и Божидар пред арките на Колизеума.',
  barcelona: 'Двамата под кулите на Саграда Фамилия.',
  milan: 'Сиси и Божидар пред катедралата в Милано.',
  'vihren-ridges': 'Двамата седят прегърнати на Вихрен с поглед към билото.',
  'vihren-summit': 'Сиси и Божидар до знамето на връх Вихрен.',
  'cherni-vrah': 'Двамата от двете страни на дървената мечка на Черни връх.',
  plitvice: 'Тюркоазени води и дървена пътека при Плитвичките езера.',
  bled: 'Островът с църквата в езерото Блед.',
  corfu: 'Плаж и селище с червени покриви над син залив на Корфу.',
  'zadar-together':
    'Сиси е сложила ръка на рамото на Божидар край морето в Задар.',
  'zadar-sunset': 'Слънцето залязва над водата в Задар.',
  sandanski: 'Двамата седят в дървеното сърце край езерото в Сандански.',
  lugano: 'Сиси се е облегнала на Божидар край езерото Лугано.',
  zagreb: 'Сиси с лилава шапка гледа надолу по каменните стъпала в Загреб.',
  venice: 'Сиси със сгънат чадър на мост над канал във Венеция.',
  'alpine-heart':
    'Двамата седят на пейка и гледат към Словенските Алпи през дървено сърце.',
  como: 'Двамата се държат за ръце край езерото Комо.',
  'sea-reflection': 'Оранжевото слънце се отразява във водата над пяната.',
  'sea-heart': 'Две ръце правят сърце около морския хоризонт.',
  'august-sunrise': 'Сиси и Божидар на брега с изгрева зад тях.',
  'sea-surf': 'Изгрев над тъмен нос и вълни по мокрия пясък.',
  'lakes-together': 'Двамата вдигат хванатите си ръце над планински езера.',
  'ray-hut': 'Сиси и Божидар пред хижа Рай, със скалите и водопада отзад.',
  bezbog: 'Двамата под металния кръст на връх Безбог.',
  polezhan: 'Сиси с щеки до българското знаме на връх Полежан.',
  haramiyata: 'Двамата край езеро с връх Харамията зад тях.',
  'snowman-2024': 'Божидар до висок снежен човек сред заснежени дървета.',
  'snowman-2025': 'Висок снежен човек и трима души в заснежения двор.',
  'snowman-2026':
    'Сиси и Божидар от двете страни на снежен човек с нос от морков.',
};

type Photo = keyof typeof photoDescriptions;

type TravelScreen = {
  caption: string;
  date?: string;
  dateTime?: string;
  shots: readonly (readonly [Photo, durationMs: number, revealMs?: number])[];
};

const screens: readonly TravelScreen[] = [
  {
    caption:
      'В първия ми полет към Париж открих колко по-широк е светът, когато го гледам с теб.',
    date: 'Януари 2023',
    dateTime: '2023-01',
    shots: [
      ['window', 2300],
      ['paris', 3300, 620],
      ['clouds', 1500, 420],
    ],
  },
  {
    caption:
      'Побрахме Неаполския залив в сърце от пръсти, а от Везувий до Помпей светът все се разтваряше пред нас.',
    shots: [
      ['naples', 1500, 340],
      ['vesuvius', 1500, 340],
      ['pompeii', 1700, 340],
    ],
  },
  {
    caption:
      'Под арките на Колизеума и нашето малко „ние“ си намери място в Рим.',
    shots: [['rome', 2600, 420]],
  },
  {
    caption:
      'На Корфу морето беше от онова синьо, което ти се иска да отнесеш със себе си.',
    shots: [['corfu', 2900, 440]],
  },
  {
    caption:
      'Под кулите на Саграда Фамилия и Барселона сякаш поиска да погледнем нагоре.',
    shots: [['barcelona', 2700, 420]],
  },
  {
    caption:
      'От последната светлина в Задар до тихото зелено на Плитвице, Хърватия ни остана в очите.',
    shots: [
      ['zadar-together', 1400, 340],
      ['zadar-sunset', 1400, 480],
      ['plitvice', 1600, 340],
    ],
  },
  {
    caption:
      'Под шпиловете на Милано, край Лугано и Комо, все намирахме път един към друг.',
    shots: [
      ['milan', 1400, 340],
      ['lugano', 1400, 340],
      ['como', 1700, 420],
    ],
  },
  {
    caption:
      'От стъпалата на Загреб до Алпите и Блед, все имаше още нещо, което исках да видя с теб.',
    date: '2026',
    dateTime: '2026',
    shots: [
      ['zagreb', 1200, 320],
      ['alpine-heart', 1200, 320],
      ['bled', 1500, 380],
    ],
  },
  {
    caption:
      'На мост във Венеция пак ми се прииска пътят ни да има още много завои.',
    date: '2026',
    dateTime: '2026',
    shots: [['venice', 2900, 560]],
  },
];

const page = 'c04';

export const travelOutgoingTurn = {
  id: `${page}.turn`,
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const satisfies NonNullable<StoryPage['turn']>;

const beats = screens.flatMap(({ caption, date, dateTime, shots }) =>
  shots.map(([photo, durationMs, revealMs]): StoryBeat => ({
    id: `${page}.${photo}`,
    durationMs,
    caption,
    date,
    dateTime,
    leftPrints: 0,
    composition: {
      layout: 'single',
      prints: [{ assetId: `a04-${photo}`, role: 'hero', inspect: true }],
    },
    transition: revealMs ? 'dissolve' : 'cut',
    revealMs,
    reducedMotion: 'cut',
  })),
);

const selectedIds = new Set(
  screens.flatMap(({ shots }) => shots.map(([photo]) => `a04-${photo}`)),
);

export const travelArchiveAssets: readonly StoryAsset[] = Object.entries(
  photoDescriptions,
).map(([photo, description]) => ({
  id: `a04-${photo}`,
  kind: 'photo',
  approval: 'pending',
  description,
  placeholderLabel: 'Архивната снимка не е налична',
}));

export const travelAssets = travelArchiveAssets.filter(({ id }) =>
  selectedIds.has(id),
);

export const travelChapter = {
  id: 'c04',
  title: 'Париж и нашата нова страст да пътуваме',
  pages: [{ id: page, desktopSpread: 'chapter', beats }],
} as const satisfies StoryChapter;

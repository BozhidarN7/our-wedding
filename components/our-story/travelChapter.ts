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
  zagreb: 'Сиси с лилава шапка на стъпалата в Загреб.',
  venice: 'Сиси със сгънат чадър на мост над канал във Венеция.',
  'alpine-heart': 'Двамата гледат към Алпите през дървено сърце.',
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

export const travelAssets: readonly StoryAsset[] = Object.entries(
  photoDescriptions,
).map(([id, description]) => ({
  id: `a04-${id}`,
  kind: 'photo',
  approval: 'pending',
  description,
  placeholderLabel: 'Архивната снимка не е налична',
}));

const paris = 'c04-p01-paris';
const journeys = 'c04-p02-journeys';
const echoes = 'c04-p03-echoes';

function turn(page: string): NonNullable<StoryPage['turn']> {
  return {
    id: `${page}.turn`,
    durationMs: 800,
    reducedMotion: 'hold-and-cut',
  };
}

export const travelOutgoingTurn = turn(echoes);

function photoBeat(
  page: string,
  durationMs: number,
  layout: 'single' | 'montage' | 'scrapbook',
  role: 'hero' | 'supporting' | 'montage' | 'collective',
  beat: string,
  ...photos: Photo[]
): StoryBeat {
  return {
    id: `${page}.${beat}`,
    durationMs,
    composition: {
      layout,
      prints: photos.map((photo) => ({
        assetId: `a04-${photo}`,
        role,
        inspect: true,
      })),
    },
    transition: 'cut',
    reducedMotion: 'cut',
  };
}

const reel = (photo: Photo) =>
  photoBeat(journeys, 1000, 'montage', 'montage', photo, photo);

export const travelReturnBeat = {
  id: `${echoes}.back-to-2023`,
  durationMs: 3300,
  date: 'Септември 2023',
  caption: 'Връщам те в септември 2023. Тогава започнахме ремонта.',
  composition: { layout: 'text' },
  transition: 'cut',
  reducedMotion: 'still',
} as const satisfies StoryBeat;

export const travelChapter = {
  id: 'c04',
  title: 'По-далеч',
  pages: [
    {
      id: paris,
      title: 'По-далеч',
      date: 'Януари 2023',
      dateTime: '2023-01',
      caption:
        'Париж беше първото ни пътуване в чужбина и първият ми полет. Помня как ме държеше за ръка.',
      beats: [
        photoBeat(paris, 4000, 'single', 'hero', 'window', 'window'),
        photoBeat(paris, 1400, 'single', 'supporting', 'clouds', 'clouds'),
        photoBeat(paris, 5600, 'single', 'hero', 'hands', 'paris'),
      ],
      turn: turn(paris),
    },
    {
      id: journeys,
      title: 'По пътищата',
      date: 'През следващите години',
      caption: 'С теб все намирахме накъде да тръгнем.',
      beats: [
        reel('naples'),
        reel('vesuvius'),
        photoBeat(
          journeys,
          3000,
          'scrapbook',
          'collective',
          'cities',
          'pompeii',
          'rome',
          'barcelona',
          'milan',
        ),
        reel('vihren-ridges'),
        photoBeat(
          journeys,
          3000,
          'scrapbook',
          'collective',
          'summits-and-lakes',
          'vihren-summit',
          'cherni-vrah',
          'plitvice',
          'bled',
        ),
        reel('corfu'),
        reel('zadar-together'),
        reel('zadar-sunset'),
        photoBeat(
          journeys,
          3000,
          'scrapbook',
          'collective',
          'by-the-water',
          'sandanski',
          'lugano',
          'zagreb',
          'venice',
        ),
        reel('alpine-heart'),
        reel('como'),
      ],
      turn: turn(journeys),
    },
    {
      id: echoes,
      title: 'Още спомени',
      date: 'От различни години',
      caption: 'С теб събирахме изгреви, върхове и снежни човеци.',
      beats: [
        photoBeat(
          echoes,
          2100,
          'scrapbook',
          'collective',
          'sunrises',
          'sea-reflection',
          'sea-heart',
          'august-sunrise',
          'sea-surf',
        ),
        photoBeat(
          echoes,
          2100,
          'scrapbook',
          'collective',
          'mountains',
          'lakes-together',
          'ray-hut',
          'bezbog',
          'polezhan',
        ),
        photoBeat(
          echoes,
          2100,
          'scrapbook',
          'collective',
          'snowmen',
          'haramiyata',
          'snowman-2024',
          'snowman-2025',
          'snowman-2026',
        ),
        travelReturnBeat,
      ],
    },
  ],
} as const satisfies StoryChapter;

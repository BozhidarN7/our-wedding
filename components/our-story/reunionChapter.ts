import type { StoryAsset, StoryChapter } from './content';

const photo = (
  id: string,
  description: string,
  printLabel?: string,
): StoryAsset => ({
  id: `a02-${id}`,
  kind: 'photo',
  approval: 'pending',
  description,
  printLabel,
  placeholderLabel: 'Архивната снимка не е налична',
});

export const reunionAssets = [
  photo('birthday-close', 'Сиси прегръща Божидар пред зелено дърво.'),
  photo(
    'birthday-portrait',
    'Божидар прегръща Сиси, а двамата гледат към камерата.',
  ),
  photo('cake', 'Торта във формата на числото 19 с ягоди и боровинки.'),
  photo('snow', 'Божидар и Сиси лежат един до друг в снега и се смеят.'),
  photo('forehead', 'Божидар целува Сиси по челото.'),
  photo(
    'hearts',
    'Сиси и Божидар са допрели лица, с малки черни сърца на бузите.',
  ),
  photo('pizza', 'Сиси и Божидар до маса с пици, със сърца на бузите.'),
  photo(
    'prom',
    'Божидар на училищния си бал, с папийонка и сако през рамо.',
    'Моят бал',
  ),
];

const birthdayTurn = {
  id: 'c02-p01-birthday.turn',
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const;

const snowTurn = {
  id: 'c02-p02-reunion.turn',
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const;

export const reunionOutgoingTurn = {
  id: 'c02-p03-may.turn',
  durationMs: 800,
  reducedMotion: 'hold-and-cut',
} as const;

export const reunionChapter = {
  id: 'c02',
  title: 'Когато пак се видяхме',
  pages: [
    {
      id: 'c02-p01-birthday',
      title: 'Рожденият ми ден',
      date: 'Март 2020',
      dateTime: '2020-03',
      caption:
        'За рождения ми ден ти ми направи торта във формата на числото 19.',
      beats: [
        {
          id: 'c02-p01-birthday.portraits',
          durationMs: 2200,
          revealMs: 300,
          composition: {
            layout: 'hero-with-support',
            prints: [
              { assetId: 'a02-birthday-close', role: 'hero', inspect: true },
              {
                assetId: 'a02-birthday-portrait',
                role: 'supporting',
                inspect: true,
              },
            ],
          },
          reducedMotion: 'cut',
        },
        {
          id: 'c02-p01-birthday.cake',
          durationMs: 4000,
          revealMs: 400,
          composition: {
            layout: 'hero-with-support',
            prints: [
              { assetId: 'a02-cake', role: 'hero', inspect: true },
              { assetId: 'a02-birthday-close', role: 'supporting' },
              { assetId: 'a02-birthday-portrait', role: 'supporting' },
            ],
          },
          reducedMotion: 'cut',
        },
      ],
      turn: birthdayTurn,
    },
    {
      id: 'c02-p02-reunion',
      title: 'Когато пак се видяхме',
      date: 'Април 2020',
      dateTime: '2020-04',
      caption: 'След почти месец без теб лежахме в снега и се смеехме.',
      beats: [
        {
          id: 'c02-p02-reunion.apart',
          durationMs: 3000,
          date: null,
          caption: 'След рождения ми ден почти месец не се видяхме.',
          composition: { layout: 'text' },
          reducedMotion: 'still',
        },
        {
          id: 'c02-p02-reunion.snow',
          durationMs: 7000,
          revealMs: 500,
          composition: {
            layout: 'single',
            prints: [{ assetId: 'a02-snow', role: 'hero', inspect: true }],
          },
          reducedMotion: 'fade',
        },
      ],
      turn: snowTurn,
    },
    {
      id: 'c02-p03-may',
      title: 'Две седмици заедно',
      date: 'Май 2020',
      dateTime: '2020-05',
      caption:
        'След като пак бяхме разделени, през май прекарахме за първи път цели две седмици заедно.',
      beats: [
        {
          id: 'c02-p03-may.stay',
          durationMs: 5700,
          revealMs: 350,
          composition: {
            layout: 'scrapbook',
            prints: [
              { assetId: 'a02-forehead', role: 'collective', inspect: true },
              { assetId: 'a02-hearts', role: 'collective', inspect: true },
              { assetId: 'a02-pizza', role: 'collective', inspect: true },
            ],
          },
          reducedMotion: 'cut',
        },
        {
          id: 'c02-p03-may.prom',
          durationMs: 3100,
          revealMs: 400,
          date: null,
          composition: {
            layout: 'scrapbook',
            prints: [
              { assetId: 'a02-forehead', role: 'collective' },
              { assetId: 'a02-hearts', role: 'collective' },
              { assetId: 'a02-pizza', role: 'collective' },
              { assetId: 'a02-prom', role: 'supporting', inspect: true },
            ],
          },
          reducedMotion: 'cut',
        },
      ],
    },
  ],
} as const satisfies StoryChapter;

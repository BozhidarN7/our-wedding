import type {
  StoryAsset,
  StoryBeat,
  StoryChapter,
  StoryComposition,
} from './content';

export const proposalAssets = [
  {
    id: 'a06-proposal',
    kind: 'photo',
    approval: 'pending',
    description: 'Стиснатите ни ръце с годежния пръстен на фона на планините.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
] as const satisfies readonly StoryAsset[];

export const proposalRecapIds = [
  'a01-portrait',
  'a01-cake',
  'a02-birthday-portrait',
  'a03-fruit-plate',
  'a03-candles',
  'a01-first-new-year',
  'a03-new-year',
  'a02-snow',
  'a02-forehead',
  'a02-hearts',
  'a02-pizza',
  'a02-prom',
  'a03-devin-boardwalk',
  'a02-devin-platform',
  'a03-snowman',
  'a03-prom-mirror',
  'a03-prom-portrait',
  'a03-diploma',
  'a03-beach',
  'a03-sand-initials',
  'a03-sea-sunrise',
  'a03-musala-hands',
  'a03-musala-summit',
  'a03-kutra',
  'a03-rila-facing',
  'a03-rila-lakeward',
  'a03-malyovitsa',
  'a04-window',
  'a04-paris',
  'a05-kitchen-before',
  'a05-kitchen-after',
  'a05-bedroom-ready',
  'a04-vesuvius',
  'a04-rome',
  'a04-barcelona',
  'a05-graduation',
  'a04-zadar-together',
  'a04-alpine-heart',
  'a04-venice',
  'a04-lakes-together',
] as const;

const page = 'c06-p01-proposal';
const recapCaption =
  'Сиси, от първата торта до най-далечния хоризонт, всяка снимка пази по малко от пътя ми към теб.';
const recap: StoryBeat[] = proposalRecapIds.map((assetId, index) => ({
  id: `${page}.recap.${index + 1}`,
  durationMs: index === 0 || index === proposalRecapIds.length - 1 ? 850 : 620,
  transition: index === 0 ? 'cut' : 'dissolve',
  revealMs: index === 0 ? undefined : 200,
  caption: recapCaption,
  date: null,
  leftPrints: 0,
  composition: {
    layout: 'montage',
    prints: [{ assetId, role: 'montage', inspect: true }],
  },
  reducedMotion: 'still',
  reducedMotionAnchor: index % 10 === 0 ? true : undefined,
}));

const hero = { assetId: proposalAssets[0].id, role: 'hero' } as const;
const photograph = {
  layout: 'montage',
  prints: [hero],
} as const satisfies StoryComposition;

export const proposalClose = {
  id: 'c06.close',
  durationMs: 1400,
  reducedMotion: 'hold-and-cut',
} as const;

export const proposalChapter = {
  id: 'c06',
  title: 'Предложението',
  pages: [
    {
      id: page,
      desktopSpread: 'chapter',
      date: '26 юли 2026',
      dateTime: '2026-07-26',
      beats: [
        ...recap,
        {
          id: `${page}.hands`,
          durationMs: 3200,
          revealMs: 1500,
          transition: 'dissolve',
          date: null,
          caption:
            'Сиси, в този пръстен се събра целият ни път дотук и всичко, което тепърва ще извървим заедно.',
          leftPrints: 0,
          composition: { ...photograph, prints: [{ ...hero, inspect: true }] },
          reducedMotion: 'cut',
        },
        {
          id: `${page}.anniversary`,
          durationMs: 5300,
          revealMs: 450,
          caption:
            'На 15 май 2019 започна нашето „ние“. На 15 май 2027, точно осем години по-късно, ще си кажем „да“.',
          leftPrints: 0,
          composition: photograph,
          reducedMotion: 'cut',
        },
      ],
    },
  ],
} as const satisfies StoryChapter;

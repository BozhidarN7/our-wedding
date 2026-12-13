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

type MemorySlot =
  'left' | 'right' | 'upper' | 'lower' | 'wide' | 'near' | 'center';
type MemoryTier = 'hero' | 'support' | 'texture';
type MemoryPhase = 'portal' | 'field' | 'montage' | 'convergence';

const memoryCut = [
  // The opening print carries through the page.
  ['a01-portrait', 'left', 'hero', 2400, 0],
  // Early memories, the reunion and school years.
  ['a01-cake', 'right', 'support', 800, 1],
  ['a02-birthday-portrait', 'upper', 'support', 520, 2],
  ['a03-fruit-plate', 'lower', 'texture', 520, 2],
  ['a03-candles', 'left', 'support', 520, 2],
  ['a01-first-new-year', 'right', 'hero', 760, 2],
  ['a03-new-year', 'lower', 'texture', 520, 2],
  ['a02-snow', 'left', 'hero', 1100, 2],
  ['a02-forehead', 'right', 'support', 520, 1],
  ['a02-hearts', 'upper', 'texture', 520, 2],
  ['a02-pizza', 'lower', 'support', 520, 2],
  ['a02-prom', 'right', 'support', 600, 2],
  ['a03-devin-boardwalk', 'left', 'support', 770, 2],
  ['a02-devin-platform', 'upper', 'texture', 520, 2],
  ['a03-snowman', 'lower', 'support', 520, 2],
  ['a03-prom-mirror', 'right', 'texture', 520, 2],
  ['a03-prom-portrait', 'left', 'hero', 980, 2],
  ['a03-diploma', 'upper', 'support', 560, 2],
  // Salt, mountains, travel and home.
  ['a03-beach', 'wide', 'support', 560, 0],
  ['a03-sand-initials', 'left', 'support', 500, 1],
  ['a03-sea-sunrise', 'upper', 'texture', 450, 2],
  ['a03-musala-hands', 'right', 'support', 650, 2],
  ['a03-musala-summit', 'lower', 'texture', 480, 2],
  ['a03-kutra', 'left', 'texture', 380, 2],
  ['a03-rila-facing', 'wide', 'hero', 730, 0],
  ['a03-rila-lakeward', 'upper', 'texture', 420, 1],
  ['a03-malyovitsa', 'right', 'support', 450, 2],
  ['a04-window', 'lower', 'texture', 380, 2],
  ['a04-paris', 'left', 'hero', 900, 2],
  ['a05-kitchen-before', 'upper', 'texture', 410, 2],
  ['a05-kitchen-after', 'right', 'support', 540, 2],
  ['a05-bedroom-ready', 'lower', 'support', 430, 2],
  ['a04-vesuvius', 'left', 'texture', 360, 2],
  ['a04-rome', 'upper', 'texture', 360, 2],
  ['a04-barcelona', 'wide', 'support', 650, 0],
  ['a05-graduation', 'right', 'texture', 420, 1],
  // The travel memories narrow to the last landscape.
  ['a04-zadar-together', 'left', 'support', 510, 1],
  ['a04-alpine-heart', 'right', 'texture', 490, 1],
  ['a04-venice', 'near', 'support', 620, 0],
  ['a04-lakes-together', 'center', 'hero', 1400, 0],
] as const satisfies readonly [
  assetId: string,
  slot: MemorySlot,
  tier: MemoryTier,
  durationMs: number,
  retained: number,
][];

export const proposalRecapIds = memoryCut.map(([assetId]) => assetId);

export const proposalChapterId = 'c06';
const proposalPageId = 'c06-p01-proposal';
export const proposalPhotoId = proposalAssets[0].id;
export const proposalRevealMs = 1150;
export const proposalHandsMs = 4400;
export const proposalAnniversaryMs = 4100;
export const proposalAnniversaryLines = [
  'На 15 май 2019 започна нашето „ние“.',
  'На 15 май 2027, точно осем години по-късно, ще си кажем „да“.',
] as const;
export const proposalRingFocalPoint = { x: 56, y: 51 } as const;

export const proposalMemories = new Map(
  memoryCut.map(([assetId, slot, tier, durationMs, retained], index) => {
    const phase: MemoryPhase =
      index === 0
        ? 'portal'
        : index < 18
          ? 'field'
          : index < 36
            ? 'montage'
            : 'convergence';
    return [
      `${proposalPageId}.recap.${index + 1}`,
      {
        index,
        assetId,
        slot,
        tier,
        durationMs,
        phase,
        layers: memoryCut
          .slice(index - retained, index)
          .map(([id, position, prominence], offset) => ({
            assetId: id,
            slot: position,
            tier: prominence,
            age: retained - offset,
          })),
        caption:
          index === 0
            ? 'Сиси, помниш ли?'
            : index === 39
              ? 'Всичко водеше дотук.'
              : undefined,
      },
    ];
  }),
);

const recapCaption =
  'Сиси, от първата торта до най-далечния хоризонт, всяка снимка пази по малко от пътя ми към теб.';
const recap: StoryBeat[] = [...proposalMemories].map(([id, shot]) => ({
  id,
  durationMs: shot.durationMs,
  transition: shot.index === 0 ? 'cut' : 'dissolve',
  revealMs: shot.index === 0 ? undefined : 180,
  caption: recapCaption,
  date: null,
  leftPrints: 0,
  composition: {
    layout: 'montage',
    prints: [{ assetId: shot.assetId, role: 'montage', inspect: true }],
  },
  reducedMotion: 'still',
  reducedMotionAnchor: [0, 10, 20, memoryCut.length - 1].includes(shot.index)
    ? true
    : undefined,
}));

const hero = { assetId: proposalPhotoId, role: 'hero' } as const;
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
  id: proposalChapterId,
  title: 'Предложението',
  pages: [
    {
      id: proposalPageId,
      desktopSpread: 'chapter',
      date: '26 юли 2026',
      dateTime: '2026-07-26',
      beats: [
        ...recap,
        {
          id: `${proposalPageId}.hands`,
          durationMs: proposalHandsMs,
          revealMs: proposalRevealMs,
          transition: 'dissolve',
          date: null,
          caption:
            'Сиси, в този пръстен се събра целият ни път дотук и всичко, което тепърва ще извървим заедно.',
          leftPrints: 0,
          composition: { ...photograph, prints: [{ ...hero, inspect: true }] },
          reducedMotion: 'cut',
        },
        {
          id: `${proposalPageId}.anniversary`,
          durationMs: proposalAnniversaryMs,
          revealMs: 450,
          caption: proposalAnniversaryLines.join(' '),
          leftPrints: 0,
          composition: photograph,
          reducedMotion: 'cut',
        },
      ],
    },
  ],
} as const satisfies StoryChapter;

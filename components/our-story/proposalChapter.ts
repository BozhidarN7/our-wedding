import type { StoryAsset, StoryChapter, StoryComposition } from './content';

export const proposalAssets = [
  {
    id: 'a06-proposal',
    kind: 'photo',
    approval: 'pending',
    description: 'Стиснатите ни ръце с годежния пръстен на фона на планините.',
    placeholderLabel: 'Архивната снимка не е налична',
  },
] as const satisfies readonly StoryAsset[];

const page = 'c06-p01-proposal';
const hero = { assetId: proposalAssets[0].id, role: 'hero' } as const;
const photograph = {
  layout: 'single',
  prints: [hero],
} as const satisfies StoryComposition;

export const proposalChapter = {
  id: 'c06',
  title: 'Пак е 15 май',
  pages: [
    {
      id: page,
      title: 'Ръка за ръка',
      date: 'Предложението · 26 юли 2026',
      dateTime: '2026-07-26',
      beats: [
        {
          id: `${page}.hands`,
          durationMs: 4000,
          date: null,
          composition: {
            ...photograph,
            prints: [{ ...hero, inspect: true }],
          },
          reducedMotion: 'still',
        },
        {
          id: `${page}.proposal`,
          durationMs: 8000,
          caption: 'Тогава ти предложих да се омъжиш за мен.',
          composition: photograph,
          reducedMotion: 'still',
        },
        {
          id: `${page}.anniversary`,
          durationMs: 14_000,
          caption:
            'С теб сме заедно от 15 май 2019. На 15 май 2027, точно осем години по-късно, ще се оженим.',
          composition: photograph,
          reducedMotion: 'still',
        },
      ],
    },
  ],
} as const satisfies StoryChapter;

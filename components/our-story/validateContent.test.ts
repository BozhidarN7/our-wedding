// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { StoryAlbum, StoryAsset, StoryBeat, StoryPage } from './content';
import { openingAlbumFixture } from './openingAlbumFixture';
import {
  chapterOneFixture,
  groupedPhotosFixture,
  montageFixture,
} from './storyFixtures';
import { compileTimeline } from './timeline';
import { validateContent } from './validateContent';

const beat: StoryBeat = {
  id: 'sample.hold',
  durationMs: 1000,
  composition: { layout: 'text' },
  reducedMotion: 'still',
};
const page: StoryPage = { id: 'page', beats: [beat] };
const score = { id: 'score', kind: 'audio', approval: 'approved' } as const;
const photo = {
  id: 'print',
  kind: 'photo',
  approval: 'approved',
  description: 'Тестова снимка',
} as const;

function album(
  pages: readonly StoryPage[] = [page],
  assets: readonly StoryAsset[] = [],
): StoryAlbum {
  return {
    id: 'album',
    title: 'Тест',
    assets,
    chapters: [{ id: 'chapter', title: 'Тест', pages }],
  };
}

function albumWithBeat(
  overrides: Partial<StoryBeat>,
  assets?: readonly StoryAsset[],
) {
  return album([{ ...page, beats: [{ ...beat, ...overrides }] }], assets);
}

describe('validating Our Story content', () => {
  it('accepts the placeholder-only fixtures and permits a pure reveal or pure hold', () => {
    expect(validateContent(chapterOneFixture)).toEqual([]);
    expect(validateContent(openingAlbumFixture)).toEqual([]);
    expect(validateContent(groupedPhotosFixture)).toEqual([]);
    expect(validateContent(montageFixture)).toEqual([]);
    expect(validateContent(albumWithBeat({ revealMs: 1000 }))).toEqual([]);
    expect(validateContent(albumWithBeat({ revealMs: 0 }))).toEqual([]);
  });

  it.each([
    [{ ...album(), chapters: [] }, 'chapters'],
    [album([]), 'chapters[0].pages'],
    [album([{ ...page, beats: [] }]), 'chapters[0].pages[0].beats'],
  ] as const)('rejects an empty required level (%#)', (content, path) => {
    expect(validateContent(content)).toEqual([
      expect.objectContaining({ path }),
    ]);
    expect(() => compileTimeline(content)).toThrow('Invalid Our Story content');
  });

  it('reports duplicate IDs across the album and empty or whitespace IDs', () => {
    const content = album([page], [photo, photo]);
    const issues = validateContent({
      ...content,
      id: '',
      opening: { id: beat.id, durationMs: 100, reducedMotion: 'hold-and-cut' },
      chapters: [
        content.chapters[0],
        {
          ...content.chapters[0],
          pages: [page, { id: 'with space', beats: [beat] }],
        },
      ],
    });
    expect(issues.map(({ path }) => path)).toEqual([
      'id',
      'assets[1].id',
      'chapters[0].pages[0].beats[0].id',
      'chapters[1].id',
      'chapters[1].pages[0].id',
      'chapters[1].pages[0].beats[0].id',
      'chapters[1].pages[1].id',
      'chapters[1].pages[1].beats[0].id',
    ]);
  });

  it.each([0, -1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1])(
    'rejects an invalid beat duration (%s)',
    (durationMs) => {
      expect(validateContent(albumWithBeat({ durationMs }))).toEqual([
        expect.objectContaining({
          path: 'chapters[0].pages[0].beats[0].durationMs',
        }),
      ]);
    },
  );

  it.each([-1, 0.5, 1001, Infinity, NaN])(
    'rejects an invalid reveal duration (%s)',
    (revealMs) => {
      expect(validateContent(albumWithBeat({ revealMs }))).toEqual([
        expect.objectContaining({
          path: 'chapters[0].pages[0].beats[0].revealMs',
        }),
      ]);
    },
  );

  it('validates the print aperture, reframe, and caption subranges', () => {
    const content = albumWithBeat(
      {
        caption: null,
        captionWindow: {
          fromMs: 100,
          toMs: 500,
          fadeInMs: 300,
          fadeOutMs: 200,
        },
        composition: {
          layout: 'single',
          prints: [
            {
              assetId: 'print',
              role: 'hero',
              inspect: true,
              frame: [50, 50, 100, 101],
              reframe: {
                fromMs: 250,
                toMs: 1001,
                scale: 1.2,
                focus: [50, 110],
              },
            },
          ],
        },
      },
      [photo],
    );
    expect(
      validateContent(content).map(({ path }) => path.split('.beats[0].')[1]),
    ).toEqual([
      'captionWindow.fadeOutMs',
      'captionWindow',
      'composition.prints[0].frame',
      'composition.prints[0].reframe.toMs',
      'composition.prints[0].reframe',
    ]);
  });

  it('validates opening and turn durations and rejects a final turn with no destination', () => {
    const turn = {
      id: 'page.turn',
      durationMs: 0,
      reducedMotion: 'hold-and-cut',
    } as const;
    const content = {
      ...album([{ ...page, turn }]),
      opening: { ...turn, id: 'open', durationMs: -1 },
    };
    expect(validateContent(content).map(({ path }) => path)).toEqual([
      'opening.durationMs',
      'chapters[0].pages[0].turn.durationMs',
      'chapters[0].pages[0].turn',
    ]);
  });

  it('rejects total duration overflow even when the individual intervals are valid', () => {
    const content = {
      ...album(),
      opening: {
        id: 'open',
        durationMs: Number.MAX_SAFE_INTEGER,
        reducedMotion: 'hold-and-cut',
      },
    } as const satisfies StoryAlbum;
    expect(validateContent(content)).toEqual([
      {
        path: 'chapters[0].pages[0].beats[0].durationMs',
        message: 'Total album duration exceeds the safe integer range.',
      },
    ]);
  });

  it('rejects unknown, wrong-kind and rejected assets and duplicate prints in a composition', () => {
    const content = albumWithBeat(
      {
        composition: {
          layout: 'scrapbook',
          prints: [
            { assetId: 'missing', role: 'hero', inspect: true },
            { assetId: 'score', role: 'supporting', inspect: true },
            { assetId: 'print', role: 'hero', inspect: true },
            { assetId: 'print', role: 'supporting' },
          ],
        },
      },
      [score, { ...photo, approval: 'rejected' }],
    );

    expect(validateContent(content).map(({ message }) => message)).toEqual([
      'Unknown asset: missing.',
      'Expected a photo asset: score.',
      'Rejected asset: print.',
      'Duplicate ID: print.',
      'Rejected asset: print.',
    ]);
    expect(() => compileTimeline(content)).toThrow(
      /composition\.prints\[0\]\.assetId: Unknown asset: missing/,
    );
  });

  it('requires image descriptions, placeholder labels, and a photo target on every page where it appears', () => {
    const content = album(
      [
        {
          ...page,
          beats: [
            {
              ...beat,
              composition: {
                layout: 'single',
                prints: [{ assetId: 'print', role: 'hero', inspect: true }],
              },
            },
          ],
        },
        {
          id: 'later-page',
          beats: [
            {
              ...beat,
              id: 'later.hold',
              composition: {
                layout: 'single',
                prints: [{ assetId: 'print', role: 'supporting' }],
              },
            },
          ],
        },
      ],
      [
        {
          ...photo,
          approval: 'placeholder',
          description: ' ',
          placeholderLabel: '',
        },
      ],
    );

    expect(validateContent(content)).toEqual([
      {
        path: 'assets[0].description',
        message: 'Image description is required.',
      },
      {
        path: 'assets[0].placeholderLabel',
        message: 'An unavailable image needs a visible placeholder label.',
      },
      {
        path: 'chapters[0].pages[1].beats',
        message: 'Photo has no inspection position on this page: print.',
      },
    ]);
    expect(
      validateContent(
        albumWithBeat({ composition: { layout: 'single', prints: [] } }),
      ),
    ).toEqual([
      expect.objectContaining({
        path: 'chapters[0].pages[0].beats[0].composition.prints',
      }),
    ]);
  });

  it('rejects wrong-kind cue references, duplicate cues, beat-end offsets and overflowing fades', () => {
    const content = albumWithBeat(
      {
        audioCues: [
          {
            id: 'cue',
            assetId: 'print',
            offsetMs: 1000,
            action: 'start',
            trackOffsetMs: -1,
          },
          {
            id: 'cue',
            assetId: 'score',
            offsetMs: 900,
            action: 'fade-out',
            durationMs: 101,
          },
          { id: 'early', assetId: 'score', offsetMs: -1, action: 'start' },
        ],
      },
      [photo, score],
    );

    expect(
      validateContent(content).map(({ path }) =>
        path.split('.').slice(-2).join('.'),
      ),
    ).toEqual([
      'audioCues[0].assetId',
      'audioCues[0].offsetMs',
      'audioCues[0].trackOffsetMs',
      'audioCues[1].id',
      'audioCues[1].durationMs',
      'audioCues[2].offsetMs',
    ]);
  });
});

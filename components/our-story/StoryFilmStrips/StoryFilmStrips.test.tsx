import { expect, it } from 'vitest';
import {
  filmPosition,
  proposalRows,
} from '@/components/our-story/proposalFilm';
import {
  proposalPhotoId,
  proposalRecapIds,
} from '@/components/our-story/proposalChapter';
import { chapterPageReview } from '@/prototypes/our-story/chapterPageReview';
import { completeReviewAlbum } from '@/prototypes/our-story/proposalReviewAlbum';

it('uses each remaining photograph once, including the two reserves', () => {
  const prior = chapterPageReview(completeReviewAlbum)
    .chapters.slice(0, 5)
    .flatMap((chapter) =>
      chapter.pages.flatMap((page) =>
        page.beats.flatMap(
          (beat) =>
            beat.composition.prints?.map((print) => print.assetId) ?? [],
        ),
      ),
    );
  const excluded = new Set<string>([
    'a01-note',
    proposalPhotoId,
    ...proposalRecapIds,
  ]);
  const photos = proposalRows.flatMap((row) => row.photos);
  expect(photos).toHaveLength(53);
  expect(new Set(photos)).toEqual(
    new Set([
      ...prior.filter((id) => !excluded.has(id)),
      'a03-june-birthday',
      'a04-sea-reflection',
    ]),
  );
});

it('stages three finite passes and stops before the proposal', () => {
  expect(proposalRows.map((row) => row.direction)).toEqual([
    'right',
    'left',
    'right',
  ]);
  expect(proposalRows.map((row) => row.entranceMs)).toEqual([2400, 3700, 4700]);
  for (const row of proposalRows) {
    const at = (ms: number) => filmPosition(ms, row);
    const speed = (ms: number) => at(ms + 100).frames - at(ms).frames;
    expect(at(row.entranceMs).frames).toBe(0);
    expect(speed(6000)).toBeGreaterThan(0);
    expect(speed(21000)).toBeGreaterThan(speed(6000));
    expect(speed(23500)).toBeLessThan(speed(21000));
    expect(at(22900).frames).toBeGreaterThan(row.photos.length);
    expect(at(22900).opacity).toBeGreaterThan(0);
    expect(at(24210).opacity).toBe(0);
    expect(at(25260)).toEqual(at(24210));
  }
});

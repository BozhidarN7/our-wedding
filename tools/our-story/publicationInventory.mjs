import { proposalRows } from '../../components/our-story/proposalFilmRows.mjs';
import { reviewImages } from './reviewImages.mjs';

const filmIds = proposalRows.flatMap(({ photos }) => photos);
const displayIds = new Set(reviewImages.map(([id]) => id));
if (
  displayIds.size !== reviewImages.length ||
  new Set(filmIds).size !== filmIds.length
) {
  throw new Error(
    'Duplicate asset in the reviewed display or finale inventory',
  );
}
for (const id of filmIds) {
  if (!displayIds.has(id))
    throw new Error(`Missing display inventory for finale asset ${id}`);
}

export const filmSize = 420;
export const filmQuality = 78;
export const displayQuality = 88;

export const publicationInventory = [...reviewImages]
  .sort(([a], [b]) => a.localeCompare(b, 'en'))
  .map(([assetId, width, height]) => ({
    assetId,
    width,
    height,
    film: filmIds.includes(assetId),
  }));

export function filmDimensions(width, height) {
  const scale = Math.min(1, filmSize / Math.max(width, height));
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

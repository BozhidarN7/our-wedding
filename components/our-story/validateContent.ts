import type { StoryAlbum, StoryAsset } from './content';

type ContentIssue = { readonly path: string; readonly message: string };

// Checks domain invariants of typed content, not the shape of untrusted JSON.
export function validateContent(album: StoryAlbum): readonly ContentIssue[] {
  const issues: ContentIssue[] = [];
  const assets = new Map<string, StoryAsset>();
  const chapterIds = new Set<string>();
  const pageIds = new Set<string>();
  const intervalIds = new Set<string>();
  const cueIds = new Set<string>();
  let totalMs = 0;

  function issue(path: string, message: string) {
    issues.push({ path, message });
  }

  function checkId(id: string, path: string, ids?: Set<string>) {
    if (!id || /\s/.test(id))
      issue(path, 'ID must not be empty or contain whitespace.');
    if (ids?.has(id)) issue(path, `Duplicate ID: ${id}.`);
    ids?.add(id);
  }

  function checkTime(
    value: number,
    path: string,
    min: number,
    max = Number.MAX_SAFE_INTEGER,
  ) {
    if (Number.isSafeInteger(value) && value >= min && value <= max)
      return true;
    issue(
      path,
      `Expected a safe integer in milliseconds from ${min} to ${max}.`,
    );
    return false;
  }

  function addDuration(value: number, path: string) {
    if (!checkTime(value, path, 1)) return;
    if (!Number.isSafeInteger(totalMs + value)) {
      issue(path, 'Total album duration exceeds the safe integer range.');
      return;
    }
    totalMs += value;
  }

  function checkAsset(id: string, kind: StoryAsset['kind'], path: string) {
    const asset = assets.get(id);
    if (!asset) issue(path, `Unknown asset: ${id}.`);
    else if (asset.kind !== kind)
      issue(path, `Expected a ${kind} asset: ${id}.`);
    else if (asset.approval === 'rejected')
      issue(path, `Rejected asset: ${id}.`);
  }

  checkId(album.id, 'id');
  const assetIds = new Set<string>();
  album.assets.forEach((asset, index) => {
    const path = `assets[${index}]`;
    checkId(asset.id, `${path}.id`, assetIds);
    if (!assets.has(asset.id)) assets.set(asset.id, asset);
    if (asset.kind === 'audio') return;
    if (!asset.description.trim())
      issue(`${path}.description`, 'Image description is required.');
    if (
      (asset.approval === 'pending' || asset.approval === 'placeholder') &&
      !asset.placeholderLabel.trim()
    ) {
      issue(
        `${path}.placeholderLabel`,
        'An unavailable image needs a visible placeholder label.',
      );
    }
  });

  if (album.opening) {
    checkId(album.opening.id, 'opening.id', intervalIds);
    addDuration(album.opening.durationMs, 'opening.durationMs');
  }

  if (!album.chapters.length)
    issue('chapters', 'Album must contain a chapter.');
  const lastPage = album.chapters.flatMap((chapter) => chapter.pages).at(-1);
  album.chapters.forEach((chapter, chapterIndex) => {
    const chapterPath = `chapters[${chapterIndex}]`;
    checkId(chapter.id, `${chapterPath}.id`, chapterIds);
    if (!chapter.pages.length)
      issue(`${chapterPath}.pages`, 'Chapter must contain a page.');
    chapter.pages.forEach((page, pageIndex) => {
      const pagePath = `${chapterPath}.pages[${pageIndex}]`;
      checkId(page.id, `${pagePath}.id`, pageIds);
      if (!page.beats.length)
        issue(`${pagePath}.beats`, 'Page must contain a beat.');
      const photos = new Set<string>();
      const inspectablePhotos = new Set<string>();

      page.beats.forEach((beat, beatIndex) => {
        const path = `${pagePath}.beats[${beatIndex}]`;
        checkId(beat.id, `${path}.id`, intervalIds);
        addDuration(beat.durationMs, `${path}.durationMs`);
        if (beat.revealMs !== undefined) {
          checkTime(beat.revealMs, `${path}.revealMs`, 0, beat.durationMs);
        }

        if (
          beat.composition.layout !== 'text' &&
          !beat.composition.prints.length
        ) {
          issue(
            `${path}.composition.prints`,
            'Image composition must contain a print.',
          );
        }
        const printIds = new Set<string>();
        beat.composition.prints?.forEach((print, index) => {
          const printPath = `${path}.composition.prints[${index}].assetId`;
          checkId(print.assetId, printPath, printIds);
          const kind = print.role === 'artifact' ? 'artifact' : 'photo';
          checkAsset(print.assetId, kind, printPath);
          if (kind === 'photo') {
            photos.add(print.assetId);
            if (print.inspect) inspectablePhotos.add(print.assetId);
          }
        });

        beat.audioCues?.forEach((cue, index) => {
          const cuePath = `${path}.audioCues[${index}]`;
          checkId(cue.id, `${cuePath}.id`, cueIds);
          checkAsset(cue.assetId, 'audio', `${cuePath}.assetId`);
          const validOffset = checkTime(
            cue.offsetMs,
            `${cuePath}.offsetMs`,
            0,
            beat.durationMs - 1,
          );
          if (cue.action === 'start' && cue.trackOffsetMs !== undefined) {
            checkTime(cue.trackOffsetMs, `${cuePath}.trackOffsetMs`, 0);
          }
          if (cue.action === 'fade-out') {
            checkTime(
              cue.durationMs,
              `${cuePath}.durationMs`,
              1,
              validOffset ? beat.durationMs - cue.offsetMs : beat.durationMs,
            );
          }
        });
      });

      for (const id of photos) {
        if (!inspectablePhotos.has(id))
          issue(
            `${pagePath}.beats`,
            `Photo has no inspection position on this page: ${id}.`,
          );
      }

      if (page.turn) {
        checkId(page.turn.id, `${pagePath}.turn.id`, intervalIds);
        addDuration(page.turn.durationMs, `${pagePath}.turn.durationMs`);
        if (page === lastPage)
          issue(`${pagePath}.turn`, 'The final page has no turn destination.');
      }
    });
  });

  return issues;
}

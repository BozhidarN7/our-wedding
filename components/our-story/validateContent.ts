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
        if (beat.captionWindow) {
          const {
            fromMs,
            toMs,
            fadeInMs = 0,
            fadeOutMs = 0,
          } = beat.captionWindow;
          const windowPath = `${path}.captionWindow`;
          checkTime(fromMs, `${windowPath}.fromMs`, 0, beat.durationMs - 1);
          checkTime(toMs, `${windowPath}.toMs`, fromMs + 1, beat.durationMs);
          checkTime(fadeInMs, `${windowPath}.fadeInMs`, 0, toMs - fromMs);
          checkTime(
            fadeOutMs,
            `${windowPath}.fadeOutMs`,
            0,
            toMs - fromMs - fadeInMs,
          );
          if (
            !(beat.caption === undefined ? page.caption : beat.caption)?.trim()
          )
            issue(windowPath, 'A visibility window needs a caption.');
        }

        const { layout, prints } = beat.composition;
        if (prints && !prints.length) {
          issue(
            `${path}.composition.prints`,
            'Image composition must contain a print.',
          );
        }
        const previous = page.beats[beatIndex - 1]?.composition;
        const singleShot = [
          'single',
          'montage',
          'sequence',
          'time-passage',
          'before-after',
        ].includes(layout);
        if (singleShot && (prints?.length ?? 0) > 1) {
          issue(
            `${path}.composition.prints`,
            'A single-shot layout requires one print per beat.',
          );
        }
        if (
          layout === 'date-card' &&
          !(beat.date === undefined ? page.date : beat.date)?.trim()
        ) {
          issue(`${path}.date`, 'A date card needs a display date.');
        }
        if (
          layout === 'hero-with-support' &&
          (prints?.filter((print) => print.role === 'hero').length !== 1 ||
            prints.length > 3)
        ) {
          issue(
            `${path}.composition.prints`,
            'Use one hero and up to two supporting prints.',
          );
        }
        if (
          (layout === 'pair' && (prints?.length ?? 0) > 2) ||
          (layout === 'scrapbook' && (prints?.length ?? 0) > 4)
        ) {
          issue(
            `${path}.composition.prints`,
            'Too many prints for this layout.',
          );
        }
        if (beat.transition === 'dissolve' || beat.transition === 'match-cut') {
          const outgoing = previous?.prints?.[0];
          const incoming = prints?.[0];
          if (
            !singleShot ||
            previous?.layout !== layout ||
            previous.prints?.length !== 1 ||
            outgoing?.assetId === incoming?.assetId
          ) {
            issue(
              `${path}.transition`,
              'Use this transition between different shots in the same single-shot layout.',
            );
          } else if (beat.transition === 'match-cut') {
            const from = assets.get(outgoing?.assetId ?? '');
            const to = assets.get(incoming?.assetId ?? '');
            if (
              from?.kind !== 'photo' ||
              to?.kind !== 'photo' ||
              from.approval !== 'approved' ||
              to.approval !== 'approved' ||
              !from.matchGroup?.trim() ||
              from.matchGroup !== to.matchGroup ||
              outgoing?.motion ||
              incoming?.motion
            ) {
              issue(
                `${path}.transition`,
                'A match cut needs still, approved photos with an explicitly reviewed matching frame.',
              );
            }
          } else if (!beat.revealMs) {
            issue(
              `${path}.revealMs`,
              'A dissolve needs a nonzero reveal duration.',
            );
          }
        }
        const printIds = new Set<string>();
        if ((prints?.filter((print) => print.reframe).length ?? 0) > 1) {
          issue(
            `${path}.composition.prints`,
            'Only one print may reframe per beat.',
          );
        }
        beat.composition.prints?.forEach((print, index) => {
          const printPath = `${path}.composition.prints[${index}]`;
          checkId(print.assetId, `${printPath}.assetId`, printIds);
          const kind = print.role === 'artifact' ? 'artifact' : 'photo';
          checkAsset(print.assetId, kind, `${printPath}.assetId`);
          if (print.frame) {
            const [x, y, width, height] = print.frame;
            if (
              !print.frame.every(
                (value) => Number.isFinite(value) && value >= 0 && value <= 100,
              ) ||
              !width ||
              !height ||
              x < width / 2 ||
              x + width / 2 > 100 ||
              y < height / 2 ||
              y + height / 2 > 100
            )
              issue(
                `${printPath}.frame`,
                'The frame must fit within the leaf.',
              );
          }
          if (print.reframe) {
            const { fromMs, toMs, focus, scale } = print.reframe;
            const reframePath = `${printPath}.reframe`;
            checkTime(fromMs, `${reframePath}.fromMs`, 0, beat.durationMs - 1);
            checkTime(toMs, `${reframePath}.toMs`, fromMs + 1, beat.durationMs);
            if (
              !print.frame ||
              print.motion ||
              !Number.isFinite(scale) ||
              scale <= 1 ||
              scale > 1.1 ||
              !focus.every(
                (value) => Number.isFinite(value) && value >= 0 && value <= 100,
              )
            )
              issue(
                reframePath,
                'A reframe needs a fixed aperture, a focal point inside the image and a scale between 1 and 1.1.',
              );
          }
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

  if (album.endpaperTurn) {
    checkId(album.endpaperTurn.id, 'endpaperTurn.id', intervalIds);
    addDuration(album.endpaperTurn.durationMs, 'endpaperTurn.durationMs');
  }

  return issues;
}

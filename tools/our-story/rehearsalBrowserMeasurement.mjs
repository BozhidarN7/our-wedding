// Collect aggregate measurements only. No URLs, images, cookies or traces leave
// the browser. Readiness is sampled from existing DOM images, without fetching
// alternate derivatives or advancing the playback controller.
export function observe() {
  const stats = {
    started: null,
    completed: null,
    firstDecoded: null,
    openingNoteDecoded: null,
    finaleStarted: null,
    finaleFirstDecoded: null,
    longestMissingMs: 0,
    longestPrimaryMissingMs: 0,
    missingSamples: 0,
    primaryMissingSamples: 0,
    failedSamples: 0,
    stripImages: 0,
    allStripsReadyMs: null,
    proposalStarted: null,
    stripRows: [],
    intervalCount: 0,
  };
  const intervals = new Set();
  let missingSince = null;
  let primaryMissingSince = null;
  let firstImage = null;
  let firstFinaleImage = null;
  window.storyMeasurement = { stats, stop: () => clearInterval(timer) };
  performance.setResourceTimingBufferSize(4000);
  const timer = setInterval(() => {
    const root = document.querySelector('[data-story-opening]');
    const status = root?.getAttribute('data-story-status');
    const now = performance.now();
    if (status === 'playing' || status === 'turning') {
      stats.started ??= now;
    }
    if (stats.started === null || stats.completed !== null) return;
    if (status === 'preparing') {
      missingSince = null;
      primaryMissingSince = null;
      return;
    }
    if (status === 'completed') stats.completed = now;
    const interval = root?.getAttribute('data-story-interval');
    const inFinale = Boolean(interval?.startsWith('c06'));
    if (inFinale) stats.finaleStarted ??= now;
    if (interval) intervals.add(interval);
    stats.intervalCount = intervals.size;
    const images = [
      ...root.querySelectorAll('img[src*="/our-story/media/"]'),
    ].filter((img) => !img.src.includes('/film/'));
    const visible = images.filter((img) => {
      if (img.hidden) return true;
      // The folded opening note uses its image as a CSS texture. Its hidden
      // probe verifies the same decoded data used by the visible paper figure.
      const picture = img.closest('figure[data-asset="a01-note"]') ?? img;
      const rect = picture.getBoundingClientRect();
      if (
        !rect.width ||
        !rect.height ||
        rect.right <= 0 ||
        rect.bottom <= 0 ||
        rect.left >= innerWidth ||
        rect.top >= innerHeight
      )
        return false;
      for (
        let element = picture;
        element && element !== root;
        element = element.parentElement
      ) {
        const style = getComputedStyle(element);
        if (style.visibility === 'hidden' || Number(style.opacity) < 0.05)
          return false;
      }
      return true;
    });
    const failed = visible.some(
      (img) => img.hidden || (img.complete && !img.naturalWidth),
    );
    const unavailable = visible.filter(
      (img) => !img.complete || !img.naturalWidth || img.hidden,
    );
    const missing = unavailable.length > 0;
    const primaryMissing = unavailable.some(
      (img) => !img.closest('[data-memory-layer]'),
    );
    if (failed) stats.failedSamples++;
    if (missing) {
      stats.missingSamples++;
      missingSince ??= now;
      stats.longestMissingMs = Math.max(
        stats.longestMissingMs,
        now - missingSince + 100,
      );
    } else missingSince = null;
    if (primaryMissing) {
      stats.primaryMissingSamples++;
      primaryMissingSince ??= now;
      stats.longestPrimaryMissingMs = Math.max(
        stats.longestPrimaryMissingMs,
        now - primaryMissingSince + 100,
      );
    } else primaryMissingSince = null;
    if (!firstImage) {
      firstImage = visible.find((img) => img.complete && img.naturalWidth);
      firstImage?.decode().then(
        () => {
          stats.firstDecoded = performance.now();
          if (firstImage.closest('figure[data-asset="a01-note"]')) {
            stats.openingNoteDecoded = stats.firstDecoded;
          }
        },
        () => {},
      );
    }
    if (inFinale && !firstFinaleImage) {
      firstFinaleImage = visible.find(
        (img) => img.complete && img.naturalWidth,
      );
      firstFinaleImage?.decode().then(
        () => {
          stats.finaleFirstDecoded = performance.now();
        },
        () => {},
      );
    }
    const proposal = root.querySelector('[data-story-proposal-stage]');
    if (proposal) stats.proposalStarted ??= now;
    const strips = [
      ...root.querySelectorAll('[data-direction] img[src*="/film/"]'),
    ];
    stats.stripImages = Math.max(stats.stripImages, strips.length);
    if (
      strips.length === 53 &&
      strips.every((img) => img.complete && img.naturalWidth)
    ) {
      stats.allStripsReadyMs ??= now;
    }
    const rows = [...root.querySelectorAll('[data-direction]')];
    rows.forEach((row, index) => {
      const frames = [...row.querySelectorAll('img[src*="/film/"]')];
      if (!frames.length) return;
      const sample = (stats.stripRows[index] ??= {
        frames: frames.length,
        readyMs: null,
        revealedMs: null,
      });
      if (frames.every((img) => img.complete && img.naturalWidth))
        sample.readyMs ??= now;
      if (Number(getComputedStyle(row).opacity) > 0) sample.revealedMs ??= now;
    });
  }, 100);
}

import {
  storyPosition,
  storyRanges,
  wideStoryQuery,
} from '@/components/invitation/CoupleMotion/storyTimeline';

export type MusicChapter = 'welcome' | 'dance' | 'finale';

export function watchMusicChapter(onChapter: (chapter: MusicChapter) => void): {
  read: () => MusicChapter;
  stop: () => void;
} {
  const layout = window.matchMedia(wideStoryQuery);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const letterSelector = '[data-invitation-letter]';
  const openingSelector = '[data-couple-opening]';
  let ranges: ReturnType<typeof storyRanges>;
  let dirty = false;
  let stopped = false;
  let frame: number | undefined;

  function chapterAt(scroll: number): MusicChapter {
    const { beat } = storyPosition(ranges, scroll);
    return beat === 'welcome' || beat === 'finale' ? beat : 'dance';
  }

  function read(): MusicChapter {
    const scroll = window.scrollY;
    const viewport = Math.max(1, window.innerHeight);
    const root = document.scrollingElement ?? document.documentElement;
    const wide = layout.matches;
    const letter = document.querySelector(letterSelector);
    const opening = !wide && document.querySelector(openingSelector);
    let openingBottom = 0;
    if (opening) {
      const rect = opening.getBoundingClientRect();
      const { visibility } = window.getComputedStyle(opening);
      if (
        rect.height > 0 &&
        visibility !== 'hidden' &&
        visibility !== 'collapse'
      ) {
        openingBottom = rect.bottom + scroll;
      }
    }
    ranges = storyRanges(wide ? 'wide' : 'compact', {
      viewport,
      maxScroll: root.scrollHeight - viewport,
      openingBottom,
      invitation: letter ? letter.getBoundingClientRect().top + scroll : 0,
    });
    dirty = false;
    return chapterAt(scroll);
  }

  let observed = read();

  function schedule() {
    if (stopped || frame !== undefined) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      if (stopped) return;
      const chapter = dirty ? read() : chapterAt(window.scrollY);
      if (chapter === observed) return;
      observed = chapter;
      onChapter(chapter);
    });
  }

  function refresh() {
    dirty = true;
    schedule();
  }

  const resize =
    typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(refresh);
  if (resize) {
    resize.observe(document.body);
    for (const cue of document.querySelectorAll(
      `${letterSelector}, ${openingSelector}`,
    )) {
      resize.observe(cue);
    }
  }

  // A fallback can move the cues without resizing the viewport or either cue.
  const content = new MutationObserver(refresh);
  content.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'data-couple-unavailable'],
  });

  const windowEvents = ['resize', 'hashchange', 'popstate', 'pageshow'];
  const contentEvents = ['toggle', 'load'];
  window.addEventListener('scroll', schedule, { passive: true });
  for (const event of windowEvents) window.addEventListener(event, refresh);
  for (const event of contentEvents) {
    document.addEventListener(event, refresh, true);
  }
  layout.addEventListener('change', refresh);
  motion.addEventListener('change', refresh);
  const fonts = document.fonts;
  void fonts?.ready.then(refresh);
  fonts?.addEventListener('loadingdone', refresh);

  return {
    read,
    stop() {
      if (stopped) return;
      stopped = true;
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      resize?.disconnect();
      content.disconnect();
      window.removeEventListener('scroll', schedule);
      for (const event of windowEvents)
        window.removeEventListener(event, refresh);
      for (const event of contentEvents) {
        document.removeEventListener(event, refresh, true);
      }
      layout.removeEventListener('change', refresh);
      motion.removeEventListener('change', refresh);
      fonts?.removeEventListener('loadingdone', refresh);
    },
  };
}

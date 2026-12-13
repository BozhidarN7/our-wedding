import { type PlaybackClock, browserClock, isHidden } from './playbackClock';
import {
  type StoryTimeline,
  getAdjacentPages,
  getPhotoPositions,
  getTotalDuration,
  resolvePosition,
} from './timeline';

export type { PlaybackClock } from './playbackClock';

type PlaybackFrame = NonNullable<ReturnType<typeof resolvePosition>>;
type PhotoPosition = StoryTimeline['photoPositions'][number];
type PlaybackStatus =
  | 'idle'
  | 'preparing'
  | 'playing'
  | 'paused'
  | 'inspecting'
  | 'turning'
  | 'completed'
  | 'exited';

type PlaybackSnapshot = {
  readonly status: PlaybackStatus;
  readonly interval: PlaybackFrame['interval'] | null;
  readonly inspection: PhotoPosition | null;
  readonly showSettledBeat: boolean;
};

type Run = {
  readonly fromMs: number;
  readonly startedAtMs: number;
  cancelFrame?: () => void;
};

export type PlaybackOptions = {
  clock?: PlaybackClock;
  // Optional readiness gate for the opening. Rejection returns to idle for retry.
  prepare?: (signal: AbortSignal) => Promise<void>;
  preserveInspectionPosition?: (chapterId: string) => boolean;
};

export type StoryPlayback = ReturnType<typeof createStoryPlayback>;

export function createStoryPlayback(
  timeline: StoryTimeline,
  {
    clock = browserClock,
    prepare,
    preserveInspectionPosition,
  }: PlaybackOptions = {},
) {
  const durationMs = getTotalDuration(timeline);
  if (!durationMs)
    throw new Error('Our Story playback needs a compiled timeline');

  const stateListeners = new Set<() => void>();
  const frameListeners = new Set<(discontinuity: boolean) => void>();
  let snapshot: PlaybackSnapshot = {
    status: 'idle',
    interval: null,
    inspection: null,
    showSettledBeat: false,
  };
  let frame: PlaybackFrame | null = null;
  let run: Run | undefined;
  let inspectionReturn: PlaybackFrame | null = null;
  let preparation: AbortController | undefined;
  let playWhenPrepared = true;

  function publish(
    status: PlaybackStatus,
    nextFrame: PlaybackFrame | null,
    inspection: PhotoPosition | null = null,
    showSettledBeat = inspection !== null,
    discontinuity = false,
  ) {
    const interval = nextFrame?.interval ?? null;
    const stateChanged =
      status !== snapshot.status ||
      interval !== snapshot.interval ||
      inspection !== snapshot.inspection ||
      showSettledBeat !== snapshot.showSettledBeat;
    const frameChanged = nextFrame?.positionMs !== frame?.positionMs;
    if (frameChanged) frame = nextFrame;
    if (stateChanged) {
      snapshot = { status, interval, inspection, showSettledBeat };
      stateListeners.forEach((listener) => listener());
    }
    if (stateChanged || frameChanged || discontinuity) {
      frameListeners.forEach((listener) => listener(discontinuity));
    }
  }

  function resolveFrame(positionMs: number) {
    const resolved = resolvePosition(timeline, positionMs);
    if (!resolved)
      throw new Error('Our Story position has no authored interval');
    return resolved;
  }

  function stopRun() {
    const retired = run;
    run = undefined;
    retired?.cancelFrame?.();
  }

  function runningStatus({ interval }: PlaybackFrame) {
    return interval.kind === 'beat' ? 'playing' : 'turning';
  }

  function requestFrame(active: Run) {
    active.cancelFrame = clock.requestFrame(() => {
      if (run !== active) return;
      active.cancelFrame = undefined;
      const next = resolveFrame(
        active.fromMs + (clock.now() - active.startedAtMs),
      );
      if (next.positionMs === durationMs) {
        stopRun();
        publish('completed', next);
      } else {
        publish(runningStatus(next), next);
        if (run === active) requestFrame(active);
      }
    });
  }

  function moveTo(
    positionMs: number,
    shouldPlay: boolean,
    showSettledBeat = false,
  ) {
    const next = resolveFrame(positionMs);
    inspectionReturn = null;
    stopRun();
    if (next.positionMs === durationMs) {
      publish('completed', next, null, false, true);
    } else if (shouldPlay && !isHidden()) {
      run = { fromMs: next.positionMs, startedAtMs: clock.now() };
      requestFrame(run);
      publish(runningStatus(next), next, null, false, true);
    } else {
      publish('paused', next, null, showSettledBeat, true);
    }
  }

  function pause() {
    if (preparation) playWhenPrepared = false;
    if (!run || !frame) return;
    // Sample on frames only: a command between paints freezes the published pose.
    stopRun();
    publish('paused', frame);
  }

  function visibilityChanged() {
    if (isHidden()) pause();
  }

  function detachInterruptionListeners() {
    if (typeof window === 'undefined') return;
    document.removeEventListener('visibilitychange', visibilityChanged);
    window.removeEventListener('pagehide', pause);
  }

  async function prepareOpening(
    attempt: AbortController,
    prepare: NonNullable<PlaybackOptions['prepare']>,
  ) {
    try {
      await prepare(attempt.signal);
    } catch {
      if (preparation === attempt) {
        preparation = undefined;
        detachInterruptionListeners();
        publish('idle', null);
      }
      return;
    }
    if (preparation !== attempt) return;
    preparation = undefined;
    moveTo(0, playWhenPrepared);
  }

  function start() {
    if (snapshot.status !== 'idle') return;
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', visibilityChanged);
      window.addEventListener('pagehide', pause);
    }
    if (!prepare) {
      moveTo(0, true);
      return;
    }

    const attempt = new AbortController();
    preparation = attempt;
    playWhenPrepared = !isHidden();
    publish('preparing', null);
    if (preparation === attempt) void prepareOpening(attempt, prepare);
  }

  function play() {
    if (isHidden()) return;
    if (preparation) playWhenPrepared = true;
    if (
      frame &&
      (snapshot.status === 'paused' || snapshot.status === 'inspecting')
    ) {
      moveTo((inspectionReturn ?? frame).positionMs, true);
    }
  }

  function navigate(direction: 'previous' | 'next') {
    if (!frame) return;
    const { interval } = frame;
    const atEndpaper =
      interval.kind === 'page-turn' && interval.toPageId === null;
    if (
      atEndpaper &&
      snapshot.status === 'completed' &&
      direction === 'previous'
    ) {
      const lastBeat = timeline.intervals.findLast(
        (item) => item.kind === 'beat' && item.pageId === interval.pageId,
      );
      return lastBeat && moveTo(lastBeat.startMs, false, true);
    }
    // An in-flight turn still belongs to its outgoing page. The cover has no page.
    const target =
      interval.kind === 'opening'
        ? direction === 'next' && timeline.pages[0]
        : getAdjacentPages(timeline, interval.pageId)?.[direction];
    if (target) moveTo(target.startMs, !!run, true);
  }

  function getPhotoInspection() {
    if (!frame || frame.interval.kind === 'opening') return;
    const { status } = snapshot;
    const canInspect =
      status === 'paused' ||
      status === 'inspecting' ||
      (status === 'completed' && frame.interval.kind === 'beat');
    if (!canInspect) return;

    const photos = getPhotoPositions(timeline, frame.interval.pageId);
    const positionMs = frame.positionMs;
    const latest = photos.findLast((photo) => photo.positionMs <= positionMs);
    const index = snapshot.inspection
      ? photos.indexOf(snapshot.inspection)
      : photos.findIndex((photo) => photo.positionMs === latest?.positionMs);
    return photos.length ? { photos, index: Math.max(0, index) } : undefined;
  }

  function selectPhoto(photo: PhotoPosition | undefined) {
    if (!photo) return;
    if (
      snapshot.status !== 'inspecting' &&
      preserveInspectionPosition?.(photo.chapterId)
    )
      inspectionReturn = frame;
    publish('inspecting', resolveFrame(photo.positionMs), photo, true, true);
  }

  function inspectPhoto(beatId: string, assetId: string) {
    selectPhoto(
      getPhotoInspection()?.photos.find(
        (photo) => photo.beatId === beatId && photo.assetId === assetId,
      ),
    );
  }

  function stepPhoto(step: -1 | 1) {
    if (snapshot.status !== 'inspecting') return;
    const navigation = getPhotoInspection();
    if (navigation) selectPhoto(navigation.photos[navigation.index + step]);
  }

  function exit() {
    if (snapshot.status === 'exited') return;
    stopRun();
    detachInterruptionListeners();
    const attempt = preparation;
    preparation = undefined;
    try {
      publish('exited', null);
    } finally {
      stateListeners.clear();
      frameListeners.clear();
      attempt?.abort();
    }
  }

  function subscribeTo<T>(listeners: Set<T>, listener: T) {
    if (snapshot.status !== 'exited') listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    // Stable between beat/status/selection changes; suitable for React subscriptions.
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => subscribeTo(stateListeners, listener),
    // Discontinuities mark explicit moves, including seeks within the same beat.
    getFrame: () => frame,
    subscribeFrame: (listener: (discontinuity: boolean) => void) =>
      subscribeTo(frameListeners, listener),
    start,
    play,
    pause,
    seek(positionMs: number, settleWhenPaused = false) {
      if (frame) moveTo(positionMs, !!run, settleWhenPaused);
    },
    previousPage: () => navigate('previous'),
    nextPage: () => navigate('next'),
    getPhotoInspection,
    inspectPhoto,
    openInspection() {
      const navigation = getPhotoInspection();
      if (navigation && snapshot.status !== 'inspecting')
        selectPhoto(navigation.photos[navigation.index]);
    },
    previousPhoto: () => stepPhoto(-1),
    nextPhoto: () => stepPhoto(1),
    closeInspection() {
      if (inspectionReturn) moveTo(inspectionReturn.positionMs, false);
      else if (snapshot.status === 'inspecting')
        publish('paused', frame, snapshot.inspection);
    },
    replay() {
      if (frame) moveTo(0, true);
    },
    exit,
  };
}

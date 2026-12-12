import { expect, it, onTestFinished, vi } from 'vitest';
import { type PlaybackClock, createStoryPlayback } from './playbackController';
import { chapterOneFixture } from './storyFixtures';
import { createStoryMusic } from './storyMusic';
import { compileTimeline } from './timeline';
import { claimAudio } from '@/components/shared/audioOwnership';

function mockMedia(firstPlay?: Promise<void>, metadataPending = false) {
  const audio = document.createElement('audio');
  let currentTime = 0;
  let duration = metadataPending ? Number.NaN : 60;
  let readyState = metadataPending ? 0 : 4;
  let paused = true;
  let ended = false;
  let playGeneration = 0;
  const mutedAtPlay: boolean[] = [];
  const requestPlay = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  if (firstPlay) requestPlay.mockReturnValueOnce(firstPlay);

  vi.spyOn(audio, 'load').mockImplementation(() => undefined);
  vi.spyOn(audio, 'paused', 'get').mockImplementation(() => paused);
  vi.spyOn(audio, 'ended', 'get').mockImplementation(() => ended);
  vi.spyOn(audio, 'readyState', 'get').mockImplementation(() => readyState);
  vi.spyOn(audio, 'duration', 'get').mockImplementation(() => duration);
  vi.spyOn(audio, 'seekable', 'get').mockImplementation(() => ({
    length: readyState > 0 ? 1 : 0,
    start: () => 0,
    end: () => duration,
  }));
  vi.spyOn(audio, 'currentTime', 'get').mockImplementation(() => currentTime);
  const seek = vi
    .spyOn(audio, 'currentTime', 'set')
    .mockImplementation((time) => (currentTime = time));

  vi.spyOn(audio, 'play').mockImplementation(() => {
    mutedAtPlay.push(audio.muted);
    const generation = ++playGeneration;
    paused = false;
    ended = false;
    return requestPlay().then(
      () => {
        if (generation === playGeneration) {
          audio.dispatchEvent(new Event('playing'));
        }
      },
      (reason: unknown) => {
        if (generation === playGeneration) paused = true;
        throw reason;
      },
    );
  });
  vi.spyOn(audio, 'pause').mockImplementation(() => {
    playGeneration++;
    if (paused) return;
    paused = true;
    queueMicrotask(() => audio.dispatchEvent(new Event('pause')));
  });

  return {
    audio,
    seek,
    mutedAtPlay,
    get audible() {
      return !audio.paused && !audio.muted && audio.volume > 0;
    },
    elapseTo(time: number) {
      currentTime = time;
    },
    loadMetadata(durationSeconds = 60) {
      readyState = 4;
      duration = durationSeconds;
      audio.dispatchEvent(new Event('loadedmetadata'));
    },
    dispatch(event: 'waiting' | 'playing' | 'pause' | 'error' | 'ended') {
      if (event === 'waiting') readyState = 2;
      if (event === 'playing') readyState = 4;
      if (event === 'pause' || event === 'error' || event === 'ended') {
        paused = true;
      }
      if (event === 'ended') {
        ended = true;
        currentTime = duration;
      }
      audio.dispatchEvent(new Event(event));
    },
  };
}

function setup(firstPlay?: Promise<void>, metadataPending = false) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  let now = 0;
  const pending = new Set<() => void>();
  const clock: PlaybackClock = {
    now: () => now,
    requestFrame(callback) {
      pending.add(callback);
      return () => pending.delete(callback);
    },
  };
  const timeline = compileTimeline(chapterOneFixture);
  const playback = createStoryPlayback(timeline, { clock });
  const elements: ReturnType<typeof mockMedia>[] = [];
  const release = vi.fn();
  const resolveSource = vi.fn<
    (assetId: string) => { src: string; release?: () => void } | undefined
  >(() => ({ src: '/synthetic-score.mp3', release }));
  const createAudio = vi.fn(() => {
    const media =
      elements.length === 0
        ? mockMedia(firstPlay, metadataPending)
        : mockMedia();
    elements.push(media);
    return media.audio;
  });
  const music = createStoryMusic(playback, timeline, {
    resolveSource,
    createAudio,
  });
  onTestFinished(() => {
    playback.exit();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  return {
    playback,
    music,
    createAudio,
    resolveSource,
    release,
    media() {
      const media = elements.at(-1);
      if (!media) throw new Error('Expected a synthetic audio element');
      return media;
    },
    advance(elapsedMs: number) {
      now += elapsedMs;
      for (const callback of [...pending]) {
        pending.delete(callback);
        callback();
      }
    },
  };
}

function settleMedia() {
  return vi.advanceTimersByTimeAsync(0);
}

it('plays the album silently without loading any score before opt-in', () => {
  const { playback, music, createAudio, resolveSource, advance } = setup();

  playback.start();
  advance(32_500);

  expect(playback.getFrame()?.positionMs).toBe(32_500);
  expect(music.getStatus()).toBe('off');
  expect(resolveSource).not.toHaveBeenCalled();
  expect(createAudio).not.toHaveBeenCalled();
});

it('primes synchronously and muted in the opt-in gesture, then waits for the birthday cue', async () => {
  const prime = Promise.withResolvers<void>();
  const { playback, music, media, advance } = setup(prime.promise);
  playback.start();

  music.toggle();
  expect(media().mutedAtPlay).toEqual([true]);
  expect(media().audible).toBe(false);

  prime.resolve();
  await settleMedia();
  expect(media().audio.paused).toBe(true);
  advance(31_499);
  await settleMedia();
  expect(media().audible).toBe(false);

  advance(1);
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(0);
  expect(music.getStatus()).toBe('enabled');
});

it('stays paused during photo inspection and resumes at the selected beat, not the old media time', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  music.toggle();
  await settleMedia();
  playback.seek(35_500);
  await settleMedia();
  expect(media().audio.currentTime).toBeCloseTo(4);

  playback.pause();
  playback.openInspection();
  playback.previousPhoto();
  advance(2000);
  await settleMedia();
  expect(playback.getFrame()?.positionMs).toBe(26_500);
  expect(media().audio.paused).toBe(true);

  playback.nextPhoto();
  playback.closeInspection();
  await settleMedia();
  expect(playback.getFrame()?.positionMs).toBe(31_500);
  expect(media().audio.paused).toBe(true);

  playback.play();
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(0);
});

it('seeks back into silence, toggles mute without stopping visuals, and unmutes in sync', async () => {
  const { playback, music, media, advance } = setup();
  const statuses: string[] = [];
  const unsubscribe = music.subscribe(() => statuses.push(music.getStatus()));
  playback.start();
  playback.seek(35_000);
  music.toggle();
  await settleMedia();
  expect(media().audio.currentTime).toBeCloseTo(3.5);
  expect(statuses.at(-1)).toBe('enabled');

  playback.seek(12_000);
  await settleMedia();
  expect(media().audible).toBe(false);
  expect(music.getStatus()).toBe('enabled');

  playback.seek(33_000);
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(1.5);
  music.toggle();
  await settleMedia();
  expect(music.getStatus()).toBe('off');
  expect(media().audible).toBe(false);
  expect(statuses.at(-1)).toBe('off');
  advance(2500);
  expect(playback.getFrame()?.positionMs).toBe(35_500);

  unsubscribe();
  music.toggle();
  await settleMedia();
  expect(music.getStatus()).toBe('enabled');
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(4);
  expect(statuses.at(-1)).toBe('off');
});

it('immediately aligns forward and backward seeks within a playing cue', async () => {
  const { playback, music, media } = setup();
  playback.start();
  playback.seek(34_000);
  music.toggle();
  await settleMedia();

  playback.seek(35_000);
  await settleMedia();
  expect(media().audio.currentTime).toBeCloseTo(3.5);

  playback.seek(32_000);
  await settleMedia();
  expect(media().audio.currentTime).toBeCloseTo(0.5);
  expect(media().audible).toBe(true);
});

it('realigns drift when resuming playback within the same cue', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(34_000);
  music.toggle();
  await settleMedia();

  media().elapseTo(2.55);
  advance(250);
  playback.pause();
  await settleMedia();
  expect(media().audio.paused).toBe(true);

  playback.play();
  await settleMedia();
  expect(media().audio.currentTime).toBeCloseTo(2.75);
  expect(media().audible).toBe(true);
});

it('corrects sustained small drift with a bounded rate instead of repeatedly seeking', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(32_500);
  music.toggle();
  await settleMedia();

  const score = media();
  score.seek.mockClear();
  for (let i = 1; i <= 80; i++) {
    score.elapseTo(0.8 + i * 0.016);
    advance(16);
  }

  expect(score.audio.playbackRate).toBeGreaterThan(1);
  expect(score.audio.playbackRate).toBeLessThanOrEqual(1.03);
  expect(score.seek).not.toHaveBeenCalled();

  for (let i = 81; i <= 160; i++) {
    score.elapseTo(1 + i * 0.016);
    advance(16);
  }
  expect(score.audio.playbackRate).toBe(1);
  expect(score.seek).not.toHaveBeenCalled();
});

it('aligns after late metadata and after buffering without stopping the story clock', async () => {
  const request = Promise.withResolvers<void>();
  const { playback, music, media, advance } = setup(request.promise, true);
  playback.start();
  playback.seek(33_000);
  music.toggle();
  advance(1000);
  expect(playback.getFrame()?.positionMs).toBe(34_000);

  media().loadMetadata();
  request.resolve();
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(2.5);

  media().dispatch('waiting');
  advance(1500);
  expect(playback.getFrame()?.positionMs).toBe(35_500);
  media().dispatch('playing');
  await settleMedia();
  expect(media().audio.currentTime).toBeCloseTo(4);
});

it('continues silently if the score has no source and can retry on a later gesture', async () => {
  const { playback, music, media, createAudio, resolveSource, advance } =
    setup();
  resolveSource.mockReturnValueOnce(undefined);
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();
  expect(music.getStatus()).toBe('unavailable');
  expect(createAudio).not.toHaveBeenCalled();

  advance(1000);
  expect(playback.getFrame()?.positionMs).toBe(34_000);
  music.toggle();
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(2.5);
});

it('stays silent after a blocked request until a gesture retries at the current position', async () => {
  const request = Promise.withResolvers<void>();
  const { playback, music, media, advance } = setup(request.promise);
  playback.start();
  playback.seek(33_000);
  music.toggle();
  request.reject(new DOMException('Gesture required', 'NotAllowedError'));
  await settleMedia();
  expect(music.getStatus()).toBe('blocked');
  expect(media().audible).toBe(false);

  advance(1000);
  expect(playback.getFrame()?.positionMs).toBe(34_000);
  expect(music.getStatus()).toBe('blocked');
  music.toggle();
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(2.5);
});

it('requires explicit music recovery after an unexpected native pause', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();

  media().dispatch('pause');
  advance(1500);
  await settleMedia();
  expect(music.getStatus()).toBe('interrupted');
  expect(media().audible).toBe(false);
  expect(playback.getFrame()?.positionMs).toBe(34_500);

  music.toggle();
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(3);
});

it('remains silent after a native media error without stopping the story', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();
  expect(media().audible).toBe(true);

  media().dispatch('error');
  advance(1000);
  await settleMedia();
  expect(media().audible).toBe(false);
  expect(playback.getFrame()?.positionMs).toBe(34_000);
});

it('does not restart a short recording at its natural end', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();
  media().loadMetadata(2);
  advance(450);
  expect(media().audible).toBe(true);

  media().dispatch('ended');
  advance(550);
  await settleMedia();
  expect(media().audible).toBe(false);
  expect(playback.getFrame()?.positionMs).toBe(34_000);
});

it('times out a pending request without letting its late rejection undo a successful retry', async () => {
  const request = Promise.withResolvers<void>();
  const { playback, music, media, advance } = setup(request.promise);
  playback.start();
  playback.seek(33_000);
  music.toggle();

  await vi.advanceTimersByTimeAsync(4500);
  expect(music.getStatus()).not.toBe('enabled');
  expect(media().audible).toBe(false);
  advance(1000);
  expect(playback.getFrame()?.positionMs).toBe(34_000);

  music.toggle();
  await settleMedia();
  request.reject(new DOMException('Retired request', 'NotAllowedError'));
  await settleMedia();
  expect(music.getStatus()).toBe('enabled');
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(2.5);
});

it('pauses both tracks in the background and stays paused on return until story resume', async () => {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const visibility = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('visible');
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();

  hidden.mockReturnValue(true);
  visibility.mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
  advance(1000);
  hidden.mockReturnValue(false);
  visibility.mockReturnValue('visible');
  document.dispatchEvent(new Event('visibilitychange'));
  await settleMedia();
  expect(playback.getSnapshot().status).toBe('paused');
  expect(playback.getFrame()?.positionMs).toBe(33_000);
  expect(media().audio.paused).toBe(true);

  playback.play();
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(1.5);
});

it('hands off shared audio without overlap and does not steal it back automatically', async () => {
  const stopOtherAudio = vi.fn();
  onTestFinished(claimAudio(stopOtherAudio));
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();
  expect(stopOtherAudio).toHaveBeenCalledOnce();
  expect(media().audible).toBe(true);

  const stopNewAudio = vi.fn();
  onTestFinished(claimAudio(stopNewAudio));
  advance(1000);
  await settleMedia();
  expect(media().audible).toBe(false);
  expect(stopNewAudio).not.toHaveBeenCalled();

  music.toggle();
  await settleMedia();
  expect(stopNewAudio).toHaveBeenCalledOnce();
  expect(media().audible).toBe(true);
});

it('stops on the final hold and keeps the opt-in when replaying from the silent opening', async () => {
  const { playback, music, media, advance } = setup();
  playback.start();
  playback.seek(33_000);
  music.toggle();
  await settleMedia();
  expect(media().audible).toBe(true);

  advance(10_000);
  await settleMedia();
  expect(playback.getSnapshot().status).toBe('completed');
  expect(media().audible).toBe(false);

  playback.replay();
  await settleMedia();
  expect(music.getStatus()).toBe('enabled');
  expect(media().audible).toBe(false);
  advance(31_500);
  await settleMedia();
  expect(media().audible).toBe(true);
  expect(media().audio.currentTime).toBeCloseTo(0);
});

it('releases the source on exit and ignores a late successful play promise', async () => {
  const request = Promise.withResolvers<void>();
  const { playback, music, media, release } = setup(request.promise);
  playback.start();
  playback.seek(33_000);
  music.toggle();
  const score = media();
  playback.exit();
  const exitedStatus = music.getStatus();

  request.resolve();
  await settleMedia();
  expect(score.audible).toBe(false);
  expect(release).toHaveBeenCalledOnce();
  expect(music.getStatus()).toBe(exitedStatus);
});

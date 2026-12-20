import { gsap } from 'gsap';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import type { StoryAlbum } from './content';
import { followStoryAnimation } from './followStoryAnimation';
import {
  type PlaybackClock,
  type PlaybackOptions,
  createStoryPlayback,
} from './playbackController';
import {
  chapterOneFixture,
  groupedPhotosFixture,
  montageFixture,
} from './storyFixtures';
import { compileTimeline } from './timeline';

afterEach(() => vi.restoreAllMocks());

function setup(
  options: Omit<PlaybackOptions, 'clock'> = {},
  album: StoryAlbum = chapterOneFixture,
) {
  let now = 5000;
  const pending = new Set<() => void>();
  const clock: PlaybackClock = {
    now: () => now,
    requestFrame(callback) {
      pending.add(callback);
      return () => pending.delete(callback);
    },
  };
  const playback = createStoryPlayback(compileTimeline(album), {
    ...options,
    clock,
  });
  onTestFinished(() => playback.exit());

  return {
    playback,
    pending,
    advance(elapsedMs: number, paint = true) {
      now += elapsedMs;
      if (!paint) return;
      for (const callback of [...pending]) {
        pending.delete(callback);
        callback();
      }
    },
  };
}

it('starts only on request and freezes the last rendered turn frame until play', () => {
  const { playback, advance, pending } = setup();
  playback.play();
  advance(900);
  expect(playback.getSnapshot().status).toBe('idle');
  expect(playback.getFrame()).toBeNull();
  expect(pending.size).toBe(0);

  playback.start();
  expect(playback.getSnapshot()).toMatchObject({
    status: 'turning',
    interval: { kind: 'opening' },
  });
  advance(10_389.5);
  const frozen = playback.getFrame();
  expect(frozen).toMatchObject({
    positionMs: 10_389.5,
    elapsedMs: 389.5,
    interval: { id: 'c01-p01-note.turn' },
  });

  advance(10, false);
  playback.pause();
  expect(playback.getSnapshot().status).toBe('paused');
  expect(pending.size).toBe(0);
  advance(60_000);
  expect(playback.getFrame()).toBe(frozen);

  playback.play();
  expect(playback.getSnapshot().status).toBe('turning');
  expect(playback.getFrame()).toBe(frozen);
  advance(610.5);
  expect(playback.getSnapshot()).toMatchObject({
    status: 'playing',
    interval: { id: 'c01-p02-context.read' },
  });
  expect(playback.getFrame()?.positionMs).toBe(11_000);
});

it('advances across authored beats, turns and chapters without accumulating frame drift', () => {
  const { playback, advance } = setup();
  playback.start();
  for (const [elapsed, positionMs, id] of [
    [1400, 1400, 'c01-p01-note.land'],
    [1600, 3000, 'c01-p01-note.read'],
    [28_500, 31_500, 'c01-p04-birthday.cake'],
    [9700, 41_200, 'c01-p04-birthday.turn'],
    [400, 41_600, 'synthetic-destination.hold'],
  ] as const) {
    advance(elapsed);
    expect(playback.getFrame()).toMatchObject({ positionMs, interval: { id } });
  }
});

it('notifies discrete subscribers only when the beat or playback status changes', () => {
  const { playback, advance } = setup();
  playback.start();
  const snapshot = playback.getSnapshot();
  const changed = vi.fn();
  const painted = vi.fn();
  const unsubscribe = playback.subscribe(changed);
  playback.subscribeFrame(painted);

  advance(100);
  advance(200);
  expect(playback.getSnapshot()).toBe(snapshot);
  expect(changed).not.toHaveBeenCalled();
  expect(painted).toHaveBeenCalledTimes(2);

  advance(1100);
  expect(changed).toHaveBeenCalledTimes(1);
  unsubscribe();
  playback.pause();
  expect(changed).toHaveBeenCalledTimes(1);
});

it('seeks directly to the same exact composition without replaying intervening intervals', () => {
  const { playback, advance, pending } = setup();
  playback.start();
  playback.seek(25_875.5);
  const turn = playback.getFrame();
  expect(turn).toMatchObject({
    positionMs: 25_875.5,
    elapsedMs: 375.5,
    interval: { id: 'c01-p03-text.turn' },
  });
  expect(playback.getSnapshot().status).toBe('turning');
  expect(pending.size).toBe(1);
  playback.pause();
  playback.seek(41_600);
  playback.seek(25_875.5);
  expect(playback.getFrame()).toEqual(turn);
  expect(playback.getSnapshot().status).toBe('paused');
  advance(5000);
  expect(playback.getFrame()).toEqual(turn);
  playback.seek(-1000);
  expect(playback.getFrame()).toMatchObject({ positionMs: 0 });
});

it('cuts immediately to adjacent page starts from the outgoing page during turns', () => {
  const { playback, advance, pending } = setup();
  playback.start();
  playback.previousPage();
  expect(playback.getFrame()?.positionMs).toBe(0);
  playback.nextPage();
  expect(playback.getFrame()?.positionMs).toBe(1400);
  advance(8650);
  expect(playback.getSnapshot().status).toBe('turning');
  const [interruptedFrame] = pending;
  playback.nextPage();
  expect(playback.getFrame()?.positionMs).toBe(11_000);
  playback.nextPage();
  playback.nextPage();
  playback.previousPage();
  interruptedFrame();
  expect(playback.getFrame()?.positionMs).toBe(18_800);
  expect(playback.getSnapshot().status).toBe('playing');
  expect(pending.size).toBe(1);

  advance(6750);
  playback.pause();
  expect(playback.getFrame()?.interval.id).toBe('c01-p03-text.turn');
  playback.previousPage();
  expect(playback.getFrame()?.positionMs).toBe(11_000);
  playback.previousPage();
  playback.previousPage();
  expect(playback.getFrame()?.positionMs).toBe(1400);
  expect(playback.getSnapshot().status).toBe('paused');
  expect(pending.size).toBe(0);
});

it('inspects an authored photo without advancing and resumes from the selected beat', () => {
  const { playback, advance } = setup();
  playback.start();
  advance(39_000);
  playback.inspectPhoto('c01-p04-birthday.portrait', 'a01-portrait');
  expect(playback.getSnapshot().status).toBe('playing');
  playback.pause();
  playback.inspectPhoto('c01-p04-birthday.portrait', 'a01-portrait');
  expect(playback.getSnapshot()).toMatchObject({
    status: 'inspecting',
    inspection: { assetId: 'a01-portrait' },
  });
  advance(10_000);
  expect(playback.getFrame()?.positionMs).toBe(26_500);
  playback.inspectPhoto('c01-p04-birthday.cake', 'a01-cake');
  playback.closeInspection();
  expect(playback.getSnapshot()).toMatchObject({
    status: 'paused',
    inspection: { assetId: 'a01-cake', positionMs: 31_500 },
  });
  playback.play();
  advance(500.5);
  expect(playback.getFrame()?.positionMs).toBe(32_000.5);
});

it('freezes mid-montage, recovers the previous frame, and steps through every authored photo without wrapping', () => {
  const { playback, advance, pending } = setup({}, montageFixture);
  playback.start();
  advance(1125.5);
  playback.previousPhoto();
  expect(playback.getFrame()?.positionMs).toBe(1125.5);
  playback.pause();
  const paused = playback.getFrame();
  advance(5000);
  expect(playback.getFrame()).toBe(paused);
  expect(playback.getSnapshot().inspection).toBeNull();

  playback.openInspection();
  expect(playback.getSnapshot().inspection?.assetId).toBe('frame-b');
  playback.previousPhoto();
  playback.previousPhoto();
  expect(playback.getSnapshot().inspection?.assetId).toBe('frame-a');
  expect(playback.getFrame()?.positionMs).toBe(0);
  playback.nextPhoto();
  expect(playback.getFrame()?.positionMs).toBe(1000);
  playback.nextPhoto();
  playback.nextPhoto();
  expect(playback.getSnapshot().inspection?.assetId).toBe('frame-c');
  expect(playback.getFrame()?.positionMs).toBe(2200);
  expect(pending.size).toBe(0);

  playback.previousPhoto();
  playback.play();
  expect(playback.getFrame()?.positionMs).toBe(1000);
  advance(1200);
  expect(playback.getFrame()?.interval.id).toBe('montage.frame-c');
});

it('distinguishes grouped inspection selections at one cinematic position', () => {
  const { playback, advance } = setup({}, groupedPhotosFixture);
  playback.start();
  advance(3000);
  playback.pause();
  playback.inspectPhoto('grouped-encore.reveal', 'group-a');
  expect(playback.getSnapshot().inspection).toBeNull();
  playback.openInspection();
  expect(playback.getSnapshot().inspection?.assetId).toBe('group-a');
  const frame = playback.getFrame();
  playback.nextPhoto();
  expect(playback.getSnapshot().inspection?.assetId).toBe('group-b');
  playback.nextPhoto();
  expect(playback.getFrame()).toBe(frame);
  expect(playback.getSnapshot().inspection?.assetId).toBe('group-c');
  playback.closeInspection();
  expect(playback.getFrame()).toBe(frame);
  playback.openInspection();
  expect(playback.getSnapshot().inspection?.assetId).toBe('group-c');
  playback.play();
  expect(playback.getSnapshot()).toMatchObject({
    status: 'playing',
    inspection: null,
  });
});

it('keeps photo steps page-local and uses page navigation to recover a photograph after crossing the boundary', () => {
  const { playback, advance } = setup({}, groupedPhotosFixture);
  playback.start();
  advance(3810);
  playback.pause();
  playback.openInspection();
  playback.previousPhoto();
  expect(playback.getSnapshot().inspection).toMatchObject({
    beatId: 'grouped-encore.reveal',
    assetId: 'group-a',
  });
  playback.previousPage();
  expect(playback.getSnapshot()).toMatchObject({
    status: 'paused',
    inspection: null,
    interval: { pageId: 'grouped-page' },
  });
  playback.openInspection();
  playback.nextPhoto();
  playback.nextPhoto();
  expect(playback.getSnapshot().inspection?.assetId).toBe('group-c');
  playback.nextPage();
  expect(playback.getFrame()?.positionMs).toBe(3800);
  expect(playback.getSnapshot().status).toBe('paused');
});

it('pauses the published pose on backgrounding or page hide and never auto-resumes', () => {
  const hidden = vi.spyOn(document, 'hidden', 'get');
  hidden.mockReturnValue(false);
  const { playback, advance, pending } = setup();
  playback.start();
  advance(10_750);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  playback.play();
  advance(80_000);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(playback.getSnapshot().status).toBe('paused');
  expect(playback.getFrame()?.positionMs).toBe(10_750);
  expect(pending.size).toBe(0);

  playback.play();
  advance(250);
  window.dispatchEvent(new Event('pagehide'));
  expect(playback.getSnapshot().status).toBe('paused');
  expect(playback.getFrame()?.positionMs).toBe(11_000);
});

it('holds the final composition indefinitely with no pending work and replays from the cover', () => {
  const { playback, advance, pending } = setup();
  playback.start();
  advance(52_000);
  expect(playback.getSnapshot().status).toBe('completed');
  const final = playback.getFrame();
  expect(final).toMatchObject({
    positionMs: 42_600,
    elapsedMs: 1000,
    interval: { id: 'synthetic-destination.hold' },
  });
  playback.nextPage();
  playback.play();
  advance(90_000);
  expect(playback.getFrame()).toBe(final);
  expect(pending.size).toBe(0);

  playback.previousPage();
  expect(playback.getSnapshot().status).toBe('paused');
  expect(playback.getFrame()?.positionMs).toBe(26_500);
  playback.seek(Infinity);
  expect(playback.getSnapshot().status).toBe('completed');
  playback.replay();
  expect(playback.getFrame()).toMatchObject({
    positionMs: 0,
    interval: { kind: 'opening' },
  });
  advance(123.5);
  expect(playback.getFrame()?.positionMs).toBe(123.5);
});

it('waits for opening readiness without advancing and honors a pause during preparation', async () => {
  const ready = Promise.withResolvers<void>();
  const prepare = vi.fn(() => ready.promise);
  const { playback, advance, pending } = setup({ prepare });
  playback.start();
  playback.start();
  playback.pause();
  advance(15_000);
  expect(playback.getSnapshot().status).toBe('preparing');
  expect(prepare).toHaveBeenCalledTimes(1);
  expect(pending.size).toBe(0);

  ready.resolve();
  await ready.promise;
  expect(playback.getSnapshot().status).toBe('paused');
  expect(playback.getFrame()?.positionMs).toBe(0);
  playback.play();
  expect(pending.size).toBe(1);
});

it('allows retry after failed preparation and discards a late response after exit', async () => {
  const failed = Promise.withResolvers<void>();
  const late = Promise.withResolvers<void>();
  const prepare = vi
    .fn<(signal: AbortSignal) => Promise<void>>()
    .mockReturnValueOnce(failed.promise)
    .mockReturnValueOnce(late.promise);
  const { playback, advance, pending } = setup({ prepare });
  playback.start();
  failed.reject(new Error('Opening not ready'));
  await failed.promise.catch(() => {});
  expect(playback.getSnapshot().status).toBe('idle');

  playback.start();
  const signal = prepare.mock.calls[1][0];
  playback.exit();
  expect(signal.aborted).toBe(true);
  late.resolve();
  await late.promise;
  playback.start();
  playback.play();
  playback.replay();
  playback.seek(41_600);
  advance(60_000);
  expect(playback.getSnapshot().status).toBe('exited');
  expect(playback.getFrame()).toBeNull();
  expect(pending.size).toBe(0);
});

it('holds the published frame during destination preparation and starts the destination clock on readiness', async () => {
  const ready = Promise.withResolvers<void>();
  const prepareDestination = vi.fn(() => ready.promise);
  const { playback, advance, pending } = setup({ prepareDestination });
  playback.start();
  advance(300);
  const previous = playback.getFrame();
  playback.seek(41_600);
  expect(playback.getSnapshot().status).toBe('preparing');
  expect(pending.size).toBe(0);
  advance(8000);
  expect(playback.getFrame()).toBe(previous);
  playback.pause();
  ready.resolve();
  await ready.promise;
  expect(playback.getSnapshot().status).toBe('paused');
  expect(playback.getFrame()?.positionMs).toBe(41_600);
  playback.play();
  advance(200);
  expect(playback.getFrame()?.positionMs).toBe(41_800);
});

it('cancels a superseded destination preparation and preserves playback intent', async () => {
  const ready = Promise.withResolvers<void>();
  const prepareDestination = vi
    .fn<NonNullable<PlaybackOptions['prepareDestination']>>()
    .mockReturnValueOnce(ready.promise)
    .mockReturnValueOnce(undefined);
  const { playback, advance } = setup({ prepareDestination });
  playback.start();
  playback.seek(41_600);
  const signal = prepareDestination.mock.calls[0][1];
  playback.seek(1400);
  expect(signal.aborted).toBe(true);
  expect(playback.getSnapshot().status).toBe('playing');
  ready.resolve();
  await ready.promise;
  advance(100);
  expect(playback.getFrame()?.positionMs).toBe(1500);
});

it('scrubs a real GSAP turn by authored progress, without running callbacks or relying on earlier frames', () => {
  const { playback, advance, pending } = setup();
  const sheet = { angle: 0 };
  const onComplete = vi.fn();
  const animation = gsap
    .timeline({ paused: true, onComplete })
    .fromTo(sheet, { angle: 0 }, { angle: -180, duration: 0.7, ease: 'none' });
  playback.start();
  playback.seek(10_500);
  followStoryAnimation(playback, 'c01-p01-note.turn', animation);
  expect(sheet.angle).toBe(-90);

  playback.pause();
  advance(25_000);
  expect(sheet.angle).toBe(-90);
  playback.seek(10_875);
  expect(sheet.angle).toBe(-157.5);
  playback.seek(10_250);
  expect(sheet.angle).toBe(-45);
  playback.seek(10_000);
  expect(sheet.angle).toBe(0);
  playback.play();
  advance(500);
  expect(sheet.angle).toBe(-90);
  expect(animation.paused()).toBe(true);
  expect(onComplete).not.toHaveBeenCalled();

  const [retiredFrame] = pending;
  playback.exit();
  retiredFrame();
  expect(sheet.angle).toBe(0);
  expect(playback.getSnapshot().status).toBe('exited');
  expect(pending.size).toBe(0);
});

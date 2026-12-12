import type { StoryPlayback } from './playbackController';
import {
  compileStoryAudioCueSheet,
  decideStoryAudioCorrection,
  resolveStoryAudioPosition,
} from './storyAudioCueSheet';
import type { StoryTimeline } from './timeline';
import { claimAudio } from '@/components/shared/audioOwnership';

type MusicStatus =
  'off' | 'enabled' | 'blocked' | 'unavailable' | 'interrupted';

type AudioSource = { src: string; release?: () => void };
type MusicOptions = {
  // Map cue IDs to cleared media, or to fixtures in the local proof only.
  resolveSource: (assetId: string) => AudioSource | undefined;
  createAudio?: () => HTMLAudioElement;
};

const driftIntervalMs = 500;
const seekCooldownMs = 2000;
const playbackDeadlineMs = 4000;

export function createStoryMusic(
  playback: StoryPlayback,
  timeline: StoryTimeline,
  { resolveSource, createAudio = () => new Audio() }: MusicOptions,
) {
  const sheet = compileStoryAudioCueSheet(timeline);
  const listeners = new Set<() => void>();
  let status: MusicStatus = 'off';
  let audio: HTMLAudioElement | undefined;
  let source: (AudioSource & { assetId: string }) | undefined;
  let pending: { prime: boolean } | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let nextDriftMs = 0;
  let nextSeekMs = 0;
  let activeSegment: (typeof sheet)[number] | undefined;
  let playingScore = false;
  let releaseOwnership: (() => void) | undefined;
  let unsubscribe: (() => void) | undefined;

  function publish(next: MusicStatus) {
    if (status === next) return;
    status = next;
    listeners.forEach((listener) => listener());
  }

  function running() {
    const visual = playback.getSnapshot().status;
    return !document.hidden && (visual === 'playing' || visual === 'turning');
  }

  function clearDeadline() {
    clearTimeout(deadline);
    deadline = undefined;
  }

  function armDeadline() {
    deadline ??= setTimeout(() => fail('unavailable'), playbackDeadlineMs);
  }

  function stopElement() {
    const wasPending = !!pending;
    pending = undefined;
    playingScore = false;
    clearDeadline();
    if (audio) {
      if (!audio.muted) audio.muted = true;
      if (wasPending || !audio.paused) audio.pause();
      if (audio.playbackRate !== 1) audio.playbackRate = 1;
    }
  }

  function releaseElement() {
    stopElement();
    if (audio) {
      for (const [event, listener] of events)
        audio.removeEventListener(event, listener);
      audio.removeAttribute('src');
      audio.load();
      audio = undefined;
    }
    source?.release?.();
    source = activeSegment = undefined;
  }

  function giveUpOwnership() {
    releaseOwnership?.();
    releaseOwnership = undefined;
  }

  function fail(reason: 'blocked' | 'unavailable' | 'interrupted') {
    releaseElement();
    giveUpOwnership();
    publish(reason);
  }

  function selectSource(assetId: string) {
    if (audio && source?.assetId === assetId) return audio;
    const resolved = resolveSource(assetId);
    if (!resolved) throw new Error('No cleared source for the authored score');
    stopElement();
    source?.release?.();
    source = { ...resolved, assetId };
    if (!audio) {
      audio = createAudio();
      audio.preload = 'auto';
      audio.muted = true;
      for (const [event, listener] of events)
        audio.addEventListener(event, listener);
    }
    audio.src = source.src;
    return audio;
  }

  function begin(element: HTMLAudioElement, prime: boolean) {
    const request = { prime };
    pending = request;
    playingScore = !prime;
    armDeadline();
    void element.play().then(
      () => {
        if (pending !== request) return;
        pending = undefined;
        clearDeadline();
        if (prime) stopElement();
        sync(true);
      },
      (error: unknown) => {
        if (pending !== request) return;
        fail(
          error &&
            typeof error === 'object' &&
            'name' in error &&
            error.name === 'NotAllowedError'
            ? 'blocked'
            : 'unavailable',
        );
      },
    );
  }

  function sync(discontinuity = false) {
    if (playback.getSnapshot().status === 'exited') {
      releaseElement();
      giveUpOwnership();
      unsubscribe?.();
      document.removeEventListener('visibilitychange', visibilityChanged);
      window.removeEventListener('pagehide', stopElement);
      publish('off');
      listeners.clear();
      return;
    }
    if (status !== 'enabled') return;

    try {
      const visual = playback.getSnapshot().status;
      const positionMs = playback.getFrame()?.positionMs ?? 0;
      const target = resolveStoryAudioPosition(sheet, positionMs);
      const shouldPlay = running();
      if (
        pending?.prime &&
        !document.hidden &&
        (shouldPlay || visual === 'idle' || visual === 'preparing')
      )
        return;
      if (!target || !shouldPlay) stopElement();
      if (!target) {
        activeSegment = undefined;
        return;
      }

      const element = selectSource(target.segment.assetId);
      if (
        Number.isFinite(element.duration) &&
        (target.timeSeconds >= element.duration ||
          (element.ended && element.duration - target.timeSeconds < 0.15))
      ) {
        stopElement();
        return;
      }

      const align = discontinuity || activeSegment !== target.segment;
      activeSegment = target.segment;
      if (align) {
        if (Math.abs(target.timeSeconds - element.currentTime) > 0.02)
          element.currentTime = target.timeSeconds;
        if (element.playbackRate !== 1) element.playbackRate = 1;
        nextDriftMs = positionMs + driftIntervalMs;
        nextSeekMs = positionMs + seekCooldownMs;
      } else if (
        shouldPlay &&
        !pending &&
        !element.seeking &&
        positionMs >= nextDriftMs
      ) {
        nextDriftMs = positionMs + driftIntervalMs;
        const correction = decideStoryAudioCorrection(
          target.timeSeconds - element.currentTime,
          positionMs >= nextSeekMs,
        );
        if (correction.type === 'seek') {
          element.currentTime = target.timeSeconds;
          element.playbackRate = 1;
          nextSeekMs = positionMs + seekCooldownMs;
        } else if (element.playbackRate !== correction.rate) {
          element.playbackRate = correction.rate;
        }
      }

      const volume = Math.round(target.gain * 100) / 100;
      if (element.volume !== volume) element.volume = volume;
      if (shouldPlay) {
        if (element.muted) element.muted = false;
        if (element.paused && !pending && !playingScore) begin(element, false);
      }
    } catch {
      fail('unavailable');
    }
  }

  function visibilityChanged() {
    if (document.hidden) stopElement();
  }

  const events: readonly [string, () => void][] = [
    [
      'error',
      () => {
        if (status === 'enabled') fail('unavailable');
        else releaseElement();
      },
    ],
    ['loadedmetadata', () => sync(true)],
    ['waiting', () => playingScore && armDeadline()],
    [
      'playing',
      () => {
        if (!pending && deadline !== undefined) {
          clearDeadline();
          sync(true);
        }
      },
    ],
    [
      'pause',
      () => {
        if (playingScore && audio?.paused && !pending && !audio.ended)
          fail('interrupted');
      },
    ],
    [
      'ended',
      () => {
        playingScore = false;
        sync(true);
      },
    ],
  ];

  function toggle() {
    if (playback.getSnapshot().status === 'exited' || document.hidden) return;
    if (status === 'enabled') {
      stopElement();
      giveUpOwnership();
      publish('off');
      return;
    }

    if (!unsubscribe) {
      unsubscribe = playback.subscribeFrame(sync);
      document.addEventListener('visibilitychange', visibilityChanged);
      window.addEventListener('pagehide', stopElement);
    }

    try {
      const positionMs = playback.getFrame()?.positionMs ?? 0;
      const target = resolveStoryAudioPosition(sheet, positionMs);
      const segment =
        target?.segment ??
        sheet.find(({ startMs }) => startMs > positionMs) ??
        sheet[0];
      if (!segment) throw new Error('No authored score');
      const element = selectSource(segment.assetId);
      releaseOwnership = claimAudio(() => fail('interrupted'));
      publish('enabled');
      if (running() && target) sync(true);
      else {
        // Attempt activation in the opt-in gesture, on the element used at the cue.
        element.muted = true;
        begin(element, true);
      }
    } catch {
      fail('unavailable');
    }
  }

  return {
    getStatus: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggle,
  };
}

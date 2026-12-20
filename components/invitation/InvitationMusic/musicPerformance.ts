import { type MusicTrack, openMusicAudio } from './musicAudio';
import { type MusicChapter, watchMusicChapter } from './musicChapter';
import { claimAudio } from '@/components/shared/audioOwnership';

export type MusicStatus =
  'idle' | 'loading' | 'playing' | 'paused' | 'finished' | 'error';

type Cue = { track: MusicTrack; offset: number; loop: boolean };
type Session = {
  audio: ReturnType<typeof openMusicAudio>;
  chapter: ReturnType<typeof watchMusicChapter>;
};

function startCue(track: MusicTrack, loop = track !== 'coda'): Cue {
  return { track, offset: 0, loop };
}

export function createInvitationMusic() {
  const listeners = new Set<() => void>();
  let status: MusicStatus = 'idle';
  let session: Session | undefined;
  let desired: Cue | undefined;
  let audible: Cue | undefined;
  let ready = false;
  let revision = 0;
  let settlePress: (() => void) | undefined;
  let releaseAudio: (() => void) | undefined;

  function publish(next: MusicStatus) {
    if (status === next) return;
    status = next;
    for (const listener of listeners) listener();
  }

  function settle() {
    settlePress?.();
    settlePress = undefined;
  }

  function releaseSession() {
    revision++;
    const retired = session;
    session = desired = audible = undefined;
    ready = false;
    settle();
    releaseAudio?.();
    releaseAudio = undefined;
    if (!retired) return;
    document.removeEventListener('visibilitychange', visibilityChanged);
    window.removeEventListener('pagehide', reset);
    retired.chapter.stop();
    retired.audio.close();
  }

  function reset() {
    releaseSession();
    publish('idle');
  }

  function fail() {
    releaseSession();
    publish('error');
  }

  function pause() {
    if ((status !== 'loading' && status !== 'playing') || !session || !desired)
      return;
    revision++;
    ready = false;
    const offset = session.audio.pause();
    if (audible === desired) desired = { ...desired, offset };
    audible = undefined;
    settle();
    releaseAudio?.();
    releaseAudio = undefined;
    publish('paused');
  }

  function visibilityChanged() {
    if (document.hidden) pause();
  }

  function advance(chapter: MusicChapter, resuming = false) {
    if (!desired?.loop) return false;
    if (chapter === 'finale') {
      choose(
        resuming
          ? {
              ...(desired.track === 'waltz' ? desired : startCue('waltz')),
              loop: false,
            }
          : startCue('coda'),
      );
      return true;
    }
    if (chapter === 'dance' && desired.track === 'opening') {
      choose(startCue('waltz'));
      return true;
    }
    return false;
  }

  function choose(cue: Cue) {
    desired = cue;
    if (ready && session) void play(session, cue);
  }

  async function play(active: Session, cue: Cue) {
    const request = ++revision;
    const isCurrent = () => session === active && revision === request;
    try {
      await active.audio.load(cue.track);
      if (!isCurrent()) return;
      if (document.hidden) {
        pause();
        return;
      }
      if (advance(active.chapter.read())) return;

      active.audio.play(cue.track, {
        offset: cue.offset,
        loop: cue.loop,
        onEnd() {
          if (session !== active || audible !== cue || status !== 'playing')
            return;
          audible = undefined;
          if (desired !== cue) return;
          if (cue.track !== 'coda') choose(startCue('coda'));
          else {
            ready = false;
            releaseAudio?.();
            releaseAudio = undefined;
            publish('finished');
          }
        },
      });
      audible = cue;
      publish('playing');
      settle();

      // Speculative failures are retried if and when that piece is needed.
      if (cue.track === 'opening')
        void active.audio.load('waltz').catch(() => {});
      if (cue.track !== 'coda') void active.audio.load('coda').catch(() => {});
    } catch {
      if (isCurrent()) fail();
    }
  }

  function openSession() {
    let active: Session | undefined;
    const chapter = watchMusicChapter((next) => {
      if (
        active &&
        session === active &&
        (status === 'loading' || status === 'playing')
      ) {
        advance(next);
      }
    });
    try {
      const audio = openMusicAudio(() => {
        if (active && session === active) pause();
      });
      active = { audio, chapter };
      document.addEventListener('visibilitychange', visibilityChanged);
      window.addEventListener('pagehide', reset);
      return active;
    } catch (error) {
      chapter.stop();
      throw error;
    }
  }

  function press() {
    if (status === 'playing') return pause();
    if (status === 'loading' || document.hidden) return;

    const resuming = status === 'paused';
    publish('loading');
    const pending = new Promise<void>((resolve) => {
      settlePress = resolve;
    });
    try {
      releaseAudio = claimAudio(pause);
      const active = (session ??= openSession());
      const chapter = active.chapter.read();
      if (resuming) advance(chapter, true);
      else {
        choose(
          chapter === 'welcome'
            ? startCue('opening')
            : startCue('waltz', chapter !== 'finale'),
        );
      }

      const request = ++revision;
      void active.audio
        .resume()
        .then(() => {
          if (session !== active || revision !== request || !desired) return;
          if (document.hidden) {
            pause();
            return;
          }
          ready = true;
          if (!advance(active.chapter.read())) void play(active, desired);
        })
        .catch(() => {
          if (session === active && revision === request) fail();
        });
    } catch {
      fail();
    }
    return pending;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getStatus: () => status,
    press,
    reset,
  };
}

import { afterEach, expect, test, vi } from 'vitest';
import { type MusicTrack, openMusicAudio } from './musicAudio';
import { type MusicChapter, watchMusicChapter } from './musicChapter';
import { type MusicStatus, createInvitationMusic } from './musicPerformance';
import { claimAudio } from '@/components/shared/audioOwnership';

vi.mock('./musicAudio');
vi.mock('./musicChapter');

function setup(initial: MusicChapter = 'welcome') {
  let chapter = initial;
  let notifyChapter: (value: MusicChapter) => void;
  let interrupt: () => void;
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const watcher = {
    read: vi.fn(() => chapter),
    stop: vi.fn(),
  };
  const audio = {
    resume: vi.fn(async () => {}),
    close: vi.fn(),
    load: vi.fn(async (_track: MusicTrack) => {}),
    pause: vi.fn(() => 0),
    play: vi.fn<ReturnType<typeof openMusicAudio>['play']>(),
  };
  vi.mocked(watchMusicChapter).mockImplementation((callback) => {
    notifyChapter = callback;
    return watcher;
  });
  vi.mocked(openMusicAudio).mockImplementation((callback) => {
    interrupt = callback;
    return audio;
  });

  const music = createInvitationMusic();
  const statuses: MusicStatus[] = [];
  const unsubscribe = music.subscribe(() => statuses.push(music.getStatus()));
  disposals.push(() => {
    unsubscribe();
    music.reset();
  });
  return {
    audio,
    watcher,
    music,
    statuses,
    end: () => audio.play.mock.lastCall?.[1].onEnd(),
    interrupt: () => interrupt(),
    hide(value: boolean) {
      hidden.mockReturnValue(value);
      document.dispatchEvent(new Event('visibilitychange'));
    },
    scroll(next: MusicChapter, notify = true) {
      chapter = next;
      if (notify) notifyChapter(next);
    },
  };
}

const disposals: (() => void)[] = [];

afterEach(() => {
  disposals.splice(0).forEach((dispose) => dispose());
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

async function flushPlayback() {
  // The fake resume and asset loads can both settle on the microtask queue.
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

test('hands off the shared audio output before starting either experience', async () => {
  const { audio, music } = setup();
  const stopStory = vi.fn();
  disposals.push(claimAudio(stopStory));
  await music.press();
  expect(stopStory).toHaveBeenCalledBefore(audio.resume);
  disposals.push(claimAudio(vi.fn()));
  expect(audio.pause).toHaveBeenCalledOnce();
  expect(music.getStatus()).toBe('paused');
});

test('creates audio only on press, resumes inside that press, and loads the active piece first', async () => {
  const { audio, music, statuses } = setup();
  const resumed = Promise.withResolvers<void>();
  audio.resume.mockReturnValueOnce(resumed.promise);
  expect(music.getStatus()).toBe('idle');
  expect(openMusicAudio).not.toHaveBeenCalled();
  expect(watchMusicChapter).not.toHaveBeenCalled();
  expect(audio.load).not.toHaveBeenCalled();

  const pending = music.press();
  expect(audio.resume).toHaveBeenCalledTimes(1);
  expect(audio.load).not.toHaveBeenCalled();
  expect(music.getStatus()).toBe('loading');
  expect(music.press()).toBeUndefined();
  resumed.resolve();
  await pending;

  expect(audio.load.mock.calls.flat()).toEqual(['opening', 'waltz', 'coda']);
  expect(audio.play).toHaveBeenCalledExactlyOnceWith('opening', {
    loop: true,
    offset: 0,
    onEnd: expect.any(Function),
  });
  expect(statuses).toEqual(['loading', 'playing']);
});

test('resamples a load-time jump and ignores a superseded decode or failure', async () => {
  const { audio, music, scroll } = setup();
  const opening = Promise.withResolvers<void>();
  const waltz = Promise.withResolvers<void>();
  audio.load.mockImplementation((track) =>
    track === 'opening'
      ? opening.promise
      : track === 'waltz'
        ? waltz.promise
        : Promise.resolve(),
  );
  const pending = music.press();
  await flushPlayback();
  expect(audio.load.mock.calls.flat()).toEqual(['opening']);

  scroll('dance', false);
  opening.resolve();
  await flushPlayback();
  expect(audio.load.mock.calls.flat()).toEqual(['opening', 'waltz']);
  expect(audio.play).not.toHaveBeenCalled();

  scroll('finale');
  await pending;
  waltz.reject(new Error('superseded'));
  await flushPlayback();
  expect(audio.play.mock.calls.map(([track]) => track)).toEqual(['coda']);
  expect(music.getStatus()).toBe('playing');
});

test('hands off to the waltz once and resumes its offset after scrolling backward', async () => {
  const { audio, music, scroll } = setup();
  await music.press();
  scroll('dance');
  await flushPlayback();
  scroll('welcome');
  await flushPlayback();
  expect(audio.play.mock.calls.map(([track]) => track)).toEqual([
    'opening',
    'waltz',
  ]);

  audio.pause.mockReturnValueOnce(8.25);
  music.press();
  expect(music.getStatus()).toBe('paused');
  await music.press();
  expect(audio.play).toHaveBeenLastCalledWith('waltz', {
    loop: true,
    offset: 8.25,
    onEnd: expect.any(Function),
  });
  expect(openMusicAudio).toHaveBeenCalledTimes(1);
});

test('active entry into the finale plays just one coda, even when scrolling back', async () => {
  const { audio, music, end, scroll } = setup('dance');
  await music.press();
  expect(audio.load.mock.calls.flat()).toEqual(['waltz', 'coda']);
  scroll('finale');
  await flushPlayback();
  scroll('welcome');
  end();
  expect(music.getStatus()).toBe('finished');
  scroll('finale');
  await flushPlayback();
  expect(audio.play.mock.calls.map(([track]) => track)).toEqual([
    'waltz',
    'coda',
  ]);
});

test('resume at the finale finishes one waltz pass, then can pause and resume the coda', async () => {
  const { audio, music, end, scroll } = setup('dance');
  await music.press();
  audio.pause.mockReturnValueOnce(6);
  music.press();
  scroll('finale');
  await music.press();
  expect(audio.play).toHaveBeenLastCalledWith('waltz', {
    loop: false,
    offset: 6,
    onEnd: expect.any(Function),
  });
  end();
  await flushPlayback();
  expect(audio.play).toHaveBeenLastCalledWith('coda', {
    loop: false,
    offset: 0,
    onEnd: expect.any(Function),
  });

  audio.pause.mockReturnValueOnce(1.25);
  music.press();
  scroll('welcome');
  await music.press();
  expect(audio.play).toHaveBeenLastCalledWith('coda', {
    loop: false,
    offset: 1.25,
    onEnd: expect.any(Function),
  });
  end();
  expect(music.getStatus()).toBe('finished');
  await music.press();
  expect(audio.play.mock.lastCall?.[0]).toBe('opening');
});

test('fresh play and replay at the finale start a full waltz pass without needing another scroll', async () => {
  const { audio, music, end } = setup('finale');
  for (let performance = 0; performance < 2; performance++) {
    await music.press();
    expect(audio.play).toHaveBeenLastCalledWith('waltz', {
      offset: 0,
      loop: false,
      onEnd: expect.any(Function),
    });
    end();
    await flushPlayback();
    expect(audio.play.mock.lastCall?.[0]).toBe('coda');
    end();
    expect(music.getStatus()).toBe('finished');
  }
});

test.each(['resume', 'load'] as const)(
  'reports %s failure quietly and allows retry',
  async (fail) => {
    const { audio, music, watcher } = setup();
    audio[fail].mockRejectedValueOnce(new Error('unavailable'));
    await music.press();
    expect(music.getStatus()).toBe('error');
    expect(audio.play).not.toHaveBeenCalled();
    expect(audio.close).toHaveBeenCalledTimes(1);
    expect(watcher.stop).toHaveBeenCalledTimes(1);

    await music.press();
    expect(music.getStatus()).toBe('playing');
    expect(openMusicAudio).toHaveBeenCalledTimes(2);
  },
);

test('pauses a pending press on hide and active playback on interruption without auto-resume', async () => {
  const { audio, music, hide, interrupt } = setup('dance');
  const wait = Promise.withResolvers<void>();
  audio.resume.mockReturnValueOnce(wait.promise);
  const pending = music.press();
  hide(true);
  await pending;
  expect(music.getStatus()).toBe('paused');
  hide(false);
  wait.resolve();
  await flushPlayback();
  expect(audio.play).not.toHaveBeenCalled();

  await music.press();
  audio.pause.mockReturnValueOnce(2);
  interrupt();
  hide(false);
  expect(music.getStatus()).toBe('paused');
  expect(audio.play).toHaveBeenCalledTimes(1);
  await music.press();
  expect(audio.play.mock.lastCall?.[1].offset).toBe(2);
});

test('pagehide clears the session and stale async or audio work cannot resume it', async () => {
  const { audio, music, watcher, hide, end } = setup('finale');
  const asset = Promise.withResolvers<void>();
  audio.load.mockReturnValueOnce(asset.promise);
  const pending = music.press();
  await flushPlayback();
  window.dispatchEvent(new Event('pagehide'));
  await pending;
  expect(music.getStatus()).toBe('idle');
  expect(audio.close).toHaveBeenCalledTimes(1);
  expect(watcher.stop).toHaveBeenCalledTimes(1);
  window.dispatchEvent(new Event('pageshow'));
  asset.resolve();
  hide(true);
  hide(false);
  await flushPlayback();
  expect(audio.play).not.toHaveBeenCalled();
  expect(audio.pause).not.toHaveBeenCalled();

  await music.press();
  music.reset();
  end();
  expect(music.getStatus()).toBe('idle');
  expect(audio.play.mock.calls.map(([track]) => track)).toEqual(['waltz']);
  expect(audio.close).toHaveBeenCalledTimes(2);
});

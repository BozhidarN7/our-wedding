export type MusicTrack = 'opening' | 'waltz' | 'coda';

type Playback = {
  offset: number;
  loop: boolean;
  onEnd: () => void;
};

type Voice = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  start: number;
  end: number;
  offset: number;
  duration: number;
};

const transition = 0.11;

function withDeadline<T>(
  run: (signal: AbortSignal) => Promise<T>,
  lifetime: AbortSignal,
  ms: number,
): Promise<T> {
  const request = new AbortController();
  const abort = () => request.abort();
  lifetime.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, ms);
  const canceled = new Promise<never>((_, reject) => {
    request.signal.addEventListener(
      'abort',
      () => reject(new Error('Audio request canceled')),
      { once: true },
    );
  });
  if (lifetime.aborted) abort();
  // Even resume and decode, which cannot be aborted, stop holding up the caller.
  return Promise.race([canceled, run(request.signal)]).finally(() => {
    clearTimeout(timer);
    lifetime.removeEventListener('abort', abort);
  });
}

export function openMusicAudio(onInterrupted: () => void) {
  const Audio =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Audio) throw new Error('Web Audio is not available');

  const context = new Audio();
  const output = context.createGain();
  output.gain.value = 0.4;
  output.connect(context.destination);
  const lifetime = new AbortController();
  const buffers = new Map<MusicTrack, AudioBuffer>();
  const downloads = new Map<MusicTrack, Promise<void>>();
  let current: Voice | undefined;
  let fading: { voice: Voice; until: number } | undefined;
  let hasRun = context.state === 'running';

  function stateChanged() {
    if (context.state === 'running') hasRun = true;
    else if (hasRun) onInterrupted();
  }
  context.addEventListener('statechange', stateChanged);

  function load(track: MusicTrack) {
    if (buffers.has(track)) return Promise.resolve();
    const download = downloads.get(track);
    if (download) return download;

    const pending = withDeadline(
      async (signal) => {
        const response = await fetch(`/music/${track}.flac`, { signal });
        if (!response.ok) throw new Error('Could not load the score');
        const bytes = await response.arrayBuffer();
        if (signal.aborted) throw new Error('Audio request canceled');
        return context.decodeAudioData(bytes);
      },
      lifetime.signal,
      15_000,
    )
      .then((buffer) => {
        if (!lifetime.signal.aborted) buffers.set(track, buffer);
      })
      .finally(() => downloads.delete(track));
    downloads.set(track, pending);
    return pending;
  }

  function disconnect({ source, gain }: Voice) {
    source.onended = null;
    source.disconnect();
    gain.disconnect();
  }

  function cut(voice: Voice) {
    disconnect(voice);
    voice.source.stop();
  }

  function pause() {
    let position = 0;
    if (current) {
      const elapsed = Math.max(0, context.currentTime - current.start);
      position = current.offset + elapsed;
      position = current.source.loop
        ? position % current.duration
        : Math.min(position, current.duration);
      cut(current);
      current = undefined;
    }
    if (fading) {
      cut(fading.voice);
      fading = undefined;
    }
    return position;
  }

  function fadeCurrent(now: number) {
    const voice = current;
    current = undefined;
    if (!voice) return;
    if (voice.start >= now || voice.end <= now) {
      // A subsequent jump can cancel a queued source before it makes any sound.
      cut(voice);
      return;
    }
    if (fading) cut(fading.voice);

    const until = Math.min(now + transition, voice.end);
    const ramp = Math.min(transition, (voice.end - voice.start) / 2);
    const volume = Math.min(
      1,
      (now - voice.start) / ramp,
      (voice.end - now) / ramp,
    );
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(volume, now);
    voice.gain.gain.linearRampToValueAtTime(0, until);
    voice.source.stop(until);
    fading = { voice, until };
  }

  function play(track: MusicTrack, { offset, loop, onEnd }: Playback) {
    const buffer = buffers.get(track);
    if (!buffer) throw new Error('Score is not decoded');

    const now = context.currentTime;
    fadeCurrent(now);
    const start = Math.max(now, fading?.until ?? now);
    const duration = buffer.duration;
    const position = loop ? offset % duration : Math.min(offset, duration);
    const end = loop ? Infinity : start + (duration - position);
    const ramp = Math.min(transition, (end - start) / 2);
    const source = context.createBufferSource();
    const gain = context.createGain();
    const voice = { source, gain, start, end, offset: position, duration };
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain);
    gain.connect(output);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + ramp);
    if (!loop) {
      gain.gain.setValueAtTime(1, end - ramp);
      gain.gain.linearRampToValueAtTime(0, end);
    }

    source.onended = () => {
      disconnect(voice);
      if (fading?.voice === voice) fading = undefined;
      if (current !== voice) return;
      current = undefined;
      onEnd();
    };
    source.start(start, position);
    current = voice;
  }

  return {
    async resume() {
      // Call resume synchronously in the press, not after fetching or decoding.
      await withDeadline(async () => context.resume(), lifetime.signal, 3_000);
      if (context.state !== 'running') throw new Error('Audio is blocked');
      hasRun = true;
    },
    load,
    play,
    pause,
    close() {
      context.removeEventListener('statechange', stateChanged);
      lifetime.abort();
      pause();
      output.disconnect();
      buffers.clear();
      if (context.state !== 'closed') void context.close().catch(() => {});
    },
  };
}

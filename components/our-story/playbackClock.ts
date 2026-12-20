export type PlaybackClock = {
  now: () => number;
  // Request one asynchronous frame; return its cancellation function.
  requestFrame: (callback: () => void) => () => void;
};

export const browserClock: PlaybackClock = {
  now: () => performance.now(),
  requestFrame(callback) {
    const id = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(id);
  },
};

export function isHidden() {
  return typeof document !== 'undefined' && document.hidden;
}

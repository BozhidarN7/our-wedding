import type { gsap } from 'gsap';
import type { StoryPlayback } from './playbackController';

// Bind a timeline owned by one mounted scene. Use explicit start/end values
// and no callbacks for story state; the scene can be entered at any position.
export function followStoryAnimation(
  playback: StoryPlayback,
  intervalId: string,
  animation: gsap.core.Timeline,
) {
  animation.pause();

  function renderFrame() {
    if (playback.getSnapshot().status === 'exited') {
      dispose();
      return;
    }
    const frame = playback.getFrame();
    if (frame?.interval.id !== intervalId) return;
    const { startMs, endMs } = frame.interval;
    animation.totalProgress(frame.elapsedMs / (endMs - startMs), true);
  }

  const unsubscribe = playback.subscribeFrame(renderFrame);
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    unsubscribe();
    animation.revert();
  }

  renderFrame();
  return dispose;
}

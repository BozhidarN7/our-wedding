export function createPlaybackPreparation() {
  let active: AbortController | undefined;
  let shouldPlay = true;

  function cancel() {
    const previous = active;
    active = undefined;
    previous?.abort();
  }

  return {
    cancel,
    wantsToPlay: () => !!active && shouldPlay,
    setPlay(intent: boolean) {
      if (active) shouldPlay = intent;
    },
    begin(attempt: AbortController, intent: boolean) {
      cancel();
      active = attempt;
      shouldPlay = intent;
    },
    async wait(
      attempt: AbortController,
      ready: () => Promise<void>,
      onReady: (play: boolean) => void,
      onRejected: (play: boolean) => void,
    ) {
      if (active !== attempt) return;
      try {
        await ready();
      } catch {
        if (active === attempt) {
          active = undefined;
          onRejected(shouldPlay);
        }
        return;
      }
      if (active !== attempt) return;
      active = undefined;
      onReady(shouldPlay);
    },
  };
}

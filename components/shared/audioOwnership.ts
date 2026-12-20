let owner: (() => void) | undefined;

export function claimAudio(stop: () => void) {
  const previous = owner;
  owner = stop;
  previous?.();
  return () => {
    if (owner === stop) owner = undefined;
  };
}

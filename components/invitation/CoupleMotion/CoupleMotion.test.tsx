import { act, cleanup, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CoupleMotion } from './CoupleMotion';
import { type StoryProfile, wideStoryQuery } from './storyTimeline';

const scene = vi.hoisted(() =>
  vi.fn(
    ({
      entrance,
      asset,
      onClasp,
      onFrame,
      onFailure,
      profile,
    }: {
      entrance: { current: number | null };
      asset: { current: unknown };
      onClasp: () => void;
      onFrame: () => void;
      onFailure: () => void;
      profile: StoryProfile;
    }) => ({ entrance, asset, onClasp, onFrame, onFailure, profile }),
  ),
);

vi.mock('next/dynamic', () => ({
  default: () =>
    function MockScene(props: Parameters<typeof scene>[0]) {
      scene(props);
      useEffect(() => {
        lifecycle.push(`mount ${props.profile}`);
        return () => {
          lifecycle.push(`release ${props.profile}`);
        };
      }, [props.profile]);
      return <canvas />;
    },
}));

const motion = Object.assign(new EventTarget(), { matches: false });
const layout = Object.assign(new EventTarget(), { matches: false });
const connection = Object.assign(new EventTarget(), { saveData: false });
let proximity: IntersectionObserverCallback;
const observe = vi.fn();
const lifecycle: string[] = [];

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) =>
    query === wideStoryQuery ? layout : motion,
  );
  vi.stubGlobal('ResizeObserver', class {});
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(
        callback: IntersectionObserverCallback,
        options: IntersectionObserverInit,
      ) {
        expect(options.rootMargin).toBe('200px');
        proximity = callback;
      }

      observe = observe;
      disconnect() {}
    },
  );
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: connection,
  });
});

afterEach(() => {
  cleanup();
  scene.mockClear();
  observe.mockClear();
  lifecycle.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, 'connection');
  motion.matches = false;
  layout.matches = false;
  connection.saveData = false;
});

function renderPreview() {
  return render(
    <CoupleMotion>
      <div data-couple-opening />
      <div data-couple-stage />
    </CoupleMotion>,
  );
}

function setNear(near: boolean, bottom = 500) {
  act(() =>
    proximity(
      [
        {
          isIntersecting: near,
          boundingClientRect: { bottom },
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    ),
  );
}

test('defers the scene until the story is near and shows only a completed frame', () => {
  const { container } = renderPreview();
  const stage = container.querySelector('[data-couple-stage]')!;
  expect(observe).toHaveBeenCalledWith(stage.parentElement);
  setNear(false);
  expect(scene).not.toHaveBeenCalled();
  setNear(true);
  expect(stage.querySelector('[data-frame="pending"] canvas')).not.toBeNull();

  act(() => scene.mock.lastCall?.[0].onFrame());
  const canvas = container.querySelector('[data-frame="ready"] canvas');
  expect(canvas).not.toBeNull();
  expect(container.querySelector('[data-couple-unavailable]')).toBeNull();

  setNear(false, -200);
  expect(container.querySelector('canvas')).toBe(canvas);
});

test('keeps the handclasp cue on the story when the scene is reframed', () => {
  const { container } = renderPreview();
  setNear(true);
  const sceneCallbacks = scene.mock.lastCall![0];
  act(() => sceneCallbacks.onFrame());
  expect(container.querySelector('[data-couple-clasped]')).toBeNull();

  act(() => sceneCallbacks.onClasp());
  const story = container.querySelector('[data-couple-clasped]');
  expect(story).not.toBeNull();

  act(() => {
    layout.matches = true;
    layout.dispatchEvent(new Event('change'));
  });
  expect(container.querySelector('[data-couple-clasped]')).toBe(story);
});

test.each([
  [true, 2400],
  [false, -200],
])(
  'loads a restored compact scene independently of the opening (story intersecting: %s)',
  (intersecting, bottom) => {
    const { container } = renderPreview();
    setNear(intersecting, bottom);
    expect(
      container.querySelector('[data-couple-stage] canvas'),
    ).not.toBeNull();
  },
);

test('starts the hero despite an old pause preference and honors reduced motion', () => {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (key === 'wedding-couple-motion' ? 'off' : null),
  });
  const { container } = renderPreview();
  expect(scene).not.toHaveBeenCalled();

  setNear(true);
  expect(container.querySelector('[data-couple-stage] canvas')).not.toBeNull();

  act(() => {
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
  });
  expect(container.querySelector('canvas')).toBeNull();
  expect(
    container.querySelector('[data-couple-unavailable="reduced-motion"]'),
  ).not.toBeNull();
});

test('does not attempt the scene while Save-Data is enabled', () => {
  connection.saveData = true;
  const { container } = renderPreview();
  expect(
    container.querySelector('[data-couple-unavailable="fallback"]'),
  ).not.toBeNull();
  expect(observe).not.toHaveBeenCalled();
  expect(scene).not.toHaveBeenCalled();
});

test('collapses the opening when the required browser APIs are missing', () => {
  vi.stubGlobal('ResizeObserver', undefined);
  const { container } = renderPreview();
  expect(container.querySelector('[data-couple-unavailable]')).not.toBeNull();
  expect(observe).not.toHaveBeenCalled();
  expect(scene).not.toHaveBeenCalled();
});

test('stops in a hidden tab and waits for a new frame on return', () => {
  const { container } = renderPreview();
  setNear(true);
  const firstScene = scene.mock.lastCall?.[0];
  expect(firstScene?.entrance.current).toBeNull();
  act(() => {
    firstScene!.entrance.current = -800;
    firstScene!.onFrame();
  });
  expect(container.querySelector('[data-frame="ready"] canvas')).not.toBeNull();

  const hidden = vi.spyOn(document, 'hidden', 'get');
  hidden.mockReturnValue(true);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(container.querySelector('canvas')).toBeNull();
  expect(container.querySelector('[data-couple-unavailable]')).toBeNull();

  hidden.mockReturnValue(false);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(
    container.querySelector('[data-frame="pending"] canvas'),
  ).not.toBeNull();
  expect(scene.mock.lastCall?.[0].entrance.current).toBe(-800);
});

test.each(['startup failure', 'timeout', 'failure after first frame'])(
  'switches to the static fallback after %s',
  (failure) => {
    vi.useFakeTimers();
    const { container } = renderPreview();
    setNear(true);
    const callbacks = scene.mock.lastCall![0];
    if (failure === 'failure after first frame') {
      act(() => callbacks.onFrame());
      expect(container.querySelector('[data-frame="ready"]')).not.toBeNull();
    }
    const renderCount = scene.mock.calls.length;

    act(() => {
      if (failure === 'timeout') vi.advanceTimersByTime(8000);
      else callbacks.onFailure();
    });
    act(() => callbacks.onFrame());
    expect(scene).toHaveBeenCalledTimes(renderCount);
    expect(container.querySelector('canvas')).toBeNull();
    expect(
      container.querySelector('[data-couple-unavailable="fallback"]'),
    ).not.toBeNull();
  },
);

test('releases the old scene before switching profiles in the same host', () => {
  const { container } = renderPreview();
  const stage = container.querySelector('[data-couple-stage]')!;
  setNear(true);
  expect(stage.querySelectorAll('canvas')).toHaveLength(1);
  const first = scene.mock.lastCall![0];
  expect(first.profile).toBe('compact');
  act(() => {
    first.entrance.current = -800;
    first.onFrame();
  });

  act(() => {
    layout.matches = true;
    layout.dispatchEvent(new Event('change'));
  });
  expect(stage.querySelectorAll('canvas')).toHaveLength(1);
  expect(stage.querySelector('[data-frame="pending"] canvas')).not.toBeNull();
  expect(lifecycle).toEqual(['mount compact', 'release compact', 'mount wide']);
  expect(scene.mock.lastCall?.[0].asset).toBe(first.asset);
  expect(scene.mock.lastCall?.[0].entrance.current).toBe(-800);
  expect(observe).toHaveBeenCalledTimes(1);
});

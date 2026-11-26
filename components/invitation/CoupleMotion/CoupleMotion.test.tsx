import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CoupleMotion } from './CoupleMotion';

const scene = vi.hoisted(() =>
  vi.fn(
    ({
      entrance,
      onFrame,
      onFailure,
      slot,
    }: {
      entrance: { current: number | null };
      onFrame: () => void;
      onFailure: () => void;
      slot: string;
    }) => ({ entrance, onFrame, onFailure, slot }),
  ),
);

vi.mock('next/dynamic', () => ({
  default: () =>
    function MockScene(props: Parameters<typeof scene>[0]) {
      scene(props);
      return <canvas />;
    },
}));

const motion = Object.assign(new EventTarget(), { matches: false });
const layout = Object.assign(new EventTarget(), { matches: false });
const connection = Object.assign(new EventTarget(), { saveData: false });
let proximity: IntersectionObserverCallback;

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) =>
    query.includes('min-width') ? layout : motion,
  );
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

      observe() {}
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
      <div data-couple-slot="hero" />
      <div data-couple-slot="wide" />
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

test('shows only a completed scene and keeps the canvas after the portrait scrolls offscreen', () => {
  const { container } = renderPreview();
  setNear(false);
  expect(scene).not.toHaveBeenCalled();
  setNear(true);
  expect(
    container.querySelector('[data-frame="pending"] canvas'),
  ).not.toBeNull();

  act(() => scene.mock.lastCall?.[0].onFrame());
  const canvas = container.querySelector('[data-frame="ready"] canvas');
  expect(canvas).not.toBeNull();

  setNear(false, -200);
  expect(container.querySelector('canvas')).toBe(canvas);
});

test('loads the compact scene at a restored scroll position below the portrait', () => {
  const { container } = renderPreview();
  setNear(false, -200);
  expect(
    container.querySelector('[data-couple-slot="hero"] canvas'),
  ).not.toBeNull();
});

test('starts the hero despite an old pause preference and honors reduced motion', () => {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (key === 'wedding-couple-motion' ? 'off' : null),
  });
  const { container } = renderPreview();
  expect(scene).not.toHaveBeenCalled();

  setNear(true);
  expect(
    container.querySelector('[data-couple-slot="hero"] canvas'),
  ).not.toBeNull();

  act(() => {
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
  });
  expect(container.querySelector('canvas')).toBeNull();
});

test('does not attempt the scene while Save-Data is enabled', () => {
  connection.saveData = true;
  renderPreview();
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

  hidden.mockReturnValue(false);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  setNear(true);
  expect(
    container.querySelector('[data-frame="pending"] canvas'),
  ).not.toBeNull();
  expect(scene.mock.lastCall?.[0].entrance.current).toBe(-800);
});

test.each(['asset failure', 'timeout'])(
  'removes the hero scene after %s without showing a poster',
  (failure) => {
    vi.useFakeTimers();
    const { container } = renderPreview();
    setNear(true);
    const callbacks = scene.mock.lastCall?.[0];
    expect(callbacks).toBeDefined();

    act(() => {
      if (failure === 'timeout') vi.advanceTimersByTime(8000);
      else callbacks?.onFailure();
    });
    act(() => callbacks?.onFrame());
    expect(scene).toHaveBeenCalledTimes(1);
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('[data-couple-slot="hero"] img')).toBeNull();
  },
);

test('switches between the compact portrait and wide stage without duplicating canvases', () => {
  const { container } = renderPreview();
  setNear(true);
  expect(container.querySelectorAll('canvas')).toHaveLength(1);
  expect(scene.mock.lastCall?.[0].slot).toBe('hero');

  act(() => {
    layout.matches = true;
    layout.dispatchEvent(new Event('change'));
  });
  setNear(true);
  expect(container.querySelectorAll('canvas')).toHaveLength(1);
  expect(scene.mock.lastCall?.[0].slot).toBe('wide');
});

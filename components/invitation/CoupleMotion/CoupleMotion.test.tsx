import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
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
      entrance: { current: number };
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
const preferenceKey = 'wedding-couple-motion';
const storageDescriptor = Object.getOwnPropertyDescriptor(
  window,
  'localStorage',
);
let proximity: IntersectionObserverCallback;
let visibility: IntersectionObserverCallback;
const decoders = new Map<string, () => void>();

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
        if (options.rootMargin) {
          expect(options.rootMargin).toBe('200px');
          proximity = callback;
        } else visibility = callback;
      }

      observe() {}
      disconnect() {}
    },
  );
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: connection,
  });
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  });
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value(this: HTMLImageElement) {
      return new Promise<void>((resolve) => {
        decoders.set(this.parentElement!.dataset.coupleSlot!, resolve);
      });
    },
  });
});

afterEach(() => {
  cleanup();
  scene.mockClear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, 'connection');
  Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
  if (storageDescriptor)
    Object.defineProperty(window, 'localStorage', storageDescriptor);
  else Reflect.deleteProperty(window, 'localStorage');
  motion.matches = false;
  layout.matches = false;
  connection.saveData = false;
  decoders.clear();
});

function renderPreview() {
  return render(
    <CoupleMotion>
      {['hero', 'arrival', 'closing', 'wide'].map((slot) => (
        <div key={slot} data-couple-slot={slot}>
          {/* eslint-disable-next-line @next/next/no-img-element -- match the decorative hero still */}
          <img src="/couple/dance.webp" alt="" />
        </div>
      ))}
      <span data-couple-control />
    </CoupleMotion>,
  );
}

function decode(slot = 'hero') {
  decoders.get(slot)?.();
}

function intersect(
  observer: IntersectionObserverCallback,
  ratio: number,
  slot: string,
) {
  act(() =>
    observer(
      [
        {
          target: document.querySelector(`[data-couple-slot="${slot}"]`),
          isIntersecting: ratio > 0,
          intersectionRatio: ratio,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    ),
  );
}

function setNear(near: boolean, slot = 'hero') {
  intersect(proximity, Number(near), slot);
}

test('waits for the poster and proximity, and shows only a completed scene', async () => {
  const { container } = renderPreview();
  setNear(true);
  expect(scene).not.toHaveBeenCalled();
  await act(async () => decode());
  expect(
    container.querySelector('[data-frame="pending"] canvas'),
  ).not.toBeNull();
  const still = container.querySelector('[data-couple-slot="hero"] img');
  expect(still?.getAttribute('src')).toBe('/couple/dance.webp');

  act(() => scene.mock.lastCall?.[0].onFrame());
  expect(container.querySelector('[data-frame="ready"] canvas')).not.toBeNull();
  expect(still?.isConnected).toBe(true);

  setNear(false);
  expect(container.querySelector('canvas')).toBeNull();
  setNear(true);
  expect(
    container.querySelector('[data-frame="pending"] canvas'),
  ).not.toBeNull();
});

test('honors stored pause, manual pause, and mid-visit reduced motion', async () => {
  window.localStorage.setItem(preferenceKey, 'off');
  const { container } = renderPreview();
  expect(scene).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Включи анимацията' }));
  setNear(true);
  await act(async () => decode());
  expect(container.querySelector('canvas')).not.toBeNull();
  expect(window.localStorage.getItem(preferenceKey)).toBe('on');
  fireEvent.click(screen.getByRole('button', { name: 'Спри анимацията' }));
  expect(container.querySelector('canvas')).toBeNull();
  expect(window.localStorage.getItem(preferenceKey)).toBe('off');
  fireEvent.click(screen.getByRole('button', { name: 'Включи анимацията' }));
  setNear(true);
  await act(async () => decode());

  act(() => {
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
  });
  expect(container.querySelector('canvas')).toBeNull();
  expect(window.localStorage.getItem(preferenceKey)).toBe('on');
});

test('does not attempt the scene while Save-Data is enabled', async () => {
  connection.saveData = true;
  renderPreview();
  expect(scene).not.toHaveBeenCalled();
  expect(window.localStorage.getItem(preferenceKey)).toBeNull();
});

test('stops in a hidden tab and waits for a new frame on return', async () => {
  const { container } = renderPreview();
  setNear(true);
  await act(async () => decode());
  const firstScene = scene.mock.lastCall?.[0];
  expect(firstScene?.entrance.current).toBe(0);
  act(() => {
    firstScene!.entrance.current = 1600;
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
  await act(async () => decode());
  expect(
    container.querySelector('[data-frame="pending"] canvas'),
  ).not.toBeNull();
  expect(scene.mock.lastCall?.[0].entrance.current).toBe(1600);
});

test.each(['asset failure', 'timeout'])(
  'keeps the poster for the visit after %s',
  async (failure) => {
    vi.useFakeTimers();
    const { container } = renderPreview();
    setNear(true);
    await act(async () => decode());
    const callbacks = scene.mock.lastCall?.[0];
    expect(callbacks).toBeDefined();

    act(() => {
      if (failure === 'timeout') vi.advanceTimersByTime(8000);
      else callbacks?.onFailure();
    });
    act(() => callbacks?.onFrame());
    expect(scene).toHaveBeenCalledTimes(1);
    expect(container.querySelector('canvas')).toBeNull();
    expect(
      container.querySelector('[data-couple-slot="hero"] img'),
    ).not.toBeNull();
  },
);

test('hands the only canvas from hero to arrival to closing and switches profiles', async () => {
  const { container } = renderPreview();
  for (const slot of ['hero', 'arrival', 'closing']) {
    setNear(true, slot);
    intersect(visibility, 0.75, slot);
    await act(async () => decode(slot));
    expect(container.querySelectorAll('canvas')).toHaveLength(1);
    expect(scene.mock.lastCall?.[0].slot).toBe(slot);
    intersect(visibility, 0, slot);
    setNear(false, slot);
  }

  act(() => {
    layout.matches = true;
    layout.dispatchEvent(new Event('change'));
  });
  setNear(true, 'wide');
  await act(async () => decode('wide'));
  expect(container.querySelectorAll('canvas')).toHaveLength(1);
  expect(scene.mock.lastCall?.[0].slot).toBe('wide');
});

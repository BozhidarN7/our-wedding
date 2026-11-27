import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { watchMusicChapter } from './musicChapter';
import { wideStoryQuery } from '@/components/invitation/CoupleMotion/storyTimeline';

type MediaQuery = EventTarget & { matches: boolean };

let scroll: number;
let viewport: number;
let pageHeight: number;
let letterTop: number;
let layout: MediaQuery;
let motion: MediaQuery;
let fonts: EventTarget;
let finishFonts: () => void;
let opening: HTMLElement;
let letter: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
  });
  scroll = 0;
  viewport = 800;
  pageHeight = 3800;
  letterTop = 1000;
  layout = Object.assign(new EventTarget(), { matches: false });
  motion = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', (query: string) =>
    query === wideStoryQuery ? layout : motion,
  );
  fonts = new EventTarget();
  const ready = new Promise<void>((resolve) => {
    finishFonts = resolve;
  });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: Object.assign(fonts, { ready }),
  });
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scroll);
  vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => viewport);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(
    () => pageHeight,
  );
  document.body.innerHTML = `
    <main>
      <div data-couple-opening></div>
      <h2 data-invitation-letter>Invitation</h2>
      <details><summary>FAQ</summary></details>
    </main>
  `;
  opening = document.querySelector<HTMLElement>('[data-couple-opening]')!;
  letter = document.querySelector<HTMLElement>('[data-invitation-letter]')!;
  vi.spyOn(opening, 'getBoundingClientRect').mockImplementation(() =>
    motion.matches || opening.closest('[data-couple-unavailable]')
      ? new DOMRect()
      : new DOMRect(0, 700 - scroll, 350, 300),
  );
  vi.spyOn(letter, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, letterTop - scroll, 350, 40),
  );
});

afterEach(() => {
  stop?.();
  stop = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'fonts');
  document.body.replaceChildren();
});

function watch() {
  const onChapter = vi.fn();
  const watcher = watchMusicChapter(onChapter);
  stop = watcher.stop;
  return { ...watcher, onChapter };
}

test('reads freshly measured compact boundaries without synchronously notifying', () => {
  const { read, onChapter } = watch();

  scroll = 279;
  expect(read()).toBe('welcome');
  scroll = 280;
  expect(read()).toBe('dance');
  scroll = 2279;
  expect(read()).toBe('dance');
  scroll = 2280;
  expect(read()).toBe('finale');

  pageHeight = 4100;
  expect(read()).toBe('dance');
  expect(onChapter).not.toHaveBeenCalled();
});

test.each([
  ['wide', 296],
  ['hidden', 200],
  ['absent', 200],
] as const)(
  'uses the letter and page extent when the spacer is %s',
  (profile, turn) => {
    layout.matches = profile === 'wide';
    if (profile === 'hidden') opening.style.visibility = 'hidden';
    if (profile === 'absent') opening.remove();
    scroll = turn - 1;
    const { read, onChapter } = watch();

    expect(read()).toBe('welcome');
    scroll = turn;
    expect(read()).toBe('dance');
    scroll = 2280;
    expect(read()).toBe('finale');
    expect(onChapter).not.toHaveBeenCalled();
  },
);

test('coalesces scroll samples and only notifies on a change from the initial chapter', () => {
  scroll = 1200;
  const { onChapter } = watch();
  const letterRect = vi.mocked(letter.getBoundingClientRect);
  letterRect.mockClear();

  scroll = 1300;
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersToNextFrame();
  expect(onChapter).not.toHaveBeenCalled();

  scroll = 0;
  window.dispatchEvent(new Event('scroll'));
  scroll = 2500;
  window.dispatchEvent(new Event('scroll'));
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([['finale']]);

  scroll = 0;
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([['finale'], ['welcome']]);
  expect(letterRect).not.toHaveBeenCalled();
});

test('refreshes after CSS or WebGL fallback changes without ResizeObserver', async () => {
  vi.stubGlobal('ResizeObserver', undefined);
  scroll = 250;
  const { onChapter } = watch();

  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([['dance']]);

  motion.matches = false;
  motion.dispatchEvent(new Event('change'));
  vi.advanceTimersToNextFrame();
  opening.parentElement!.setAttribute('data-couple-unavailable', '');
  await Promise.resolve();
  vi.advanceTimersToNextFrame();

  layout.matches = true;
  layout.dispatchEvent(new Event('change'));
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([
    ['dance'],
    ['welcome'],
    ['dance'],
    ['welcome'],
  ]);
});

test.each([
  'resize',
  'hashchange',
  'popstate',
  'pageshow',
  'toggle',
  'load',
  'loadingdone',
])('refreshes changed geometry after %s without scrolling', (event) => {
  scroll = 2280;
  const { onChapter } = watch();
  pageHeight = 4100;
  const target =
    event === 'loadingdone'
      ? fonts
      : event === 'toggle' || event === 'load'
        ? document.querySelector('details')!
        : window;

  target.dispatchEvent(new Event(event));
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([['dance']]);
});

test('refreshes on observed resize and font readiness', async () => {
  let notifyResize: (() => void) | undefined;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        notifyResize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  scroll = 2280;
  const { onChapter } = watch();

  pageHeight = 4100;
  notifyResize?.();
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([['dance']]);

  viewport = 1000;
  finishFonts();
  await Promise.resolve();
  vi.advanceTimersToNextFrame();
  expect(onChapter.mock.calls).toEqual([['dance'], ['finale']]);
});

test('stop cancels pending samples and ignores events and font readiness', async () => {
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect = disconnect;
    },
  );
  const { onChapter, stop } = watch();

  scroll = 2700;
  window.dispatchEvent(new Event('scroll'));
  expect(vi.getTimerCount()).toBe(1);
  stop();
  expect(vi.getTimerCount()).toBe(0);
  expect(disconnect).toHaveBeenCalledOnce();

  layout.dispatchEvent(new Event('change'));
  window.dispatchEvent(new Event('popstate'));
  document.querySelector('details')!.dispatchEvent(new Event('toggle'));
  fonts.dispatchEvent(new Event('loadingdone'));
  opening.remove();
  finishFonts();
  await Promise.resolve();
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersToNextFrame();
  expect(onChapter).not.toHaveBeenCalled();
});

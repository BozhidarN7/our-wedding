import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import type { ComponentProps } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { CompositionPreview } from './CompositionPreview';
import { compositionPreviewFixture } from './compositionFixture';
import { compileTimeline } from '@/components/our-story/timeline';

const timeline = compileTimeline(compositionPreviewFixture);
const beatStart = (id: string) =>
  timeline.intervals.find((interval) => interval.id === id)!.startMs;
const button = (name: string) => screen.getByRole('button', { name });
const page = () => screen.getByRole('article');
const selectedPhoto = () =>
  page().querySelector('[data-inspected]')?.getAttribute('data-asset');
const position = () =>
  (screen.getByRole('slider') as HTMLInputElement).valueAsNumber;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderOnBeat(
  beat: string,
  offset = 0,
  props: ComponentProps<typeof CompositionPreview> = {},
) {
  const url = location.href;
  history.replaceState(null, '', `?beat=${beat}&ms=${offset}`);
  let now = 1000;
  let frame: FrameRequestCallback | undefined;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frame = callback;
    return 1;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frame = undefined;
  });
  render(<CompositionPreview {...props} />);
  history.replaceState(null, '', url);
  fireEvent.click(button('Пусни'));
  return (ms: number) => {
    now += ms;
    const paint = frame;
    frame = undefined;
    act(() => paint?.(now));
  };
}

it('freezes the live composition before browsing, then closes and resumes from the recovered montage shot', () => {
  const advance = renderOnBeat('proof-montage.first');
  advance(1225);
  fireEvent.click(button('Пауза'));
  const frozenStyle = page().getAttribute('style');
  expect(page().hasAttribute('data-settled')).toBe(false);
  expect(position()).toBe(beatStart('proof-montage.match') + 225);
  advance(4000);
  expect(page().getAttribute('style')).toBe(frozenStyle);
  expect(position()).toBe(beatStart('proof-montage.match') + 225);

  const trigger = button('Разгледай снимките');
  trigger.focus();
  fireEvent.click(trigger);
  expect(selectedPhoto()).toBe('chart-2');
  expect(document.activeElement).toBe(button('Затвори прегледа'));
  const previous = button('Предишна снимка');
  previous.focus();
  fireEvent.keyDown(previous, { key: 'ArrowLeft' });
  expect(selectedPhoto()).toBe('chart-1');
  expect(previous.getAttribute('aria-disabled')).toBe('true');
  expect(document.activeElement).toBe(previous);
  fireEvent.keyDown(previous, { key: 'Escape' });
  expect(document.activeElement).toBe(trigger);
  expect(selectedPhoto()).toBeUndefined();
  expect(page().hasAttribute('data-settled')).toBe(true);
  expect(position()).toBe(beatStart('proof-montage.first'));

  fireEvent.click(button('Продължи'));
  expect(page().hasAttribute('data-settled')).toBe(false);
  expect(position()).toBe(beatStart('proof-montage.first'));
  advance(1000);
  expect(page().dataset.beat).toBe('proof-montage.match');
});

it('exposes named controls, selects distinct grouped photos at one position, and keeps page navigation available', async () => {
  const agent = createAgent();
  renderOnBeat('proof-scrapbook.full', 250);
  fireEvent.click(button('Пауза'));
  vi.restoreAllMocks();
  expect(
    agent
      .snapshot()
      .some(
        ({ label, actions }) =>
          label === 'Разгледай снимките' && actions.includes('press'),
      ),
  ).toBe(true);
  await act(async () => {
    const result = await agent.act({
      steps: [{ ref: 'Разгледай снимките', action: 'press' }],
    });
    expect(result.ok).toBe(true);
  });
  expect(selectedPhoto()).toBe('chart-3');
  expect(screen.getByRole('status').textContent).toContain('Снимка 3 от 4');
  const groupedPosition = position();
  const next = button('Следваща снимка');
  fireEvent.click(next);
  expect(selectedPhoto()).toBe('chart-4');
  expect(position()).toBe(groupedPosition);
  expect(screen.getByRole('status').textContent).toContain('Тестова карта Г');
  expect(next.getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(next);
  expect(selectedPhoto()).toBe('chart-4');

  const nextPage = button('Следваща страница');
  fireEvent.click(nextPage);
  expect(document.activeElement).toBe(nextPage);
  expect(page().dataset.beat).toBe('proof-montage.first');
  expect(screen.queryByRole('button', { name: 'Затвори прегледа' })).toBeNull();
  expect(button('Продължи')).toBeTruthy();
  fireEvent.click(button('Предишна страница'));
  expect(page().dataset.beat).toBe('proof-scrapbook.one');
  fireEvent.click(button('Разгледай снимките'));
  expect(selectedPhoto()).toBe('chart-1');
});

it('lands on a readable page at its authored start after a paused manual turn', () => {
  renderOnBeat('c01-p04-birthday.portrait');
  fireEvent.click(button('Пауза'));
  fireEvent.click(button('Предишна страница'));
  expect(page().dataset.beat).toBe('c01-p01-note.land');
  expect(page().hasAttribute('data-settled')).toBe(true);
  expect(position()).toBe(beatStart('c01-p01-note.land'));
  expect(
    screen.queryByRole('button', { name: 'Разгледай снимките' }),
  ).toBeNull();
});

it('keeps the visual start independent of the named sound control when the browser blocks audio', async () => {
  const agent = createAgent();
  const audio = document.createElement('audio');
  const play = vi
    .spyOn(audio, 'play')
    .mockRejectedValue(
      new DOMException('Autoplay is blocked', 'NotAllowedError'),
    );
  vi.spyOn(audio, 'load').mockImplementation(() => {});
  vi.spyOn(audio, 'pause').mockImplementation(() => {});
  vi.stubGlobal('Audio', function () {
    return audio;
  });
  const advance = renderOnBeat('c01-p04-birthday.cake', 0, {
    resolveScore: () => ({ src: '/score.ogg' }),
  });
  const sound = button('Музика');
  expect(sound.getAttribute('aria-pressed')).toBe('false');
  expect(play).not.toHaveBeenCalled();
  expect(
    agent.snapshot().find(({ label }) => label === 'Музика')?.actions,
  ).toContain('press');
  fireEvent.click(sound);
  await screen.findByText(/Браузърът блокира звука/);
  expect(play).toHaveBeenCalledOnce();
  expect(sound.getAttribute('aria-pressed')).toBe('false');
  expect(button('Пауза')).toBeTruthy();
  advance(900);
  expect(position()).toBe(16_900);
});

it('does not offer or start audio in the default composition preview', () => {
  const createAudio = vi.fn();
  vi.stubGlobal('Audio', createAudio);
  const advance = renderOnBeat('c01-p04-birthday.cake');
  advance(900);
  expect(position()).toBe(16_900);
  expect(
    screen.queryByRole('button', { name: /Музика|Тестов звук/ }),
  ).toBeNull();
  expect(createAudio).not.toHaveBeenCalled();
});

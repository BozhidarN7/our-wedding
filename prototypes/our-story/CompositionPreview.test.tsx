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

it('freezes the live composition and resumes from the exact position', () => {
  const advance = renderOnBeat('proof-montage.first');
  advance(1225);
  fireEvent.click(button('Пауза'));
  const frozenStyle = page().getAttribute('style');
  expect(page().hasAttribute('data-settled')).toBe(false);
  expect(position()).toBe(beatStart('proof-montage.match') + 225);
  advance(4000);
  expect(page().getAttribute('style')).toBe(frozenStyle);
  expect(position()).toBe(beatStart('proof-montage.match') + 225);

  expect(
    screen.queryByRole('button', { name: 'Разгледай снимките' }),
  ).toBeNull();
  fireEvent.click(button('Продължи'));
  expect(page().hasAttribute('data-settled')).toBe(false);
  advance(100);
  expect(position()).toBe(beatStart('proof-montage.match') + 325);
});

it('exposes named playback and page controls to the agent during pause', async () => {
  const agent = createAgent();
  renderOnBeat('proof-scrapbook.full', 250);
  fireEvent.click(button('Пауза'));
  vi.restoreAllMocks();
  const labels = agent.snapshot().map(({ label }) => label);
  expect(labels).toContain('Продължи');
  expect(labels).not.toContain('Разгледай снимките');
  await act(async () => {
    const result = await agent.act({
      steps: [{ ref: 'Следваща страница', action: 'press' }],
    });
    expect(result.ok).toBe(true);
  });
  expect(page().dataset.beat).toBe('proof-montage.first');
  expect(button('Продължи')).toBeTruthy();
  fireEvent.click(button('Предишна страница'));
  expect(page().dataset.beat).toBe('proof-scrapbook.one');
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

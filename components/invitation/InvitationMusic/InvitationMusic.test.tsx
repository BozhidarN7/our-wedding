import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { Activity } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { type MusicStatus, createInvitationMusic } from './musicPerformance';
import { InvitationMusic } from '.';

vi.mock('./musicPerformance', () => ({ createInvitationMusic: vi.fn() }));

const agent = createAgent();
const play = 'Пусни музика';
const pause = 'Пауза на музиката';
const resume = 'Продължи музиката';
const replay = 'Пусни музиката отначало';
const retry = 'Опитай пак да пуснеш музиката';

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function mockMusic() {
  const listeners = new Set<() => void>();
  let status: MusicStatus = 'idle';
  function setStatus(next: MusicStatus) {
    status = next;
    for (const listener of listeners) listener();
  }

  const music = {
    getStatus: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    press: vi.fn<() => Promise<void> | void>(),
    reset: vi.fn(() => setStatus('idle')),
    setStatus,
  };
  vi.mocked(createInvitationMusic).mockReturnValue(music);
  return music;
}

function button(name: string) {
  return screen.getByRole('button', { name });
}

test('renders the idle control on the server and never presses at render time', () => {
  const music = mockMusic();
  music.setStatus('playing');

  const html = renderToString(<InvitationMusic />);

  expect(html).toContain(play);
  expect(html).not.toContain(pause);
  expect(music.press).not.toHaveBeenCalled();
});

test('presses immediately, keeps focus while loading, and allows retry after a failure', async () => {
  const music = mockMusic();
  const { promise, resolve } = Promise.withResolvers<void>();
  music.press
    .mockImplementationOnce(() => {
      music.setStatus('loading');
      return promise.then(() => {
        music.setStatus('error');
      });
    })
    .mockImplementationOnce(() => music.setStatus('playing'))
    .mockImplementationOnce(() => music.setStatus('paused'));
  render(<InvitationMusic />);

  expect(music.press).not.toHaveBeenCalled();
  const control = button(play);
  control.focus();
  fireEvent.click(control);
  expect(music.press).toHaveBeenCalledTimes(1);
  expect(button('Зарежда се…')).toBe(control);
  expect(control.getAttribute('aria-busy')).toBe('true');
  expect(document.activeElement).toBe(control);
  fireEvent.click(control);
  expect(music.press).toHaveBeenCalledTimes(1);
  expect(
    await screen.findByText('Музиката се зарежда.', {}, { timeout: 2_000 }),
  ).toBeDefined();

  await act(async () => resolve());
  expect(control.hasAttribute('aria-busy')).toBe(false);
  expect(button(retry)).toBe(control);
  expect(screen.getByText('Не тръгна')).toBeDefined();
  expect(screen.getByText('Музиката не можа да тръгне.')).toBeDefined();

  fireEvent.click(button(retry));
  expect(music.press).toHaveBeenCalledTimes(2);
  expect(button(pause)).toBe(control);
  expect(screen.queryByText('Музиката не можа да тръгне.')).toBeNull();
  fireEvent.click(button(pause));
  expect(button(resume)).toBe(control);
  expect(createInvitationMusic).toHaveBeenCalledTimes(1);
});

test('lets an SDK agent discover the control by name and press it', async () => {
  const music = mockMusic();
  music.press.mockImplementationOnce(() => music.setStatus('playing'));
  render(<InvitationMusic />);

  const controls = agent.snapshot().filter((entry) => !entry.offPage);
  expect(
    controls.map(({ component, label, actions }) => ({
      component,
      label,
      actions,
    })),
  ).toEqual([{ component: 'button', label: play, actions: ['press'] }]);

  await act(async () => {
    const result = await agent.act({ steps: [{ ref: play, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
  expect(music.press).toHaveBeenCalledOnce();
  expect(button(pause)).toBeDefined();
});

test('resets pending playback when Activity hides the route and can play on return', async () => {
  const music = mockMusic();
  const { promise, resolve } = Promise.withResolvers<void>();
  music.press
    .mockImplementationOnce(() => music.setStatus('playing'))
    .mockImplementationOnce(() => {
      music.setStatus('loading');
      return promise;
    })
    .mockImplementationOnce(() => music.setStatus('playing'));
  music.reset.mockImplementation(() => {
    music.setStatus('idle');
    resolve();
  });
  const view = render(
    <Activity mode="visible">
      <InvitationMusic />
    </Activity>,
  );
  const control = button(play);

  act(() => music.setStatus('paused'));
  fireEvent.click(button(resume));
  act(() => music.setStatus('finished'));
  fireEvent.click(button(replay));
  expect(button('Зарежда се…').getAttribute('aria-busy')).toBe('true');

  view.rerender(
    <Activity mode="hidden">
      <InvitationMusic />
    </Activity>,
  );
  expect(music.reset).toHaveBeenCalledOnce();
  expect(screen.queryByRole('button')).toBeNull();
  await act(async () => promise);

  view.rerender(
    <Activity mode="visible">
      <InvitationMusic />
    </Activity>,
  );
  expect(button(play)).toBe(control);
  expect(music.press).toHaveBeenCalledTimes(2);
  fireEvent.click(control);
  expect(button(pause)).toBe(control);
  view.unmount();
  expect(music.reset).toHaveBeenCalledTimes(2);
});

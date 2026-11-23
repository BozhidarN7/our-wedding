import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { WeddingCountdown } from '.';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('shows the Bulgarian start time and updates the named timer across a day boundary', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-05-14T14:00:00Z'));
  render(<WeddingCountdown />);
  act(() => vi.advanceTimersByTime(0));

  const time = screen.getByText('На 15.05.2027 в 17:00 ч.');
  expect(new Date(time.getAttribute('datetime')!).toISOString()).toBe(
    '2027-05-15T14:00:00.000Z',
  );
  const timer = screen.getByRole('timer', { name: 'До нашето „Да!“' });
  expect(timer.textContent?.trim()).toBe('1 ден 00 часа 00 минути 00 секунди');

  act(() => vi.advanceTimersByTime(1000));
  expect(timer.textContent?.trim()).toBe('0 дни 23 часа 59 минути 59 секунди');
});

test('changes to the celebration message exactly at the wedding instant', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-05-15T13:59:59.900Z'));
  render(<WeddingCountdown />);
  act(() => vi.advanceTimersByTime(99));
  expect(screen.getByRole('timer').textContent).toContain('01 секунди');

  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByRole('timer')).toBeNull();
  expect(screen.getByRole('status').textContent).toContain('за нашето „Да!“');
  expect(vi.getTimerCount()).toBe(0);
});

test('guests can hide the changing numbers and return to the current time left', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-05-15T13:59:50Z'));
  render(<WeddingCountdown />);
  act(() => vi.advanceTimersByTime(0));

  fireEvent.click(screen.getByRole('button', { name: 'Скрий отброяването' }));
  expect(screen.queryByRole('timer')).toBeNull();
  expect(vi.getTimerCount()).toBe(0);

  act(() => vi.advanceTimersByTime(3000));
  fireEvent.click(screen.getByRole('button', { name: 'Покажи отброяването' }));
  act(() => vi.advanceTimersByTime(0));
  expect(screen.getByRole('timer').textContent).toContain('07 секунди');
});

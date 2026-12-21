import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { OurStoryEntry } from './OurStoryEntry';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('shows the invitation entry after authorization and hides it on revocation', async () => {
  const fetchSession = vi
    .fn()
    .mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchSession);
  render(<OurStoryEntry />);
  const entry = await screen.findByRole('link', { name: 'Нашата история' });
  expect(entry.getAttribute('href')).toBe('/our-story');
  fetchSession.mockResolvedValue(new Response(null, { status: 404 }));
  window.dispatchEvent(new Event('focus'));
  await waitFor(() => expect(screen.queryByRole('link')).toBeNull());
});

test('does not render a link if the session check fails', async () => {
  const fetchSession = vi.fn().mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetchSession);
  render(<OurStoryEntry />);
  await waitFor(() => expect(fetchSession).toHaveBeenCalled());
  expect(screen.queryByRole('link')).toBeNull();
});

test('keeps native navigation for reduced motion and modified clicks, and allows only one animated navigation', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
  );
  const preference = { matches: false };
  vi.stubGlobal('matchMedia', () => preference);
  render(<OurStoryEntry />);
  const link = await screen.findByRole('link', { name: 'Нашата история' });
  const prevented: boolean[] = [];
  function intercept(event: MouseEvent) {
    prevented.push(event.defaultPrevented);
    event.preventDefault();
  }
  document.addEventListener('click', intercept);
  try {
    link.click();
    preference.matches = true;
    link.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
      }),
    );
    link.click();
    link.click();
    expect(prevented).toEqual([false, false, false, true]);
    expect(link.hasAttribute('data-opening')).toBe(true);
    window.dispatchEvent(new Event('pageshow'));
    expect(link.hasAttribute('data-opening')).toBe(false);
  } finally {
    document.removeEventListener('click', intercept);
  }
});

test('keeps the return target in place without exposing a link before authorization', async () => {
  const session = Promise.withResolvers<Response>();
  vi.stubGlobal('fetch', vi.fn().mockReturnValue(session.promise));
  window.history.replaceState(null, '', '/#album');
  try {
    const { container } = render(<OurStoryEntry />);
    const miniature = container.querySelector('[data-album-miniature]');
    expect(miniature).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('[href]')).toBeNull();
    session.resolve(new Response(null, { status: 204 }));
    const entry = await screen.findByRole('link', { name: 'Нашата история' });
    expect(entry.hasAttribute('data-returned')).toBe(true);
    expect(entry.querySelector('[data-album-miniature]')).toBe(miniature);
  } finally {
    window.history.replaceState(null, '', '/');
  }
});

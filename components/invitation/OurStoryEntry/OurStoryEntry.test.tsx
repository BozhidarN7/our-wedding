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

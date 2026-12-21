import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { StoryReturnLink } from './StoryReturnLink';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test.each(['closed', 'manual'])(
  'shrinks the %s book before leaving and resets on history restoration',
  (mode) => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { container } = render(
      <main>
        <StoryReturnLink href="/#album" />
        <div>
          <div
            data-book={mode === 'closed' ? 'closed' : undefined}
            data-story-book={mode === 'manual' ? '' : undefined}
          />
        </div>
      </main>,
    );
    const source = container.querySelector<HTMLElement>(
      '[data-book],[data-story-book]',
    )!;
    Object.defineProperties(source, {
      offsetWidth: { value: 300 },
      offsetHeight: { value: 360 },
    });
    const cancel = vi.fn();
    const animate = vi.fn().mockImplementation(() => ({ cancel }));
    const previous = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = animate;
    try {
      const link = screen.getByRole('link', { name: 'Обратно към поканата' });
      expect(fireEvent.click(link)).toBe(false);
      expect(fireEvent.click(link)).toBe(false);
      expect(animate).toHaveBeenCalledTimes(3);
      expect(animate.mock.calls[0][1].duration).toBe(780);
      expect(
        document.querySelector('[data-landing] [data-album-miniature]'),
      ).toBeTruthy();
      fireEvent(window, new Event('pageshow'));
      expect(cancel).toHaveBeenCalledTimes(3);
      expect(document.querySelector('[data-landing]')).toBeNull();
    } finally {
      HTMLElement.prototype.animate = previous;
    }
  },
);

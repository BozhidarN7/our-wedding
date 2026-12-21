import { type MouseEvent, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './StoryReturnLink.module.css';
import {
  AlbumKeepsake,
  albumEntryClass,
} from '@/components/shared/AlbumKeepsake';

type StoryReturnLinkProps = { href: string };

export function StoryReturnLink({ href }: StoryReturnLinkProps) {
  const [book, setBook] = useState<HTMLElement | null>(null);
  const target = useRef<HTMLSpanElement>(null);

  function returnToInvitation(event: MouseEvent<HTMLAnchorElement>) {
    if (book) {
      event.preventDefault();
      return;
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !window.matchMedia(
        '(prefers-reduced-motion: no-preference) and (max-width: 47.99rem), (prefers-reduced-motion: no-preference) and (pointer: coarse)',
      ).matches
    )
      return;
    const source = event.currentTarget
      .closest('main')
      ?.querySelector<HTMLElement>(
        '[data-book="closed"], [data-story-book], [data-book="open"]',
      );
    if (!source?.animate || !source.offsetWidth || !source.offsetHeight) return;
    event.preventDefault();
    setBook(source);
  }

  useLayoutEffect(() => {
    if (!book || !target.current) return;
    const destination = target.current;
    const miniature = destination.querySelector<HTMLElement>(
      '[data-album-miniature]',
    )!;
    const start = book.getBoundingClientRect();
    const end = miniature.getBoundingClientRect();
    const x = end.left + end.width / 2 - start.left - start.width / 2;
    const y = end.top + end.height / 2 - start.top - start.height / 2;
    const angle = book.dataset.book === 'closed' ? -5 : -7;
    book.classList.add(styles.returning);
    const flight = book.animate(
      [
        { transform: 'none' },
        {
          transform: `translate(${x}px,${y}px) rotate(${angle}deg) scale(${miniature.offsetWidth / start.width},${miniature.offsetHeight / start.height})`,
        },
      ],
      { duration: 780, easing: 'cubic-bezier(.36,0,.15,1)', fill: 'forwards' },
    );
    const fade = {
      delay: 540,
      duration: 240,
      fill: 'both',
    } as const;
    const conceal = book.animate([{ opacity: 1 }, { opacity: 0 }], fade);
    const reveal = destination.animate([{ opacity: 0 }, { opacity: 1 }], fade);

    const restore = () => setBook(null);
    window.addEventListener('pageshow', restore);
    flight.onfinish = () => window.location.assign(href);
    return () => {
      window.removeEventListener('pageshow', restore);
      book.classList.remove(styles.returning);
      flight.cancel();
      conceal.cancel();
      reveal.cancel();
    };
  }, [book, href]);

  return (
    <>
      <a href={href} onClick={returnToInvitation}>
        Обратно към поканата
      </a>
      {book &&
        createPortal(
          <>
            {/* The book has already landed when document navigation begins. */}
            <style>{'@view-transition { navigation: none; }'}</style>
            <div className={styles.paper} aria-hidden="true" />
            <span
              ref={target}
              className={albumEntryClass}
              data-landing=""
              aria-hidden="true"
            >
              <AlbumKeepsake />
            </span>
          </>,
          book.parentElement!,
        )}
    </>
  );
}

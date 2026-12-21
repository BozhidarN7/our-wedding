'use client';

import '@/components/shared/albumTransition.css';
import { type MouseEvent, useEffect, useRef, useState } from 'react';
import {
  AlbumKeepsake,
  albumEntryClass,
} from '@/components/shared/AlbumKeepsake';

export function OurStoryEntry() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetch('/our-story/session', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setAuthorized(response.status === 204);
      } catch {
        if (!controller.signal.aborted) setAuthorized(false);
      }
    }
    void check();
    window.addEventListener('pageshow', check);
    window.addEventListener('focus', check);
    return () => {
      controller.abort();
      window.removeEventListener('pageshow', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  // Keep the miniature in the first layout for the return transition.
  return authorized === false ? null : (
    <AlbumLink pending={authorized === null} />
  );
}

function AlbumLink({ pending }: { pending: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const entry = link.current!;
    if (window.location.hash === '#album')
      entry.setAttribute('data-returned', '');

    const controls = document.querySelectorAll(
      'main :is(a, button, summary, input, select, textarea)',
    );
    function checkPosition() {
      const area = entry.getBoundingClientRect();
      const overlaps = Array.from(controls).some((control) => {
        const rect = control.getBoundingClientRect();
        return (
          rect.left < area.right + 6 &&
          rect.right > area.left &&
          rect.top < area.bottom &&
          rect.bottom > area.top - 6
        );
      });
      entry.toggleAttribute('data-obstructed', overlaps);
    }
    function restore() {
      if (!entry.hasAttribute('data-opening')) return;
      entry.setAttribute('data-returned', '');
      entry.removeAttribute('data-opening');
      checkPosition();
    }
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(checkPosition);
    observer?.observe(document.body);
    checkPosition();
    window.addEventListener('scroll', checkPosition, { passive: true });
    window.addEventListener('resize', checkPosition);
    window.addEventListener('pageshow', restore);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkPosition);
      window.removeEventListener('resize', checkPosition);
      window.removeEventListener('pageshow', restore);
    };
  }, []);

  function open(event: MouseEvent<HTMLAnchorElement>) {
    const entry = event.currentTarget;
    if (entry.hasAttribute('data-opening')) {
      event.preventDefault();
      return;
    }

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !window.matchMedia('(prefers-reduced-motion: no-preference)').matches
    )
      return;
    // Keep the native navigation. The destination supplies the full-size cover.
    entry.setAttribute('data-opening', '');
  }

  return (
    <a
      id="album"
      ref={link}
      className={albumEntryClass}
      aria-hidden={pending || undefined}
      href={pending ? undefined : '/our-story'}
      aria-label="Нашата история"
      onClick={pending ? undefined : open}
    >
      <AlbumKeepsake />
    </a>
  );
}

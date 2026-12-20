'use client';

import { useEffect, useState } from 'react';

export function OurStoryEntry() {
  const [authorized, setAuthorized] = useState(false);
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
  return authorized ? (
    <a className="button-primary" href="/our-story">
      Нашата история
    </a>
  ) : null;
}

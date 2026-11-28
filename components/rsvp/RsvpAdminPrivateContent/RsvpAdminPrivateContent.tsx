'use client';

import { type ReactNode, useLayoutEffect, useRef } from 'react';

type RsvpAdminPrivateContentProps = { children: ReactNode };

export function RsvpAdminPrivateContent({
  children,
}: RsvpAdminPrivateContentProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    // A back/forward-cache snapshot must not show data before a fresh authorization check.
    function hide() {
      if (content) content.hidden = true;
    }

    function validateOnRestore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }

    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', validateOnRestore);
    content.hidden = false;

    return () => {
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', validateOnRestore);
    };
  }, []);

  return (
    <div ref={contentRef} hidden>
      {children}
    </div>
  );
}

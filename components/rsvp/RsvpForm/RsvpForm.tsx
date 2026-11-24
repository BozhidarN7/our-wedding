'use client';

import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import styles from './RsvpForm.module.css';
import { RsvpWizard } from '@/components/rsvp/RsvpForm/RsvpWizard';

const subscribe = () => () => {};

export function RsvpForm() {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [visit, setVisit] = useState(0);

  useLayoutEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setVisit((previous) => previous + 1);
    }

    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      // Next.js hides inactive routes with Activity, which otherwise retains the draft.
      setVisit((previous) => previous + 1);
    };
  }, []);

  if (!hydrated) {
    return (
      <div className={`${styles.panel} ${styles.waiting}`}>
        <p className={styles.hint}>
          Формулярът още не е готов. Ако не се появи, проверете дали JavaScript
          е разрешен и презаредете страницата.
        </p>
      </div>
    );
  }

  return <RsvpWizard key={visit} />;
}

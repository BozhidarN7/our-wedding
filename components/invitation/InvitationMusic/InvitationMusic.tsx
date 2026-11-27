'use client';

import { Button } from '@ui-sdk/react/button';
import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import styles from './InvitationMusic.module.css';
import { type MusicStatus, createInvitationMusic } from './musicPerformance';

const actions: Record<MusicStatus, { label: string; name?: string }> = {
  idle: { label: 'Пусни музика' },
  loading: { label: 'Зарежда се…' },
  playing: { label: 'Пауза', name: 'Пауза на музиката' },
  paused: { label: 'Продължи', name: 'Продължи музиката' },
  finished: { label: 'Отначало', name: 'Пусни музиката отначало' },
  error: { label: 'Опитай пак', name: 'Опитай пак да пуснеш музиката' },
};

export function InvitationMusic() {
  const [music] = useState(createInvitationMusic);
  const status = useSyncExternalStore<MusicStatus>(
    music.subscribe,
    music.getStatus,
    () => 'idle',
  );

  // Next.js can hide this route without discarding its component state.
  useLayoutEffect(() => () => music.reset(), [music]);

  const action = actions[status];

  return (
    <div data-invitation-music={status}>
      <Button
        className={styles.button}
        aria-label={action.name}
        pendingAnnouncement="Музиката се зарежда."
        onClick={() => music.press()}
      >
        <svg
          className={styles.note}
          viewBox="0 0 16 16"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M6 11.5V4l7-1.5V10M6 11.5c0 .9-.9 1.5-2 1.5s-2-.6-2-1.5S2.9 10 4 10s2 .6 2 1.5Zm7-1.5c0 .9-.9 1.5-2 1.5s-2-.6-2-1.5.9-1.5 2-1.5 2 .6 2 1.5Z" />
        </svg>
        <span>
          {status === 'error' && (
            <span className={styles.hint} aria-hidden="true">
              Не тръгна
            </span>
          )}
          {action.label}
        </span>
      </Button>
      <span className={styles.status} role="status">
        {status === 'error' && 'Музиката не можа да тръгне.'}
      </span>
    </div>
  );
}

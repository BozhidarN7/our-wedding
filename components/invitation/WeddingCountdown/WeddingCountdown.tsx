'use client';

import { useEffect, useId, useState } from 'react';
import styles from './WeddingCountdown.module.css';
import { invitation } from '@/components/invitation/wedding-content';

const deadline = Date.parse(invitation.startsAt);
const weddingTime = new Intl.DateTimeFormat('bg-BG', {
  timeZone: invitation.timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}).format(deadline);

export function WeddingCountdown() {
  const headingId = useId();
  const [remaining, setRemaining] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (hidden) return;

    let timeout: number;
    function tick() {
      const ms = Math.max(0, deadline - Date.now());
      setRemaining(Math.ceil(ms / 1000));
      if (ms > 0) timeout = window.setTimeout(tick, ms % 1000 || 1000);
    }

    function syncWhenVisible() {
      if (document.hidden) return;
      window.clearTimeout(timeout);
      tick();
    }

    timeout = window.setTimeout(tick, 0);
    document.addEventListener('visibilitychange', syncWhenVisible);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', syncWhenVisible);
    };
  }, [hidden]);

  const days = remaining === null ? null : Math.floor(remaining / 86400);
  const beats = [
    ['часа', Math.floor((remaining ?? 0) / 3600) % 24],
    ['минути', Math.floor((remaining ?? 0) / 60) % 60],
    ['секунди', (remaining ?? 0) % 60],
  ] as const;

  return (
    <section className={styles.countdown} aria-labelledby={headingId}>
      <p className={styles.eyebrow}>В ритъма на очакването</p>
      <h3 id={headingId}>До нашето „Да!“</h3>

      <div className={styles.score}>
        <svg
          className={styles.tracks}
          viewBox="0 0 400 220"
          fill="none"
          aria-hidden="true"
          data-beat={!hidden && remaining ? remaining % 2 : undefined}
        >
          <ellipse
            className={styles.outer}
            cx="200"
            cy="110"
            rx="177"
            ry="87"
          />
          <ellipse
            className={styles.inner}
            cx="200"
            cy="110"
            rx="159"
            ry="72"
          />
          <path
            className={styles.rose}
            pathLength="100"
            d="M28 138C0 77 93 29 200 37s202 36 172 101c-19 45-95 68-172 59S58 170 28 138Z"
          />
          <path
            className={styles.sage}
            pathLength="100"
            d="M28 82c30-32 95-50 172-59s153 14 172 59c30 65-65 93-172 101S0 143 28 82Z"
          />
          <path
            className={styles.guides}
            d="M200 3v10m0 194v10M3 110h9m376 0h9M62 43l7 7m262 120 7 7M62 177l7-7M331 50l7-7"
          />
          <path
            className={styles.spark}
            d="M200 13c1.7 5.6 4.4 8.3 10 10-5.6 1.7-8.3 4.4-10 10-1.7-5.6-4.4-8.3-10-10 5.6-1.7 8.3-4.4 10-10Zm0 179 5 5-5 5-5-5 5-5Z"
          />
          <g
            className={styles.roseSteps}
            transform="translate(63 81) rotate(46)"
          >
            <ellipse cx="-4" cy="-5" rx="2.4" ry="5.1" />
            <ellipse cx="4" cy="4" rx="2.4" ry="5.1" />
          </g>
          <g
            className={styles.sageSteps}
            transform="translate(337 139) rotate(46)"
          >
            <ellipse cx="-4" cy="-5" rx="2.4" ry="5.1" />
            <ellipse cx="4" cy="4" rx="2.4" ry="5.1" />
          </g>
        </svg>

        {hidden ? (
          <p className={styles.inscription}>
            Пазим ви
            <br />
            един танц.
          </p>
        ) : remaining === 0 ? (
          <p className={styles.inscription} role="status">
            Време е<br />
            за нашето „Да!“
          </p>
        ) : (
          <div
            className={styles.readout}
            role="timer"
            aria-labelledby={headingId}
            aria-hidden={remaining === null || undefined}
          >
            <p className={styles.days}>
              <span className={styles.dayNumber} key={days}>
                {days ?? '–'}
              </span>{' '}
              <span className={styles.unit}>{days === 1 ? 'ден' : 'дни'}</span>
            </p>{' '}
            <p className={styles.beats}>
              {beats.map(([label, value]) => (
                <span className={styles.beat} key={label}>
                  <span className={styles.beatNumber}>
                    {remaining === null ? '–' : String(value).padStart(2, '0')}
                  </span>{' '}
                  <span className={styles.unit}>{label}</span>{' '}
                </span>
              ))}
            </p>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <p>
          <time dateTime={invitation.startsAt}>
            На {invitation.date} в {weddingTime} ч.
          </time>{' '}
          <span>(българско време)</span>
        </p>
        {remaining !== 0 && (
          <button
            className={styles.toggle}
            type="button"
            onClick={() => {
              if (hidden) setRemaining(null);
              setHidden(!hidden);
            }}
          >
            {hidden ? 'Покажи отброяването' : 'Скрий отброяването'}
          </button>
        )}
      </div>
    </section>
  );
}

import type { ReactNode } from 'react';
import styles from './InvitationHero.module.css';
import { OurStoryEntry } from '@/components/invitation/OurStoryEntry';
import { WeddingCountdown } from '@/components/invitation/WeddingCountdown';
import { invitation } from '@/components/invitation/wedding-content';

type InvitationHeroProps = {
  rsvpLink: ReactNode;
  animated?: boolean;
};

export function InvitationHero({
  rsvpLink,
  animated = false,
}: InvitationHeroProps) {
  const [firstName, secondName] = invitation.names;
  const { message } = invitation;

  return (
    <section
      className={`site-shell ${styles.hero}${animated ? ` ${styles.animated}` : ''}`}
      aria-labelledby="invitation-title"
    >
      <div className={styles.intro}>
        <div className={styles.welcome}>
          <h1 className={styles.title} id="invitation-title">
            <span className={styles.titleLine}>
              <span className={styles.titleInk}>{firstName}</span>
            </span>{' '}
            <span className={styles.titleLine}>
              <span className={styles.titleInk}>
                <em>и</em> {secondName}
              </span>
            </span>
            {animated && (
              <svg
                className={styles.flourish}
                viewBox="0 0 240 30"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  pathLength="1"
                  d="M2 24C47 3 95 3 145 16c24 6 60 10 93-5"
                />
                <path
                  pathLength="1"
                  d="M220 8c-32 21-65 22-103 11C75 7 47 10 24 19"
                />
              </svg>
            )}
          </h1>
          <div className={styles.date}>
            <span className="eyebrow">Сватбена дата</span>
            <time dateTime={invitation.startsAt}>{invitation.date}</time>
          </div>
          {animated && (
            <div
              className={styles.opening}
              data-couple-opening
              aria-hidden="true"
            />
          )}
        </div>
        {rsvpLink}
        <p className={styles.rsvpNote}>
          Можете да изпратите един отговор за до 10 гости.
        </p>
        <OurStoryEntry />
      </div>

      <figure
        className={styles.dance}
        aria-label={`Танцът на ${firstName} и ${secondName}`}
      >
        <div className={styles.art} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered, size-optimized WebP */}
          <img
            src="/couple/dance.webp"
            alt=""
            loading={animated ? 'lazy' : undefined}
            fetchPriority={animated ? undefined : 'high'}
          />
        </div>
      </figure>
      <div className={styles.letter}>
        <div className={styles.message}>
          <h2
            data-invitation-letter
            data-couple-cue={animated ? 'invitation' : undefined}
          >
            {message.title}
          </h2>
          {message.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className={styles.signoff}>
            <strong>{message.closing}</strong> ❤️
          </p>
        </div>
        <WeddingCountdown />
      </div>
    </section>
  );
}

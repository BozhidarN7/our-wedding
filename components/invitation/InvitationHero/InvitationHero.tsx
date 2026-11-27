import type { ReactNode } from 'react';
import styles from './InvitationHero.module.css';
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
        <h1 className={styles.title} id="invitation-title">
          {firstName}{' '}
          <span>
            <em>и</em>
            {` ${secondName}`}
          </span>
        </h1>
        <div className={styles.date}>
          <span className="eyebrow">Сватбена дата</span>
          <time dateTime={invitation.startsAt}>{invitation.date}</time>
        </div>
        {rsvpLink}
        <p className={styles.demoNote}>
          Предварителен преглед: отговорите не се изпращат и не се запазват.
        </p>
      </div>

      {animated ? (
        <div
          className={styles.opening}
          data-couple-opening
          aria-hidden="true"
        />
      ) : (
        <figure
          className={styles.dance}
          aria-label={`Танцът на ${firstName} и ${secondName}`}
        >
          <div className={styles.art} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered, size-optimized WebP */}
            <img src="/couple/dance.webp" alt="" fetchPriority="high" />
          </div>
        </figure>
      )}
      <div className={styles.letter}>
        <div className={styles.message}>
          <h2 data-couple-cue={animated ? 'invitation' : undefined}>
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

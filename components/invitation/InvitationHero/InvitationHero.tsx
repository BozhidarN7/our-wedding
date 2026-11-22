import type { ReactNode } from 'react';
import styles from './InvitationHero.module.css';
import { invitation } from '@/components/invitation/wedding-content';

type InvitationHeroProps = {
  rsvpLink: ReactNode;
};

export function InvitationHero({ rsvpLink }: InvitationHeroProps) {
  const [firstName, secondName] = invitation.names;

  return (
    <section
      className={`site-shell ${styles.hero}`}
      aria-labelledby="invitation-title"
    >
      <div className={styles.intro}>
        {invitation.isSample && (
          <p className={`eyebrow ${styles.kicker}`}>Демонстрационна покана</p>
        )}
        <h1 className={styles.title} id="invitation-title">
          {firstName}{' '}
          <span>
            <em>и</em> {secondName}
          </span>
        </h1>
        <p className={styles.lead}>{invitation.message}</p>
        <div className={styles.date}>
          <span className="eyebrow">Сватбена дата</span>
          <p>{invitation.date ?? invitation.datePlaceholder}</p>
          {!invitation.date && <p>{invitation.countdownPlaceholder}</p>}
        </div>
        {rsvpLink}
        {invitation.isSample && (
          <p className={styles.demoNote}>
            Демо отговорите не се изпращат и не се запазват.
          </p>
        )}
      </div>

      <figure className={styles.portrait}>
        <div className={styles.art} aria-hidden="true" />
        <figcaption>
          <span className="eyebrow" aria-hidden="true">
            Фиг. 01
          </span>
          {invitation.artworkCaption}
        </figcaption>
      </figure>
    </section>
  );
}

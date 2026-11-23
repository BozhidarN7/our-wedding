import type { ReactNode } from 'react';
import styles from './InvitationClosing.module.css';
import { contact } from '@/components/invitation/wedding-content';

type InvitationClosingProps = {
  rsvpLink: ReactNode;
  artwork?: ReactNode;
};

export function InvitationClosing({
  rsvpLink,
  artwork,
}: InvitationClosingProps) {
  return (
    <section
      className={styles.closing}
      id="contact"
      aria-labelledby="contact-title"
    >
      <div className={`site-shell ${styles.layout}`}>
        <div>
          <p className="eyebrow">05 / Връзка с нас</p>
          <h2 id="contact-title" data-couple-cue="closing">
            {contact.title}
          </h2>
          <p>{contact.description}</p>
        </div>
        <div className={styles.action}>
          <p>Любопитни сте как би изглеждал отговорът на поканата?</p>
          {rsvpLink}
        </div>
        {artwork}
      </div>
    </section>
  );
}

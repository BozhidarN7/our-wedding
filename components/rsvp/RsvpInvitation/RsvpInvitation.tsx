import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './RsvpInvitation.module.css';

type RsvpInvitationProps = {
  children: ReactNode;
};

export function RsvpInvitation({ children }: RsvpInvitationProps) {
  return (
    <main className={styles.page}>
      <div className={`site-shell ${styles.shell}`}>
        <div className={styles.returnBar}>
          <Link className={styles.backLink} href="/" prefetch={false}>
            <span aria-hidden="true">←</span>
            Обратно към поканата
          </Link>
        </div>

        <div className={styles.invitation}>
          <header className={styles.intro}>
            <p className={`eyebrow ${styles.overline}`}>
              Предварителен преглед
            </p>
            <h1>Ще празнувате ли с нас?</h1>
            <p className={styles.lead}>
              Изпробвайте как се отговаря на сватбената покана за себе си или за
              група от до 10 гости.
            </p>
            <p className={styles.note}>
              Използвайте примерни имена и данни. Нищо не се изпраща и не се
              запазва. Двойката няма да получи отговора ви.
            </p>
          </header>

          {children}
          <noscript>
            <p className={styles.fallback}>
              За да попълните предварителния преглед, включете JavaScript в
              браузъра си.
            </p>
          </noscript>
        </div>
      </div>
    </main>
  );
}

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
            <p className={`eyebrow ${styles.overline}`}>Отговор на поканата</p>
            <h1>Ще празнувате ли с нас?</h1>
            <p className={styles.lead}>
              Отговорете за себе си или от името на други гости. Можете да
              включите до 10 души в един отговор.
            </p>
            <p className={styles.note}>
              Запазваме имената и отговорите само за организацията на сватбата.
              Ако известията са включени, организаторите получават в частен чат
              в Telegram само името на подателя и броя на гостите, за които се
              отнася отговорът. За алергии, корекции на отговора или въпроси за
              личните данни се свържете с нас лично по канала, по който сте
              получили поканата.
            </p>
          </header>

          {children}
          <noscript>
            <p className={styles.fallback}>
              За да попълните формуляра, включете JavaScript в браузъра си.
            </p>
          </noscript>
        </div>
      </div>
    </main>
  );
}

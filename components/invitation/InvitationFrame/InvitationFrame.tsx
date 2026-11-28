'use client';

import { type ReactNode, useSyncExternalStore } from 'react';
import styles from './InvitationFrame.module.css';
import { InvitationMusic } from '@/components/invitation/InvitationMusic';
import { invitation } from '@/components/invitation/wedding-content';

const navigation = [
  { href: '#schedule', label: 'Програма' },
  { href: '#guest-information', label: 'За гостите' },
  { href: '#faq', label: 'Въпроси' },
];

type InvitationFrameProps = {
  children: ReactNode;
};

function subscribeToScroll(onScroll: () => void) {
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => window.removeEventListener('scroll', onScroll);
}

function isScrolled() {
  return window.scrollY > 8;
}

export function InvitationFrame({ children }: InvitationFrameProps) {
  const [firstName, secondName] = invitation.names;
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    isScrolled,
    () => false,
  );

  return (
    <div className={styles.frame}>
      <header
        className={styles.header}
        data-invitation-masthead
        data-scrolled={scrolled || undefined}
      >
        <div className={`site-shell ${styles.masthead}`}>
          <a className={styles.brand} href="#top">
            <span className={styles.monogram} aria-hidden="true">
              {firstName[0]}
              <i>·</i>
              {secondName[0]}
            </span>
            <span className="eyebrow">Сватбена покана</span>
          </a>
          <InvitationMusic />
          <nav className={styles.nav} aria-label="Раздели на поканата">
            {navigation.map(({ href, label }) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <div className={styles.content}>{children}</div>
      <footer className={`site-shell ${styles.footer}`}>
        {firstName} и {secondName}
      </footer>
    </div>
  );
}

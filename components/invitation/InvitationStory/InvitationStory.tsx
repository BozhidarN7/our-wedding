import type { ReactNode } from 'react';
import styles from './InvitationStory.module.css';
import { CoupleMotion } from '@/components/invitation/CoupleMotion';
import { GuestInformation } from '@/components/invitation/GuestInformation';
import { InvitationClosing } from '@/components/invitation/InvitationClosing';
import { InvitationHero } from '@/components/invitation/InvitationHero';
import { WeddingDay } from '@/components/invitation/WeddingDay';

type InvitationStoryProps = { rsvpLink: ReactNode };

export function InvitationStory({ rsvpLink }: InvitationStoryProps) {
  const animated = process.env.NEXT_PUBLIC_WEDDING_3D !== '0';
  const hero = <InvitationHero rsvpLink={rsvpLink} animated={animated} />;
  const flow = (
    <>
      {animated ? <div className={styles.opening}>{hero}</div> : hero}
      <WeddingDay />
      {animated && (
        <div className={`site-shell ${styles.arrival}`}>
          <div
            className={styles.vignette}
            data-couple-slot="arrival"
            aria-hidden="true"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered, size-optimized WebP */}
            <img src="/couple/arrival.webp" alt="" loading="lazy" />
          </div>
        </div>
      )}
      <GuestInformation />
      <InvitationClosing
        rsvpLink={rsvpLink}
        artwork={
          animated && (
            <div
              className={`${styles.vignette} ${styles.farewell}`}
              data-couple-slot="closing"
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered, size-optimized WebP */}
              <img src="/couple/closing.webp" alt="" loading="lazy" />
            </div>
          )
        }
      />
    </>
  );

  if (!animated) return flow;

  return (
    <CoupleMotion className={styles.story}>
      <div className={styles.flow}>{flow}</div>
      <div className={styles.stage} data-couple-slot="wide" aria-hidden="true">
        <div className={styles.framing} data-couple-framing>
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered, size-optimized WebP */}
          <img src="/couple/dance.webp" alt="" fetchPriority="high" />
        </div>
      </div>
    </CoupleMotion>
  );
}

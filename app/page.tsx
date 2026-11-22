import Link from 'next/link';
import { GuestInformation } from '@/components/invitation/GuestInformation';
import { InvitationClosing } from '@/components/invitation/InvitationClosing';
import { InvitationFrame } from '@/components/invitation/InvitationFrame';
import { InvitationHero } from '@/components/invitation/InvitationHero';
import { WeddingDay } from '@/components/invitation/WeddingDay';

export default function Home() {
  const rsvpLink = (
    <Link className="button-primary" href="/rsvp" prefetch={false}>
      Пробвайте демото за отговор <span aria-hidden="true">→</span>
    </Link>
  );

  return (
    <InvitationFrame>
      <main>
        <InvitationHero rsvpLink={rsvpLink} />
        <WeddingDay />
        <GuestInformation />
        <InvitationClosing rsvpLink={rsvpLink} />
      </main>
    </InvitationFrame>
  );
}

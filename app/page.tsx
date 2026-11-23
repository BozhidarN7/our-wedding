import Link from 'next/link';
import { InvitationFrame } from '@/components/invitation/InvitationFrame';
import { InvitationStory } from '@/components/invitation/InvitationStory';

export default function Home() {
  const rsvpLink = (
    <Link className="button-primary" href="/rsvp" prefetch={false}>
      Пробвайте демото за отговор <span aria-hidden="true">→</span>
    </Link>
  );

  return (
    <InvitationFrame>
      <main>
        <InvitationStory rsvpLink={rsvpLink} />
      </main>
    </InvitationFrame>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { OurStoryEntry } from '@/components/invitation/OurStoryEntry';
import { InvitationFrame } from '@/components/invitation/InvitationFrame';
import { InvitationStory } from '@/components/invitation/InvitationStory';

export const metadata: Metadata = {
  metadataBase: new URL('https://our-wedding-peach.vercel.app'),
  openGraph: {
    title: 'Сватбата на Божидар и Сиси',
    description: 'Каним ви да отпразнуваме любовта заедно!',
    type: 'website',
    locale: 'bg_BG',
    images: [
      {
        url: '/couple/sharing-preview-v1.png',
        width: 1200,
        height: 630,
        alt: 'Божидар и Сиси танцуват заедно',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Сватбата на Божидар и Сиси',
    description: 'Каним ви да отпразнуваме любовта заедно!',
    images: ['/couple/sharing-preview-v1.png'],
  },
};

export default function Home() {
  const rsvpLink = (
    <Link className="button-primary" href="/rsvp" prefetch={false}>
      Отговорете на поканата <span aria-hidden="true">→</span>
    </Link>
  );

  return (
    <InvitationFrame>
      <main>
        <InvitationStory rsvpLink={rsvpLink} />
      </main>
      <OurStoryEntry />
    </InvitationFrame>
  );
}

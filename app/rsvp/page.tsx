import type { Metadata } from 'next';
import { RsvpForm } from '@/components/rsvp/RsvpForm';
import { RsvpInvitation } from '@/components/rsvp/RsvpInvitation';

export const metadata: Metadata = {
  metadataBase: new URL('https://our-wedding-peach.vercel.app'),
  title: 'Отговор на поканата',
  description:
    'Отговорете на сватбената покана за себе си или за група от до 10 гости.',
  openGraph: {
    title: 'Отговор на поканата | Божидар и Сиси',
    description: 'Отговорете на поканата и ни кажете дали ще празнувате с нас.',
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
    title: 'Отговор на поканата | Божидар и Сиси',
    description: 'Отговорете на поканата и ни кажете дали ще празнувате с нас.',
    images: ['/couple/sharing-preview-v1.png'],
  },
};

export default function RsvpPage() {
  return (
    <RsvpInvitation>
      <RsvpForm />
    </RsvpInvitation>
  );
}

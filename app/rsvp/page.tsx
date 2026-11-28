import type { Metadata } from 'next';
import { RsvpForm } from '@/components/rsvp/RsvpForm';
import { RsvpInvitation } from '@/components/rsvp/RsvpInvitation';

export const metadata: Metadata = {
  title: 'Отговор на поканата',
  description:
    'Отговорете на сватбената покана за себе си или за група от до 10 гости.',
};

export default function RsvpPage() {
  return (
    <RsvpInvitation>
      <RsvpForm />
    </RsvpInvitation>
  );
}

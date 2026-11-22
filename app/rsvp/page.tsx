import type { Metadata } from 'next';
import { RsvpDemo } from '@/components/rsvp/RsvpDemo';
import { RsvpInvitation } from '@/components/rsvp/RsvpInvitation';

export const metadata: Metadata = {
  title: 'Демонстрация на отговор',
  description:
    'Изпробвайте отговора на сватбената покана с двама измислени гости. Нищо не се изпраща и не се запазва.',
};

export default function RsvpPage() {
  return (
    <RsvpInvitation>
      <RsvpDemo />
    </RsvpInvitation>
  );
}

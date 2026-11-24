import type { Metadata } from 'next';
import { RsvpForm } from '@/components/rsvp/RsvpForm';
import { RsvpInvitation } from '@/components/rsvp/RsvpInvitation';

export const metadata: Metadata = {
  title: 'Предварителен преглед на отговора',
  description:
    'Изпробвайте отговора на сватбената покана за до 10 гости с примерни данни. Нищо не се изпраща и не се запазва.',
};

export default function RsvpPage() {
  return (
    <RsvpInvitation>
      <RsvpForm />
    </RsvpInvitation>
  );
}

import { useRef, useState } from 'react';
import type { RsvpSubmission } from '@/components/rsvp/rsvpSubmission';

const unconfirmed =
  'Не получихме потвърждение, че отговорът е запазен. Опитайте отново.';

function submissionError(result: unknown) {
  if (!result || typeof result !== 'object' || !('code' in result)) {
    return unconfirmed;
  }

  switch (result.code) {
    case 'unavailable':
      return 'В момента не можем да приемем отговора ви. Опитайте отново по-късно.';
    case 'invalid':
    case 'too_large':
      return 'Отговорът не може да бъде приет. Проверете въведеното и опитайте отново.';
    case 'origin':
      return 'Не можем да изпратим отговора от тази страница. Ако проблемът продължи, пишете ни по канала, по който сте получили поканата.';
    case 'conflict':
      return 'Този отговор не може да бъде изпратен повторно. Ако е нужна корекция, пишете ни по канала, по който сте получили поканата.';
    default:
      return unconfirmed;
  }
}

export function useRsvpSubmission() {
  const pending = useRef(false);
  const lastAttempt = useRef<{ snapshot: string; submissionId: string }>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function save(snapshot: Omit<RsvpSubmission, 'submissionId'>) {
    if (pending.current) return false;

    pending.current = true;
    setIsSubmitting(true);
    setError('');

    try {
      const serialized = JSON.stringify(snapshot);
      const submissionId =
        lastAttempt.current?.snapshot === serialized
          ? lastAttempt.current.submissionId
          : crypto.randomUUID();
      lastAttempt.current = { snapshot: serialized, submissionId };

      const response = await fetch('/api/rsvp', {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'omit',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, ...snapshot }),
      });
      if (response.status === 429) {
        setError('Твърде много опити. Изчакайте малко и опитайте отново.');
        return false;
      }

      const result: unknown = await response.json();
      if (
        response.status !== 200 ||
        !result ||
        typeof result !== 'object' ||
        !('ok' in result) ||
        result.ok !== true
      ) {
        setError(submissionError(result));
        return false;
      }

      lastAttempt.current = null;
      return true;
    } catch {
      setError(unconfirmed);
      return false;
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  }

  return { isSubmitting, error, clearError: () => setError(''), save };
}

import 'server-only';

import {
  MAX_GUESTS,
  NAME_LIMIT,
  OTHER_LIMIT,
  type RsvpGuestResponse,
  type RsvpSubmission,
  dietOptions,
  yesNoOptions,
} from '@/components/rsvp/rsvpSubmission';

const uuidV4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isSubmissionId(value: unknown): value is string {
  return typeof value === 'string' && uuidV4.test(value);
}

function hasOnlyKeys(
  value: unknown,
  keys: string[],
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => keys.includes(key))
  );
}

function text(value: unknown, limit: number) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= limit ? trimmed : undefined;
}

export function parseRsvpSubmission(
  value: unknown,
): RsvpSubmission | undefined {
  if (!hasOnlyKeys(value, ['submissionId', 'submitterName', 'guests'])) return;

  const { submissionId, guests } = value;
  const submitterName = text(value.submitterName, NAME_LIMIT);
  if (
    !isSubmissionId(submissionId) ||
    !submitterName ||
    !Array.isArray(guests) ||
    guests.length < 1 ||
    guests.length > MAX_GUESTS
  )
    return;

  const responses: RsvpGuestResponse[] = [];
  for (const guest of guests) {
    if (
      !hasOnlyKeys(guest, [
        'name',
        'attendance',
        'accommodation',
        'diet',
        'other',
      ])
    )
      return;
    const name = text(guest.name, NAME_LIMIT);
    const { attendance, accommodation, diet } = guest;
    if (!name) return;
    if (attendance === 'no') {
      responses.push({ name, attendance });
      continue;
    }
    if (attendance !== 'yes') return;

    const accommodationOption = yesNoOptions.find(
      ({ value }) => value === accommodation,
    );
    const dietOption = dietOptions.find(({ value }) => value === diet);
    if (!accommodationOption || !dietOption) return;
    if (dietOption.value === 'other') {
      const other = text(guest.other, OTHER_LIMIT);
      if (!other) return;
      responses.push({
        name,
        attendance,
        accommodation: accommodationOption.value,
        diet: dietOption.value,
        other,
      });
    } else {
      responses.push({
        name,
        attendance,
        accommodation: accommodationOption.value,
        diet: dietOption.value,
      });
    }
  }

  return {
    submissionId: submissionId.toLowerCase(),
    submitterName,
    guests: responses,
  };
}

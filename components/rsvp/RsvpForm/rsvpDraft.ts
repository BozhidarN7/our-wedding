import type {
  Diet,
  RsvpSubmission,
  YesNo,
} from '@/components/rsvp/rsvpSubmission';

export {
  MAX_GUESTS,
  NAME_LIMIT,
  OTHER_LIMIT,
  dietOptions,
  yesNoOptions,
} from '@/components/rsvp/rsvpSubmission';

export type Guest = { id: number; name: string };
export type Roster = {
  submitter: Guest;
  includeSubmitter: boolean;
  additional: Guest[];
};

export type Answers = {
  attendance?: YesNo;
  accommodation?: YesNo;
  diet?: Diet;
  other?: string;
};

export type AnswersByGuest = Partial<Record<number, Answers>>;
export type FieldIssue = { field: string; message: string };

export const emptyRoster: Roster = {
  submitter: { id: 0, name: '' },
  includeSubmitter: true,
  additional: [],
};

export function listedGuests({
  submitter,
  includeSubmitter,
  additional,
}: Roster) {
  return includeSubmitter ? [submitter, ...additional] : additional;
}

export function rosterIssues(roster: Roster): FieldIssue[] {
  const issues: FieldIssue[] = [];

  for (const guest of [roster.submitter, ...roster.additional]) {
    if (!guest.name.trim()) {
      issues.push({
        field: `name-${guest.id}`,
        message: 'Въведете име.',
      });
    }
  }

  const count = listedGuests(roster).length;
  if (count === 0) {
    issues.push({ field: 'add', message: 'Добавете поне един гост.' });
  }

  return issues;
}

function comparableName(name: string) {
  const normalized = name.normalize().trim().replace(/\s+/gu, ' ');
  // Fold per code point to handle case expansions and sigma without merging dotless i.
  return Array.from(normalized, (character) =>
    character === '\u0131'
      ? character
      : character.toLowerCase().toUpperCase().toLowerCase(),
  )
    .join('')
    .normalize();
}

export function confirmRoster(
  roster: Roster,
  previous: Guest[],
  answers: AnswersByGuest,
) {
  const trim = (entry: Guest) => ({ ...entry, name: entry.name.trim() });
  const confirmedRoster = {
    ...roster,
    submitter: trim(roster.submitter),
    additional: roster.additional.map(trim),
  };
  const guests = listedGuests(confirmedRoster);
  const retained: AnswersByGuest = {};

  for (const guest of guests) {
    const confirmed = previous.find(({ id }) => id === guest.id);
    if (
      confirmed &&
      comparableName(confirmed.name) === comparableName(guest.name)
    ) {
      retained[guest.id] = answers[guest.id];
    }
  }

  return { roster: confirmedRoster, guests, answers: retained };
}

export function answerIssues(answers: Answers): FieldIssue[] {
  if (!answers.attendance) {
    return [
      { field: 'attendance', message: 'Посочете дали гостът ще присъства.' },
    ];
  }
  if (answers.attendance === 'no') return [];

  const issues: FieldIssue[] = [];
  if (!answers.accommodation) {
    issues.push({
      field: 'accommodation',
      message: 'Посочете дали гостът има нужда от настаняване.',
    });
  }
  if (!answers.diet) {
    issues.push({ field: 'diet', message: 'Изберете хранителен режим.' });
  } else if (answers.diet === 'other' && !answers.other?.trim()) {
    issues.push({
      field: 'other',
      message: 'Опишете накратко хранителния режим.',
    });
  }
  return issues;
}

export function incompleteGuestIds(guests: Guest[], answers: AnswersByGuest) {
  return guests
    .filter(({ id }) => answerIssues(answers[id] ?? {}).length > 0)
    .map(({ id }) => id);
}

export function trimAnswers(answers: Answers): Answers {
  return { ...answers, other: answers.other?.trim() };
}

export function submissionSnapshot(
  roster: Roster,
  answers: AnswersByGuest,
): Omit<RsvpSubmission, 'submissionId'> | undefined {
  const guests: RsvpSubmission['guests'] = [];

  for (const guest of listedGuests(roster)) {
    const { attendance, accommodation, diet, other } = answers[guest.id] ?? {};
    const name = guest.name.trim();
    if (attendance === 'no') {
      guests.push({ name, attendance });
      continue;
    }
    if (attendance !== 'yes' || !accommodation || !diet) return;

    if (diet === 'other') {
      const description = other?.trim();
      if (!description) return;
      guests.push({
        name,
        attendance,
        accommodation,
        diet,
        other: description,
      });
    } else {
      guests.push({ name, attendance, accommodation, diet });
    }
  }

  return { submitterName: roster.submitter.name.trim(), guests };
}

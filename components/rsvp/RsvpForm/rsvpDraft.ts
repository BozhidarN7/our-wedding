export const MAX_GUESTS = 10;
export const NAME_LIMIT = 120;
export const OTHER_LIMIT = 200;
export const NOTES_LIMIT = 500;

export const yesNoOptions = [
  { value: 'yes', label: 'Да' },
  { value: 'no', label: 'Не' },
] as const;

export const dietOptions = [
  { value: 'meat', label: 'Ям месо' },
  { value: 'vegetarian', label: 'Вегетариански режим' },
  { value: 'vegan', label: 'Вегански режим' },
  { value: 'other', label: 'Друг режим' },
] as const;

export type Guest = { id: number; name: string };
export type Roster = {
  submitter: Guest;
  includeSubmitter: boolean;
  additional: Guest[];
};

export type Answers = {
  attendance?: (typeof yesNoOptions)[number]['value'];
  accommodation?: (typeof yesNoOptions)[number]['value'];
  diet?: (typeof dietOptions)[number]['value'];
  other?: string;
  notes?: string;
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
  return {
    ...answers,
    other: answers.other?.trim(),
    notes: answers.notes?.trim(),
  };
}

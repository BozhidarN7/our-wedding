export const MAX_GUESTS = 10;
export const NAME_LIMIT = 120;
export const OTHER_LIMIT = 200;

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

export type YesNo = (typeof yesNoOptions)[number]['value'];
export type Diet = (typeof dietOptions)[number]['value'];

export type RsvpGuestResponse = { name: string } & (
  | { attendance: 'no' }
  | ({ attendance: 'yes'; accommodation: YesNo } & (
      { diet: Exclude<Diet, 'other'> } | { diet: 'other'; other: string }
    ))
);

export type RsvpSubmission = {
  submissionId: string;
  submitterName: string;
  guests: RsvpGuestResponse[];
};

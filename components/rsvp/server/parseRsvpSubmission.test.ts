// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { parseRsvpSubmission } from './parseRsvpSubmission';

vi.mock('server-only', () => ({}));

const declined = { name: ' Анна ', attendance: 'no' };
const attending = {
  name: ' Анна ',
  attendance: 'yes',
  accommodation: 'no',
  diet: 'other',
  other: ' Без месо ',
};
const valid = {
  submissionId: '67CE267F-6A21-4545-B7C4-2B8CAA6001CA',
  submitterName: ' Ива ',
  guests: [declined, attending],
};

describe('parseRsvpSubmission', () => {
  it('trims text, preserves guest order and accepts duplicate names and an excluded submitter', () => {
    expect(parseRsvpSubmission(valid)).toEqual({
      submissionId: valid.submissionId.toLowerCase(),
      submitterName: 'Ива',
      guests: [
        { name: 'Анна', attendance: 'no' },
        { ...attending, name: 'Анна', other: 'Без месо' },
      ],
    });
  });

  it('accepts an all-declined roster and retains only applicable fields', () => {
    expect(
      parseRsvpSubmission({
        ...valid,
        guests: [{ ...attending, attendance: 'no' }],
      })?.guests,
    ).toEqual([{ name: 'Анна', attendance: 'no' }]);
    expect(
      parseRsvpSubmission({
        ...valid,
        guests: [{ ...attending, diet: 'vegan' }],
      })?.guests,
    ).toEqual([
      { name: 'Анна', attendance: 'yes', accommodation: 'no', diet: 'vegan' },
    ]);
  });

  it.each([
    null,
    { ...valid, submissionId: valid.submissionId.replace('-4545-', '-7545-') },
    { ...valid, submissionId: valid.submissionId.replace('-B7C4-', '-77C4-') },
    { ...valid, expiresAt: 1 },
    { ...valid, submitterName: ' ' },
    { ...valid, submitterName: 'a'.repeat(121) },
    { ...valid, guests: [] },
    { ...valid, guests: Array(11).fill(declined) },
    { ...valid, guests: [{ ...declined, name: ' ' }] },
    { ...valid, guests: [{ ...declined, name: 'a'.repeat(121) }] },
    { ...valid, guests: [{ ...declined, id: 0 }] },
    { ...valid, guests: [{ ...declined, notes: '' }] },
    { ...valid, guests: [{ ...declined, attendance: true }] },
    { ...valid, guests: [{ ...attending, accommodation: 'maybe' }] },
    { ...valid, guests: [{ ...attending, diet: 'maybe' }] },
    { ...valid, guests: [{ ...attending, other: '  ' }] },
    { ...valid, guests: [{ ...attending, other: 'a'.repeat(201) }] },
  ])('rejects malformed, out-of-range or unexpected input %#', (input) => {
    expect(parseRsvpSubmission(input)).toBeUndefined();
  });
});

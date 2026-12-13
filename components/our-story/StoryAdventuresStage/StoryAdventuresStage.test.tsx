import { expect, it } from 'vitest';
import { getAdventuresCue, getAdventuresPose } from './adventuresPose';

it.each([
  ['S01', 0, 2000, 650, 800, 3450, 3650],
  ['S08', 13200, 16200, 13450, 13600, 15900, 16100],
  ['M01', 16200, 20100, 16800, 17000, 21950, 22150],
  ['W03', 47900, 49500, 48050, 48200, 51900, 52100],
] as const)(
  'holds the %s caption at full opacity for its reading window',
  (id, start, end, from, full, fade, to) => {
    const cue = getAdventuresCue(start, end);
    expect(cue).toBeDefined();
    const opacity = (at: number, reduced = false) =>
      getAdventuresPose(at, id, reduced, cue).opacity;
    expect(opacity(from - 1)).toBe(0);
    expect(opacity((from + full) / 2)).toBe(0.5);
    expect(opacity(full)).toBe(1);
    expect(opacity(fade)).toBe(1);
    expect(opacity((fade + to) / 2)).toBe(0.5);
    expect(opacity(to)).toBe(0);
    expect(opacity(full - 1, true)).toBe(0);
    expect(opacity(full, true)).toBe(1);
    expect(opacity(fade, true)).toBe(0);
  },
);

it('keeps the Rila reverse locked and removes the optical moves in reduced motion', () => {
  expect(getAdventuresPose(31_450, 'M10', false).rilaScale).toBe(1.05);
  expect(getAdventuresPose(32_650, 'M10', false).rilaScale).toBe(1);
  expect(getAdventuresPose(34_299, 'M10', false).rilaScale).toBe(1);
  expect(getAdventuresPose(34_300, 'M11', false).rilaScale).toBe(1);
  expect(getAdventuresPose(31_450, 'M10', true).rilaScale).toBe(1);
  expect(getAdventuresPose(18_350, 'M01', true).handsScale).toBe(1);
  expect(getAdventuresPose(7800, 'S04', true).dissolve).toBe(1);
});

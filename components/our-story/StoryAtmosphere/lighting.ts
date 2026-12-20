type LightCue = {
  at: number;
  fade: number;
  key: string;
  spill: string;
  shadow: string;
  source: string;
  spread: string;
  drift: number;
};

function light(
  at: number,
  fade: number,
  palette: readonly [key: string, spill: string, shadow: string],
  source: string,
  spread: string,
  drift = 0,
): LightCue {
  const [key, spill, shadow] = palette;
  return { at, fade, key, spill, shadow, source, spread, drift };
}

// Marks are seconds from the first print of each chapter. Falloff and key
// orientation follow the picture composition, including the still match cuts.
const lighting: Readonly<Record<string, readonly LightCue[]>> = {
  c01: [
    // The green note catches a soft desk lamp from the right.
    light(0, 0, ['#44483a', '#352925', '#1d1816'], '73% 37%', '55% 64%', -0.5),
    light(
      6.5,
      0.65,
      ['#5b4035', '#392a32', '#20171b'],
      '61% 40%',
      '69% 63%',
      0.6,
    ),
    light(17.6, 1.1, ['#76472c', '#44262c', '#1d1416'], '72% 48%', '44% 51%'),
    light(
      24.2,
      0.8,
      ['#494938', '#5a3033', '#20171c'],
      '31% 57%',
      '58% 59%',
      0.45,
    ),
  ],
  c02: [
    // A snow-lit opening warms at the May cut, then opens into Devin's valley.
    light(0, 0, ['#43535c', '#29343c', '#161e23'], '69% 33%', '60% 70%', -0.4),
    light(3.9, 2, ['#586870', '#35434a', '#1c252c'], '50% 38%', '78% 72%'),
    light(
      7.7,
      1.55,
      ['#69504a', '#443035', '#24191e'],
      '68% 51%',
      '63% 62%',
      -0.6,
    ),
    light(
      14,
      0.9,
      ['#57445c', '#463439', '#201820'],
      '24% 31%',
      '62% 66%',
      0.6,
    ),
    light(31.2, 2.8, ['#705849', '#473937', '#241e21'], '48% 34%', '72% 68%'),
    light(
      37.4,
      1.35,
      ['#495546', '#2c3c39', '#19221f'],
      '57% 23%',
      '76% 57%',
      0.8,
    ),
    light(49.8, 1.3, ['#495a52', '#343d33', '#18211e'], '52% 28%', '91% 61%'),
  ],
  c03: [
    // A low coastal horizon gives way to high mountain light and snow bounce.
    light(0, 0, ['#738976', '#394e61', '#172527'], '66% 32%', '87% 65%'),
    light(5.5, 1, ['#585043', '#263e42', '#1a2125'], '34% 64%', '85% 46%', 0.7),
    light(
      11,
      0.24,
      ['#825a48', '#343c47', '#201c25'],
      '37% 66%',
      '94% 39%',
      0.8,
    ),
    light(
      20.4,
      0.85,
      ['#4f6056', '#293b40', '#192423'],
      '76% 21%',
      '67% 71%',
      -0.75,
    ),
    light(31.1, 0.85, ['#405859', '#364641', '#172527'], '51% 25%', '96% 64%'),
    light(
      47,
      0.65,
      ['#a4bdd2', '#2e3b4d', '#19232f'],
      '40% 49%',
      '70% 80%',
      0.5,
    ),
    light(56.2, 0.9, ['#554d4b', '#443739', '#252023'], '66% 37%', '72% 70%'),
  ],
  c04: [
    // Window light, Paris stone, Mediterranean color, and reflected canal light.
    light(0, 0, ['#554d4b', '#443739', '#252023'], '66% 37%', '72% 70%'),
    light(
      1.62,
      1.2,
      ['#59606b', '#363846', '#24242e'],
      '72% 42%',
      '51% 78%',
      -0.8,
    ),
    light(
      2.2,
      0.55,
      ['#66616f', '#3e434e', '#24232f'],
      '65% 24%',
      '66% 72%',
      0.55,
    ),
    light(
      9,
      0.65,
      ['#775643', '#51413d', '#2b2226'],
      '22% 33%',
      '73% 63%',
      0.8,
    ),
    light(
      14.1,
      0.5,
      ['#38606a', '#354850', '#172730'],
      '45% 28%',
      '95% 60%',
      -0.7,
    ),
    light(
      17.3,
      0.85,
      ['#6b4c46', '#49404e', '#29242f'],
      '33% 62%',
      '85% 53%',
      0.7,
    ),
    light(20.15, 0.7, ['#376760', '#294747', '#182e30'], '62% 38%', '32% 75%'),
    light(
      22.1,
      0.65,
      ['#4a5967', '#424347', '#242932'],
      '56% 24%',
      '81% 62%',
      -0.5,
    ),
    light(
      30.85,
      0.85,
      ['#694c3d', '#424948', '#252322'],
      '66% 63%',
      '70% 47%',
      0.4,
    ),
  ],
  c05: [
    // Plaster and window light lead into the finished kitchen and rose bedroom.
    light(0, 0, ['#625950', '#473d39', '#272122'], '72% 24%', '69% 73%', -0.5),
    light(
      4.3,
      0.55,
      ['#536173', '#463d3a', '#28262b'],
      '77% 40%',
      '55% 59%',
      -0.45,
    ),
    light(
      6.4,
      0.7,
      ['#75604c', '#55453f', '#292124'],
      '58% 25%',
      '76% 77%',
      0.55,
    ),
    light(
      11,
      0.8,
      ['#725364', '#51404a', '#2a2029'],
      '73% 35%',
      '66% 70%',
      -0.45,
    ),
  ],
  c06: [
    // The original radial field narrows from the recap into a still ring light.
    light(0, 0, ['#624942', '#4b3533', '#21191b'], '48% 42%', '70% 69%', -0.65),
    light(
      10,
      1.5,
      ['#69463b', '#47363d', '#20181c'],
      '54% 37%',
      '73% 62%',
      0.7,
    ),
    light(22, 1.6, ['#44353b', '#32282f', '#19151a'], '48% 41%', '62% 57%'),
    light(25.26, 0.75, ['#4c3738', '#30262a', '#171316'], '50% 43%', '52% 55%'),
  ],
};

export function sampleLight(chapter: string, seconds: number, still: boolean) {
  const cues = lighting[chapter];
  if (!cues) return;

  const index = cues.findLastIndex(({ at }) => at <= seconds);
  const base = cues[Math.max(0, index)];
  const next = cues[Math.max(0, index) + 1];
  const progress =
    !still && next?.fade ? Math.max(0, 1 - (next.at - seconds) / next.fade) : 0;
  return {
    base,
    incoming: next && progress > 0 ? next : base,
    mix: progress * progress * (3 - 2 * progress),
    drift: still ? 0 : Math.sin(seconds / 4.5),
  };
}

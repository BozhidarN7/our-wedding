import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const sampleRate = 44_100;
const secondsPerBeat = 60 / 84;
const frames = (seconds) => Math.round(seconds * sampleRate);
const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// One bar: bass, an accompaniment voicing, then [pitch, beat, length, velocity].
// prettier-ignore
const openingBars = [
  ['D3', ['A3', 'E4', 'F#4'], [['F#5', 0.6, 0.75, 0.63], ['A5', 1.52, 0.53, 0.6], ['B5', 2.17, 0.76, 0.57]]],
  ['B2', ['F#3', 'A3', 'D4'], [['A5', 0.1, 0.87, 0.59], ['F#5', 1.14, 0.86, 0.59], ['E5', 2.2, 0.69, 0.53]]],
  ['G2', ['D3', 'B3', 'F#4'], [['D5', 0.17, 0.84, 0.59], ['E5', 1.24, 0.61, 0.54], ['F#5', 2.06, 0.88, 0.58]]],
  ['A2', ['E3', 'G3', 'C#4'], [['E5', 0.08, 1.1, 0.56], ['C#5', 1.54, 1.4, 0.53]]],
  ['F#2', ['D3', 'A3', 'E4'], [['F#5', 0.56, 0.79, 0.64], ['A5', 1.5, 0.55, 0.6], ['B5', 2.16, 0.78, 0.58]]],
  ['E3', ['B3', 'D4', 'G4'], [['A5', 0.06, 0.77, 0.58], ['G5', 1.0, 0.87, 0.56], ['E5', 2.06, 1.01, 0.55]]],
  ['G2', ['D3', 'B3', 'F#4'], [['D5', 0.27, 0.72, 0.56], ['E5', 1.18, 0.59, 0.55], ['G5', 2.0, 0.94, 0.61]]],
  ['A2', ['E3', 'G3', 'C#4'], [['F#5', 0.03, 0.88, 0.58], ['E5', 1.11, 0.76, 0.55], ['C#5', 2.08, 0.82, 0.54]]],
];

// prettier-ignore
const waltzBars = [
  ['D3', ['A3', 'D4', 'F#4'], [['F#5', 0.05, 0.83, 0.66], ['A5', 1.0, 0.66, 0.62], ['B5', 2.0, 0.89, 0.62]]],
  ['B2', ['A3', 'D4', 'F#4'], [['A5', 0.04, 1.2, 0.65], ['F#5', 1.52, 0.43, 0.59], ['E5', 2.05, 0.84, 0.57]]],
  ['G2', ['B3', 'D4', 'F#4'], [['D5', 0.03, 0.91, 0.65], ['E5', 1.0, 0.71, 0.59], ['F#5', 2.01, 0.9, 0.62]]],
  ['A2', ['G3', 'C#4', 'E4'], [['E5', 0.02, 1.25, 0.63], ['C#5', 1.48, 1.47, 0.57]]],
  ['F#2', ['A3', 'C#4', 'E4'], [['F#5', 0.03, 0.86, 0.65], ['A5', 1.0, 0.87, 0.62], ['C#6', 2.01, 0.91, 0.62]]],
  ['B2', ['A3', 'D4', 'F#4'], [['B5', 0.02, 1.3, 0.66], ['A5', 1.51, 0.4, 0.59], ['F#5', 2.04, 0.91, 0.61]]],
  ['E3', ['G3', 'B3', 'D4'], [['G5', 0.03, 0.91, 0.65], ['E5', 1.0, 0.69, 0.6], ['D5', 2.04, 0.85, 0.58]]],
  ['A2', ['G3', 'C#4', 'E4'], [['E5', 0.01, 0.84, 0.64], ['F#5', 1.0, 1.63, 0.6]]],
  ['D3', ['A3', 'D4', 'F#4'], [['D5', 0.04, 0.69, 0.63], ['F#5', 0.8, 0.41, 0.6], ['A5', 1.5, 0.49, 0.62], ['B5', 2.03, 0.91, 0.62]]],
  ['G2', ['B3', 'D4', 'F#4'], [['D6', 0.06, 1.26, 0.65], ['B5', 1.51, 0.45, 0.59], ['A5', 2.0, 0.9, 0.59]]],
  ['B2', ['A3', 'D4', 'F#4'], [['F#5', 0.02, 0.88, 0.65], ['E5', 1.03, 0.8, 0.57], ['D5', 2.0, 0.88, 0.6]]],
  ['A2', ['G3', 'B3', 'D4'], [['E5', 0.06, 1.28, 0.62], ['G5', 1.52, 1.27, 0.61]]],
  ['E3', ['G3', 'B3', 'D4'], [['B5', 0.04, 0.91, 0.63], ['A5', 1.01, 0.81, 0.61], ['G5', 2.02, 0.84, 0.6]]],
  ['G2', ['Bb3', 'D4', 'E4'], [['E5', 0.01, 1.15, 0.63], ['G5', 1.46, 0.51, 0.59], ['E5', 2.02, 0.88, 0.56]]],
  ['A2', ['A3', 'D4', 'F#4'], [['F#5', 0.05, 1.32, 0.63], ['E5', 1.56, 0.44, 0.59], ['D5', 2.06, 0.82, 0.57]]],
  ['A2', ['G3', 'C#4', 'E4'], [['C#5', 0.02, 1.45, 0.61], ['E5', 1.98, 0.92, 0.56]]],
];

// prettier-ignore
const coda = [
  ['B2', 0, 2.15, 0.54], ['F#3', 0.39, 1.75, 0.38], ['D4', 1.06, 1.63, 0.36],
  ['F#5', 0.09, 0.72, 0.62], ['A5', 1.02, 0.66, 0.57], ['B5', 1.93, 0.97, 0.55],
  ['A2', 2.96, 2.34, 0.53], ['E3', 3.44, 1.62, 0.38], ['G3', 4.08, 1.4, 0.35], ['C#4', 4.5, 1.1, 0.33],
  ['A5', 3.04, 0.75, 0.58], ['F#5', 3.92, 0.77, 0.55], ['E5', 4.8, 0.86, 0.52],
  ['D3', 5.74, 4.35, 0.56], ['A3', 5.77, 4.32, 0.42], ['D4', 5.8, 4.29, 0.38],
  ['F#4', 5.83, 4.26, 0.37], ['A4', 5.86, 4.23, 0.35], ['D5', 5.89, 4.2, 0.57],
];

function arrange(bars, waltz) {
  return bars.flatMap(([bass, chord, melody], bar) => {
    const notes = [[bass, 0, waltz ? 0.9 : 2.45, waltz ? 0.6 : 0.55]];
    for (const [i, pitch] of chord.entries()) {
      if (waltz) {
        notes.push([pitch, 1 + i * 0.014, 0.65, 0.39 - i * 0.017]);
        if (i !== 0 || bar % 2 === 0) {
          notes.push([pitch, 2 + i * 0.013, 0.61, 0.35 - i * 0.014]);
        }
      } else {
        notes.push([
          pitch,
          [0.48, 1.43, 2.32][i],
          2.2 - i * 0.28,
          0.4 - i * 0.02,
        ]);
      }
    }
    return notes
      .concat(melody)
      .map(([pitch, beat, length, velocity]) => [
        pitch,
        bar * 3 + beat,
        length,
        velocity,
      ]);
  });
}

function render(notes, beats, loop = false) {
  const size = frames(beats * secondsPerBeat);
  const dry = [new Float32Array(size), new Float32Array(size)];
  const endTrim = frames(0.065);
  const attack = 1 - Math.exp(-1 / frames(0.006));
  const release = Math.exp(-1 / frames(0.22));
  let seed = 0xa853ea91;
  const humanize = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 2 ** 32 - 0.5;
  };

  for (const [pitch, beat, length, velocity] of notes) {
    const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(pitch);
    const midi =
      12 * (Number(octave) + 1) +
      semitones[letter] +
      (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const pan = 0.5 + (midi - 64) * 0.006;
    const jitter = humanize() * 0.019;
    const start = Math.max(
      0,
      frames(beat * secondsPerBeat + (beat === 0 ? 0 : jitter)),
    );
    const hold = frames(length * secondsPerBeat);
    const strength = (velocity + humanize() * 0.045) ** 1.8;
    const count = Math.min(hold + frames(1.45), loop ? size : size - start);
    const attenuation = midi > 69 ? 1 / (1 + (midi - 69) * 0.044) : 1;
    const gainL = Math.sqrt(1 - pan);
    const gainR = Math.sqrt(pan);

    // Slightly stretched partials and a quieter detuned string give each hit its color.
    const partials = [1, 0.35, 0.16, 0.085, 0.05, 0.023].map((level, i) => [
      i + 1,
      level,
    ]);
    partials.push([1.0019, 0.21], [2.0047, 0.07]);
    const oscillators = partials.map(([partial, level]) => {
      const phaseStep =
        (2 * Math.PI * hz * partial * (1 + 0.00018 * partial ** 2)) /
        sampleRate;
      const decay = Math.exp(
        -1 / frames((1.55 * attenuation) / partial ** 1.32),
      );
      return {
        previous: 0,
        current: Math.sin(phaseStep) * decay,
        step: 2 * Math.cos(phaseStep) * decay,
        loss: decay * decay,
        level: level * attenuation * (partial > 2 ? 0.52 + velocity : 1),
      };
    });

    let envelope = 0;
    for (let i = 0; i < count; i += 1) {
      let sample = 0;
      for (const oscillator of oscillators) {
        sample += oscillator.previous * oscillator.level;
        const next =
          oscillator.step * oscillator.current -
          oscillator.loss * oscillator.previous;
        oscillator.previous = oscillator.current;
        oscillator.current = next;
      }
      envelope =
        i < hold
          ? envelope + (strength - envelope) * attack
          : envelope * release;
      sample *= envelope * Math.min(1, (count - i - 1) / endTrim);
      const frame = (start + i) % size;
      dry[0][frame] += sample * gainL;
      dry[1][frame] += sample * gainR;
    }
  }

  const room = dry.map((channel) => {
    const filtered = new Float32Array(size);
    let low = 0;
    for (let i = loop ? -96 : 0; i < size; i += 1) {
      low += (channel[(i + size) % size] - low) * 0.18;
      if (i >= 0) filtered[i] = low;
    }
    return filtered;
  });
  const reflections = [
    [0.023, 0.102],
    [0.037, 0.079],
    [0.053, 0.056],
    [0.071, -0.046],
    [0.089, 0.039],
    [0.118, 0.03],
    [0.149, -0.025],
    [0.18, 0.018],
    [0.237, 0.012],
  ];
  return dry.map((channel, side) => {
    const wet = channel.slice();
    for (const [i, [time, gain]] of reflections.entries()) {
      const delay = frames(time + side * 0.006);
      const feed = room[(side + i + 1) % 2];
      // Wrap both piano decay and room reflections for a continuous loop seam.
      for (let frame = loop ? 0 : delay; frame < size; frame += 1) {
        wet[frame] += feed[(frame - delay + size) % size] * gain;
      }
    }
    return wet;
  });
}

function mixTrack({
  audio,
  length = audio[0].length,
  trim,
  inFade = 0,
  outFade = 0,
}) {
  const fadeIn = frames(inFade);
  const fadeOut = frames(outFade);
  return audio.map((channel) =>
    Float32Array.from(
      { length },
      (_, i) =>
        channel[i % channel.length] *
        trim *
        Math.min(
          1,
          fadeIn ? i / fadeIn : 1,
          fadeOut ? (length - i - 1) / fadeOut : 1,
        ),
    ),
  );
}

function writeWav(path, sections, gain) {
  const byteLength = sections.reduce((sum, [left]) => sum + left.length * 4, 0);
  const wav = Buffer.alloc(44 + byteLength);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(byteLength, 40);

  let offset = 44;
  for (const [left, right] of sections) {
    for (let i = 0; i < left.length; i += 1) {
      wav.writeInt16LE(Math.round(left[i] * gain * 32767), offset);
      wav.writeInt16LE(Math.round(right[i] * gain * 32767), offset + 2);
      offset += 4;
    }
  }
  writeFileSync(path, wav);
}

function convertAudio(args) {
  const conversion = spawnSync('/usr/bin/afconvert', args, {
    stdio: 'inherit',
  });
  if (conversion.error) throw conversion.error;
  if (conversion.status !== 0)
    throw new Error(`afconvert failed (${conversion.status})`);
}

const prefix = process.argv[2];
if (!prefix) {
  throw new Error(
    'Usage: node tools/render-invitation-score.mjs <preview-prefix | --export>',
  );
}

const opening = render(arrange(openingBars, false), 24, true);
const waltz = render(arrange(waltzBars, true), 48, true);
const ending = render(coda, 10.5);
const tracks = [
  {
    name: 'opening',
    audio: opening,
    trim: 1.05,
    preview: { inFade: 0.025, outFade: 0.065 },
  },
  {
    name: 'waltz',
    audio: waltz,
    trim: 1,
    preview: {
      length: waltz[0].length + frames(12 * secondsPerBeat),
      inFade: 0.01,
      outFade: 0.065,
    },
  },
  {
    name: 'coda',
    audio: ending,
    trim: 1.04,
    outFade: 0.17,
    preview: { inFade: 0.009 },
  },
];

// Both modes use the approved preview's shared gain, not per-track normalization.
const preview = tracks.map((track) => mixTrack({ ...track, ...track.preview }));
let peak = 0;
for (const section of preview) {
  for (const channel of section) {
    for (const sample of channel) peak = Math.max(peak, Math.abs(sample));
  }
}
const gain = 0.55 / peak;

if (prefix === '--export') {
  const output = fileURLToPath(new URL('../public/music/', import.meta.url));
  mkdirSync(output, { recursive: true });
  const temp = mkdtempSync(join(tmpdir(), 'invitation-score-'));
  try {
    const wav = join(temp, 'track.wav');
    for (const track of tracks) {
      writeWav(wav, [mixTrack(track)], gain);
      convertAudio([
        '-f',
        'flac',
        '-d',
        'flac',
        wav,
        join(output, `${track.name}.flac`),
      ]);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
} else {
  writeWav(`${prefix}.wav`, preview, gain);
  convertAudio([
    '-f',
    'm4af',
    '-d',
    'aac',
    '-b',
    '128000',
    '-q',
    '127',
    `${prefix}.wav`,
    `${prefix}.m4a`,
  ]);
}

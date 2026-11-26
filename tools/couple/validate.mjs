/* eslint-disable max-lines */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import validator from 'gltf-validator';
import { AnimationMixer, Box3, LoopOnce, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const uri = 'couple-blockout-v4.glb';
const durations = {
  entrance: 4,
  turn: 1.5,
  dance: 5,
  'underarm-spin': 3,
  'cross-body': 3.5,
  walk: 2.5,
  dip: 2.5,
  idle: 3,
};
const leadInDuration = 20 / 24;
const walkDistance = 0.55;
const claspEnd = 0.8;
const beatLength = claspEnd / 6;
const landing = 0.72;
const count = 240;
const vertical = new Vector3(0, 1, 0);
const walkSteps = {
  L: [
    [0, 0.25, 0.31],
    [0.5, 0.8, 0.24],
  ],
  R: [
    [0.25, 0.5, 0.31],
    [0.8, 1, 0.24],
  ],
};
const bytes = new Uint8Array(
  await readFile(new URL(`../../public/couple/${uri}`, import.meta.url)),
);
const { issues, info } = await validator.validateBytes(bytes, {
  uri,
  writeTimestamp: false,
});
assert.equal(
  issues.numErrors + issues.numWarnings,
  0,
  JSON.stringify(issues.messages, null, 2),
);
assert.ok(bytes.length <= 700 * 1024, 'Blockout exceeds 700 KiB');
assert.ok(info.drawCallCount <= 25, 'Blockout exceeds 25 draw calls');
assert.ok(info.totalTriangleCount <= 12_000, 'Blockout exceeds 12k triangles');

const { scene, animations, cameras, parser } =
  await new GLTFLoader().parseAsync(bytes.buffer, '');
assert.equal(cameras.length, 0, 'Runtime owns the camera');
assert.ok(
  !info.hasTextures && !parser.json.extensionsRequired?.length,
  'Unexpected textures or decoders',
);
assert.equal(
  parser.json.skins?.length,
  2,
  'Expected two independent glTF skins',
);
assert.deepEqual(
  Object.fromEntries(animations.map((clip) => [clip.name, clip.duration])),
  { ...durations, entrance: Math.fround(durations.entrance + leadInDuration) },
);
assert.equal(
  animations.length,
  Object.keys(durations).length,
  'Unexpected extra animation',
);

// Use rigidly skinned shoe/hand vertices, not only bone origins, to measure contact.
function verticesFor(primitives, joint) {
  const samples = [];
  for (const mesh of primitives) {
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    const index = mesh.skeleton.bones.indexOf(joint);
    for (let vertex = 0; vertex < skinIndex.count; vertex += 1) {
      const rigid = [0, 1, 2, 3].some(
        (slot) =>
          skinIndex.getComponent(vertex, slot) === index &&
          skinWeight.getComponent(vertex, slot) > 0.99,
      );
      if (rigid) samples.push([mesh, vertex]);
    }
  }
  assert.ok(
    samples.length > 10,
    `${joint.name}: missing rigid contact geometry`,
  );
  return () =>
    samples.map(([mesh, index]) =>
      mesh
        .getVertexPosition(index, new Vector3())
        .applyMatrix4(mesh.matrixWorld),
    );
}

const actors = ['Bride', 'Groom'].map((name) => {
  const rig = scene.getObjectByName(`${name}Rig`);
  const mesh = scene.getObjectByName(`${name}Mesh`);
  assert.ok(rig && mesh, `${name}: missing rig or skinned mesh`);
  assert.ok(
    rig.parent === scene && rig.position.y === 0,
    `${name}: rig should sit on the ground at the scene root`,
  );
  assert.ok(
    new Vector3(0, 0, 1).applyQuaternion(rig.quaternion).z > 0.98,
    `${name}: rig should face +Z`,
  );

  const primitives = [];
  mesh.traverse((child) => {
    if (child.isSkinnedMesh) primitives.push(child);
  });
  const skeletons = new Set(primitives.map(({ skeleton }) => skeleton));
  assert.equal(
    skeletons.size,
    1,
    `${name}: expected one skeleton shared by the material primitives`,
  );
  const [{ bones }] = skeletons;
  const prefix = `${name}_`;
  assert.ok(
    bones.length >= 16 && bones.every((bone) => bone.name.startsWith(prefix)),
    `${name}: invalid joints`,
  );
  const joints = Object.fromEntries(
    bones.map((bone) => [bone.name.slice(prefix.length), bone]),
  );
  const claspHand = `hand_${name === 'Bride' ? 'R' : 'L'}`;
  const frameHand = `hand_${name === 'Bride' ? 'L' : 'R'}`;
  assert.ok(
    ['root', 'pelvis', 'head', 'foot_L', 'foot_R', claspHand, frameHand].every(
      (key) => joints[key],
    ),
    `${name}: missing required joints`,
  );
  assert.ok(
    animations.every((clip) =>
      clip.tracks.some((track) => track.name.startsWith(prefix)),
    ),
    `${name}: missing clip tracks`,
  );
  return {
    name,
    rig,
    mesh,
    joints,
    claspHand,
    soles: Object.fromEntries(
      ['L', 'R'].map((side) => [
        side,
        verticesFor(primitives, joints[`foot_${side}`]),
      ]),
    ),
    palm: verticesFor(primitives, joints[claspHand]),
    framePalm: verticesFor(primitives, joints[frameHand]),
    backCloth: name === 'Bride' ? verticesFor(primitives, joints.chest) : null,
    frameCloth: verticesFor(
      primitives,
      joints[name === 'Bride' ? 'upperArm_L' : 'upperArm_R'],
    ),
  };
});
assert.ok(
  actors[0].rig.position.clone().add(actors[1].rig.position).length() < 0.001,
  'Pair root is not centered',
);

const mixer = new AnimationMixer(scene);
const actions = new Map(
  animations.map((clip) => [
    clip.name,
    mixer.clipAction(clip).setLoop(LoopOnce, 1),
  ]),
);
let current;
function sample(name, progress) {
  const action = actions.get(name === 'groom-lead-in' ? 'entrance' : name);
  if (action !== current) {
    current?.stop();
    action.reset().play();
    action.paused = true;
    current = action;
  }
  action.time =
    name === 'groom-lead-in'
      ? progress * leadInDuration
      : progress * durations[name] + (name === 'entrance' ? leadInDuration : 0);
  mixer.update(0);
  scene.updateMatrixWorld(true);
  return actors.map(({ joints }) =>
    Object.fromEntries(
      Object.entries(joints).map(([key, bone]) => [
        key,
        {
          position: bone.getWorldPosition(new Vector3()),
          rotation: bone.getWorldQuaternion(new Quaternion()).normalize(),
          scale: bone.getWorldScale(new Vector3()),
        },
      ]),
    ),
  );
}

function matches(actual, expected, at, tolerance = 0.00005) {
  actual.forEach((joints, actor) => {
    for (const [key, joint] of Object.entries(joints)) {
      const reference = expected[actor][key];
      const distance = joint.position.distanceTo(reference.position);
      const angle = joint.rotation.angleTo(reference.rotation);
      assert.ok(
        distance < tolerance &&
          angle < 4 * tolerance &&
          joint.scale.distanceTo(reference.scale) < tolerance,
        `${at}, ${actors[actor].name} ${key}: pose mismatch (${distance} m, ${angle} rad)`,
      );
    }
  });
}

const neutral = sample('idle', 0);
const [brideBounds, groomBounds] = actors.map(({ mesh }) =>
  new Box3().setFromObject(mesh, true),
);
const pair = brideBounds.clone().union(groomBounds);
assert.ok(
  brideBounds.max.x < groomBounds.min.x,
  'Actors overlap in the neutral +Z portrait',
);
assert.ok(
  pair.max.x - pair.min.x <= 1.3,
  'Pair is too wide for neutral portrait framing',
);
assert.ok(
  Math.abs(pair.getCenter(new Vector3()).x) < 0.025,
  'Neutral visible bounds are off-center',
);
for (const [clip, p] of [
  ['idle', 1],
  ['dance', 1],
  ['walk', 0],
  ['walk', 1],
]) {
  matches(sample(clip, p), neutral, `${clip} ${p === 0 ? 'start' : 'end'}`);
}
const joined = sample('turn', 1);
const portrait = sample('entrance', 1);
matches(sample('turn', 0), portrait, 'entrance -> turn', 1e-6);
matches(sample('dance', 0), joined, 'turn -> dance', 1e-6);
matches(sample('dance', claspEnd), joined, 'waltz loop seam');
matches(sample('dip', 0), joined, 'waltz -> dip');
const latinLandings = {
  'underarm-spin': [0, 0.18, 0.36, 0.52, 0.67, 0.85, 1],
  'cross-body': [0, 0.16, 0.29, 0.42, 0.54, 0.64, 0.75, 0.88, 1],
};
for (const clip of Object.keys(latinLandings)) {
  matches(sample(clip, 0), joined, `waltz -> ${clip}`);
  matches(sample(clip, 1), joined, `${clip} -> waltz`);
}

const midpoint = sample('idle', 0.5);
const [dippedBride, supportingGroom] = sample('dip', 1);
const dipDrop = joined[0].head.position.y - dippedBride.head.position.y;
const dipReach = joined[0].head.position.x - dippedBride.head.position.x;
const dipHeightGap =
  supportingGroom.head.position.y - dippedBride.head.position.y;
assert.ok(
  dipDrop > 0.25 && dipReach > 0.35 && dipHeightGap > 0.35,
  `The final dip must visibly lower the bride while the groom supports her (${dipDrop} drop, ${dipReach} lean, ${dipHeightGap} head-height difference)`,
);
const front = new Vector3(0, 0, 1);
function facing(root, index) {
  return front
    .clone()
    .applyQuaternion(actors[index].rig.quaternion)
    .applyQuaternion(
      root.rotation
        .clone()
        .multiply(neutral[index].root.rotation.clone().invert()),
    );
}

const entranceAt = (seconds) =>
  sample('entrance', seconds / durations.entrance);
const opening = entranceAt(0);
const strideStart = sample('groom-lead-in', 0);
for (const joint of Object.values(strideStart[1])) joint.position.x += 0.58;
matches(strideStart, opening, 'lead-in loop seam');
entranceAt(0);
const startBounds = actors.map(({ mesh }, index) => {
  const { min, max } = new Box3().setFromObject(mesh, true);
  return index === 0 ? min.x : max.x;
});
assert.ok(
  startBounds[0] - startBounds[1] > 1.6,
  'Opening actors are not separated',
);
const greeting = entranceAt(2.85);
for (const [index, { name }] of actors.entries()) {
  const bride = index === 0;
  const sign = bride ? 1 : -1;
  const start = new Vector3(bride ? 1.2 : -1.95, 0, bride ? -0.015 : -0.34);
  const arrived = new Vector3(0.315 * sign, 0, 0.015 * sign);
  const t = bride ? 1.85 : 2.85;
  assert.ok(
    opening[index].root.position.distanceTo(start) < 0.002,
    `${name}: wrong opening position`,
  );
  assert.ok(
    entranceAt(t)[index].root.position.distanceTo(arrived) < 0.002 &&
      entranceAt(t - 0.2)[index].root.position.distanceTo(arrived) > 0.01 &&
      greeting[index].root.position.distanceTo(arrived) < 0.002,
    `${name}: approach must finish at ${t}s and hold at the greeting`,
  );
  assert.ok(
    facing(greeting[index].root, index).x * -sign > 0.96,
    `${name}: must greet facing partner`,
  );
  assert.ok(
    Math.abs(portrait[index].root.position.x - 0.315 * sign) < 0.002 &&
      Math.abs(portrait[index].root.position.z) < 0.002 &&
      facing(portrait[index].root, index).z > 0.99,
    `${name}: entrance must end side by side facing camera`,
  );
}
assert.ok(
  entranceAt(0.333)[0].root.position.distanceTo(opening[0].root.position) <
    0.001 &&
    entranceAt(0.45)[0].root.position.distanceTo(opening[0].root.position) >
      0.005 &&
    entranceAt(0.333)[1].root.position.distanceTo(opening[1].root.position) >
      0.03,
  'Entrance must stagger the approaches: groom first, bride around 0.35s',
);

for (const [index, { name }] of actors.entries()) {
  const breath = midpoint[index].head.position.distanceTo(
    neutral[index].head.position,
  );
  assert.ok(
    breath > 0.005 && breath < 0.045,
    `${name}: breathing motion missing or excessive`,
  );
  const turnAngle = joined[index].root.rotation
    .clone()
    .multiply(neutral[index].root.rotation.clone().invert());
  assert.ok(
    front.clone().applyQuaternion(turnAngle).x * (index === 0 ? 1 : -1) > 0.35,
    `${name}: not turning toward partner`,
  );
}

let maxStanceDrift = 0;
let maxClaspGap = 0;
let maxWaltzDrift = 0;
let maxEntranceDrift = 0;
let maxEntranceClaspGap = 0;
let maxTurnClaspGap = 0;
const maxFrameGap = [0, 0];
const walkLiftAtPeak = [];
const danceBounds = new Box3();
const danceAngles = [];
const initialSpan = joined[1].root.position
  .clone()
  .sub(joined[0].root.position);
const initialCenter = joined[0].root.position
  .clone()
  .lerp(joined[1].root.position, 0.5);
let centerTravel = 0;
const releaseSteps = [
  [0.02, 0.5],
  [0.52, 0.97],
];
const approachSteps = [
  [
    [0.35, 0.7],
    [0.71, 1.09],
    [1.1, 1.48],
    [1.49, 1.85],
  ],
  [
    [0, 0.46],
    [0.48, 0.9],
    [0.92, 1.26],
    [1.28, 1.58],
    [1.6, 1.93],
    [1.95, 2.35],
    [2.37, 2.85],
  ],
];
const pivotSteps = [
  [3.12, 3.51],
  [3.54, 3.94],
];
const turnSteps = [
  [0.02, 0.235],
  [0.255, 0.485],
  [0.505, 0.735],
  [0.755, 0.98],
];
const turnAngles = [];

function stepWindows(clip, actor, side) {
  const offset = side === (actor === 0 ? 'L' : 'R') ? 0 : 1;
  if (clip === 'groom-lead-in')
    return actor === 0 ? [] : [[offset / 2, (offset + 1) / 2]];
  if (clip === 'entrance') {
    return approachSteps[actor]
      .filter((_, i) => i % 2 === offset)
      .concat([pivotSteps[1 - offset]])
      .map((window) => window.map((t) => t / durations.entrance));
  }
  if (clip === 'turn') return turnSteps.filter((_, i) => i % 2 === offset);
  if (clip === 'dip') return offset === 0 ? [[0, 0.29]] : [[0.31, 0.57]];
  if (latinLandings[clip]) {
    return latinLandings[clip]
      .slice(0, -1)
      .flatMap((start, index) =>
        index % 2 === offset
          ? [[start, start + 0.86 * (latinLandings[clip][index + 1] - start)]]
          : [],
      );
  }
  const exit = releaseSteps[offset].map((p) => claspEnd + (1 - claspEnd) * p);
  return [offset, offset + 2, offset + 4]
    .map((beat) => [beat * beatLength, (beat + landing) * beatLength])
    .concat([exit]);
}

const soleLow = (vertices) => Math.min(...vertices.map(({ y }) => y));
function buildFootAnchors(clip) {
  return actors.map(({ soles }, index) =>
    Object.fromEntries(
      Object.keys(soles).map((side) => {
        const windows = stepWindows(clip, index, side);
        const joint = `foot_${side}`;
        const anchors = [...windows, [1]].map(
          ([start], i) =>
            sample(clip, ((windows[i - 1]?.[1] ?? 0) + start) / 2)[index][
              joint
            ],
        );
        for (const [i, [start, end]] of windows.entries()) {
          sample(clip, (start + end) / 2);
          const peak = soleLow(soles[side]());
          const stride = anchors[i].position.distanceTo(
            anchors[i + 1].position,
          );
          const transition = clip !== 'dance' || start >= claspEnd;
          const latin = Boolean(latinLandings[clip]);
          assert.ok(
            stride > (latin ? 0.012 : transition ? 0.025 : 0.06) &&
              stride < (clip === 'cross-body' ? 0.7 : 0.64) &&
              peak > (latin ? 0.018 : 0.033) &&
              peak < (latin ? 0.115 : 0.1),
            `${clip} ${actors[index].name} ${side} swing ${i + 1}: invalid stride (${stride} m) or lift (${peak} m)`,
          );
        }
        return [side, { windows, anchors }];
      }),
    ),
  );
}

function inspectFeet(joints, at, clip, p, index, footAnchors) {
  const actor = actors[index];
  let ground = Infinity;
  for (const [side, getVertices] of Object.entries(actor.soles)) {
    const low = soleLow(getVertices());
    ground = Math.min(ground, low);
    const reference = neutral[index][`foot_${side}`];
    const foot = joints[`foot_${side}`];
    const position = foot.position.clone();
    let planted = reference;
    if (clip === 'walk') {
      const windows = walkSteps[side];
      const moving = windows.find(([start, end]) => p > start && p < end);
      if (moving) {
        const phase = (p - moving[0]) / (moving[1] - moving[0]);
        if (Math.abs(phase - 0.5) < 0.005) walkLiftAtPeak.push(low);
        continue;
      }
      position.x +=
        walkDistance * p -
        windows.reduce(
          (x, [, end, distance]) => x + (p >= end ? distance : 0),
          0,
        );
    } else if (footAnchors) {
      const { windows, anchors } = footAnchors[index][side];
      assert.ok(
        low > -0.006,
        `${at}, ${actor.name} ${side}: shoe penetrates floor (${low} m)`,
      );
      if (windows.some(([start, end]) => p > start - 0.005 && p < end + 0.005))
        continue;
      planted = anchors[windows.filter(([, end]) => p > end).length];
    }
    const drift = position.distanceTo(planted.position);
    const tilt = foot.rotation.angleTo(planted.rotation);
    if (clip === 'walk') maxStanceDrift = Math.max(maxStanceDrift, drift);
    if (clip === 'dance') maxWaltzDrift = Math.max(maxWaltzDrift, drift);
    if (clip === 'groom-lead-in' || clip === 'entrance' || clip === 'turn') {
      maxEntranceDrift = Math.max(maxEntranceDrift, drift);
    }
    const tolerance = footAnchors ? 0.006 : clip === 'walk' ? 0.002 : 0.001;
    assert.ok(
      drift < tolerance && Math.abs(low) < (footAnchors ? 0.005 : 0.002),
      `${at}, ${actor.name} ${side}: stance drift ${drift} m or sole off floor (${low} m)`,
    );
    if (clip === 'walk' || footAnchors)
      assert.ok(
        tilt < (footAnchors ? 0.018 : 0.004),
        `${at}, ${actor.name} ${side}: planted shoe rotated`,
      );
  }
  assert.ok(
    Math.abs(ground) < (footAnchors ? 0.006 : 0.002),
    `${at}, ${actor.name}: lowest sole off the ground (${ground} m)`,
  );
  assert.ok(
    footAnchors ||
      joints.root.position.distanceTo(neutral[index].root.position) < 0.001,
    `${at}, ${actor.name}: unexpected embedded root travel`,
  );
}

function closestDistance(a, b) {
  let squared = Infinity;
  for (const left of a)
    for (const right of b)
      squared = Math.min(squared, left.distanceToSquared(right));
  return Math.sqrt(squared);
}

entranceAt(2.45);
assert.ok(
  closestDistance(...actors.map(({ palm }) => palm())) > 0.1,
  'Clasp starts before the greeting',
);
entranceAt(4);
for (const [index, { framePalm }] of actors.entries()) {
  assert.ok(
    ['palm', 'framePalm'].every(
      (hand) => closestDistance(framePalm(), actors[1 - index][hand]()) > 0.08,
    ),
    `${actors[index].name}: free hand must not join the entrance clasp`,
  );
}

for (const clip of [...Object.keys(durations), 'groom-lead-in']) {
  const latin = Boolean(latinLandings[clip]);
  const footAnchors =
    latin ||
    ['groom-lead-in', 'entrance', 'turn', 'dance', 'dip'].includes(clip)
      ? buildFootAnchors(clip)
      : undefined;
  const poses = [];
  const latinBounds = new Box3();
  let overheadGap = 0;
  for (let i = 0; i <= count; i += 1) {
    const p = i / count;
    const at = `${clip} p=${p.toFixed(4)}`;
    const pose = sample(clip, p);
    poses.push(pose);
    const seconds =
      p * (clip === 'groom-lead-in' ? leadInDuration : durations[clip]);
    if (clip === 'entrance' && seconds >= 1.85 && seconds <= 2.85) {
      assert.ok(
        pose[0].root.position.distanceTo(greeting[0].root.position) < 0.002,
        `${at}: bride must stay at the greeting while the groom approaches`,
      );
    }
    pose.forEach((joints, index) =>
      inspectFeet(joints, at, clip, p, index, footAnchors),
    );
    if (clip === 'underarm-spin' && p >= 0.28 && p <= 0.69) {
      const [a, b] = actors.map(({ palm }) => palm());
      overheadGap = Math.max(overheadGap, closestDistance(a, b));
    }
    if (clip === 'dance' ? i % 2 === 0 : i % 8 === 0) {
      for (const { mesh, name } of actors) {
        const box = new Box3().setFromObject(mesh, true);
        const { min, max } = box;
        const minHeight =
          clip === 'dip' && name === 'Bride' ? 1.25 : latin ? 1.48 : 1.58;
        assert.ok(
          Math.abs(min.y) < 0.006 && max.y >= minHeight && max.y <= 2,
          `${at}, ${name}: invalid body bounds (${min.y} to ${max.y} m)`,
        );
        if (clip === 'dance') danceBounds.union(box);
        if (latin) latinBounds.union(box);
      }
    }
    if (clip === 'dance' && p <= claspEnd) {
      const [a, b] = pose.map(({ root }) => root.position);
      const span = b.clone().sub(a);
      centerTravel = Math.max(
        centerTravel,
        a.clone().lerp(b, 0.5).distanceTo(initialCenter),
      );
      const [heading, partner] = pose.map(({ root }, actor) =>
        new Vector3(1, 0, 0).applyQuaternion(
          root.rotation
            .clone()
            .multiply(joined[actor].root.rotation.clone().invert()),
        ),
      );
      let angle = Math.atan2(heading.z, heading.x);
      const prev = danceAngles.at(-1) ?? 0;
      if (angle - prev < -Math.PI) angle += 2 * Math.PI;
      assert.ok(
        angle >= prev - 0.0005 && angle - prev < 0.14,
        `${at}: couple yaw reverses or jumps`,
      );
      assert.ok(
        heading.distanceTo(partner) < 0.002,
        `${at}: actors do not turn together`,
      );
      assert.ok(
        span.distanceTo(initialSpan.clone().applyAxisAngle(vertical, -angle)) <
          0.075,
        `${at}: root positions do not travel with the figure`,
      );
      danceAngles.push(angle);
    }
    if (clip === 'turn') {
      const [bride, groom] = pose.map(({ root }) => root.position);
      const span = bride.clone().sub(groom);
      const angle = Math.atan2(span.z, span.x);
      const prev = turnAngles.at(-1) ?? 0;
      assert.ok(
        angle >= prev - 0.0005 &&
          angle - prev < 0.04 &&
          span.length() >= 0.43 &&
          span.length() <= 0.64 &&
          bride.clone().lerp(groom, 0.5).length() < 0.002,
        `${at}: turn must swap sides in a continuous arc around center`,
      );
      turnAngles.push(angle);
    }
    if (
      (clip === 'dance' && p <= claspEnd) ||
      clip === 'dip' ||
      clip === 'turn' ||
      (clip === 'entrance' && seconds >= 3.04)
    ) {
      const [a, b] = actors.map(({ palm }) => palm());
      const gap = closestDistance(a, b);
      const overlap =
        Math.max(...b.map(({ y }) => y)) - Math.min(...a.map(({ y }) => y));
      if (clip === 'entrance') {
        maxEntranceClaspGap = Math.max(maxEntranceClaspGap, gap);
      }
      if (clip === 'turn') maxTurnClaspGap = Math.max(maxTurnClaspGap, gap);
      if (clip === 'dance') maxClaspGap = Math.max(maxClaspGap, gap);
      assert.ok(
        gap < 0.018 && overlap < 0.02 && overlap > -0.018,
        `${at}: clasp is separated or crossed (${gap} m nearest vertices, ${overlap} m vertical overlap)`,
      );
    }
    if (
      (clip === 'dance' && p <= claspEnd) ||
      (clip === 'turn' && i === count)
    ) {
      for (const [index, { framePalm }] of actors.entries()) {
        const frameGap = closestDistance(
          framePalm(),
          actors[1 - index].frameCloth(),
        );
        assert.ok(
          frameGap < 0.058,
          `${at}: supporting hand leaves the partner's upper arm (${frameGap} m)`,
        );
        maxFrameGap[index] = Math.max(maxFrameGap[index], frameGap);
      }
    }
    if (clip === 'dance' && p >= 0.94) {
      const [a, b] = actors.map(({ palm }) => palm());
      assert.ok(
        closestDistance(a, b) > 0.1,
        `${at}: did not release the clasp`,
      );
    }
    if (clip === 'dip' && p >= 0.5) {
      const supportGap = closestDistance(
        actors[1].framePalm(),
        actors[0].backCloth(),
      );
      assert.ok(
        supportGap < 0.045,
        `${at}: groom loses contact with the bride's back (${supportGap} m)`,
      );
    }
  }
  if (latin) {
    const envelope = latinBounds.getSize(new Vector3());
    assert.ok(
      envelope.x < 1.62 && envelope.y < 2,
      `${clip}: exceeds portrait framing (${envelope.toArray()})`,
    );
  }
  if (clip === 'underarm-spin') {
    let rotation = 0;
    for (let i = 1; i <= count; i += 1) {
      const previous = front
        .clone()
        .applyQuaternion(poses[i - 1][0].root.rotation);
      const next = front.clone().applyQuaternion(poses[i][0].root.rotation);
      rotation += Math.atan2(
        new Vector3().crossVectors(previous, next).dot(vertical),
        previous.dot(next),
      );
    }
    const [bride] = sample(clip, 0.44);
    const [a, b] = actors.map(({ palm }) => palm());
    const height = Math.min(
      ...[a, b].map((hand) => Math.max(...hand.map(({ y }) => y))),
    );
    assert.ok(
      Math.abs(Math.abs(rotation) - 2 * Math.PI) < 0.05,
      'Bride must make a full underarm turn',
    );
    assert.ok(
      height - bride.head.position.y > 0.18,
      'The underarm turn must read as an overhead lead',
    );
    assert.ok(
      overheadGap < 0.045,
      `The raised clasp separates (${overheadGap} m)`,
    );
  }
  if (clip === 'cross-body') {
    const [bride, groom] = sample(clip, 0.6);
    assert.ok(
      bride.root.position.x - groom.root.position.x > 0.55,
      'The cross-body pass must visibly trade sides',
    );
    assert.ok(
      poses.every(
        ([a, b]) => a.root.position.distanceTo(b.root.position) > 0.34,
      ),
      'The dancers must use separate passing lanes',
    );
  }
  if (clip === 'dance') {
    for (const [index, actor] of actors.entries()) {
      const at = (p) => poses[Math.round(p * count)][index];
      let spread = 0;
      for (let beat = 0; beat < 6; beat += 1) {
        const middle = at((beat + 0.4) * beatLength).root.rotation;
        const end = at((beat + 1) * beatLength);
        const active = `foot_${(beat % 2 === 0) === (index === 0) ? 'L' : 'R'}`;
        const relative = middle
          .clone()
          .multiply(neutral[index].root.rotation.clone().invert());
        const facing = front
          .clone()
          .applyQuaternion(actor.rig.quaternion)
          .applyQuaternion(relative);
        const step = end[active].position
          .clone()
          .sub(at(beat * beatLength)[active].position);
        const fore = step.dot(facing);
        const side = Math.abs(
          step.dot(new Vector3().crossVectors(vertical, facing)),
        );
        const feetApart = end.foot_L.position.distanceTo(end.foot_R.position);
        const pass = [
          fore * (beat === 0 ? 2 * index - 1 : 1 - 2 * index) > 0.065,
          side > 0.34 && side > Math.abs(fore),
          feetApart < 0.22 && spread - feetApart > 0.08,
        ][beat % 3];
        assert.ok(
          pass,
          `${actor.name}: waltz count ${beat + 1} does not read as forward/back, side, close`,
        );
        spread = feetApart;
      }
      for (const start of [0, 0.4]) {
        const low = Math.min(
          ...[0.08, 0.11, 0.14, 0.17].map(
            (p) => at(start + p).pelvis.position.y,
          ),
        );
        const high = Math.max(
          ...[0.28, 0.31, 0.34, 0.37].map(
            (p) => at(start + p).pelvis.position.y,
          ),
        );
        assert.ok(
          high - low > 0.06 && high - at(start + 0.4).pelvis.position.y > 0.018,
          `${actor.name}: missing rise-and-fall in the figure at p=${start}`,
        );
      }
    }
  }
  for (let i = count; i >= 0; i -= 1) {
    matches(
      sample(clip, i / count),
      poses[i],
      `${clip} reverse p=${(i / count).toFixed(4)}`,
    );
  }
  matches(sample(clip, 0.475), poses[114], `${clip} direct repeat`);
}

const swapDegrees = (turnAngles.at(-1) * 180) / Math.PI;
assert.ok(
  swapDegrees > 155 && swapDegrees <= 185,
  `Expected a half-turn into offset waltz stance, found ${swapDegrees} degrees`,
);

assert.ok(
  walkLiftAtPeak.length >= 8 &&
    walkLiftAtPeak.every((height) => height > 0.045 && height < 0.11),
  `Walk is missing clear but compact swing-foot lift (${walkLiftAtPeak.join(', ')} m)`,
);

const turnDegrees = ((danceAngles.at(-1) - danceAngles[0]) * 180) / Math.PI;
const halfTurnDegrees =
  ((danceAngles[Math.round(0.4 * count)] - danceAngles[0]) * 180) / Math.PI;
assert.ok(
  Math.abs(turnDegrees - 360) < 1 && Math.abs(halfTurnDegrees - 180) < 1,
  `Expected two real half-turns, found ${halfTurnDegrees} and ${turnDegrees - halfTurnDegrees} degrees`,
);
assert.ok(
  centerTravel > 0.12,
  `Dance is not traveling (${centerTravel} m from start)`,
);
const envelope = danceBounds.getSize(new Vector3());
assert.ok(
  envelope.x <= 1.5 && envelope.y <= 2,
  `Dance exceeds portrait envelope (${envelope.x} m wide, ${envelope.y} m high)`,
);

console.log(
  `Khronos glTF Validator ${validator.version()}: 0 errors, 0 warnings`,
);
console.log(
  `${uri}: ${bytes.length} bytes, ${info.totalTriangleCount} triangles, ${info.drawCallCount} draws`,
);
console.log(
  animations
    .map(
      ({ name, duration, tracks }) =>
        `${name} ${duration}s (${tracks.length} tracks)`,
    )
    .join('; '),
);
console.log(
  `Pose seams and reverse seek pass; walk +${walkDistance} m, final gather p=0.80-1.00, max stance drift ${(maxStanceDrift * 1000).toFixed(2)} mm`,
);
console.log(
  `Entrance: groom x=${opening[1].root.position.x.toFixed(3)} m lands at 2.85s, bride x=${opening[0].root.position.x.toFixed(3)} m starts at ~0.35s and lands at 1.85s; opening bounds inner X ${startBounds[1].toFixed(3)}/${startBounds[0].toFixed(3)} m`,
);
console.log(
  `Entrance/turn max stance drift ${(maxEntranceDrift * 1000).toFixed(2)} mm; clasp from 3.04s, max gap ${(maxEntranceClaspGap * 1000).toFixed(2)}/${(maxTurnClaspGap * 1000).toFixed(2)} mm through entrance/turn`,
);
console.log(
  `Dance ${turnDegrees.toFixed(1)}° in two ${halfTurnDegrees.toFixed(1)}° figures; center travels ${(centerTravel * 100).toFixed(1)} cm from entry; max stance drift ${(maxWaltzDrift * 1000).toFixed(2)} mm`,
);
console.log(
  `Dance clasp p=0.00-${claspEnd.toFixed(2)} then release, max nearest hand-vertex gap ${(maxClaspGap * 1000).toFixed(2)} mm; secondary frame ${maxFrameGap.map((gap) => (gap * 1000).toFixed(1)).join('/')} mm`,
);
console.log(
  'Underarm spin and cross-body pass: foot plants, framing, and entry/exit seams pass',
);
console.log(
  `Final dip lowers the bride ${(dipDrop * 100).toFixed(1)} cm with a planted stance and continuous contact`,
);
console.log(
  `Dance envelope ${envelope
    .toArray()
    .map((v) => v.toFixed(3))
    .join(' x ')} m (width x height x depth)`,
);

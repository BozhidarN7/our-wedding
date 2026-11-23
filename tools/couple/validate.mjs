/* eslint-disable max-lines */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import validator from 'gltf-validator';
import { AnimationMixer, Box3, LoopOnce, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const uri = 'couple-blockout-v3.glb';
const durations = { idle: 3, turn: 1.5, dance: 5, walk: 2.5, celebrate: 2.5 };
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
assert.ok(bytes.length <= 512 * 1024, 'Blockout exceeds 512 KiB');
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
  durations,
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
  const action = actions.get(name);
  if (action !== current) {
    current?.stop();
    action.reset().play();
    action.paused = true;
    current = action;
  }
  action.time = progress * durations[name];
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

function matches(actual, expected, at) {
  actual.forEach((joints, actor) => {
    for (const [key, joint] of Object.entries(joints)) {
      const reference = expected[actor][key];
      const distance = joint.position.distanceTo(reference.position);
      const angle = joint.rotation.angleTo(reference.rotation);
      assert.ok(
        distance < 0.00005 &&
          angle < 0.0002 &&
          joint.scale.distanceTo(reference.scale) < 0.00005,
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
  ['turn', 0],
  ['dance', 1],
  ['walk', 0],
  ['walk', 1],
  ['celebrate', 0],
]) {
  matches(sample(clip, p), neutral, `${clip} ${p === 0 ? 'start' : 'end'}`);
}
const joined = sample('turn', 1);
matches(sample('dance', 0), joined, 'turn -> dance');

const midpoint = sample('idle', 0.5);
const celebration = sample('celebrate', 1);
const front = new Vector3(0, 0, 1);
for (const [index, { name, claspHand }] of actors.entries()) {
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
  assert.ok(
    celebration[index][claspHand].position.y -
      neutral[index][claspHand].position.y >
      0.35,
    `${name}: no celebration gesture`,
  );
}

let maxStanceDrift = 0;
let maxClaspGap = 0;
let maxWaltzDrift = 0;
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
const turnSteps = [
  [0.02, 0.5],
  [0.52, 0.97],
];

function waltzSteps(clip, actor, side) {
  const offset = side === (actor === 0 ? 'L' : 'R') ? 0 : 1;
  if (clip === 'turn') return [turnSteps[offset]];
  const exit = turnSteps[offset].map((p) => claspEnd + (1 - claspEnd) * p);
  return [offset, offset + 2, offset + 4]
    .map((beat) => [beat * beatLength, (beat + landing) * beatLength])
    .concat([exit]);
}

const soleLow = (vertices) => Math.min(...vertices.map(({ y }) => y));
function buildFootAnchors(clip) {
  return actors.map(({ soles }, index) =>
    Object.fromEntries(
      Object.keys(soles).map((side) => {
        const windows = waltzSteps(clip, index, side);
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
          const transition = clip === 'turn' || start >= claspEnd;
          assert.ok(
            stride > (transition ? 0.025 : 0.06) &&
              stride < 0.64 &&
              peak > 0.033 &&
              peak < 0.1,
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
    if (footAnchors) maxWaltzDrift = Math.max(maxWaltzDrift, drift);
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

for (const clip of Object.keys(durations)) {
  const footAnchors =
    clip === 'turn' || clip === 'dance' ? buildFootAnchors(clip) : undefined;
  const poses = [];
  for (let i = 0; i <= count; i += 1) {
    const p = i / count;
    const at = `${clip} p=${p.toFixed(4)}`;
    const pose = sample(clip, p);
    poses.push(pose);
    pose.forEach((joints, index) =>
      inspectFeet(joints, at, clip, p, index, footAnchors),
    );
    if (clip === 'dance' ? i % 2 === 0 : i % 8 === 0) {
      for (const { mesh, name } of actors) {
        const box = new Box3().setFromObject(mesh, true);
        const { min, max } = box;
        assert.ok(
          Math.abs(min.y) < 0.006 && max.y >= 1.58 && max.y <= 2,
          `${at}, ${name}: invalid body bounds (${min.y} to ${max.y} m)`,
        );
        if (clip === 'dance') danceBounds.union(box);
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
    if (
      (clip === 'dance' && p <= claspEnd) ||
      (clip === 'turn' && i === count)
    ) {
      const [a, b] = actors.map(({ palm }) => palm());
      const gap = closestDistance(a, b);
      const overlap =
        Math.max(...b.map(({ y }) => y)) - Math.min(...a.map(({ y }) => y));
      maxClaspGap = Math.max(maxClaspGap, gap);
      assert.ok(
        gap < 0.018 && overlap < 0.02 && overlap > -0.018,
        `${at}: clasp is separated or crossed (${gap} m nearest vertices, ${overlap} m vertical overlap)`,
      );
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
  `Dance ${turnDegrees.toFixed(1)}° in two ${halfTurnDegrees.toFixed(1)}° figures; center travels ${(centerTravel * 100).toFixed(1)} cm from entry; max stance drift ${(maxWaltzDrift * 1000).toFixed(2)} mm`,
);
console.log(
  `Dance clasp p=0.00-${claspEnd.toFixed(2)} then release, max nearest hand-vertex gap ${(maxClaspGap * 1000).toFixed(2)} mm; secondary frame ${maxFrameGap.map((gap) => (gap * 1000).toFixed(1)).join('/')} mm`,
);
console.log(
  `Dance envelope ${envelope
    .toArray()
    .map((v) => v.toFixed(3))
    .join(' x ')} m (width x height x depth)`,
);

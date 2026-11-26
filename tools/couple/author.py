"""Scroll-driven couple choreography; Blender 5.3.0 (02f0899d78e3).

From the repository root, regenerate the editable scene and exported fixture:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
    --python-exit-code 1 --python tools/couple/author.py
  node tools/couple/validate.mjs

To preserve hand edits, save them in the .blend and use the same Blender
command with `tools/couple/couple-blockout-v4.blend` before `--python-exit-code`
and `-- --export-only` at the end. Full generation only overwrites v4.
The Blender timeline previews `entrance`, `turn`, `dance`, `walk`, `idle`,
`underarm-spin`, `cross-body`, and `dip`.

Metre scale; Blender Z-up/-Y front becomes glTF +Y-up/+Z front. Both armature
objects sit at ground Y=0 and turn a few degrees inward. Export is standard
uncompressed GLB: material factors and normals, no textures, cameras, lights,
or leaf bones, with one paired animation per NLA track name.
Blender warns about unparented armature modifiers on export; they deliberately
emit root-level meshes as recommended by the Khronos glTF Validator.

`walk` is in place: add +0.55 m on stage X linearly with progress. Reverse
both clip and stage progress to travel back. Final gather: 0.80-1.00.
`entrance` starts with a repeatable two-step lead-in: advance the groom rig
by +0.58 m each time it repeats. The rest of `entrance` and all of `turn`
are floor-anchored and need no external travel.
`dance` completes two three-count half-turns over 0.00-0.80, then opens and
releases to the neutral walk seam over 0.80-1.00. No external travel is needed.
The Latin figures start and end in that same hold, preserving the dip seam.
"""

import sys
from math import cos, pi, radians, sin, sqrt, tau
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector


SOURCE = Path(__file__).resolve().parent
FIXTURE = "couple-blockout-v4"
GLB = SOURCE.parent.parent / "public" / "couple" / f"{FIXTURE}.glb"
BLEND = SOURCE / f"{FIXTURE}.blend"
LEAD_IN_FRAMES = 20
CLIPS = {"entrance": LEAD_IN_FRAMES + 96, "turn": 36, "dance": 120, "walk": 60,
         "idle": 72, "underarm-spin": 72, "cross-body": 84, "dip": 60}
WALK_DISTANCE = .55
LEAD_IN_DISTANCE = .58
GROOM_START = (-1.95, .34, 0)
VERTICAL = Vector((0, 0, 1))
# Entrance cue times in seconds; each pair is one swing and its landing.
APPROACH = {
    "Bride": ((.35, .70), (.71, 1.09), (1.10, 1.48), (1.49, 1.85)),
    "Groom": ((0, .46), (.48, .90), (.92, 1.26), (1.28, 1.58),
              (1.60, 1.93), (1.95, 2.35), (2.37, 2.85)),
}
PORTRAIT_PIVOT = ((3.12, 3.51), (3.54, 3.94))
PORTRAIT_DROP = .012
PORTRAIT_PALM = (-.235, 1.115)
TURN_STEPS = ((.02, .235), (.255, .485), (.505, .735), (.755, .98))
# Clockwise from above: forward/back, side, close; reverse roles and repeat.
# Each landmark is (couple yaw in degrees, floor center X, floor center Y).
WALTZ_PATH = ((0, 0, 0), (-42, -.145, .025), (-132, -.105, .045), (-180, -.02, .02),
              (-222, -.169, .02), (-312, -.074, -.015), (-360, 0, 0))
HOLD_END = .8
LANDING = .72

# Each landing marks (time, bride (x, y, yaw), groom (x, y, yaw)). The
# cross-body pass takes separate floor lanes so the couple can trade sides.
JOINED = ((-.208, -.071, 90), (.208, .071, -90))
SPIN_STEPS = (
    (0, *JOINED),
    (.18, (-.29, -.09, 105), (.18, .04, -94)),
    (.36, (-.26, -.14, 193), (.12, .035, -112)),
    (.52, (-.26, -.11, 278), (.14, .06, -104)),
    (.67, (-.29, -.045, 363), (.16, .095, -86)),
    (.85, (-.25, -.08, 432), (.21, .08, -90)),
    (1, (-.208, -.071, 450), JOINED[1]),
)
CROSS_STEPS = (
    (0, *JOINED),
    (.16, (-.34, -.15, 68), (.33, .08, -111)),
    (.29, (-.17, -.28, 92), (.20, .24, -84)),
    (.42, (.124, -.29, 125), (-.11, .23, -51)),
    (.54, (.31, -.13, 249), (-.29, .09, 57)),
    (.64, (.34, .04, 276), (-.34, -.085, 86)),
    (.75, (.11, -.28, 290), (-.13, .15, 67)),
    (.88, (-.13, -.28, 365), (.13, .22, -12)),
    (1, (-.208, -.071, 450), JOINED[1]),
)


def material(name, hex_rgb):
    def linear(value):
        return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4

    rgb = tuple(linear(int(hex_rgb[i:i + 2], 16) / 255) for i in (0, 2, 4))
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    pbr = mat.node_tree.nodes.get("Principled BSDF")
    pbr.inputs["Base Color"].default_value = mat.diffuse_color
    pbr.inputs["Roughness"].default_value = 0.77
    return mat


class Figure:
    """Build one skinned mesh from weighted ring surfaces and small details."""

    def __init__(self, name, palette):
        self.name = name
        self.palette = palette
        self.vertices = []
        self.faces = []
        self.weights = []
        self.styles = []
        self.bones = {}

    def bone(self, name, head, tail, parent=None):
        self.bones[name] = (head, tail, parent)

    def vertex(self, point, weight):
        index = len(self.vertices)
        self.vertices.append(point)
        self.weights.append({weight: 1.0} if isinstance(weight, str) else weight)
        return index

    def face(self, indices, mat, smooth):
        self.faces.append(indices)
        self.styles.append((mat, smooth))

    def rings(self, points, mat, smooth=True):
        rings = [[self.vertex(point, weight) for point, weight in ring] for ring in points]
        count = len(rings[0])
        for bottom, top in zip(rings, rings[1:]):
            for i in range(count):
                j = (i + 1) % count
                self.face((bottom[i], bottom[j], top[j], top[i]), mat, smooth)
        self.face(rings[0][::-1], mat, False)
        self.face(rings[-1], mat, False)

    def loft(self, profiles, mat, sides=16, smooth=True, pleats=0):
        # Profiles are (height, center X/Y, radii X/Y, weights).
        rings = []
        for z, x, y, rx, ry, weight in profiles:
            ring = []
            for i in range(sides):
                a = tau * i / sides
                fold = 1 + pleats * cos(7 * a + 1.3 * z)
                ring.append(((x + rx * cos(a) * fold, y + ry * sin(a) * fold, z), weight))
            rings.append(ring)
        self.rings(rings, mat, smooth)

    def ellipse(self, center, radii, mat, weight, sides=12, rows=6):
        x, y, z = center
        rx, ry, rz = radii
        angles = [pi * (i / rows - 0.5) for i in range(1, rows)]
        self.loft([(z - rz, x, y, rx * 0.12, ry * 0.12, weight),
                   *[(z + rz * sin(a), x, y, rx * cos(a), ry * cos(a), weight) for a in angles],
                   (z + rz, x, y, rx * 0.12, ry * 0.12, weight)], mat, sides)

    def chain(self, sections, mat, sides=10):
        centers = [Vector(point) for point, _, _, _ in sections]
        rings = []
        for i, (_, rx, ry, weight) in enumerate(sections):
            forward = (centers[min(i + 1, len(centers) - 1)] - centers[max(i - 1, 0)]).normalized()
            sideways = Vector((0, 1, 0)).cross(forward).normalized()
            normal = forward.cross(sideways)
            rings.append([(centers[i] + rx * cos(a) * sideways + ry * sin(a) * normal, weight)
                          for a in (tau * j / sides for j in range(sides))])
        self.rings(rings, mat)

    def patch(self, points, mat, weight):
        self.face([self.vertex(point, weight) for point in points], mat, False)

    def build(self, offset, yaw):
        scene = bpy.context.scene
        collection = bpy.data.collections.new(self.name)
        scene.collection.children.link(collection)
        arm = bpy.data.armatures.new(f"{self.name}Skeleton")
        rig = bpy.data.objects.new(f"{self.name}Rig", arm)
        collection.objects.link(rig)
        rig.location = offset
        rig.rotation_euler.z = radians(yaw)
        rig.show_in_front = True
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.mode_set(mode="EDIT")
        for key, (head, tail, parent) in self.bones.items():
            bone = arm.edit_bones.new(f"{self.name}_{key}")
            bone.head, bone.tail = head, tail
            if parent:
                bone.parent = arm.edit_bones[f"{self.name}_{parent}"]
                bone.use_connect = bone.head == bone.parent.tail
        bpy.ops.object.mode_set(mode="OBJECT")

        data = bpy.data.meshes.new(f"{self.name}Geometry")
        data.from_pydata(self.vertices, [], self.faces)
        mats = list(dict.fromkeys(mat for mat, _ in self.styles))
        for mat in mats:
            data.materials.append(self.palette[mat])
        for polygon, (mat, smooth) in zip(data.polygons, self.styles):
            polygon.material_index = mats.index(mat)
            polygon.use_smooth = smooth
        data.update()

        mesh = bpy.data.objects.new(f"{self.name}Mesh", data)
        collection.objects.link(mesh)
        # The modifier binds the mesh; a glTF skinned mesh should be a scene root.
        mesh.location = rig.location
        mesh.rotation_euler = rig.rotation_euler
        groups = {key: mesh.vertex_groups.new(name=f"{self.name}_{key}") for key in self.bones}
        for index, weights in enumerate(self.weights):
            for key, weight in weights.items():
                groups[key].add([index], weight, "REPLACE")
        modifier = mesh.modifiers.new("Deform with skeleton", "ARMATURE")
        modifier.object = rig

        return rig


def head(figure, chin, bride):
    width = 0.098 if bride else 0.106
    depths = [(0, .41, .041), (.022, .65, .062), (.054, .86, .083),
              (.099, .98, .091), (.154, 1, .100), (.205, .98, .101),
              (.249, .87, .092), (.281, .62, .068), (.299, .29, .037)]
    figure.loft([(chin + z, 0, .012, width * r, d, "head") for z, r, d in depths], "skin", 20)

    for side in (-1, 1):
        figure.ellipse((side * width * .96, .013, chin + .128), (.016, .022, .028), "skin", "head")
        figure.ellipse((side * .039, -.081, chin + .149), (.012, .008, .006), "ink", "head")
        figure.ellipse((side * .038, -.078, chin + .17), (.016, .007, .004), "hair", "head")
        if bride:
            figure.ellipse((side * .099, -.005, chin + .103), (.008, .009, .012), "gold", "head")
    figure.ellipse((0, -.088, chin + .123), (.015, .022, .021), "skin", "head")
    figure.ellipse((0, -.081, chin + .071), (.023, .008, .004), "rose", "head")

    # A fitted cap with an asymmetrical hairline, descending toward the nape.
    rings = []
    for row in range(6):
        ring = []
        for i in range(24):
            a = tau * i / 24
            front = max(0, -sin(a))
            lower = (.109 if bride else .133) + (.108 + .044 * cos(a)) * front ** 1.65
            z = lower + ((.315 if bride else .307) - lower) * row / 5
            volume = sqrt(max(.028, 1 - ((z - .146) / .183) ** 2))
            x = (width + .016) * volume * cos(a) + (.007 if bride else .015) * (row / 5) ** 2
            y = .011 + .129 * volume * sin(a)
            ring.append(((x, y, chin + z), "head"))
        rings.append(ring)
    figure.rings(rings, "hair")
    if bride:
        figure.ellipse((-.054, .104, chin + .147), (.079, .064, .071), "hair", "head", 16)
        for x, y, z, size in [(-.100, .032, .203, .014), (-.106, .046, .217, .011), (-.098, .059, .227, .008)]:
            figure.ellipse((x, y, chin + z), (size, size, size), "rose", "head", 8, 4)


def figure_for(name, palette):
    bride = name == "Bride"
    f = Figure(name, palette)
    pelvis, ribs, neck, chin = (.877, 1.129, 1.345, 1.415) if bride else (.985, 1.266, 1.514, 1.555)
    f.bone("root", (0, 0, 0), (0, 0, .14))
    f.bone("pelvis", (0, 0, pelvis), (0, 0, pelvis + .062), "root")
    f.bone("spine", (0, 0, pelvis + .062), (0, 0, ribs), "pelvis")
    f.bone("chest", (0, 0, ribs), (0, 0, neck), "spine")
    f.bone("neck", (0, 0, neck), (0, .008, chin + .024), "chest")
    f.bone("head", (0, .008, chin + .024), (0, .011, chin + .276), "neck")
    f.loft([(neck - .053, 0, .003, .073 if bride else .061, .045, "chest"),
            (neck + .02, 0, .003, .048, .044, {"chest": .35, "neck": .65}),
            (chin + .04, 0, .01, .043, .042, {"neck": .45, "head": .55})], "skin")
    head(f, chin, bride)

    if bride:
        f.bone("skirt", (0, 0, .79), (0, .01, .16), "pelvis")
        f.loft([(z, 0, y, x, depth, weight) for z, x, y, depth, weight in [
            (.175, .284, .013, .190, "skirt"), (.22, .270, .016, .182, "skirt"),
            (.38, .226, .013, .159, {"skirt": .84, "pelvis": .16}),
            (.6, .186, .008, .112, {"skirt": .4, "pelvis": .6}),
            (.82, .149, 0, .1, "pelvis"), (1.011, .112, 0, .091, "spine"),
        ]], "ivory", 28, False, pleats=.046)
        f.loft([(z, 0, y, x, depth, weight) for z, x, y, depth, weight in [
            (.995, .108, 0, .088, "spine"), (1.065, .118, -.002, .09, "spine"),
            (1.134, .13, -.005, .092, {"spine": .36, "chest": .64}),
            (1.204, .145, -.003, .089, "chest"), (1.284, .151, .003, .061, "chest"),
            (1.311, .086, .004, .046, "chest"),
        ]], "ivory", 20)
        f.loft([(.992, 0, 0, .117, .095, "spine"), (1.021, 0, 0, .114, .095, "spine")], "rose", 28)
    else:
        f.loft([(z, 0, y, x, depth, weight) for z, x, y, depth, weight in [
            (.899, .166, .003, .103, "pelvis"), (1.012, .171, .002, .099, "pelvis"),
            (1.138, .153, -.001, .093, "spine"), (1.268, .18, .002, .099, {"spine": .4, "chest": .6}),
            (1.402, .189, .007, .1, "chest"), (1.459, .165, .01, .077, "chest"),
            (1.493, .082, .007, .055, "chest"),
        ]], "suit", 20)
        f.loft([(1.481, 0, .003, .066, .056, "chest"),
                (1.516, 0, .003, .057, .052, "chest")], "ivory", 16)
        shirt = [(.012, -.103, 1.24), (.047, -.102, 1.391), (.074, -.09, 1.459), (.06, -.062, 1.506)]
        for (x, y, z), (tx, ty, tz) in zip(shirt, shirt[1:]):
            f.patch([(-x, y, z), (x, y, z), (tx, ty, tz), (-tx, ty, tz)], "ivory", "chest")
        for side in (-1, 1):
            lapel = [(side * .075, -.063, 1.501), (side * .113, -.09, 1.436),
                     (side * .077, -.108, 1.394), (side * .096, -.106, 1.37),
                     (side * .015, -.108, 1.235)]
            f.patch(lapel if side < 0 else lapel[::-1], "lapel", "chest")
        for x in (-.028, .028):
            f.ellipse((x, -.092, 1.466), (.026, .01, .014), "lapel", "chest", 8, 4)
        f.ellipse((0, -.099, 1.466), (.011, .008, .01), "lapel", "chest", 8, 4)
        for z in (1.151, 1.206):
            f.ellipse((.012, -.096, z), (.008, .004, .008), "lapel", "spine", 8, 4)
        f.ellipse((.1, -.103, 1.362), (.014, .008, .028), "sage", "chest", 8, 4)
        f.ellipse((.1, -.113, 1.383), (.018, .014, .015), "rose", "chest", 10, 4)

    for side, label in ((-1, "R"), (1, "L")):
        thigh, shin, foot = (f"{part}_{label}" for part in ("thigh", "shin", "foot"))
        hx, kx, fx = (side * value for value in ((.065, .075, .088) if bride else (.079, .09, .104)))
        hip, knee, ankle = (hx, 0, pelvis), (kx, -.006, .480 if bride else .516), (fx, 0, .078)
        f.bone(thigh, hip, knee, "pelvis")
        f.bone(shin, knee, ankle, thigh)
        f.bone(foot, ankle, (fx, -.132, .04), shin)
        if bride:
            # Only the ankle can be exposed by the long hem. Full shins would
            # push through the front of the static dress at the bent knee.
            f.loft([(z, x, y, radius, radius * .88, weight) for z, x, y, radius, weight in [
                (.072, fx, .004, .026, {shin: .35, foot: .65}),
                (.112, fx, .004, .027, shin), (.235, fx, .002, .028, shin),
            ]], "ivory", 10)
        else:
            f.loft([(z, x, y, r, depth, w) for z, x, y, r, depth, w in [
                (.073, fx, .006, .063, .057, shin), (.17, fx, .003, .059, .055, shin),
                (.44, kx, -.001, .068, .064, shin),
                (.516, kx, -.006, .073, .070, {shin: .49, thigh: .51}),
                (.65, kx, -.002, .075, .077, thigh), (.85, hx, .003, .082, .091, thigh),
                (.981, hx, .004, .081, .079, {thigh: .65, "pelvis": .35}),
            ]], "trouser", 14)
        toes = -.077 if bride else -.068
        f.loft([(0, fx, toes * .92, .042 if bride else .059, .108, foot),
                (.017, fx, toes, .045 if bride else .061, .114, foot),
                (.046, fx, toes * .87, .046 if bride else .058, .105, foot),
                (.075, fx, -.027, .039 if bride else .053, .072, foot),
                (.089, fx, 0, .034 if bride else .05, .056, foot)], "shoe", 14)

        upper, lower, hand = (f"{part}_{label}" for part in ("upperArm", "forearm", "hand"))
        if bride:
            shoulder = (side * .133, .003, 1.278)
            elbow = (side * .182, -.036, 1.089)
            wrist = (side * .041, -.134, 1.001 + side * .016)
            palm = (side * .016, -.149, .971 + side * .011)
        else:
            shoulder = (side * .171, .009, 1.428)
            elbow = (side * .216, -.017, 1.192)
            wrist = (side * (.149 if side < 0 else .206), -.12 if side < 0 else -.024, 1.002)
            palm = (wrist[0] - side * .008, wrist[1] - .012, .955)
        f.bone(upper, shoulder, elbow, "chest")
        f.bone(lower, elbow, wrist, upper)
        f.bone(hand, wrist, palm, lower)
        a, b, c = map(Vector, (shoulder, elbow, wrist))
        elbow_weights = {upper: .5, lower: .5}
        if bride:
            f.chain([((side * .111, .004, 1.306), .03, .031, {"chest": .55, upper: .45}),
                     (a, .052, .054, upper), (a.lerp(b, .32), .049, .046, upper)], "ivory")
            f.chain([(a.lerp(b, .24), .044, .042, upper), (a.lerp(b, .8), .037, .036, upper),
                     (b, .039, .036, elbow_weights), (b.lerp(c, .4), .035, .036, lower),
                     (c, .024, .023, {lower: .5, hand: .5})], "skin")
        else:
            f.chain([((side * .129, .009, 1.474), .033, .039, {"chest": .6, upper: .4}),
                     (a, .069, .069, upper), (a.lerp(b, .42), .065, .063, upper),
                     (a.lerp(b, .85), .054, .053, upper), (b, .053, .052, elbow_weights),
                     (b.lerp(c, .39), .049, .045, lower), (c, .038, .034, lower)], "suit")
            f.chain([(b.lerp(c, .96), .034, .033, lower),
                     (Vector(wrist).lerp(Vector(palm), .16), .033, .031, lower)], "ivory")
        f.chain([(wrist, .023 if bride else .027, .024, {lower: .45, hand: .55}),
                 (palm, .024 if bride else .032, .023 if bride else .028, hand),
                 (Vector(palm).lerp(Vector(wrist), -.52), .016, .016, hand)], "skin")

    return f.build((-.315, -.02, 0) if bride else (.315, .02, 0), 7 if bride else -6)


class Pose:
    """Pose-space FK plus two-link solves for asset-space hand and sole targets."""

    def __init__(self, rig):
        self.rig = rig
        self.bride = rig.name == "BrideRig"
        self.sign = 1 if self.bride else -1
        self.bones = {bone.name.split("_", 1)[1]: bone for bone in rig.pose.bones}
        self.rest = {key: bone.bone.matrix_local.copy() for key, bone in self.bones.items()}
        self.parents = {key: bone.parent.name.split("_", 1)[1] if bone.parent else None
                        for key, bone in self.bones.items()}
        self.world = rig.matrix_world.copy()
        self.inverse = self.world.inverted()
        self.yaw = rig.rotation_euler.z
        self.basis = {}
        self.previous_rotation = {}

    def base(self, key):
        parent = self.parents[key]
        if parent:
            return self.get(parent) @ self.rest[parent].inverted() @ self.rest[key]
        return self.rest[key]

    def get(self, key):
        base = self.base(key)
        return base @ self.basis[key] if key in self.basis else base

    def set(self, key, matrix):
        self.basis[key] = self.base(key).inverted() @ matrix

    def rotate(self, key, axis, angle, offset=(0, 0, 0)):
        matrix = self.get(key)
        rotation = Quaternion(Vector(axis), radians(angle)) @ matrix.to_quaternion()
        self.set(key, Matrix.LocRotScale(matrix.translation + Vector(offset), rotation, None))

    def local(self, key, x=0, y=0, z=0):
        self.basis[key] = Euler(tuple(map(radians, (x, y, z)))).to_matrix().to_4x4()

    def aim(self, key, direction, matrix):
        rotation = matrix.to_quaternion()
        delta = (rotation @ Vector((0, 1, 0))).rotation_difference(direction.normalized())
        self.set(key, Matrix.LocRotScale(self.get(key).translation, delta @ rotation, None))

    def solve(self, upper, lower, target, pole):
        upper_matrix, lower_matrix = self.get(upper), self.get(lower)
        start = upper_matrix.translation
        a, b = self.bones[upper].length, self.bones[lower].length
        axis = (target - start).normalized()
        distance = max(abs(a - b) + .00001, min(a + b - .000001, (target - start).length))
        side = (pole - axis * axis.dot(pole)).normalized()
        along = (a * a - b * b + distance * distance) / (2 * distance)
        joint = start + axis * along + side * sqrt(max(0, a * a - along * along))
        self.aim(upper, joint - start, upper_matrix)
        self.aim(lower, start + axis * distance - joint, lower_matrix)

    def hand(self, side, palm, direction, amount, frame=False):
        upper, lower, hand = (f"{part}_{side}" for part in ("upperArm", "forearm", "hand"))
        hand_matrix = self.get(hand)
        length = self.bones[hand].length
        start_dir = hand_matrix.to_quaternion() @ Vector((0, 1, 0))
        target_dir = start_dir.lerp(self.inverse.to_3x3() @ Vector(direction), amount).normalized()
        center = (hand_matrix.translation + start_dir * length).lerp(self.inverse @ Vector(palm), amount)
        wrist = center - target_dir * length
        # Blend away from the bind elbow plane as the hand reaches out.
        shoulder = self.get(upper).translation
        original_pole = self.get(lower).translation - shoulder
        outward = 1 if side == "L" else -1
        relaxed = Vector((outward * .4, .12, -1))
        formal = Vector((outward * .9, .16, -.35))
        elbow = formal if frame == 1 else relaxed.lerp(formal, frame)
        pole = original_pole.normalized().lerp(elbow.normalized(), amount)
        self.solve(upper, lower, wrist, pole)
        self.aim(hand, target_dir, hand_matrix)

    def foot(self, side, offset, lift, tip):
        thigh, shin, foot = (f"{part}_{side}" for part in ("thigh", "shin", "foot"))
        rest = self.rest[foot]
        target = rest.translation + self.inverse.to_3x3() @ Vector((offset, 0, lift))
        tilt_axis = self.inverse.to_3x3() @ Vector((0, -1, 0))
        # Use a front-bending knee near the broad steps, not the almost straight bind leg.
        self.solve(thigh, shin, target, Vector((0, -1, 0)))
        rotation = Quaternion(tilt_axis, radians(tip)) @ rest.to_quaternion()
        self.set(foot, Matrix.LocRotScale(self.get(foot).translation, rotation, None))

    def floor_foot(self, side, target, yaw, tip, body_yaw):
        thigh, shin, foot = (f"{part}_{side}" for part in ("thigh", "shin", "foot"))
        facing = Quaternion(VERTICAL, yaw - self.yaw)
        knee_yaw = yaw + .42 * ((body_yaw - yaw + pi) % tau - pi)
        pole = Quaternion(VERTICAL, knee_yaw - self.yaw) @ Vector((0, -1, 0))
        self.solve(thigh, shin, self.inverse @ target, pole)
        pitch = Quaternion(Vector((1, 0, 0)), radians(tip))
        rotation = facing @ pitch @ self.rest[foot].to_quaternion()
        self.set(foot, Matrix.LocRotScale(self.get(foot).translation, rotation, None))

    def key(self, frame):
        for key, bone in self.bones.items():
            location, rotation, _ = self.basis.get(key, Matrix.Identity(4)).decompose()
            previous = self.previous_rotation.get(key)
            if previous is not None and rotation.dot(previous) < 0:
                rotation.negate()
            self.previous_rotation[key] = rotation
            bone.rotation_mode = "QUATERNION"
            bone.rotation_quaternion = rotation
            bone.keyframe_insert("rotation_quaternion", frame=frame, group=bone.name)
            if key in ("root", "pelvis", "skirt"):
                bone.location = location
                bone.keyframe_insert("location", frame=frame, group=bone.name)


def smooth(value):
    t = min(1, max(0, value))
    return t * t * (3 - 2 * t)


def ramp(p, start, end):
    return smooth((p - start) / (end - start))


def frame_at(mark):
    angle, x, y = mark
    return Quaternion(VERTICAL, radians(angle)), Vector((x, y, 0))


def ballroom_root(pose, mark):
    rotation, center = frame_at(mark)
    return center + rotation @ Vector((-.208 * pose.sign, -.071 * pose.sign, 0))


def ballroom_shoe(pose, side, mark):
    yaw = radians(mark[0] + 90 * pose.sign)
    rest = pose.rest[f"foot_{side}"].translation
    ankle = ballroom_root(pose, mark) + Quaternion(VERTICAL, yaw) @ rest
    return ankle, yaw


def swing_shoe(start, end, phase, lift):
    a, yaw_a = start
    b, yaw_b = end
    phase = min(1, max(0, phase))
    travel = smooth(phase)
    arch = sin(pi * phase) ** 2
    return (a.lerp(b, travel) + VERTICAL * (lift * arch),
            yaw_a + (yaw_b - yaw_a) * travel, 8 * arch * cos(pi * phase))


def grounded(pose, root, yaw, shoes, drop, lean, amount):
    pose.rotate("root", VERTICAL, (yaw - pose.yaw) * 180 / pi, pose.inverse @ root)
    # Keep the ankle targets reachable even in the widest split stance.
    for side, (target, _, _) in shoes.items():
        thigh, shin = f"thigh_{side}", f"shin_{side}"
        delta = pose.world @ pose.get(thigh).translation - target
        reach = pose.bones[thigh].length + pose.bones[shin].length - .003 * amount
        drop = max(drop, delta.z - sqrt(max(0, reach ** 2 - delta.x ** 2 - delta.y ** 2)))
    pose.rotate("pelvis", VERTICAL, 0, (0, 0, -drop))
    forward = Quaternion(VERTICAL, yaw - pose.yaw) @ Vector((0, -1, 0))
    pose.rotate("chest", forward, lean - 1.7 * pose.sign * amount)
    pose.rotate("head", VERTICAL, -pose.sign * 11 * amount)
    if pose.bride:
        pose.rotate("skirt", forward, -1.25 * lean, (0, 0, .58 * drop))
        feet = sum((shoe[0] for shoe in shoes.values()), Vector()) / 2 - root
        feet.z = 0
        drift = pose.inverse.to_3x3() @ feet * amount
        if drift.length > .00001:
            pose.rotate("skirt", drift.cross(VERTICAL), min(12, 65 * drift.length))
    for side, shoe in shoes.items():
        pose.floor_foot(side, *shoe, yaw)


def ballroom(pose, mark, root, yaw, shoes, drop, lean, amount, clasp, back_hold):
    grounded(pose, root, yaw, shoes, drop, lean, amount)
    # Use the shared musical rise for both palms, independent of leg reach.
    rise = (.034 - drop) * .72
    rotation, center = frame_at(mark)
    # The bride's right hand lies over the groom's left; the supporting
    # palms approach the partner's upper arm on the opposite side.
    pose.hand("R" if pose.bride else "L",
              center + rotation @ Vector((-.008 * pose.sign, -.315, 1.258 + .022 * pose.sign + rise)),
              rotation @ Vector((pose.sign, -.18, 0)), clasp, frame=True)
    palm = (.125, .226, 1.346 + rise) if pose.bride else (-.224, .091, 1.303 + rise)
    direction = (.9, .30, .03) if pose.bride else (-.86, -.49, -.13)
    pose.hand("L" if pose.bride else "R", center + rotation @ Vector(palm),
              rotation @ Vector(direction), back_hold, frame=True)


def ballroom_release(pose, p):
    mark = WALTZ_PATH[-1]
    amount = 1 - smooth(p)
    yaw = pose.yaw + radians(mark[0])
    joined_yaw = radians(mark[0] + 90 * pose.sign)
    root = pose.world.translation.lerp(ballroom_root(pose, mark), amount)
    shoes = {}
    first = "L" if pose.bride else "R"
    for side in ("L", "R"):
        neutral = pose.world @ pose.rest[f"foot_{side}"].translation, yaw
        joined = ballroom_shoe(pose, side, mark)
        lo, hi = (.02, .50) if side == first else (.52, .97)
        shoes[side] = swing_shoe(joined, neutral, (p - lo) / (hi - lo), .048)
    clasp = 1 - ramp(p, .06, .57)
    back_hold = 1 - ramp(p, 0, .40)
    ballroom(pose, mark, root, yaw + (joined_yaw - yaw) * amount, shoes,
             .034 * amount + .036 * sin(pi * p) ** 2, 0, amount, clasp, back_hold)


def waltz(pose, p):
    if p >= HOLD_END:
        ballroom_release(pose, (p - HOLD_END) / (1 - HOLD_END))
        return

    count = p * (len(WALTZ_PATH) - 1) / HOLD_END
    beat = min(5, int(count))
    phase = count - beat
    before, after = WALTZ_PATH[beat:beat + 2]
    # Cubic path across landings with stationary ends; shoe anchors are not
    # evaluated along this path, only on their independent swing intervals.
    a = WALTZ_PATH[max(0, beat - 1)]
    b = WALTZ_PATH[min(6, beat + 2)]
    blend = smooth(phase)
    mark = tuple((1 - blend) * s + blend * e
                 + (.45 * (e - l) * phase * (phase - 1) ** 2 if beat else 0)
                 + (.45 * (r - s) * phase ** 2 * (phase - 1) if beat < 5 else 0)
                 for l, s, e, r in zip(a, before, after, b))

    first = "L" if pose.bride else "R"
    other = "R" if pose.bride else "L"
    planted = {side: (*ballroom_shoe(pose, side, WALTZ_PATH[0]), 0) for side in ("L", "R")}
    for index in range(beat + 1):
        active = first if index % 2 == 0 else other
        figure_count = index % 3
        # The side step establishes the new stance; the next shoe closes to it.
        target = ballroom_shoe(pose, active, WALTZ_PATH[index + (2 if figure_count == 1 else 1)])
        if figure_count == 0:
            target = (target[0] + Vector((-.031, 0, 0)), target[1])
        if index == beat:
            lift = (.078, .066, .048)[figure_count] * (.85 if pose.bride else 1)
            planted[active] = swing_shoe(planted[active][:2], target, phase / LANDING, lift)
        else:
            planted[active] = (*target, 0)

    # Initiation settles onto count one, then rises on two and reaches a high
    # point at close before lowering again. Weight follows the receiving foot.
    root = ballroom_root(pose, mark)
    accents = (.034, .083, .044, .034, .083, .044, .034)
    drop = accents[beat] + (accents[beat + 1] - accents[beat]) * blend
    if beat % 3 == 2:
        drop -= .031 * sin(pi * phase) ** 2
    support = "R" if active == "L" else "L"
    transfer = planted[active][0] - planted[support][0]
    transfer.z = 0
    shift = .036 * sin(pi * phase) * (2 * ramp(phase, .35, .83) - 1)
    root += transfer.normalized() * shift
    lean = 2.8 * sin(pi * (beat % 3 + phase) / 3) ** 2 * (-1 if beat < 3 else 1)
    ballroom(pose, mark, root, radians(mark[0] + 90 * pose.sign), planted,
             drop, lean, 1, 1, 1)


def latin_figure(pose, p, spin):
    if p == 0 or p == 1:
        waltz(pose, 0)
        return

    steps = SPIN_STEPS if spin else CROSS_STEPS
    actor = 1 if pose.bride else 2
    first = "L" if pose.bride else "R"
    shoes = {side: (*ballroom_shoe(pose, side, WALTZ_PATH[0]), 0) for side in ("L", "R")}
    for index, (start, end) in enumerate(zip(steps, steps[1:])):
        phase = (p - start[0]) / (end[0] - start[0])
        side = first if index % 2 == 0 else ("R" if first == "L" else "L")
        # Gather both feet into the original hold, one landing at a time.
        landing = steps[-1] if index == len(steps) - 3 else end
        x, y, angle = landing[actor]
        target = stance_shoe(pose, side, Vector((x, y, 0)), radians(angle))
        origin, heading = shoes[side][:2]
        heading = target[1] + (heading - target[1] + pi) % tau - pi
        shoes[side] = swing_shoe((origin, heading), target, phase / .86,
                                .072 if spin else (.086 if index % 3 == 0 else .069))
        if phase <= 1:
            break

    blend = smooth(phase)
    x, y, angle = (a + (b - a) * blend for a, b in zip(start[actor], end[actor]))
    root = Vector((x, y, 0))
    yaw = radians(angle)
    active = sin(pi * phase)
    open_hold = ramp(p, 0, .18) * (1 - ramp(p, .79, 1))
    accent = active * (1 if index % 2 == 0 else -1)
    drop = .034 + open_hold * ((-.022 if spin else .036) + .025 * accent)
    grounded(pose, root, yaw, shoes, drop, 7 * accent * open_hold, 1 - .7 * open_hold)

    direction = Quaternion(VERTICAL, yaw)
    sign = pose.sign
    lead_side = "R" if pose.bride else "L"
    clasp = Vector((-.008 * sign, -.315, 1.258 + .022 * sign))
    clasp_dir = Vector((sign, -.18, 0))
    if spin:
        lift = ramp(p, .02, .28) * (1 - ramp(p, .69, .97))
        arc = Vector((-.205 + .035 * sin(tau * p), -.13, 1.736))
        arc += Vector((0, 0, .017 * sign))
        cue = Vector((.45, .08, .90) if pose.bride else (-.76, -.12, .64))
        pose.hand(lead_side, clasp.lerp(arc, lift), clasp_dir.lerp(cue, lift), 1, frame=True)
    else:
        release = ramp(p, .05, .23) * (1 - ramp(p, .79, 1))
        reach = Vector((-.27 * sign, -.30, 1.16 + .08 * accent))
        pose.hand(lead_side, clasp.lerp(root + direction @ reach, release),
                  clasp_dir.lerp(direction @ Vector((-.72 * sign, -.66, .12)), release),
                  1, frame=1 - .8 * release)

    free_side = "L" if pose.bride else "R"
    support = Vector((.125, .226, 1.346) if pose.bride else (-.224, .091, 1.303))
    support_dir = Vector((.9, .30, .03) if pose.bride else (-.86, -.49, -.13))
    flourish = sin(pi * ramp(p, .12, .82))
    reach = Vector((sign * (.40 + .12 * flourish), -.075 - .06 * accent,
                    (1.04 if pose.bride else 1.13) + (.23 if spin else .09) * flourish))
    pose.hand(free_side, support.lerp(root + direction @ reach, open_hold),
              support_dir.lerp(direction @ Vector((sign, -.27, .38 * flourish)), open_hold),
              1, frame=1 - open_hold)


def romantic_dip(pose, p):
    if p == 0:
        waltz(pose, 0)
        return

    turn = ramp(p, 0, .68)
    lower = ramp(p, .12, 1)
    mark = (-20 * turn, 0, 0)
    rotation, _ = frame_at(mark)
    sign = pose.sign
    root = ballroom_root(pose, mark) + rotation @ Vector(((-.016 if pose.bride else -.12) * lower, 0, 0))
    yaw = radians(mark[0] + 90 * sign)
    shoes = {}
    for side in ("L", "R"):
        first = side == ("L" if pose.bride else "R")
        start = ballroom_shoe(pose, side, WALTZ_PATH[0])
        ankle, heading = ballroom_shoe(pose, side, (-20, 0, 0))
        offset = (-.16, -.044, 0) if pose.bride else (-.21, .05, 0)
        if first:
            ankle += Quaternion(VERTICAL, radians(-20)) @ Vector(offset)
        lo, hi = (0, .29) if first else (.31, .57)
        shoes[side] = swing_shoe(start, (ankle, heading), (p - lo) / (hi - lo), .06)

    grounded(pose, root, yaw, shoes, .034 + (.128 if pose.bride else .065) * lower, 0, 1)
    axis = pose.inverse.to_3x3() @ (rotation @ Vector((0, -1, 0)))
    pose.rotate("spine", axis, (37 if pose.bride else 12) * lower)
    pose.rotate("chest", axis, (23 if pose.bride else 4) * lower)
    pose.rotate("head", axis, (-17 if pose.bride else 9) * lower)

    start = Vector((-.008 * sign, -.315, 1.258 + .022 * sign))
    clasp = Vector((-.08 - .008 * sign, -.30, 1.16 + .022 * sign))
    pose.hand("R" if pose.bride else "L", rotation @ start.lerp(clasp, lower),
              rotation @ Vector((sign, -.18, 0)), 1, frame=True)
    start = Vector((.125, .226, 1.346) if pose.bride else (-.224, .091, 1.303))
    support = Vector((-.025, .186, 1.28) if pose.bride else (-.36, .021, 1.04))
    direction = (.9, .30, .03) if pose.bride else (-.86, -.49, -.13)
    pose.hand("L" if pose.bride else "R", rotation @ start.lerp(support, lower),
              rotation @ Vector(direction), 1, frame=True)


def stance_shoe(pose, side, root, yaw):
    return root + Quaternion(VERTICAL, yaw) @ pose.rest[f"foot_{side}"].translation, yaw


def approach_stance(pose, root, yaw):
    shoes = {}
    for side in ("L", "R"):
        position, heading = stance_shoe(pose, side, root, yaw)
        if not pose.bride:
            position.x += LEAD_IN_DISTANCE / 4 * (1 if side == "L" else -1)
        shoes[side] = (position, heading, 0)
    return shoes


def approach_gait(pose, root, yaw, shoes, gait, pivot=0):
    grounded(pose, root, yaw, shoes, PORTRAIT_DROP + .022 * abs(gait), 2.1 * gait, .52 * pivot)
    pose.rotate("chest", VERTICAL, -6 * gait)
    pose.rotate("head", VERTICAL, -pose.sign * (1 - pivot) * (8 if pose.bride else 9))
    lateral = Quaternion(VERTICAL, yaw - pose.yaw) @ Vector((1, 0, 0))
    for side, swing in (("L", 1), ("R", -1)):
        pose.rotate(f"upperArm_{side}", lateral, 11 * swing * gait)


def groom_lead_in(pose, p):
    if pose.bride:
        entrance(pose, 0)
        return

    stride = Vector((LEAD_IN_DISTANCE, 0, 0))
    start = Vector(GROOM_START) - stride
    yaw = radians(69)
    shoes = approach_stance(pose, start, yaw)
    for side, offset in (("R", 0), ("L", 1)):
        position, heading, _ = shoes[side]
        shoes[side] = swing_shoe((position, heading), (position + stride, heading),
                                 2 * p - offset, .065)
    gait = (-1 if p < .5 else 1) * sin(tau * p) ** 2
    approach_gait(pose, start + stride * p, yaw, shoes, gait)


def entrance(pose, t):
    sign = pose.sign
    steps = APPROACH["Bride" if pose.bride else "Groom"]
    start = Vector((1.20, .015, 0) if pose.bride else GROOM_START)
    greeting = Vector((.315 * sign, -.015 * sign, 0))
    portrait = Vector((.315 * sign, 0, 0))
    pivot = ramp(t, PORTRAIT_PIVOT[0][0], PORTRAIT_PIVOT[-1][1])
    final_yaw = radians(-4 * sign)

    def approach(at):
        progress = min(1, max(0, (at - steps[0][0]) / (steps[-1][-1] - steps[0][0])))
        travel = smooth(progress)
        if not pose.bride:
            # Match the speed of the desktop lead-in and ease to a stop at the greeting.
            speed = LEAD_IN_DISTANCE * 24 / LEAD_IN_FRAMES
            slope = speed * steps[-1][-1] / (greeting.x - start.x)
            travel += slope * progress * (1 - progress) ** 2
        heading = -84 * sign if pose.bride else 69 + 8 * travel
        return start.lerp(greeting, travel), radians(heading)

    root, yaw = approach(t)
    root = root.lerp(portrait, pivot)
    yaw += (final_yaw - yaw) * pivot
    first = "L" if pose.bride else "R"
    other = "R" if pose.bride else "L"
    shoes = approach_stance(pose, *approach(0))
    gait = 0
    for i, (lo, hi) in enumerate(steps):
        if t < lo:
            break
        side = (first, other)[i % 2]
        # Land just ahead of the body; approach() clamps the gather to the greeting.
        landing_at = hi + .27 * (hi - lo)
        phase = (t - lo) / (hi - lo)
        shoes[side] = swing_shoe(shoes[side][:2], stance_shoe(pose, side, *approach(landing_at)),
                                 phase, .05 if pose.bride else .065)
        if phase < 1:
            gait = (1 if side == "L" else -1) * sin(pi * phase) ** 2

    for side, (lo, hi) in zip((other, first), PORTRAIT_PIVOT):
        shoes[side] = swing_shoe(shoes[side][:2], stance_shoe(pose, side, portrait, final_yaw),
                                 (t - lo) / (hi - lo), .049)
    approach_gait(pose, root, yaw, shoes, gait, pivot)
    # Reach before the final approach step lands. The joined hands turn downstage
    # between the two bodies as their feet pivot to the portrait stance.
    clasp = ramp(t, 2.48 if pose.bride else 2.56, 3.04)
    depth, height = PORTRAIT_PALM
    palm = (.008 * sign, .072 + (depth - .072) * pivot,
            1.111 + (height - 1.111) * pivot + .022 * sign)
    direction = (-sign, -.13 + .03 * pivot, 0)
    if clasp > 0:
        pose.hand("R" if pose.bride else "L", palm, direction, clasp, frame=.30 * (1 - pivot))


def joined_turn(pose, p):
    if p == 0:
        entrance(pose, 4)
        return
    if p == 1:
        waltz(pose, 0)
        return

    sign = pose.sign

    def orbit(at):
        # A rotating shared frame closes into the narrower, offset waltz stance.
        spin = Quaternion(VERTICAL, -pi * smooth(at))
        close = ramp(at, .22, .98)
        root = spin @ Vector(((.315 - .107 * close) * sign, .071 * close * sign, 0))
        yaw = -pi * smooth(at) + radians((-4 - 86 * close) * sign)
        return root, yaw, spin, close

    root, yaw, spin, close = orbit(p)
    first = "L" if pose.bride else "R"
    other = "R" if pose.bride else "L"
    shoes = {side: (*stance_shoe(pose, side, *orbit(0)[:2]), 0) for side in ("L", "R")}
    for i, (lo, hi) in enumerate(TURN_STEPS):
        if p < lo:
            break
        side = (first, other)[i % 2]
        end_root, end_yaw = orbit(hi + .6 * (hi - lo) if i < 2 else 1)[:2]
        shoes[side] = swing_shoe(shoes[side][:2], stance_shoe(pose, side, end_root, end_yaw),
                                 (p - lo) / (hi - lo), .053)
    drop = PORTRAIT_DROP + (.034 - PORTRAIT_DROP) * close + .022 * sin(pi * p) ** 2
    grounded(pose, root, yaw, shoes, drop, 0, .52 + .48 * close)
    depth, height = PORTRAIT_PALM
    palm = spin @ Vector((.008 * sign, depth + (.315 - depth) * close,
                          height + (1.258 - height) * close + .022 * sign))
    direction = spin @ Vector((-sign, -.10 + .28 * close, 0))
    pose.hand("R" if pose.bride else "L", palm, direction, 1, frame=close)
    palm = (-.125, -.226, 1.346) if pose.bride else (.224, -.091, 1.303)
    direction = (-.9, -.30, .03) if pose.bride else (.86, .49, -.13)
    back_hold = ramp(p, .63, .98)
    if back_hold > 0:
        pose.hand("L" if pose.bride else "R", spin @ Vector(palm), spin @ Vector(direction),
                  back_hold, frame=True)


def walk(pose, p):
    moving = ramp(p, 0, .12) * (1 - ramp(p, .87, 1))
    gait = sin(tau * p * 2)
    pose.rotate("root", VERTICAL, moving * (15 + 4 * gait))
    pose.rotate("pelvis", VERTICAL, 0, (.014 * gait * moving, 0, -(.042 + .009 * gait ** 2) * moving))
    pose.rotate("chest", VERTICAL, -9 * gait * moving)
    pose.rotate("head", VERTICAL, 5 * moving)
    for side, sign in (("L", 1), ("R", -1)):
        pose.rotate(f"upperArm_{side}", (1, 0, 0), 8 * sign * gait * moving)
    if pose.bride:
        pose.rotate("skirt", VERTICAL, -4 * gait, (0, 0, (.067 + .009 * gait ** 2) * moving))

    # Floor coordinates for every landing; subtract the matching external stage travel.
    for side, swings in (
        ("L", ((0, .25, .31, .085), (.5, .8, .24, .078))),
        ("R", ((.25, .5, .31, .080), (.8, 1, .24, .065))),
    ):
        x = lift = tip = 0
        for start, end, distance, height in swings:
            phase = (p - start) / (end - start)
            x += distance * smooth(phase)
            if 0 < phase < 1:
                arch = sin(pi * phase) ** 2
                lift = height * arch
                tip = 17 * arch * cos(pi * phase)
        pose.foot(side, x - WALK_DISTANCE * p, lift, tip)


def animate(pose, clip, p):
    pose.basis.clear()
    bride, sign = pose.bride, pose.sign
    breath = sin(pi * p) ** 2 if clip == "idle" else 0
    pose.local("spine", x=breath * (-1 if bride else -.8))
    pose.local("chest", x=breath * (-1.35 if bride else -1.15))
    pose.local("head", x=(-.7 if bride else 1) - .65 * breath, y=sign * (-2.5 + .75 * breath))
    if clip == "entrance":
        frame = round(CLIPS["entrance"] * p)
        if frame < LEAD_IN_FRAMES:
            groom_lead_in(pose, frame / LEAD_IN_FRAMES)
        else:
            entrance(pose, (frame - LEAD_IN_FRAMES) / 24)
    elif clip == "turn":
        joined_turn(pose, p)
    elif clip == "dance" and p < 1:
        waltz(pose, p)
    elif clip == "walk" and 0 < p < 1:
        walk(pose, p)
    elif clip == "dip":
        romantic_dip(pose, p)
    elif clip in ("underarm-spin", "cross-body"):
        latin_figure(pose, p, clip == "underarm-spin")


def author_animation(rig):
    pose = Pose(rig)
    animation = rig.animation_data_create()
    start = 0
    for clip, frames in CLIPS.items():
        action = bpy.data.actions.new(f"{clip} | {rig.name.removesuffix('Rig')}")
        slot = action.slots.new(id_type="OBJECT", name=rig.name)
        animation.action = action
        animation.action_slot = slot
        pose.previous_rotation.clear()
        for frame in range(frames + 1):
            animate(pose, clip, frame / frames)
            pose.key(frame)
        for curve in action.layers[0].strips[0].channelbag(slot).fcurves:
            for point in curve.keyframe_points:
                point.interpolation = "LINEAR"
        animation.action = None
        track = animation.nla_tracks.new(prev=animation.nla_tracks[-1] if animation.nla_tracks else None)
        track.name = clip
        strip = track.strips.new(clip, start, action)
        strip.action_slot = slot
        strip.extrapolation = "NOTHING"
        start += frames


def author_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "CoupleBlockout"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 0, sum(CLIPS.values())
    shared = {key: material(name, hex_rgb) for key, name, hex_rgb in [
        ("ivory", "Warm ivory", "F2E9DB"), ("rose", "Dusty rose", "B77884"),
        ("ink", "Espresso detail", "4C3834"),
    ]}
    palettes = [
        {"skin": ("Apricot porcelain", "D9A489"), "hair": ("Chestnut hair", "543A31"),
         "shoe": ("Biscuit satin", "D9C8B3"), "gold": ("Muted gold", "CDAA79")},
        {"skin": ("Honey porcelain", "BD884D"), "hair": ("Umber hair", "352C2A"),
         "shoe": ("Charcoal shoe", "393633"), "suit": ("Deep sage suiting", "647268"),
         "lapel": ("Dark sage lapel", "414E47"), "trouser": ("Dark sage trousers", "566158"),
         "sage": ("Sage sprig", "A8B5A0")},
    ]
    rigs = [figure_for(name, shared | {key: material(*value) for key, value in colors.items()})
            for name, colors in zip(("Bride", "Groom"), palettes)]
    bpy.context.view_layer.update()
    for rig in rigs:
        author_animation(rig)
    frame = 0
    for name, duration in CLIPS.items():
        scene.timeline_markers.new(name, frame=frame)
        if name == "entrance":
            scene.timeline_markers.new("groom: approach", frame=frame + LEAD_IN_FRAMES)
            for label, seconds in (("bride: enter", .35), ("bride: wait", 1.85),
                                    ("groom: arrive", 2.85), ("hands: joined", 3.04)):
                scene.timeline_markers.new(label, frame=frame + LEAD_IN_FRAMES + round(seconds * scene.render.fps))
        elif name == "dance":
            for label, beat in (("waltz: second figure", 3), ("waltz: release", 6)):
                scene.timeline_markers.new(label, frame=frame + int(HOLD_END * duration * beat / 6))
        elif name == "dip":
            scene.timeline_markers.new("dip: final pose", frame=frame + duration)
        frame += duration
    scene.frame_set(0)
    bpy.context.view_layer.objects.active = None
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.region_3d.view_rotation = Vector((0, 1, -.07)).to_track_quat("-Z", "Y")
                view.region_3d.view_location = (0, 0, .94)
                view.region_3d.view_distance = 3.15
                view.region_3d.view_perspective = "ORTHO"
                view.overlay.show_overlays = False
                view.shading.color_type = "MATERIAL"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True)


if "--" not in sys.argv or "--export-only" not in sys.argv[sys.argv.index("--") + 1:]:
    author_scene()
else:
    if Path(bpy.data.filepath).resolve() != BLEND:
        raise ValueError(f"--export-only requires {BLEND.name}")
    bpy.context.scene.frame_set(0)

GLB.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(GLB), export_format="GLB", export_yup=True,
    export_texcoords=False, export_normals=True, export_materials="EXPORT",
    export_cameras=False, export_lights=False, export_skins=True,
    export_leaf_bone=False, export_draco_mesh_compression_enable=False,
    export_animations=True, export_animation_mode="NLA_TRACKS",
    export_merge_animation="NLA_TRACK", export_anim_slide_to_zero=True,
    export_frame_step=1, export_optimize_animation_size=True,
    export_optimize_animation_keep_anim_armature=False,
)

"""Run with: blender -b tools/couple/couple-blockout-v4.blend --python-exit-code 1 --python tools/couple/render-stills.py [-- closing]"""

import sys
from pathlib import Path

import bpy
from mathutils import Vector


def aim(obj, at):
    obj.rotation_euler = (Vector(at) - obj.location).to_track_quat("-Z", "Y").to_euler()


output = Path(__file__).resolve().parents[2] / "public" / "couple"
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 86
scene.view_settings.view_transform = "AgX"

camera = bpy.data.objects.new("Still camera", bpy.data.cameras.new("Still camera"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"

for name, position, energy, size in (
    ("Key", (-3, -4, 5), 500, 4),
    ("Fill", (3, -2, 3), 240, 4),
    ("Rim", (1, 3, 4), 360, 3),
):
    light = bpy.data.lights.new(name, "AREA")
    light.energy = energy
    light.size = size
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = position
    aim(obj, (0, 0, 1))

requested = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for name, marker, offset, width, height, scale, center in (
    ("dance", "dance", 6, 640, 800, 2.22, 0.92),
    ("arrival", "walk", 57, 768, 448, 2.65, 1.17),
    ("closing", "dip: final pose", 0, 768, 448, 3.45, .88),
):
    if requested and name not in requested:
        continue
    scene.frame_set(scene.timeline_markers[marker].frame + offset)
    camera.location = (0, -6, center + 0.45)
    aim(camera, (0, 0, center))
    camera.data.ortho_scale = scale
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(output / f"{name}.webp")
    bpy.ops.render.render(write_still=True)

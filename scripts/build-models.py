"""
Procedural Blender (bpy) hero assets for the IHC deck.
Run with:
    blender --background --python scripts/build-models.py

- Each exported `.glb` stays under 250 KB (asserted) so the single-file bundle stays < 8 MB.
- Materials named `Accent*` are re-tinted at runtime by `tintModel` (src/gl/cine.js).
- Authored Z-up facing -Y; the glTF exporter turns that into Y-up facing +Z.
"""

import math
import os

import bpy
from mathutils import Vector

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src", "assets", "models"))
os.makedirs(OUT_DIR, exist_ok=True)

TEAL = (0.026, 0.46, 0.40)
INK = (0.012, 0.018, 0.028)
PAPER = (0.80, 0.84, 0.88)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, color, roughness=0.28, metallic=0.35, glow=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if glow:
        bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = glow
    return mat


def finish(obj, mat, smooth=True):
    obj.data.materials.append(mat)
    if smooth:
        bpy.ops.object.shade_auto_smooth()
    return obj


def box(size, loc, mat, bevel=0.05, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = min(bevel, min(size) * 0.45)
    mod.segments = 3
    return finish(obj, mat)


def ball(radius, loc, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=24, ring_count=12)
    return finish(bpy.context.active_object, mat)


def capsule(a, b, radius, mat):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=d.length, location=(a + b) / 2, vertices=20)
    obj = bpy.context.active_object
    obj.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    finish(obj, mat)
    ball(radius, a, mat)
    ball(radius, b, mat)


def disc(radius, depth, loc, mat):
    bpy.ops.mesh.primitive_cylinder_add(
        radius=radius, depth=depth, location=loc, rotation=(math.pi / 2, 0, 0), vertices=48
    )
    return finish(bpy.context.active_object, mat)


def half_disc(radius, depth, loc, mat, n=24):
    """Right half of a disc in the XZ plane (the filled side of the contrast symbol)."""
    arc = [(radius * math.cos(t), radius * math.sin(t)) for t in (-math.pi / 2 + math.pi * i / n for i in range(n + 1))]
    verts = [(x, -depth / 2, z) for x, z in arc] + [(x, depth / 2, z) for x, z in arc]
    m = n + 1
    faces = [list(range(m)), list(range(2 * m - 1, m - 1, -1)), [0, m - 1, 2 * m - 1, m]]
    faces += [[i, i + m, i + m + 1, i + 1] for i in range(n)]
    mesh = bpy.data.meshes.new("HalfDisc")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("HalfDisc", mesh)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def torus(major, minor, loc, mat):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major, minor_radius=minor, location=loc, rotation=(math.pi / 2, 0, 0),
        major_segments=56, minor_segments=12,
    )
    return finish(bpy.context.active_object, mat)


def export_glb(filename):
    # One mesh per material keeps draw calls and file size low.
    bpy.ops.object.select_all(action="DESELECT")
    groups = {}
    for obj in bpy.context.scene.objects:
        groups.setdefault(obj.data.materials[0].name, []).append(obj)
    for objs in groups.values():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objs:
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target="MESH")
        if len(objs) > 1:
            bpy.ops.object.join()
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", export_apply=True, export_materials="EXPORT", export_texcoords=False
    )
    size_kb = os.path.getsize(path) / 1024
    print(f"Exported {filename} ({size_kb:.1f} KB)")
    assert size_kb < 250, f"{filename} is over 250 KB"


def build_access_figure():
    """Universal-access figure (cover centerpiece, inside the four POUR rings)."""
    clear_scene()
    body = make_material("AccentBody", TEAL, roughness=0.18, metallic=0.3)
    ball(0.23, (0, 0, 0.74), body)
    capsule((-0.74, 0, 0.36), (0.74, 0, 0.36), 0.12, body)
    capsule((0, 0, 0.34), (0, 0, -0.14), 0.18, body)
    capsule((-0.08, 0, -0.18), (-0.38, 0, -0.86), 0.12, body)
    capsule((0.08, 0, -0.18), (0.38, 0, -0.86), 0.12, body)
    export_glb("access-figure.glb")


def build_chat_window():
    """Generative-AI chat UI with an alert badge (contexto portal)."""
    clear_scene()
    frame = make_material("Frame", (0.045, 0.07, 0.11), roughness=0.35, metallic=0.55)
    text = make_material("Text", PAPER, roughness=0.5, metallic=0.0, glow=0.35)
    accent = make_material("AccentGlow", TEAL, glow=1.6)
    box((2.2, 0.14, 1.65), (0, 0, 0), frame, bevel=0.1)
    box((2.0, 0.04, 0.035), (0, -0.09, 0.55), accent, bevel=0.01)
    for i in range(3):
        ball(0.045, (-0.9 + i * 0.15, -0.08, 0.68), accent)
    box((1.15, 0.09, 0.32), (-0.35, -0.1, 0.26), frame, bevel=0.1)
    box((0.85, 0.03, 0.055), (-0.4, -0.16, 0.31), text, bevel=0.01)
    box((0.55, 0.03, 0.055), (-0.55, -0.16, 0.19), text, bevel=0.01)
    box((1.15, 0.09, 0.32), (0.35, -0.1, -0.17), accent, bevel=0.1)
    box((1.5, 0.08, 0.22), (-0.2, -0.1, -0.6), frame, bevel=0.09)
    disc(0.13, 0.1, (0.8, -0.11, -0.6), accent)
    disc(0.3, 0.12, (0.98, -0.2, 0.7), accent)
    box((0.07, 0.04, 0.22), (0.98, -0.28, 0.75), text, bevel=0.025)
    ball(0.045, (0.98, -0.27, 0.55), text)
    export_glb("chat-window.glb")


def build_fix_contrast():
    clear_scene()
    accent = make_material("AccentGlow", TEAL, glow=1.3)
    dark = make_material("Core", INK, roughness=0.4, metallic=0.5)
    disc(0.4, 0.12, (0, 0, 0), dark)
    torus(0.42, 0.05, (0, -0.02, 0), accent)
    half_disc(0.32, 0.08, (0, -0.07, 0), accent)
    export_glb("fix-contrast.glb")


def build_fix_label():
    """Button carrying a visible text label."""
    clear_scene()
    accent = make_material("AccentGlow", TEAL, glow=1.3)
    dark = make_material("Core", INK, roughness=0.4, metallic=0.5)
    text = make_material("Text", PAPER, roughness=0.5, metallic=0.0, glow=0.4)
    box((1.12, 0.14, 0.58), (0, 0, 0), accent, bevel=0.16)
    box((0.98, 0.08, 0.44), (0, -0.06, 0), dark, bevel=0.12)
    disc(0.1, 0.05, (-0.29, -0.11, 0), accent)
    box((0.42, 0.03, 0.07), (0.13, -0.11, 0.07), text, bevel=0.012)
    box((0.3, 0.03, 0.07), (0.07, -0.11, -0.08), text, bevel=0.012)
    export_glb("fix-label.glb")


def build_fix_tab():
    """Tab keycap."""
    clear_scene()
    accent = make_material("AccentGlow", TEAL, glow=1.3)
    dark = make_material("Core", INK, roughness=0.4, metallic=0.5)
    text = make_material("Text", PAPER, roughness=0.5, metallic=0.0, glow=0.6)
    box((0.96, 0.18, 0.76), (0, 0.04, 0), accent, bevel=0.14)
    box((0.8, 0.14, 0.6), (0, -0.08, 0.02), dark, bevel=0.1)
    box((0.4, 0.04, 0.07), (-0.08, -0.17, 0.02), text, bevel=0.012)
    for sign in (1, -1):
        box((0.22, 0.04, 0.07), (0.08, -0.17, 0.02 + sign * 0.07), text, bevel=0.012, rot=(0, sign * math.pi / 4, 0))
    box((0.07, 0.04, 0.34), (0.23, -0.17, 0.02), text, bevel=0.012)
    export_glb("fix-tab.glb")


if __name__ == "__main__":
    build_access_figure()
    build_chat_window()
    build_fix_contrast()
    build_fix_label()
    build_fix_tab()

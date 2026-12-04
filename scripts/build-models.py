"""
Procedural Blender (bpy) asset generator template.
Run with:
    blender --background --python scripts/build-models.py

Guidelines:
- Keep each exported `.glb` under 250 KB so the single-file bundle stays < 8 MB.
- Apply scale/rotation before exporting and use clean PBR Principled BSDF materials.
- Place exported `.glb` files in `src/assets/models/` and import them in JS with `?url`.
"""

import os
import bpy

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src", "assets", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, color, roughness=0.25, metallic=0.3):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
    )
    size_kb = os.path.getsize(path) / 1024
    print(f"Exported {filename} ({size_kb:.1f} KB)")


def build_example_monolith():
    clear_scene()
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.5))
    obj = bpy.context.active_object
    obj.scale = (0.7, 0.35, 1.2)
    bpy.ops.object.transform_apply(scale=True)

    bevel = obj.modifiers.new(name="Bevel", type="BEVEL")
    bevel.width = 0.04
    bevel.segments = 3

    mat = make_material("TealMetal", (0.043, 0.463, 0.404), roughness=0.22, metallic=0.6)
    obj.data.materials.append(mat)
    export_glb("example-monolith.glb")


if __name__ == "__main__":
    build_example_monolith()

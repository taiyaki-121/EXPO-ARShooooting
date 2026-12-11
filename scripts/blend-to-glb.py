# Turns a teacher's Blender file (model/<先生>/...blend) into the .glb the game loads.
# Run through Blender (see scripts/build-models.mjs, which runs it for every teacher):
#
#   blender -b --disable-autoexec <file.blend> --python scripts/blend-to-glb.py -- <id> <out.glb>
#
# The modelers' files are whole animated scenes. Kept: the teacher (and 鈴木先生's dogs, and
# 八木先生's glasses) exactly as modelled, photo faces included. Dropped: cameras, lights,
# the floor and the big scene effects (beams, rings, flying tape) - the battle adds its own.
#
# All of a teacher's moves go on one timeline, and the scene gets a table of where each
# move is: extras.clips = {"fps": 24, "clips": {"idle": [401, 592], "attack": [1, 72], ...}}.
# app/teacher-3d.tsx and the battle cut the timeline into one clip per move with it.
# Moves: idle (loops), attack, defend, special, hit, and extras like walk / start.
import bpy, sys, json, math

args = sys.argv[sys.argv.index("--") + 1:]
name, out = args[0], args[1]
scn = bpy.context.scene

# Where each move already is on the file's own timeline (NLA strips laid out by the modeler)
CLIPS = {
    "suzuki": {"attack": (1, 72), "defend": (101, 160), "special": (201, 350), "idle": (401, 592), "walk": (601, 716)},
    "osawa": {"idle": (1, 193), "attack": (201, 272), "defend": (301, 360), "special": (401, 520), "start": (1001, 1204)},
}

# --- keep only the character ---
DROP_PREFIX = ("FX", "MFX", "Magic_", "SilverTape", "HairCurve", "HairBevel")
for o in list(bpy.data.objects):
    if (
        o.type in {"CAMERA", "LIGHT"}
        or o.name.startswith(DROP_PREFIX)
        or o.name == "平面"  # floor
        or (o.type == "MESH" and o.hide_render)  # spare copies hidden by the modeler
    ):
        bpy.data.objects.remove(o, do_unlink=True)


def lay_out(obj, moves, start=1, gap=10):
    """Put actions one after another on a new NLA track: [(clip, action)] -> {clip: (s, e)}."""
    ad = obj.animation_data or obj.animation_data_create()
    ad.action = None
    track = ad.nla_tracks.new()
    track.name = "Moves"
    spans = {}
    for clip, act in moves:
        strip = track.strips.new(clip, start, act)
        strip.extrapolation = "NOTHING"
        end = start + int(math.ceil(act.frame_range[1] - act.frame_range[0]))
        spans[clip] = (start, end)
        start = end + 1 + gap
    return spans


if name == "yagi":
    # No armature: every body part is its own object with its own actions, named
    # Idle_<obj> / Guard_<obj> / Magic_<obj> / <obj>アクション (the punch). Parts a move
    # doesn't animate (Magic is upper body only) play their idle there, so nothing freezes.
    moves = [("idle", "Idle_{}"), ("defend", "Guard_{}"), ("special", "Magic_{}"), ("attack", "{}アクション")]
    parts = [o for o in bpy.data.objects if bpy.data.actions.get(f"Idle_{o.name}")]
    clips, start = {}, 1
    for clip, pat in moves:
        acts = [bpy.data.actions.get(pat.format(o.name)) for o in parts]
        length = max(int(math.ceil(a.frame_range[1])) for a in acts if a)
        clips[clip] = (start, start + length - 1)
        start += length + 10
    for o in parts:
        ad = o.animation_data or o.animation_data_create()
        ad.action = None
        track = ad.nla_tracks.new()
        track.name = "Moves"
        for clip, pat in moves:
            act = bpy.data.actions.get(pat.format(o.name)) or bpy.data.actions[f"Idle_{o.name}"]
            strip = track.strips.new(clip, clips[clip][0], act)
            strip.extrapolation = "NOTHING"
            # an idle filling in for a shorter move stops where the move stops
            strip.action_frame_end = min(act.frame_range[1], act.frame_range[0] + clips[clip][1] - clips[clip][0])
            strip.frame_end = strip.frame_start + (strip.action_frame_end - strip.action_frame_start)
    CLIPS["yagi"] = clips

elif name == "ohashi":
    arm = bpy.data.objects["Armature"]
    arm.rotation_euler.z = math.radians(-90)  # modelled facing +X: turn to face the front
    A = bpy.data.actions
    moves = [("attack", A["Attack"]), ("defend", A["Guard"]), ("hit", A["Hit"]), ("idle", A["Idle"])]
    CLIPS["ohashi"] = lay_out(arm, moves)

else:
    # 鈴木・大澤: the moves are already NLA strips; drop active actions that would fight them
    for o in bpy.data.objects:
        ad = o.animation_data
        if ad and (o.type != "ARMATURE" or ad.nla_tracks):
            ad.action = None


def needs_bake(m):
    """A material whose colour is worked out by nodes from a picture (大橋先生's face: the
    photo mixed with skin colour by the photo's alpha, on the front of the head only)."""
    if not m.use_nodes:
        return False
    bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    has_img = any(n.type == "TEX_IMAGE" and n.image for n in m.node_tree.nodes)
    base = bsdf and bsdf.inputs["Base Color"]
    return bool(has_img and base and base.is_linked and base.links[0].from_node.type != "TEX_IMAGE")


def bake_node_colours(size=2048):
    """A .glb can only hold a plain picture as a colour, so for those materials Blender's own
    result is baked into one (Cycles, rest pose, on new UVs that don't overlap) and used
    instead. The look stays exactly as in the file; the model itself is not changed."""
    todo = [(o, s.material) for o in bpy.data.objects if o.type == "MESH"
            for s in o.material_slots if s.material and needs_bake(s.material)]
    if not todo:
        return
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 4
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    for a in arms:
        a.data.pose_position = "REST"
    for o, m in todo:
        me = o.data
        old_uvs = [u.name for u in me.uv_layers]
        uv = me.uv_layers.new(name="BakedUV")
        me.uv_layers.active = uv  # the bake writes into the active UVs
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(island_margin=0.02)
        bpy.ops.object.mode_set(mode="OBJECT")
        img = bpy.data.images.new(f"{m.name}_baked", size, size, alpha=False)
        nt = m.node_tree
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.nodes.active = tex  # the bake target
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=16, use_clear=True)
        img.pack()
        # the baked picture becomes the colour, on the new UVs
        uvn = nt.nodes.new("ShaderNodeUVMap")
        uvn.uv_map = "BakedUV"
        nt.links.new(uvn.outputs["UV"], tex.inputs["Vector"])
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        for n in old_uvs:
            me.uv_layers.remove(me.uv_layers[n])
        print("BAKED", o.name, m.name)
    for a in arms:
        a.data.pose_position = "POSE"


bake_node_colours()

clips = CLIPS[name]
scn.frame_start = 1
scn.frame_end = max(e for s, e in clips.values())
for k in list(scn.keys()):  # leftover custom properties would end up in the .glb too
    del scn[k]
scn["clips"] = json.dumps({"fps": scn.render.fps, "clips": clips})
print("CLIPS", scn["clips"])

bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    export_apply=True,
    export_animations=True,
    export_animation_mode="SCENE",  # the whole timeline, cut into clips in the game
    export_force_sampling=True,
    export_frame_range=True,
    export_anim_slide_to_zero=False,
    export_cameras=False,
    export_lights=False,
    export_extras=True,
    export_image_format="WEBP",
    export_jpeg_quality=80,
)
print("EXPORTED", name, out)

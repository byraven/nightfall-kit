"""The person behind the eyes, for the clay breakdown: parka, hood, pack, one arm up against the storm.
blender -b --factory-startup -P blender/walker.py [-- preview.png]   ->  build/film/walker.bin
Shapes are distance fields melted together in numpy and meshed as quads by OpenVDB. Metres, x right, y up, -z ahead, the eye at the origin, ground at y = -1.63."""
import bpy, sys, os, struct, numpy as np, openvdb as vdb
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = np.array
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def cone(P, a, b, r1, r2): # a limb: round, tapering from a to b
    a, b = A(a), A(b); d = b - a; h = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - h[..., None] * d, axis=-1) - (r1 + (r2 - r1) * h)
def ell(P, c, r): q = (P - A(c)) / A(r); k = np.linalg.norm(q, axis=-1); return (k - 1) * k / np.maximum(np.linalg.norm(q / A(r), axis=-1), 1e-6)
def box(P, c, h, r): q = np.abs(P - A(c)) - A(h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
RN = np.random.default_rng(5).random((32, 32, 32))
def noise(P):
    i = np.floor(P).astype(int); f = P - i; f = f * f * (3 - 2 * f); o = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): o = o + RN[(i[..., 0] + x) % 32, (i[..., 1] + y) % 32, (i[..., 2] + z) % 32] * np.abs(1 - x - f[..., 0]) * np.abs(1 - y - f[..., 1]) * np.abs(1 - z - f[..., 2])
    return o
ridge = lambda P: 1 - np.abs(2 * noise(P) - 1) # soft creases
def chain(P, pts, k=.05):
    d = None
    for (a, r1), (b, r2) in zip(pts, pts[1:]): c = cone(P, a, b, r1, r2); d = c if d is None else smin(d, c, k)
    return d
SR, ER, WR = (.205, -.30, .13), (.43, -.06, -.31), (.245, .105, -.42)   # the arm the film sees: elbow out, wrist at the brow
SL, EL, WL = (-.205, -.30, .13), (-.36, -.55, .19), (-.30, -.74, -.02)
def coat(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; H = A([-1.08, -.98, -.80, -.66, -.45, -.30, -.20]); I = lambda v: np.interp(y, H, v)
    hem = np.clip((-.70 - y) / .36, 0, 1); cx = -.035 * hem ** 2; cz = I([.33, .315, .275, .235, .165, .135, .12]) + .05 * hem ** 2; a, b = I([.268, .262, .228, .205, .232, .205, .10]), I([.225, .212, .180, .160, .172, .140, .09])
    flute = 1 + .055 * hem * np.sin(7 * np.arctan2(x, z) + 1.3)                                                                  # the skirt of the coat, blown into folds
    d = (np.sqrt(((x - cx) / a) ** 2 + ((z - cz) / b) ** 2) / flute - 1) * b; d = smax(d, -1.05 + .03 * np.sin(3 * np.arctan2(x, z)) - y, .02); d = smax(d, y + .19, .06)
    d = smin(d, ell(P, (0, -.29, .135), (.225, .085, .125)), .05); d = smax(d, .012 - np.abs(y + .655 + .012 * np.sin(x * 9)) + .0, .02) if False else d
    d = d + .012 * np.exp(-((y + .66) / .022) ** 2)                                                                                # drawcord at the waist
    t = chain(P, [((-.105, -.80, .30), .142), ((-.125, -1.15, .01), .120)]); u = chain(P, [((.105, -.80, .30), .142), ((.120, -1.17, .29), .118)]); d = smin(d, smax(np.minimum(t, u), -1.04 - y, .02), .07)   # the thighs push the coat out
    for S, E, W in ((SR, ER, WR), (SL, EL, WL)): d = smin(d, chain(P, [(S, .092), (E, .078), (W, .064)], .04), .055)
    hood = ell(P, (0, .035, .115), (.158, .190, .180)); hood = smin(hood, ell(P, (0, -.16, .16), (.150, .105, .125)), .06)
    d = smin(d, hood, .035); d = smax(d, -ell(P, (0, .01, -.02), (.112, .150, .175)), .015)
    tight = np.exp(-(np.linalg.norm(P - A(ER), axis=-1) / .15) ** 2) + np.exp(-(np.linalg.norm(P - A(EL), axis=-1) / .15) ** 2) + .8 * np.exp(-((y + .62) / .13) ** 2) + .55
    w = P * A([7.5, 5.5, 7.5]) + 1.6 * noise(P * 5)[..., None]; d = d - .024 * np.minimum(tight, 1.3) * (ridge(w) ** 4 - .2) - .011 * np.minimum(tight, 1.3) * (ridge(w * 2.2 + 7) ** 4 - .2)
    return d + .006 * np.exp(-(x / .010) ** 2) * (y > -.22) + .005 * np.exp(-((y - .06 - .25 * (z - .1)) / .009) ** 2) * (y > -.1) + .006 * np.exp(-((y + .985) / .010) ** 2)   # seams
def ruff(P): # fur round the face
    x, y, z = P[..., 0], P[..., 1] - .012, P[..., 2]; r = np.sqrt((x / .125) ** 2 + (y / .163) ** 2); return np.sqrt(((r - 1) * .14) ** 2 + (z + .035 - .10 * (y - .05)) ** 2) - .034 - .016 * (noise(P * 62) - .35) - .012 * (noise(P * 27) - .5)
def face(P):
    d = ell(P, (0, -.012, .095), (.080, .118, .104)); d = smin(d, ell(P, (0, -.075, .035), (.058, .055, .055)), .04); d = smin(d, cone(P, (0, .0, .0), (0, -.035, -.018), .012, .017), .02)
    g = smax(ell(P, (0, .012, .055), (.094, .044, .100)), -(.035 - P[..., 2]) - .06, .01); d = smin(d, g, .006); s = ell(P, (0, -.115, .085), (.108, .058, .098)) - .006 * (ridge(P * A([14, 40, 14])) ** 2)
    return smin(d, s, .015)
def legs(P):
    f = [((-.105, -.80, .30), .118), ((-.125, -1.15, .01), .090), ((-.118, -1.47, .085), .074)]; b = [((.105, -.80, .30), .118), ((.120, -1.17, .29), .088), ((.128, -1.43, .57), .072)]
    d = smax(smin(chain(P, f, .03), chain(P, b, .03), .05), P[..., 1] + .90, .01); d = smax(d, .007 - boots(P), .004); w = P * A([9, 13, 9]) + 1.4 * noise(P * 6)[..., None]; return d - .020 * (ridge(w) ** 4 - .2) - .008 * (ridge(w * 2.4) ** 3 - .2)
def boots(P):
    y = P[..., 1]; a = smin(chain(P, [((-.118, -1.37, .062), .094), ((-.118, -1.55, .090), .078)]), cone(P, (-.118, -1.575, .095), (-.130, -1.585, -.120), .066, .060), .03); a = smax(a, -1.632 - y, .008)
    u, v = A([0, -.60, -.80]), A([0, -.80, .60]); b = smin(chain(P, [((.125, -1.36, .500), .092), ((.128, -1.49, .605), .078)]), cone(P, (.128, -1.505, .615), (.134, -1.595, .420), .066, .060), .03)
    d = np.minimum(a, b); return d + .004 * np.exp(-((y + 1.47) / .012) ** 2)
def mitts(P):
    r = smin(smin(chain(P, [((.262, .092, -.415), .056), ((.180, .152, -.452), .044), ((.085, .222, -.478), .040)], .03), chain(P, [((.188, .185, -.440), .040), ((.108, .256, -.462), .038)]), .03), chain(P, [((.185, .150, -.462), .024), ((.148, .118, -.505), .021)], .02), .02)
    l = smin(chain(P, [((-.302, -.728, -.005), .056), ((-.290, -.815, -.055), .050), ((-.268, -.885, -.095), .042)], .03), chain(P, [((-.280, -.800, -.075), .024), ((-.250, -.850, -.125), .020)], .02), .02); return np.minimum(r, l) - .003 * (ridge(P * 26) ** 2)
def pack(P):
    q = P - A([0, -.50, .40]); t = .30; R = A([[1, 0, 0], [0, np.cos(t), np.sin(t)], [0, -np.sin(t), np.cos(t)]]); q = q @ R.T; d = box(q, (0, -.02, .02), (.150, .225, .095), .055); d = smin(d, box(q, (0, .215, .015), (.140, .055, .100), .045), .012)
    d = np.minimum(d, box(q, (0, -.10, .125), (.105, .115, .040), .030))
    for s in (-1, 1): d = np.minimum(d, box(q, (s * .160, -.09, .02), (.032, .105, .065), .028)); d = np.minimum(d, box(q, (s * .062, .05, .118), (.011, .24, .012), .005))
    d = np.minimum(d, cone(q, (-.21, .305, .02), (.21, .305, .02), .066, .066) + .004 * np.cos(q[..., 0] * 90)); return d - .005 * (ridge(P * 11 + 3) ** 3 - .2)
def straps(P):
    d = None
    for s in (-1, 1): c = chain(P, [((s * .115, -.215, .235), .016), ((s * .128, -.205, .10), .016), ((s * .135, -.30, -.012), .015), ((s * .150, -.50, .02), .013), ((s * .200, -.62, .16), .011)], .02); d = c if d is None else np.minimum(d, c)
    return d
#            field, tint (0 grey, 1 blue, 2 dark), voxel, bounds
PARTS = [('coat', coat, 1, .0110, (-.62, -1.16, -.62, .62, .30, .66)), ('ruff', ruff, 0, .009, (-.24, -.24, -.16, .24, .26, .10)), ('face', face, 0, .008, (-.18, -.24, -.10, .18, .16, .26)), ('legs', legs, 0, .013, (-.32, -1.60, -.24, .32, -.62, .78)),
         ('boots', boots, 2, .0105, (-.28, -1.70, -.26, .28, -1.20, .76)), ('mitts', mitts, 0, .0085, (-.42, -1.00, -.60, .40, .34, .12)), ('pack', pack, 2, .0115, (-.34, -.98, .10, .34, .04, .72)), ('straps', straps, 2, .008, (-.26, -.68, -.08, .26, -.12, .30))]
out = [struct.pack('<I', len(PARTS))]; objs = []
for name, f, tint, h, b in PARTS:
    lo = A(b[:3]); n = np.ceil((A(b[3:]) - lo) / h).astype(int); G = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1) * h + lo; D = np.clip(f(G), -3 * h, 3 * h).astype(np.float32)
    g = vdb.FloatGrid(3 * h); g.copyFromArray(D); g.transform = vdb.createLinearTransform(h); p, q = g.convertToQuads(0.0); p = np.asarray(p, np.float32) + lo.astype(np.float32); q = np.asarray(q, np.uint32)[:, ::-1]
    out += [struct.pack('<III', len(p), len(q), tint), p.tobytes(), q.tobytes()]; print(name, len(p), len(q), p.min(0).round(2), p.max(0).round(2)); objs.append((name, p, q, tint))
os.makedirs(HERE + '/build/film', exist_ok=True); open(HERE + '/build/film/walker.bin', 'wb').write(b''.join(out))
if '--' in sys.argv: # four sides at a glance
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; C = [(.55, .55, .55), (.02, .09, .62), (.25, .25, .25)]; M = []
    for c in C: m = bpy.data.materials.new('m'); m.diffuse_color = (*c, 1); M.append(m)
    from mathutils import Matrix
    for k, a in enumerate((180, 145, 90, 20)):
        for name, p, q, tint in objs:
            me = bpy.data.meshes.new(name); me.from_pydata([(v[0], -v[2], v[1]) for v in p.tolist()], [], q.tolist()); me.shade_smooth(); me.materials.append(M[tint]); o = bpy.data.objects.new(name, me); s.collection.objects.link(o); o.matrix_world = Matrix.Translation((k * 1.45, 0, 0)) @ Matrix.Rotation(np.radians(a + 180), 4, 'Z')
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 5.9; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = (2.17, -8, -.68); o.rotation_euler = (np.pi / 2, 0, 0); s.camera = o
    s.render.engine = 'BLENDER_WORKBENCH'; h = s.display.shading; h.light = 'STUDIO'; h.show_cavity = True; h.cavity_type = 'BOTH'; h.show_shadows = True; h.color_type = 'MATERIAL'; s.render.resolution_x = 1800; s.render.resolution_y = 640; s.render.filepath = sys.argv[-1]; bpy.ops.render.render(write_still=True)

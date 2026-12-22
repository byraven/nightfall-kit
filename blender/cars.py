"""The two cars of the film on one platform: the pickup that hit the pole and the wagon left on the road.
blender -b --factory-startup -P blender/cars.py -- pickup|wagon   ->  truck.js | wagon.js
(positions int16/5000, normals int8, occlusion uint8). x runs nose (0) to tail (5.05), y is width, z is up. Metres."""
import bpy, bmesh, math, random, base64, json, struct, os, sys, time
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
KIND = sys.argv[-1]; PICKUP = KIND == 'pickup'; T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4); pi = math.pi
# ---------------------------------------------------------------- helpers
def obj(name, bm, mat, bevel=0, seg=2, smooth=40):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o['mat'] = mat; o['smooth'] = smooth
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(32)
    return o
def box(name, lo, hi, mat, bevel=.01, seg=2, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); lo, hi = Vector(lo), Vector(hi); c = (lo + hi) / 2; s = hi - lo
    s = Vector([abs(v) for v in s]); bm.transform(Matrix.Translation(c) @ (rot.to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*s, 1))); return obj(name, bm, mat, min(bevel, min(s) * .45), seg)
def cyl(name, c, r, h, axis, mat, n=40, r2=None, bevel=.006):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    R = Matrix() if axis == 'z' else Matrix.Rotation(pi / 2, 4, 'Y' if axis == 'x' else 'X'); bm.transform(Matrix.Translation(c) @ R); return obj(name, bm, mat, bevel, 2)
def ball(name, c, r, mat, s=(1, 1, 1), n=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r); bm.transform(Matrix.Translation(c) @ Matrix.Diagonal((*s, 1))); return obj(name, bm, mat, 0, smooth=80)
def loft(name, S, mat, bevel=0, cap=True, seg=2, smooth=40, closed=True):
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in s] for s in S]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n if closed else n - 1): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap: bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(name, bm, mat, bevel, seg, smooth)
def tube(name, P, r, mat, closed=False, n=8, flat=None):
    """Swept round (or w x h) section along a path."""
    P = [Vector(p) for p in P]; N = len(P); S = []; up0 = Vector((0, 0, 1))
    for i, p in enumerate(P):
        t = (P[(i + 1) % N] - P[i - 1]) if closed else (P[min(i + 1, N - 1)] - P[max(i - 1, 0)]); t.normalize()
        a = t.cross(up0 if abs(t.z) < .95 else Vector((1, 0, 0))).normalized(); b = a.cross(t).normalized()
        S.append([p + a * u + b * v for u, v in ([(flat[0] * x, flat[1] * y) for x, y in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))] if flat else [(r * math.cos(k * 2 * pi / n), r * math.sin(k * 2 * pi / n)) for k in range(n)])])
    if closed: S.append(S[0])
    return loft(name, S, mat, 0, not closed, smooth=30 if flat else 80)
def smooth_path(P, k=6):
    P = [Vector(p) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(k): t = j / k; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
def lathe(name, prof, mat, M, n=64, smooth=35, mod=None):
    bm = bmesh.new(); R = []
    for i in range(n):
        a = i / n * math.tau; R.append([bm.verts.new((r_ * math.cos(a), o, r_ * math.sin(a))) for r_, o in [(mod(r, o, i) if mod else r, o) for r, o in prof]])
    for i in range(n):
        for j in range(len(prof) - 1): bm.faces.new((R[i][j], R[i][j + 1], R[(i + 1) % n][j + 1], R[(i + 1) % n][j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.transform(M); return obj(name, bm, mat, 0, smooth=smooth)
def cut(target, tool):
    m = target.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = tool; m.solver = 'EXACT'; tool['tool'] = 1
L = lambda x, K: next((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(K, K[1:]) if x <= b[0]), K[-1][1]) if x > K[0][0] else K[0][1]
# ---------------------------------------------------------------- pressed body
B = .465; END = 5.0; AX = (.93, 3.98); RA = .452
W = lambda x: L(x, [(.10, .930), (.13, .948), (.20, .962), (.5, .974), (1.1, .984), (2.4, .990), (3.6, .988), (4.6, .980), (4.93, .972), (5.0, .955)])
TOP = lambda x: L(x, [(.10, .990), (.12, 1.014), (.16, 1.032), (.24, 1.046), (.6, 1.064), (1.1, 1.080), (1.5, 1.092), (2.4, 1.097), (4.9, 1.102), (5.0, 1.088)])
def ring(x, bot, hood=0.):
    w, t = W(x), TOP(x); q = [(w - .062, bot), (w - .024, bot + .022), (w - .009, bot + .070), (w - .002, bot + .15), (w, .690), (w - .001, .704), (w - .0115, .714), (w - .0115, .740), (w, .750), (w + .003, .80), (w + .003, .88), (w - .001, .95), (w - .006, t - .050)]
    for k in range(1, 7): a = k / 6 * pi / 2; q.append((w - .038 + .032 * math.cos(a), t - .036 + .032 * math.sin(a)))
    q += [(w - .075, t), (w - .100, t + .001), (w - .126, t + .002 + .004 * hood), (.62, t + .012 * hood), (.475, t + .021 * hood), (.445, t + .011 * hood), (.24, t + .020 * hood), (0, t + .025 * hood)]
    return [(x, y, z) for y, z in q] + [(x, -y, z) for y, z in q[-2::-1]]
fr = [.10, .108, .12, .14, .165, .20, .26, .36, .48, .62, .78, .94, 1.10, 1.26, 1.40, 1.47, 1.50, 1.60, 1.75, 1.95, 2.15, 2.4, 2.65, 2.82, 2.98]
if PICKUP:
    front = loft('front', [ring(x, B + .05 * max(0, 1 - (x - .1) / .12), min(1, (x - .10) / .12) * max(0, min(1, (1.50 - x) / .05))) for x in fr], 'paint')
    bed = loft('bed', [ring(x, B + .03 * max(0, (x - 4.9) / .1)) for x in [3.02, 3.03, 3.2, 3.4, 3.6, 3.8, 4.0, 4.2, 4.4, 4.6, 4.8, 4.93, 4.97, 4.99, 5.0]], 'paint')
    shells = [front, bed]; cut(bed, box('bedcut', (3.10, -.80, .66), (4.945, .80, 1.4), 'paint', .03))
else:
    front = loft('front', [ring(x, B + .05 * max(0, 1 - (x - .1) / .12) + .03 * max(0, (x - 4.9) / .1), min(1, (x - .10) / .12) * max(0, min(1, (1.50 - x) / .05))) for x in fr + [3.2, 3.4, 3.6, 3.8, 4.0, 4.2, 4.4, 4.6, 4.8, 4.93, 4.97, 4.99, 5.0]], 'paint'); shells = [front]
arch_of = lambda x: shells[0] if (x < 2 or not PICKUP) else shells[1]
for x in AX:
    cut(arch_of(x), cyl('arch', (x, 0, .40), RA, 3, 'y', 'dark', 64, bevel=0))
    for s in (1, -1): # rolled lip, liner
        R = [(x + (RA + .004) * math.cos(a), s * (W(x) - .004 - .020 * max(0, .25 - math.sin(a))), .40 + (RA + .004) * math.sin(a)) for a in [math.radians(8 + 164 * i / 40) for i in range(41)]]
        tube('lip', R, .0135, 'paint', n=10)
        A = [math.radians(4 + 172 * i / 24) for i in range(25)]; loft('well', [[(x + r * math.cos(a), s * y, .40 + r * math.sin(a)) for r, y in ((.462, .945), (.490, .945), (.490, .40), (.462, .40))] for a in A], 'dark', smooth=30)
        box('apron', (x - .47, s * .40, .42), (x + .47, s * .42, .92), 'dark', .004)
cut(front, box('mouth', (-.2, -.80, .60), (.20, .80, .945), 'dark', .012))
G = .0042; doors = [(1.62, 2.83)] if PICKUP else [(1.62, 2.70), (2.70, 3.60)]
for s in (1, -1):
    for x in sorted({v for d in doors for v in d}): cut(front, box('gap', (x - G, s * .90, .525), (x + G, s * 1.1, 1.2), 'dark', 0))
    cut(front, box('gap', (doors[0][0], s * .925, .520), (doors[-1][1], s * 1.1, .528), 'dark', 0)); cut(front, box('gap', (.30, s * .92, .5), (.30 + 2 * G, s * 1.1, .70), 'dark', 0) if False else box('hoodgap', (.05, s * .866 - G, 1.0), (1.50, s * .866 + G, 1.2), 'dark', 0))
cut(front, box('cowl', (1.470, -.87, 1.05), (1.479, .87, 1.2), 'dark', 0)); cut(front, box('lipgap', (.128, -.868, .97), (.134, .868, 1.2), 'dark', 0))
for i in range(13): cut(front, box('vent', (1.405, -.42 + i * .07 - .024, 1.09), (1.418, -.42 + i * .07 + .024, 1.2), 'dark', 0))
# ---------------------------------------------------------------- greenhouse
def cring(x0, x1, w, z, r=.10, k=6, bow=.018):
    p = []
    for cx, cy, a0 in ((x1 - r, w - r, 0), (x0 + r, w - r, 90), (x0 + r, -w + r, 180), (x1 - r, -w + r, 270)):
        for i in range(k + 1): a = math.radians(a0 + 90 * i / k); p.append((cx + r * math.cos(a), cy + r * math.sin(a), z))
        n = 7 if a0 in (90, 270) else 0     # curved glass: front and rear faces bow
        if n:
            sg = -1 if a0 == 90 else 1; e = x0 if a0 == 90 else x1; y0 = (w - r) * (1 if a0 == 90 else -1)
            for j in range(1, n): y = y0 * (1 - 2 * j / n); p.append((e + sg * bow * (1 - (y / (w - r)) ** 2), y, z))
    return p
XR, XT = (2.985, 2.90) if PICKUP else (4.965, 4.80); ZR = 0 if PICKUP else .025
cab = loft('cab', [cring(1.47, XR, .945, 1.06), cring(1.50, XR - .01, .938, 1.12), cring(1.735, XR - .05, .878, 1.37), cring(1.955, XT, .815, 1.60 + ZR), cring(1.968, XT - .008, .806, 1.640 + ZR), cring(1.995, XT - .03, .784, 1.680 + ZR), cring(2.05, XT - .08, .735, 1.708 + ZR), cring(2.16, XT - .18, .64, 1.726 + ZR), cring(2.32, XT - .33, .45, 1.736 + ZR, bow=.01)], 'paint2')
tube('drip', cring(1.956, XT + .008, .825, 1.622 + ZR, .105, bow=.02), .0085, 'paint2', True)
for y in ((-.42, -.14, .14, .42) if not PICKUP else (-.30, 0, .30)): loft('rib', [[(x, y + a, 1.7355 + ZR + h) for a, h in ((-.050, -.012), (-.030, .009), (.030, .009), (.050, -.012))] for x in (2.34, 2.37, XT - .38, XT - .35)], 'paint2')
zt = 1.60 + ZR; sx = lambda z: 1.50 + (z - 1.12) / (zt - 1.12) * .455; hw = lambda z: .938 - (z - 1.12) / (zt - 1.12) * .123; rx = lambda z: XR - .01 - (z - 1.12) / (zt - 1.12) * (XR - .01 - XT)
def rnd(P, r=.045, k=5):
    P = [Vector(p) for p in P]; o = []
    for i, p in enumerate(P):
        a = (P[i - 1] - p).normalized() * r; b = (P[(i + 1) % len(P)] - p).normalized() * r
        for j in range(k + 1): t = j / k; o.append(p + a * (1 - t) ** 2 + b * t ** 2)
        q = o[-1]; e = P[(i + 1) % len(P)]; e = e + (p - e).normalized() * r; m = int((e - q).length / .06); o += [q.lerp(e, j / m) for j in range(1, m)]
    return o
def pane(name, pts, depth=.016, bow=0., trim='dark', r=.045):
    P = rnd(pts, r); c = sum(P, Vector()) / len(P); n = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0])).normalized()
    if n.dot(c - Vector((2.3 if PICKUP else 3.2, 0, 1.3))) < 0: n = -n
    yw = max(abs(p.y) for p in P); B_ = lambda p: n * (bow * (1 - (p.y / yw) ** 2) if bow else 0)
    P = [p + B_(p) for p in P]
    bm = bmesh.new(); a = [bm.verts.new(p + n * .14) for p in P]; b = [bm.verts.new(p - n * depth) for p in P]; bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); cut(cab, obj(name + 'cut', bm, 'dark'))
    # glass as a fan of rings so that it can carry the bow
    bm = bmesh.new(); R = []
    for f in (1.02, .8, .55, .3):
        R.append([bm.verts.new((lambda q: q - n * (depth - .006) + (n * (bow * (1 - (q.y / yw) ** 2)) if bow else Vector()))(c + (p - B_(p) - c) * f)) for p in P])
    m = bm.verts.new(c - n * (depth - .006) + n * bow)
    for q, w in zip(R, R[1:]):
        for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((q[i], q[j], w[j], w[i]))
    for i in range(len(P)): bm.faces.new((R[-1][i], R[-1][(i + 1) % len(P)], m))
    bm.normal_update()
    if sum((f.normal for f in bm.faces), Vector()).dot(n) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    obj(name, bm, 'glass', 0, smooth=60)
    tube(name + 'gasket', [p + n * .004 for p in P], .0105, 'dark', True); 
    if trim == 'chrome': tube(name + 'bead', [c + (p - c) * (1 + .017 / (p - c).length) + n * .003 for p in P], .0045, 'chrome', True, 6)
z0, z1 = 1.158, 1.578 + ZR
pane('screen', [(sx(z0), -.815, z0), (sx(z0), .815, z0), (sx(z1), .705, z1), (sx(z1), -.705, z1)], bow=.018, trim='chrome')
pane('rear', [(rx(z0 + .02), .74, z0 + .02), (rx(z0 + .02), -.74, z0 + .02), (rx(z1 - .02), -.65, z1 - .02), (rx(z1 - .02), .65, z1 - .02)], bow=.018, trim='chrome')
sides = [[(1.735, 2.80), (2.115, 2.765)]] if PICKUP else [[(1.735, 2.63), (2.115, 2.63)], [(2.77, 3.50), (2.77, 3.50)], [(3.66, 4.74), (3.66, 4.655)]]
for s in (1, -1):
    for i, ((a, b), (c, d)) in enumerate(sides): pane(f'side{i}{s}', [(a, s * hw(z0), z0), (b, s * hw(z0), z0), (d, s * hw(z1), z1), (c, s * hw(z1), z1)], r=.035)
    x_ = 2.10; tube('ventbar', [(x_, s * (hw(z0) + .003), z0), (x_ + .035, s * (hw(z1) + .003), z1)], .008, 'chrome'); tube('belt', [(1.60, s * .949, 1.112), (XR - .04, s * .949, 1.112)], .006, 'chrome', n=6)
    # wipers of felt aside, what a hand would touch
    mx = 1.80; tube('marm', smooth_path([(mx + .10, s * .955, 1.13), (mx + .02, s * 1.08, 1.16), (mx, s * 1.165, 1.22)]), .008, 'chrome'); tube('marm2', smooth_path([(mx - .04, s * .945, 1.02), (mx - .01, s * 1.08, 1.10), (mx, s * 1.165, 1.18)]), .007, 'chrome')
    box('mirror', (mx - .028, s * 1.095, 1.125), (mx + .018, s * 1.255, 1.375), 'dark', .018, 3); box('mglass', (mx + .016, s * 1.107, 1.138), (mx + .022, s * 1.243, 1.362), 'chrome', .002)
    for a, b in doors:
        h = b - .20; box('hpan', (h - .015, s * (W(h) - .004), .972), (h + .165, s * (W(h) + .002), 1.022), 'dark', .012, 3); tube('handle', smooth_path([(h, s * (W(h) + .002), 1.0), (h + .02, s * (W(h) + .028), 1.0), (h + .13, s * (W(h) + .028), 1.0), (h + .15, s * (W(h) + .002), 1.0)]), 0, 'chrome', flat=(.010, .022)); cyl('lock', (h + .165, s * (W(h) + .002), .935), .011, .008, 'y', 'chrome', 16, bevel=.002)
    y = lambda x: s * (W(x) - .006)
    for a, b in ([(.40, 1.60)] + [(p + .02, q - .02) for p, q in doors] + ([(3.05, 4.94)] if PICKUP else [(3.62, 4.94)])):
        c = min(AX, key=lambda q: abs(q - (a + b) / 2)); part = [(a, c - .345), (c + .345, b)] if a < c - .345 and b > c + .345 else [(max(a, c + .345) if a > c else a, min(b, c - .345) if b < c else b)]
        for a, b in part: tube('trim', [(x, y(x), .727) for x in [a + (b - a) * i / 8 for i in range(9)]], 0, 'chrome', flat=(.012, .020))
    box('markF', (.235, s * (W(.3) - .012), .80), (.335, s * (W(.3) + .006), .835), 'amber', .006); box('markR', (4.80, s * (W(4.85) - .012), .80), (4.90, s * (W(4.85) + .006), .835), 'tail', .006)
    # flaps behind the wheels, step
    for x in AX: box('flap', (x + .47, s * .68, .16), (x + .482, s * .95, .47), 'rubber', .003, rot=Matrix.Rotation(-.06, 3, 'Y'))
cyl('filler', (3.30, .992, .92), .062, .012, 'y', 'paint', 28, bevel=.004) if PICKUP else cyl('filler', (4.62, .988, .92), .062, .012, 'y', 'paint', 28, bevel=.004)
# ---------------------------------------------------------------- face
box('void', (.21, -.84, .58), (.24, .84, .96), 'dark', .01)
fr_ = rnd([(.112, -.845, .612), (.112, .845, .612), (.112, .845, .938), (.112, -.845, .938)], .05); tube('surround', fr_, .017, 'chrome', True, 10)
for i in range(6): loft('slat', [[(x, y, .646 + i * .0505 + h) for x, h in ((.128, -.009), (.112, 0), (.128, .009), (.190, .006), (.190, -.006))] for y in [-.555 + 1.11 * j / 30 for j in range(31)]], 'chrome', smooth=25)
for i in range(9): box('rod', (.150, -.52 + i * .13 - .004, .63), (.158, -.52 + i * .13 + .004, .92), 'dark', .002)
for s in (1, -1):
    c = s * .70; box('bucket', (.135, c - .135, .635), (.20, c + .135, .915), 'chrome', .02, 3)
    M = Matrix.Translation((.12, c, .775)) @ Matrix.Rotation(pi / 2, 4, 'Z'); lathe('bezel', [(.098, .02), (.100, .040), (.112, .046), (.124, .036), (.128, .010), (.128, -.02)], 'chrome', M, 48, 50)
    ball('lens', (.118, c, .775), .100, 'lampL' if (s == 1 or not PICKUP) else 'lampR', (.36, 1, 1), 32)
    box('turn', (.070, s * .66 - .115, .505), (.118, s * .66 + .115, .562), 'amber', .012, 3)
box('valance', (.115, -.90, .47), (.20, .90, .60), 'paint', .02)
def bumper(x0, sgn, yw, z, mat, h=.155):
    S = []
    for i in range(61):
        t = -1 + 2 * i / 60; e = abs(t) ** 5; y = t * yw; bx = x0 + sgn * -.018 * (1 - t * t) * 1.6 + sgn * .13 * e; hh = h * (1 - .18 * e)
        S.append([(bx + sgn * u, y, z + v * hh) for u, v in ((.052, -.5), (.012, -.48), (0, -.30), (-.010, -.06), (0, .02), (-.010, .10), (0, .34), (.012, .48), (.052, .5))])
    return loft('bumper', S, mat, smooth=45)
bumper(-.015, 1, .995, .475, 'chrome'); bumper(5.125, -1, .985, .475, 'chrome')
for s in (1, -1): loft('over', [[(-.030 - .012 * k, s * .40 + a, .475 + z * (1 - .2 * k)) for a, z in ((-.034, -.10), (.034, -.10), (.034, .13), (-.034, .13))] for k in (-3, 0, .8, 1)], 'chrome', .012); box('iron', (.03, s * .42 - .03, .43), (.32, s * .42 + .03, .50), 'rust', .006); box('iron', (4.82, s * .42 - .03, .43), (5.08, s * .42 + .03, .50), 'rust', .006)
box('plate', (-.068, -.155, .425), (-.060, .155, .530), 'plate', .003); box('plateR', (5.168, -.155, .425), (5.176, .155, .530), 'plate', .003)
for y in (-.40, .22): # wipers at rest
    a = Vector((sx(1.135) - .035, y, 1.128)); b = Vector((sx(1.20) - .030, y + .34, 1.205)); tube('warm', [a, a.lerp(b, .5) + Vector((-.012, 0, .006)), b], .0055, 'dark'); d = Vector((.012, .30, .012)); tube('wblade', [b - d * .72 + Vector((.012, 0, -.004)), b + Vector((.004, 0, 0)), b + d * .72 + Vector((.012, 0, .002))], 0, 'dark', flat=(.007, .016)); cyl('wnut', tuple(a), .014, .02, 'z', 'dark', 12)
tube('aerial', [(1.36, -.905, 1.09), (1.38, -.912, 1.45), (1.43, -.918, 1.86)], .0028, 'chrome', n=5)
# ---------------------------------------------------------------- tail
box('gate', (4.996, -.765, .575), (5.012, .765, 1.070), 'paint', .012, 3)
for lo, hi in (((5.008, -.68, .64), (5.020, .68, .69)), ((5.008, -.68, .96), (5.020, .68, 1.01))): box('press', lo, hi, 'paint', .006, 3)
box('band', (5.008, -.68, .705), (5.0165, .68, .945), 'paint2', .006, 3); box('latch', (5.012, -.09, 1.018), (5.034, .09, 1.050), 'chrome', .008, 3)
for s in (1, -1):
    c = s * .862; box('tbez', (4.985, c - .068, .665), (5.022, c + .068, 1.010), 'chrome', .014, 3); box('tail', (5.012, c - .054, .765), (5.034, c + .054, .996), 'tail', .012, 3); box('rev', (5.012, c - .054, .682), (5.030, c + .054, .750), 'lampL' if PICKUP else 'amber', .010, 3)
    cyl('hinge', (5.012, s * .60, .565), .013, .12, 'y', 'dark', 12)
if PICKUP:
    for s in (1, -1):
        tube('rail', [(3.06, s * .905, 1.106), (4.97, s * .905, 1.106)], 0, 'paint', flat=(.10, .020)); [box('stake', (x - .035, s * .905 - .022, 1.112), (x + .035, s * .905 + .022, 1.1185), 'dark', .003) for x in (3.22, 4.02, 4.82)]
        for a in range(1): loft('hump', [[(3.98 + r * math.cos(t), s * y, .60 + r * .82 * math.sin(t)) for r, y in ((.40, .80), (.40, .60), (.37, .575))] for t in [pi * i / 16 for i in range(17)]], 'paint', cap=False, closed=False, smooth=40)
        tube('chain', [(4.93, s * .79, .98), (4.96, s * .795, .84), (4.99, s * .77, .80)], .006, 'chrome', n=5)
    for i in range(11): box('corr', (3.12, -.55 + i * .11 - .020, .655), (4.94, -.55 + i * .11 + .020, .672), 'paint', .006)
    box('head', (3.095, -.80, .66), (3.112, .80, 1.09), 'paint', .004); [box('hrib', (3.110, y - .03, .70), (3.120, y + .03, 1.04), 'paint', .004) for y in (-.6, -.3, 0, .3, .6)]
    # what the driver was carrying
    for i in range(4):
        for lo, hi in (((3.235, -.635, .70 + i * .095), (3.865, -.620, .772 + i * .095)), ((3.235, -.10, .70 + i * .095), (3.865, -.085, .772 + i * .095)), ((3.235, -.635, .70 + i * .095), (3.250, -.085, .772 + i * .095)), ((3.850, -.635, .70 + i * .095), (3.865, -.085, .772 + i * .095))): box('slatc', lo, hi, 'wood', .003)
    for x, y in ((3.26, -.61), (3.84, -.61), (3.26, -.11), (3.84, -.11)): box('post', (x - .02, y - .02, .67), (x + .02, y + .02, 1.08), 'wood', .003)
    ball('sack', (3.55, -.36, .86), .22, 'cloth', (1.15, .95, .85))
    cyl('drum', (4.35, .38, .98), .27, .62, 'z', 'drum', 40, bevel=.012); [cyl('hoop', (4.35, .38, z), .282, .025, 'z', 'drum', 40, bevel=.008) for z in (.82, 1.10)]
    box('can', (3.35, .30, .67), (3.52, .66, 1.12), 'red', .03, 3); cyl('tarp', (4.55, -.45, .79), .115, .85, 'x', 'tarp', 24, bevel=.02)
else:
    for s in (1, -1):
        tube('rack', smooth_path([(2.30, s * .58, 1.77), (2.36, s * .60, 1.846), (3.4, s * .60, 1.848), (4.54, s * .60, 1.846), (4.60, s * .58, 1.77)]), .013, 'chrome')
        for x in (2.45, 3.1, 3.8, 4.45): tube('foot', [(x, s * .60, 1.846), (x, s * .605, 1.79), (x, s * .615, 1.745)], .010, 'chrome'); box('pad', (x - .03, s * .615 - .02, 1.738), (x + .03, s * .615 + .02, 1.752), 'dark', .004)
    for x in (2.45, 2.85, 3.3, 3.75, 4.10, 4.45): tube('bar', [(x, -.60, 1.848), (x, .60, 1.848)], .010, 'chrome')
    # a tarp roll that sags between its straps, a trunk, a jerrycan, a spare
    S = []
    for i in range(45):
        x = 2.45 + 1.80 * i / 44; pinch = max(math.exp(-((x - q) / .035) ** 2) for q in (2.75, 3.35, 3.95)); e = min(1, min(i, 44 - i) / 3 + .72); S.append([(x, .34 + (.128 - .020 * pinch) * e * (1 + .05 * noise.noise(Vector((x * 6, a, 2)))) * math.cos(a), 1.982 + (.124 - .020 * pinch) * e * (1 + .05 * noise.noise(Vector((x * 6, a, 7)))) * math.sin(a)) for a in [math.tau * k / 28 for k in range(28)]])
    loft('tarp', S, 'cloth', smooth=60)
    for q in (2.75, 3.35, 3.95): cyl('strap', (q, .34, 1.982), .113, .030, 'x', 'dark', 28, bevel=.004)
    box('case', (2.55, -.50, 1.86), (3.35, .10, 2.09), 'wood', .022, 3); box('lidline', (2.545, -.505, 2.015), (3.355, .105, 2.024), 'dark', .002)
    for x in (2.72, 3.16): box('belt', (x - .02, -.508, 1.852), (x + .02, .108, 2.098), 'dark', .004)
    for x, y in ((2.55, -.50), (3.35, -.50), (2.55, .10), (3.35, .10)): box('corner', (x - .022, y - .022, 2.05), (x + .022, y + .022, 2.096), 'chrome', .01)
    box('can', (3.52, -.46, 1.862), (3.69, -.10, 2.29), 'red', .03, 3); cyl('spout', (3.605, -.18, 2.315), .028, .05, 'z', 'dark', 16)
    lathe('sparet', [(.20, .09), (.24, .105), (.31, .105), (.345, .085), (.355, .06), (.355, -.06), (.345, -.085), (.31, -.105), (.24, -.105), (.20, -.09)], 'rubber', Matrix.Translation((4.15, -.18, 1.965)) @ Matrix.Rotation(pi / 2, 4, 'X'), 60); cyl('sparer', (4.15, -.18, 1.99), .205, .10, 'z', 'paint2', 40, bevel=.02)
    tube('rwarm', [(5.0 - .04, .05, 1.135), (rx(1.22) + .02, -.10, 1.20), (rx(1.30) + .018, -.34, 1.26)], .005, 'dark')
# ---------------------------------------------------------------- underneath: it is going to be seen
for s in (1, -1):
    box('chassis', (.12, s * .42 - .035, .40), (4.98, s * .42 + .035, .53), 'rust', .008); X = AX[1]
    for k in range(4): tube('leaf', [(X + (u - .5) * (1.22 - .22 * k), s * .56, .30 + .012 * k * -1 + .20 * (2 * u - 1) ** 2 * (1 - .18 * k) + .03) for u in [i / 12 for i in range(13)]], 0, 'rust', flat=(.062, .010))
    tube('shock', [(X + .10, s * .50, .36), (X + .26, s * .40, .62)], .028, 'dark', n=12); tube('shock', [(AX[0] + .05, s * .52, .34), (AX[0] + .08, s * .46, .70)], .028, 'dark', n=12)
    loft('arm', [[(AX[0] + a, s * y, z) for a, z in ((-w, .29), (w, .29), (w, .325), (-w, .325))] for y, w in ((.30, .20), (.70, .05))], 'rust', .008)
    box('rocker', (1.45, s * .84, .448), (2.95 if PICKUP else 3.45, s * .915, .50), 'dark', .01)
for x in (.36, 1.32, 2.10, 2.95, 3.52, 4.70): box('cross', (x - .05, -.42, .42), (x + .05, .42, .50), 'rust', .008)
box('floor', (1.40, -.86, .50), (4.95, .86, .53), 'rust', .006); [box('frib', (1.7, y - .03, .485), (4.9, y + .03, .505), 'rust', .006) for y in (-.66, -.2, .2, .66)]
box('block', (.52, -.24, .44), (1.18, .24, .92), 'dark', .04); box('sump', (.60, -.16, .29), (1.12, .16, .46), 'rust', .035, 3); loft('gearbox', [[(x, r * math.cos(a), .46 + r * math.sin(a)) for a in [math.tau * k / 20 for k in range(20)]] for x, r in ((1.16, .23), (1.30, .17), (1.42, .12), (1.85, .105), (1.98, .07))], 'rust', smooth=50)
tube('shaft', [(1.95, 0, .45), (3.82, 0, .40)], .038, 'dark', n=16); [cyl('ujoint', (x, 0, z), .055, .07, 'x', 'rust', 16) for x, z in ((2.0, .448), (3.78, .402))]
ball('diff', (3.98, 0, .375), .155, 'rust', (1, 1.05, .95)); cyl('cover', (4.11, 0, .375), .115, .05, 'x', 'rust', 28, bevel=.012); tube('axle', [(3.98, -.80, .37), (3.98, .80, .37)], .044, 'rust', n=16); tube('tie', [(AX[0] + .20, -.70, .31), (AX[0] + .20, .70, .31)], .016, 'rust', n=8)
tube('pipe', smooth_path([(1.05, .28, .42), (1.5, .30, .37), (2.45, .24, .37)]), .026, 'rust', n=12); loft('muffler', [[(x, .24 + 1.45 * r * math.cos(a), .37 + r * math.sin(a)) for a in [math.tau * k / 24 for k in range(24)]] for x, r in ((2.44, .03), (2.47, .070), (2.96, .070), (2.99, .03))], 'rust', smooth=40)
tube('pipe2', smooth_path([(2.98, .24, .37), (3.45, .22, .40), (3.72, .20, .56), (3.98, .20, .60), (4.28, .26, .54), (4.60, .55, .42), (5.04, .60, .39)]), .026, 'rust', n=12)
box('tank', (4.26, -.40, .345), (4.68, .30, .52), 'rust', .04, 3); [box('tstrap', (x, -.41, .340), (x + .03, .31, .525), 'dark', .004) for x in (4.33, 4.57)]
# cabin, for whatever light gets through the glass
box('bench', (2.15, -.80, .80), (2.62, .80, 1.02), 'dark', .05, 3); box('back', (2.58, -.80, .92), (2.76, .80, 1.42), 'dark', .05, 3)
# ---------------------------------------------------------------- wheels
for x in AX:
    for s in (1, -1):
        M = Matrix.Translation((x, s * .815, .37)) @ Matrix.Rotation(.30 if x < 2 and PICKUP else .12 if x < 2 else 0, 4, 'Z')
        if s < 0: M = M @ Matrix.Rotation(pi, 4, 'Z')
        prof = [(.208, .086), (.222, .098), (.240, .110), (.262, .1165), (.268, .1195), (.290, .1200), (.296, .1175), (.318, .1140), (.338, .1060), (.352, .0950), (.3600, .0880), (.3640, .0700), (.3660, .0520), (.3560, .0500), (.3560, .0420), (.3675, .0400), (.3680, .0060), (.3570, .0045)]
        prof += [(r, -o) for r, o in prof[::-1]]
        def tread(r, o, i, a=.0):
            if r < .3595: return r
            k = i % 4; q = abs(o); return r - (.0095 if (k == 0 and q > .045) or (k == 2 and q < .045) else 0)
        lathe('tyre', prof, 'rubber', M, 160, 32, tread)
        lathe('rim', [(.205, -.09), (.222, -.092), (.224, -.080), (.200, -.066), (.196, .040), (.204, .070), (.222, .082), (.226, .092), (.219, .096), (.206, .084), (.196, .060), (.184, .036), (.168, .030), (.150, .046), (.128, .060), (.108, .064), (.092, .060), (.090, .040), (0, .040)], 'paint2', M, 56, 38)
        for k in range(8): a = k / 8 * math.tau; o = cyl('slot', (.170 * math.cos(a), .040, .170 * math.sin(a)), .017, .022, 'y', 'dark', 14, bevel=0); o.data.transform(M)
        lathe('cap', [(.098, .056), (.102, .066), (.094, .078), (.070, .088), (.046, .092), (.042, .104), (.026, .110), (0, .111)], 'chrome', M, 44, 40)
        for k in range(5): a = k / 5 * math.tau + .3; o = cyl('nut', (.121 * math.cos(a), .068, .121 * math.sin(a)), .0125, .020, 'y', 'chrome', 6, bevel=0); o.data.transform(M)
        o = cyl('brake', (0, -.03, 0), .17, .07, 'y', 'rust', 36); o.data.transform(M)
# ---------------------------------------------------------------- a hard life: panels that were never flat, and what happened to them
R = random.Random(12); DENT = [] if not PICKUP else [((2.25, .99, .86), .20, .022), ((3.62, .99, .62), .15, .020), ((4.55, -.98, .85), .22, .030), ((1.25, -.98, .80), .20, .022), ((.62, .35, 1.08), .26, .030), ((2.45, .30, 1.74), .28, .026), ((4.70, .98, .95), .13, .024)]
DENT += [((2.9, -.99, .62), .16, .014), ((4.35, .985, .60), .17, .016)]
def age(v, n, mat):
    if mat in ('paint', 'paint2', 'chrome'):
        k = {'paint': 1, 'paint2': .8, 'chrome': .35}[mat]; q = noise.noise(v * 2.1) * .0045 + noise.noise(v * 5.3 + Vector((9, 0, 0))) * .0016; v = v + n * q * k
        for c, r, d in DENT:
            e = (v - Vector(c)); l = e.length / r
            if l < 1.6: v = v - n * d * k * (math.exp(-(l * 1.7) ** 2) - .22 * math.exp(-((l - .95) / .22) ** 2))
    if PICKUP: # nose folded round the pole
        k = math.exp(-((v.y - .10) / .34) ** 2) * max(0, 1 - max(0, v.x) / .75) ** 1.6; v = v.copy(); v.x += .30 * k; v.z += .055 * k * math.sin(v.y * 21) + .05 * k * (v.z > .95)
    return v
# ---------------------------------------------------------------- bake occlusion, write
dg = bpy.context.evaluated_depsgraph_get(); out = {}; allv, allf = [], []
for o in list(bpy.context.collection.objects):
    if o.get('tool'): continue
    e = o.evaluated_get(dg); me = e.to_mesh(); me.transform(o.matrix_world); mat = o['mat']; vn = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, vn): v.co = age(v.co.copy(), n, mat)
    me.calc_loop_triangles(); cosa = math.cos(math.radians(o['smooth'])); own = mat; fn = [p.normal.copy() for p in me.polygons]; ar = [p.area for p in me.polygons]; fv = {}
    for p in me.polygons:
        for vi in p.vertices: fv.setdefault(vi, []).append(p.index)
    base = len(allv); allv += [v.co.copy() for v in me.vertices]; allf += [[base + i for i in t.vertices] for t in me.loop_triangles]; 
    for t in me.loop_triangles:
        if t.area < 1e-9: continue
        n0 = fn[t.polygon_index]; c = sum((me.vertices[i].co for i in t.vertices), Vector()) / 3; mat = own
        if own == 'paint' and o.name[:3] in ('fro', 'bed'):
            if c.z < .90 and n0.z < -.45 and abs(c.y) < .925 and c.x < 4.98: mat = 'rust'
            elif .13 < c.x < .60 and abs(c.y) < .805 and .59 < c.z < .955: mat = 'dark'
        dst = out.setdefault(mat, {'key': {}, 'pos': [], 'nor': [], 'idx': []})
        for vi in t.vertices:
            n = Vector()
            for q in fv[vi]:
                if fn[q].dot(n0) > cosa: n += fn[q] * ar[q]
            n = n.normalized() if n.length > 1e-9 else n0; k = (o.name, vi, round(n.x, 2), round(n.y, 2), round(n.z, 2))
            if k not in dst['key']: dst['key'][k] = len(dst['pos']); dst['pos'].append(me.vertices[vi].co.copy()); dst['nor'].append(n)
            dst['idx'].append(dst['key'][k])
    e.to_mesh_clear()
print('mesh', round(time.time() - T0, 1), {m: len(d['pos']) for m, d in out.items()}, flush=True)
tree = BVHTree.FromPolygons(allv, allf); rays = [Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)) for z, a in [((i + .5) / 28, i * 2.39996) for i in range(28)]]
parts = {}; tri = 0
for m, d in out.items():
    ao = []
    for p, n in zip(d['pos'], d['nor']):
        t = n.orthogonal().normalized(); b = n.cross(t); hit = w = 0
        for r in rays:
            w += r.z
            if tree.ray_cast(p + n * .005, t * r.x + b * r.y + n * r.z, .8)[0] is not None: hit += r.z
        ao.append(int(255 * (1 - .92 * hit / w)))
    P = b''.join(struct.pack('<3h', *(round(v * 5000) for v in (p.x, p.z, -p.y))) for p in d['pos']); Nn = b''.join(struct.pack('<3b', *(round(max(-1, min(1, v)) * 127) for v in (n.x, n.z, -n.y))) for n in d['nor'])
    assert len(d['pos']) < 65536, (m, len(d['pos'])); I = b''.join(struct.pack('<H', i) for i in d['idx']); parts[m] = [base64.b64encode(x).decode() for x in (P, Nn, bytes(ao), I)]; tri += len(d['idx']) // 3
name, var = ('truck.js', 'TRUCK') if PICKUP else ('wagon.js', 'WAGON'); dst = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), name)
open(dst, 'w').write(f'// Generated by blender/cars.py: [positions int16/5000, normals int8/127, occlusion uint8, indices uint16]\nexport const {var}=' + json.dumps(parts, separators=(',', ':')) + '\n')
print(var, tri, 'triangles', os.path.getsize(dst), round(time.time() - T0, 1), 's')
bpy.ops.wm.read_factory_settings(use_empty=True)

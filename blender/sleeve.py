"""The walker's parka sleeve: a canvas tube simulated as cloth over a bending arm, so the folds are the ones a sleeve makes.
POSE=shield|brace blender -b --factory-startup -P blender/sleeve.py  ->  build/film/sleeve-<pose>.npy
Arm metres: +x to the fingertips, wrist at the origin, +y back of the hand, +z thumb side."""
import bpy, bmesh, math, os, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','build','film')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; T0=time.time()
FORE,UP=.272,.50; END=44
RIDE,PRESS,BENDK,TAG=[float(x) for x in os.environ.get('SLV','.17,.6,90').split(',')]+[os.environ.get('TAG','')]
POSE=os.environ.get('POSE','shield')               # upper arm leaves the elbow toward the shoulder; gravity as the raised arm feels it
BEND,GRAV={'shield':(Vector((0,.33,.94)).normalized(),(-3.6,-6.2,6.6)),'brace':(Vector((0,.62,-.30)).normalized(),(-9.3,-1.6,-2.4))}[POSE]
def path(s,deg):
    """Point, tangent at arc length s behind the wrist. The elbow is a short arc."""
    r=.050; th=math.radians(deg); arc=r*th; a=FORE-r*math.tan(th/2) if deg>1 else FORE
    X=Vector((-1,0,0))
    if s<a: return X*s,X
    if s<a+arc: f=(s-a)/r; return X*a+X*r*math.sin(f)+BEND*r*(1-math.cos(f)),X*math.cos(f)+BEND*math.sin(f)
    f=th; q=X*a+X*r*math.sin(f)+BEND*r*(1-math.cos(f)); t=X*math.cos(f)+BEND*math.sin(f); return q+t*(s-a-arc),t
SIDE=Vector((-1,0,0)).cross(BEND).normalized()
def tube(rad,S,A,deg,warp=lambda s:s):
    P=[]
    for i,s in enumerate(S):
        c,t=path(warp(s),deg); n=t.cross(SIDE).normalized() if True else None
        for k in range(A):
            a=2*math.pi*k/A; ry,rz=rad(s,a); P.append(c+n*(ry*math.cos(a))+SIDE*(rz*math.sin(a)))
    return P
def mesh(name,P,n,A,cap=False):
    F=[(i*A+k,i*A+(k+1)%A,(i+1)*A+(k+1)%A,(i+1)*A+k) for i in range(n-1) for k in range(A)]
    if cap: F+= [tuple(range(A))[::-1],tuple((n-1)*A+k for k in range(A))]
    me=bpy.data.meshes.new(name); me.from_pydata(P,[],F); me.validate()
    b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces[:]); b.to_mesh(me); b.free()   # a collider with its skin inside out swallows the cloth
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); return o
def animate(o,poses):
    """Absolute shape keys, one per pose, played evenly over the first 34 frames."""
    o.shape_key_add(name='Basis'); 
    for j,P in enumerate(poses[1:]):
        k=o.shape_key_add(name=f'k{j}'); k.data.foreach_set('co',np.array([tuple(p) for p in P],np.float32).ravel())
    K=o.data.shape_keys; K.use_relative=False; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shape_key_retime()
    fr=[k.frame for k in K.key_blocks]; K.eval_time=fr[0]; K.keyframe_insert('eval_time',frame=1); K.eval_time=fr[-1]; K.keyframe_insert('eval_time',frame=34)
DEG=[18+(94-18)*i/9 for i in range(10)]
# --- the arm underneath, two layers thick
S1=np.linspace(-.02,FORE+UP+.05,70); arm=lambda s,a:(np.interp(s,[-.02,.03,.12,.25,.30,.42,.8],[.037,.039,.044,.047,.048,.053,.058]),)*2
body=mesh('arm',tube(arm,S1,36,DEG[0]),len(S1),36,True); animate(body,[tube(arm,S1,36,d) for d in DEG])
c=body.modifiers.new('c','COLLISION'); body.collision.thickness_outer=.003; body.collision.cloth_friction=6; body.collision.damping=.6
# --- the sleeve. Cut long: the cuff rides up toward the elbow while the arm bends, and the spare cloth has to go somewhere.
A,N=66,158; L0,L1=.050,FORE+UP; S=np.linspace(L0,L1,N); rng=np.random.default_rng(3)
wob=rng.standard_normal((6,2))
def slv(s,a):
    r=np.interp(s,[.05,.075,.13,.26,.34,.78],[.0475,.052,.0615,.0685,.072,.076]); r*=1+.012*sum(wob[k,0]*math.sin((k+1)*a+wob[k,1]*3+s*(20+9*k)) for k in range(5))/2; return r,r
ride=lambda t:lambda s:L0+.3*RIDE*t+(s-L0)*(L1-L0-RIDE*t)/(L1-L0)
P0=tube(slv,S,A,DEG[0]); cloth=mesh('sleeve',P0,N,A); animate(cloth,[tube(slv,S,A,d,ride(i/9)) for i,d in enumerate(DEG)])
g=cloth.vertex_groups.new(name='pin'); g.add(list(range(0,2*A)),1.0,'REPLACE'); g.add(list(range((N-2)*A,N*A)),1.0,'REPLACE')
for i in range(2,5): g.add(list(range(i*A,(i+1)*A)),.3*(1-(i-2)/3),'REPLACE')
m=cloth.modifiers.new('cloth','CLOTH'); s=m.settings; s.quality=6; s.mass=.32; s.air_damping=1.2; s.tension_stiffness=34; s.compression_stiffness=22; s.shear_stiffness=9; s.bending_stiffness=BENDK; s.use_pressure=PRESS>0; s.uniform_pressure_force=PRESS
s.tension_damping=s.compression_damping=8; s.shear_damping=5; s.bending_damping=.6; s.vertex_group_mass='pin'; s.pin_stiffness=1
q=m.collision_settings; q.distance_min=.0025; q.collision_quality=2; q.use_self_collision=True; q.self_distance_min=.0026; q.self_friction=6
sc.gravity=Vector(GRAV); sc.frame_start,sc.frame_end=1,END; m.point_cache.frame_start,m.point_cache.frame_end=1,END
for f in range(1,END+1):
    sc.frame_set(f)
    if f%8==0: print('f',f,round(time.time()-T0,1),flush=True)
print('sim',round(time.time()-T0,1))
dg=bpy.context.evaluated_depsgraph_get(); e=cloth.evaluated_get(dg).to_mesh(); V=np.empty(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',V); V=V.reshape(N,A,3)
np.save(os.path.join(OUT,f'sleeve-{POSE}{TAG}.npy'),V); print('extent',V.reshape(-1,3).min(0),V.reshape(-1,3).max(0),'moved',np.abs(V.reshape(-1,3)-np.array([tuple(p) for p in P0])).max())

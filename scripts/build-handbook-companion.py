"""Rig the approved Tripo mesh and project expression glyphs onto its curved visor.
Run: blender -b --factory-startup -P scripts/build-handbook-companion.py
"""
from pathlib import Path
from math import sin, cos, pi, radians
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

root=Path(__file__).resolve().parents[1]
out=root/'web/public/brand/handbook-e'
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.render.fps=24
bpy.ops.import_scene.gltf(filepath=str(root/'assets/design/handbook/tripo/model.glb'))
body=next(o for o in scene.objects if o.type=='MESH')
body.name='Xiao E · Tripo surface'
# Raw glTF looks along +X; orient it toward the reader (-Y in Blender).
body.data.transform(Matrix.Translation((0,0,1.26)) @ Matrix.Scale(2.18,4) @ Matrix.Rotation(-pi/2,4,'Z') @ body.matrix_world)
body.matrix_world=Matrix.Identity(4)
for p in body.data.polygons:p.use_smooth=True
tree=BVHTree.FromPolygons([v.co.copy() for v in body.data.vertices],[list(p.vertices) for p in body.data.polygons])
def point(x,z,offset):
    hit=tree.ray_cast(Vector((x,-3,z)),Vector((0,1,0)))[0]
    return (x,(hit.y if hit else -.50)-offset,z)
def mesh(name,coords,faces,mat):
    data=bpy.data.meshes.new(name);data.from_pydata(coords,[],faces);data.update()
    ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.data.materials.append(mat)
    for f in data.polygons:f.use_smooth=True
    return ob
def mat(name,rgb,emission=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Roughness'].default_value=.38
    b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=emission
    return m
glass=mat('Visor · animated pixels',(.009,.017,.021));cyan=mat('Display · cyan',(.018,.78,.70),.8)
overlays=[]
# This second curved display is enabled only for animated expressions.
# At rest the original Tripo texture and its eye shapes are visible intact.
coords=[];faces=[];nx=41;nz=17
for j in range(nz):
    v=2*j/(nz-1)-1
    for i in range(nx):
        u=2*i/(nx-1)-1
        x=.405*u*(1-.10*v*v);z=1.58+.176*v*(1-.16*u*u)
        coords.append(point(x,z,.005))
for j in range(nz-1):
    for i in range(nx-1):
        a=j*nx+i;faces.append((a,a+1,a+nx+1,a+nx))
overlays.append(mesh('ExpressionScreen',coords,faces,glass))
def glyph(expr,sgn):
    points=[]
    for i in range(37):
        t=i/36
        if expr in ('Curious','Surprised','Puzzled'):
            a=2*pi*t*(1.65 if expr=='Puzzled' else 1)
            r=(.017+.051*t) if expr=='Puzzled' else .048
            x,z=r*cos(a),r*(1.38 if expr=='Surprised' else .94)*sin(a)
        elif expr=='Happy' or (expr=='Encourage' and sgn==1):x,z=.13*(t-.5),.055*sin(pi*t)
        elif expr=='Focus': x,z=.13*(t-.5),sgn*.054*(t-.5)
        else:x,z=-sgn*(.046-.087*abs(2*t-1)),.071*(1-2*t)
        points.append((sgn*.210+x,1.58+z))
    vertices=[]
    for i,(x,z) in enumerate(points):
        prev=points[max(0,i-1)];nxt=points[min(len(points)-1,i+1)]
        normal=Vector((prev[1]-nxt[1],nxt[0]-prev[0])).normalized()
        for k in range(8):
            ang=2*pi*k/8
            vertices.append(point(x+normal.x*.015*cos(ang),z+normal.y*.015*cos(ang),.013+.009*sin(ang)))
    return vertices
for side in (-1,1):
    faces=[(i*8+k,i*8+(k+1)%8,(i+1)*8+(k+1)%8,(i+1)*8+k) for i in range(36) for k in range(8)]
    ob=mesh('ExpressionGlyph'+('Left' if side<0 else 'Right'),glyph('Idle',side),faces,cyan);overlays.append(ob)
    ob.shape_key_add(name='Basis')
    for expr in ('Happy','Curious','Surprised','Focus','Encourage','Puzzled'):
        key=ob.shape_key_add(name=expr,from_mix=False);key.value=0
        for vertex,co in zip(key.data,glyph(expr,side)):vertex.co=co

arm=bpy.data.armatures.new('Xiao E · field rig');rig=bpy.data.objects.new('Xiao E',arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
origins={'Body':(0,0,.60),'Head':(0,-.05,1.14),'Cape':(0,.14,1.04),'Arm.L':(-.40,-.04,1.04),'Arm.R':(.40,-.04,1.04),'Leg.L':(-.20,0,.48),'Leg.R':(.20,0,.48)}
for name,origin in origins.items():
    b=arm.edit_bones.new(name);b.head=origin;b.tail=Vector(origin)+Vector((0,0,.18))
    if name!='Body':b.parent=arm.edit_bones['Body']
bpy.ops.object.mode_set(mode='OBJECT')
def ramp(a,b,x):
    t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
def weights(v):
    x,y,z=v;head=ramp(1.095,1.24,z);side='.L' if x<0 else '.R'
    arm=ramp(.34,.49,abs(x))*(1-ramp(.05,.23,y))*ramp(.49,.66,z)
    cape=ramp(.12,.27,y)*ramp(.34,.50,z)*(1-ramp(.99,1.18,z))
    leg=(1-ramp(.40,.65,z))*(1-cape)
    free=1-head;w={'Head':head,'Arm'+side:arm*free};free*=1-arm
    w['Cape']=cape*free;free*=1-cape
    w['Leg'+side]=leg*free;w['Body']=free*(1-leg)
    return w
for ob in [body,*overlays]:
    ob.parent=rig;groups={k:ob.vertex_groups.new(name=k) for k in origins}
    for v in ob.data.vertices:
        for k,w in (weights(v.co) if ob==body else {'Head':1}).items():
            if w>.00001:groups[k].add([v.index],w,'REPLACE')
    mod=ob.modifiers.new('Skin','ARMATURE');mod.object=rig
rig.animation_data_create()
actions={'Idle':{'Cape':(3,0,0)},'Listen':{'Head':(4,0,7)},'Point':{'Arm.L':(-12,0,-56),'Head':(0,0,7)},'Think':{'Head':(0,7,-7),'Arm.R':(-24,0,20)},'Encourage':{'Arm.R':(-10,0,73),'Arm.L':(-9,0,-17),'Cape':(-9,0,0)},'Dismiss':{'Head':(9,0,0),'Arm.L':(-9,0,-9)}}
for label,pose in actions.items():
    action=bpy.data.actions.new(label);rig.animation_data.action=action
    for frame,factor in ((1,0),(17,1),(33,0)):
        for name,angles in pose.items():
            pb=rig.pose.bones[name];pb.rotation_mode='XYZ';pb.rotation_euler=[radians(v*factor) for v in angles];pb.keyframe_insert('rotation_euler',frame=frame,group=name)
    rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name=label;track.strips.new(label,1,action)
scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(out/'xiao-e.glb'),export_format='GLB',export_animation_mode='NLA_TRACKS',export_yup=True)
for ob in overlays:ob.hide_render=True
def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.42,-5,1.78));cam=bpy.context.object;aim(cam,(0,0,1.27));cam.data.type='ORTHO';cam.data.ortho_scale=2.52;scene.camera=cam
for pos,power,size in [((-3,-4,5),285,4),((3,-2,3),190,3),((0,3,4),255,3)]:
    bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.data.energy=power;l.data.size=size;aim(l,(0,0,1))
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.render.film_transparent=True;scene.render.resolution_x=360;scene.render.resolution_y=400;scene.render.resolution_percentage=100
scene.render.filepath=str(out/'portrait.png');scene.render.image_settings.color_mode='RGBA'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/design/handbook/xiao-e.blend'),compress=True)
bpy.ops.render.render(write_still=True)

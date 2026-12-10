import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(name, rgb, metal=0, glow=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*rgb,1); p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=.32
    p.inputs['Emission Color'].default_value=(*rgb,1); p.inputs['Emission Strength'].default_value=glow
    return m
dark=mat('Graphite',(.035,.05,.08),.5); green=mat('Lime',(.48,1,.08),.2,1.2); blue=mat('Blue',(.05,.37,.9),.3,.6); pink=mat('Coral',(.95,.12,.3),.2); floor=mat('Floor',(.025,.035,.055),.3)
def box(name, pos, scale, material, bevel=.08):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos); o=bpy.context.object; o.name=name; o.dimensions=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material); b=o.modifiers.new('Rounded edges','BEVEL'); b.width=bevel; b.segments=3; o.modifiers.new('Normals','WEIGHTED_NORMAL'); return o
box('Cabinet',(2,0,1.55),(2,1.1,3.1),dark); box('Marquee',(2,-.61,2.85),(1.84,.14,.34),green); box('Screen',(2,-.59,2.08),(1.6,.12,1.1),blue); box('Controls',(2,-.82,1.28),(1.95,.65,.22),dark); box('Lower panel',(2,-.58,.65),(1.7,.08,.75),blue)
for x in [1.75,2.08,2.41]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.10,depth=.09,location=(x,-.9,1.43)); bpy.context.object.data.materials.append(pink)
box('Joystick',(1.35,-.87,1.53),(.08,.08,.28),green)
for x in [1.1,2.9]: box('Neon edge',(x,-.63,1.7),(.045,.045,1.65),green,.015)
box('Floor',(0,0,-.12),(200,200,.2),floor)
def aim(o, target): o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,color,power,size in [((1,-4,6),(.5,.7,1),900,5),((5,2,4),(.5,1,.2),1100,4),((-3,-1,3),(.3,.45,1),500,4)]:
    bpy.ops.object.light_add(type='AREA',location=pos); o=bpy.context.object; o.data.energy=power; o.data.color=color; o.data.shape='DISK'; o.data.size=size; aim(o,(2,0,1.5))
bpy.ops.object.camera_add(location=(6,-9,5)); cam=bpy.context.object; aim(cam,(.2,0,1.5)); cam.data.type='ORTHO'; cam.data.ortho_scale=8.8; bpy.context.scene.camera=cam
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=16; s.render.resolution_x=1200; s.render.resolution_y=500; s.render.resolution_percentage=100; s.render.image_settings.file_format='WEBP'; s.render.filepath=os.path.abspath('public/arcade-machine.webp'); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('tools/arcade-machine.blend')); bpy.ops.render.render(write_still=True)

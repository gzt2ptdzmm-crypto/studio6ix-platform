import bpy as b,math,os
from mathutils import Vector
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(Path('art/source.glb').resolve()))
scene=b.context.scene
out=Path(os.environ.get('STUDIO_PREVIEW_DIR','/tmp/studio6ix-previews'));out.mkdir(parents=True,exist_ok=True)
scene.render.engine='CYCLES'
scene.cycles.samples=128
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.world=b.data.worlds.new('Studio ambient')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.27,.25,.22,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def lamp(name,pos,aim,power,size,shape='DISK',size_y=None,color=(1,.94,.83)):
 d=b.data.lights.new(name,'AREA');d.energy=power;d.shape=shape;d.size=size;d.color=color
 if size_y is not None:d.size_y=size_y
 o=b.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler();return o
cam_data=b.data.cameras.new('Product camera');cam=b.data.objects.new('Product camera',cam_data);scene.collection.objects.link(cam);scene.camera=cam;cam_data.sensor_fit='VERTICAL';cam_data.sensor_height=24;cam_data.lens=24/(2*math.tan(math.radians(31/2)))
roots=[o for o in scene.objects if o.type=='EMPTY' and o.parent is None]
def select_root(name):
 for root in roots:
  hidden=root.name!=name
  root.hide_render=hidden
  for child in root.children_recursive:child.hide_render=hidden
def camera(pos,aim,shift_x=0,shift_y=0,rx=1280,ry=800):
 cam.location=pos;cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler();cam_data.shift_x=shift_x;cam_data.shift_y=shift_y
 scene.render.resolution_x=rx;scene.render.resolution_y=ry
def shot(name):
 scene.render.filepath=str(out/(name+'.png'))
 b.ops.render.render(write_still=True)
 print('RENDERED',name,flush=True)
select_root('Chair')
b.data.objects['Swivel'].rotation_mode='XYZ';b.data.objects['Swivel'].rotation_euler.z=-.59
lights=[
lamp('Key softbox',(-2,-3,3.2),(0,0,.7),420,3,'RECTANGLE',1.2),
lamp('Rim strip',(2,1.2,2.7),(0,0,.8),450,2.5,'RECTANGLE',.4),
lamp('White fill',(2.4,-2,1.7),(0,0,.7),250,2.4,'RECTANGLE',1.6,(.98,.97,1)),
lamp('Top box',(0,.0,4),(0,0,.6),240,2.2,'RECTANGLE',2)]
camera((.60,-3.5,1.43),(0,0,.66),-.35,0,1280,800)
shot('desktop-blender')
camera((.97,-5.65,1.43),(0,0,.66),-.025,-.18,390,844)
shot('mobile-blender')
for l in lights:l.hide_render=True
# close-up renders check real modeled silhouettes and materials, not UI.
for name in ['Clipper','Razor','Scissors']:
 select_root(name)
 if name=='Razor':b.data.objects['Blade'].rotation_mode='XYZ';b.data.objects['Blade'].rotation_euler.z=-.20
 if name=='Scissors':
  b.data.objects['ShearA'].rotation_mode='XYZ';b.data.objects['ShearA'].rotation_euler.z=.22
  b.data.objects['ShearB'].rotation_mode='XYZ';b.data.objects['ShearB'].rotation_euler.z=-.22
 lights2=[
 lamp('detail key',(-.24,-.20,.39),(0,0,0),12,.30,'RECTANGLE',.16),
 lamp('detail fill',(.27,.15,.28),(0,0,0),10,.28,'RECTANGLE',.08,(.96,.97,1)),
 lamp('detail rim',(.1,-.3,.08),(0,0,0),5,.25,'RECTANGLE',.04)]
 camera((0,-.1,.59),(0,0,0),0,0,512,512)
 shot(name.lower()+'-blender')
 for l in lights2:l.hide_render=True

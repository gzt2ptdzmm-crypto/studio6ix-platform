import bpy as b, math
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
def mat(name,color,metal=0,rough=.4):
 m=b.data.materials.new(name);m.diffuse_color=(*color,1);m.metallic=metal;m.roughness=rough
 return m
black=mat('Onyx',(.011,.009,.008),.62,.2)
hide=mat('Leather',(.007,.007,.007),0,.355)
gold=mat('Champagne',(.82,.476,.165),.95,.217)
chrome=mat('Steel',(.64,.63,.6),1,.18)
dark=mat('Gunmetal',(.075,.071,.065),.9,.26)
rubber=mat('Rubber',(.004,.004,.004),0,.68)
thread=mat('Stitch',(.27,.173,.084),0,.5)
grip=mat('Grip',(.02,.019,.018),.19,.54)
def root(name,pos=(0,0,0),rot=(0,0,0),parent=None):
 o=b.data.objects.new(name,None);b.context.collection.objects.link(o);o.location=pos;o.rotation_euler=rot;o.parent=parent;return o
chair=root('Chair')
group=root('Swivel',parent=chair)
def finish(o,m,r=0):
 o.data.materials.append(m);o.parent=group
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
  if r:
   f=o.modifiers.new('Fillet','BEVEL');f.width=r;f.segments=5;f.harden_normals=True
   o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def box(p,d,m,r=.01,rot=(0,0,0)):
 b.ops.mesh.primitive_cube_add(size=1,location=p);o=b.context.object
 for v in o.data.vertices:v.co=Vector([x*y for x,y in zip(v.co,d)])
 o.rotation_euler=rot;return finish(o,m,r)
def cyl(p,r,h,m,rot=(0,0,0),n=40,bevel=.003):
 b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=p,rotation=rot)
 return finish(b.context.object,m,min(bevel,r*.5,h*.33))
def tube(points,r,m,closed=False):
 c=b.data.curves.new('Piping','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2
 spl=c.splines.new('POLY');spl.points.add(len(points)-1)
 for a,p in zip(spl.points,points):a.co=(*p,1)
 spl.use_cyclic_u=closed
 o=b.data.objects.new('Trim',c);b.context.collection.objects.link(o);return finish(o,m)
def border(w,h,z,r,m,d=.003):
 pts=[]
 for i,(x,y) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
  for j in range(10):
   a=(i+j/9)*pi/2;pts.append((x*(w/2-r)+r*cos(a),y*(h/2-r)+r*sin(a),z))
 return tube(pts,d,m,True)
def logo(pos,size,body='6IX',m=gold):
 b.ops.object.text_add(location=pos);o=b.context.object;o.data.body=body;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=size;o.data.extrude=.0009;o.data.bevel_depth=.00035;o.data.bevel_resolution=1;o.data.space_character=1.12;return finish(o,m)
X=(pi/2,0,0);Y=(0,pi/2,0)
def cushion(w,h,t,r,ribs):
 box((0,0,0),(w,h,t),hide,r)
 border(w-.008,h-.008,t*.25,r,black,.004)
 border(w-.014,h-.014,t*.31,r,thread,.0016)
 # sculpted rolled channels
 width=(w-r*1.3)/ribs
 for k in range(ribs):
  x=width*(k-(ribs-1)/2)
  box((x,0,t*.31),(width*1.016,h-r*.97,t*.6),hide,min(width*.43,t*.295))
  if k:
   tube([(x-width*.5+.004,-h*.5+r,t*.532),(x-width*.5+.004,h*.5-r,t*.532)],.0009,thread)
 for s in [-1,1]:
  box((s*(w*.5-r*.46),0,t*.16),(r*1.12,h-.014,t*.79),hide,r*.545)
# base, telescoping column and pump
swivel=group;group=chair
for z,r,h,m in [(.014,.383,.024,rubber),(.031,.38,.025,chrome),(.048,.373,.021,gold),(.061,.365,.014,black),(.071,.315,.009,black),(.084,.165,.036,black),(.104,.13,.014,gold),(.18,.107,.15,black),(.246,.112,.024,gold),(.29,.081,.083,chrome),(.33,.103,.022,dark),(.362,.142,.048,black),(.38,.145,.015,gold)]:
 cyl((0,0,z),r,h,m,n=80,bevel=.007)
for i in range(10):cyl((0,0,.118+i*.012),.11,.006,dark,n=56)
tube([(-.106,0,.186),(-.114,.36,.13),(-.09,.405,.13),(.09,.405,.13),(.114,.36,.13),(.106,0,.186)],.013,chrome)
cyl((0,.407,.13),.019,.17,rubber,Y)
group=swivel
for z,w,h,t,m in [(.406,.628,.57,.069,black),(.437,.654,.601,.022,gold),(.453,.658,.609,.024,black),(.467,.65,.602,.008,chrome)]:box((0,0,z),(w,h,t),m,.011)
group=root("Seat",(0,-.018,.525),parent=swivel);cushion(.61,.585,.13,.055,9)
group=root('Back',(0,.244,.838),(1.385,0,0),swivel)
box((0,0,-.069),(.598,.58,.107),black,.05);border(.593,.573,-.065,.054,gold,.009)
cushion(.59,.574,.139,.056,9)
box((0,.173,.052),(.56,.202,.084),hide,.041)
tube([(-.244,.083,.083),(.244,.083,.083)],.0016,thread)
def insignia(pos,scale):
 old=set(b.context.scene.objects)
 b.ops.import_curve.svg(filepath=__import__('os').path.abspath('public/mark.svg'))
 for o in set(b.context.scene.objects)-old:
  o.data.materials.clear()
  o.data.resolution_u=5
  o.data.extrude=.0007
  o.data.bevel_depth=.00011
  o.data.bevel_resolution=1
  o.scale=(scale,scale,scale)
  o.location=(pos[0]-.088*scale,pos[1]-.0425*scale,pos[2])
  finish(o,gold)
insignia((0,.174,.095),.86)
for s in [-1,1]:
 box((s*.09,.33,-.026),(.026,.168,.029),chrome,.006)
 box((s*.09,.285,-.026),(.045,.035,.046),gold)
group=root('Head',(0,.398,0),parent=group)
box((0,0,0),(.36,.146,.138),hide,.05);border(.36,.146,.007,.048,thread,.002)
group=swivel
for s in [-1,1]:
 x=s*.344
 box((x,.002,.579),(.065,.53,.253),black,.031)
 box((s*.38,.002,.585),(.018,.455,.193),gold,.008)
 box((s*.391,.002,.585),(.018,.431,.17),black,.008)
 for j in range(18):box((s*.401,-.19+j*.022,.585),(.007,.008,.134),dark,.003)
 for y in [-.226,.224]:
  box((x,y,.6),(.092,.069,.263),gold,.026)
  box((x,y,.61),(.098,.078,.175),black,.024)
  for z in [.498,.707]:cyl((x,y,z),.053,.014,chrome)
 for z,t,m in [(.737,.033,gold),(.755,.014,black),(.762,.008,chrome),(.799,.075,hide)]:
  box((x,-.016,z),(.135,.63,t),m,min(.035,t*.46))
 tube([(x+s*.067,-.281,.79),(x+s*.067,.247,.79)],.0014,thread)
 tube([(s*.413,.208,.48),(s*.413,.246,.55),(s*.378,.322,.797),(s*.287,.334,.85)],.024,chrome)
 for y,z,r in [(.208,.492,.072),(-.199,.503,.047)]:
  for offset,ratio,m in [(0,1,black),(.009,.89,gold),(.017,.71,dark),(.024,.46,chrome),(.031,.31,gold)]:
   cyl((s*(.412+offset),y,z),r*ratio,.015,m,Y,n=32)
 # curved leg support
 tube([(s*.267,-.2,.444),(s*.267,-.327,.431),(s*.267,-.364,.409),(s*.267,-.507,.144),(s*.267,-.533,.128),(s*.267,-.721,.128)],.022,chrome)
 tube([(s*.267,-.3,.457),(s*.267,-.387,.432),(s*.267,-.543,.166)],.009,gold)
 cyl((s*.268,-.334,.433),.039,.066,gold,Y)
 cyl((s*.302,-.334,.433),.02,.006,black,Y)
group=root('Legrest',(0,-.407,.309),(1.07,0,0),swivel);cushion(.488,.244,.082,.037,8)
group=swivel
box((0,-.634,.131),(.61,.262,.033),gold,.016)
box((0,-.634,.148),(.583,.247,.024),black,.011)
for j in range(12):box((0,-.74+j*.019,.164),(.553,.012,.009),grip,.004)
box((0,-.755,.156),(.624,.03,.052),chrome,.013)
for x in [-.235,.235]:cyl((x,-.771,.156),.011,.008,gold,X)
# workstation tools, local XY faces camera after export (+Z in Blender)
group=root('Clipper');clip=group
for y,w,h,t,z,m in [(0,.079,.194,.059,0,black),(.009,.08,.165,.026,.021,gold),(.007,.075,.155,.025,.025,dark),(.032,.068,.103,.021,.032,black),(-.068,.08,.045,.024,.018,gold)]:
 box((0,y,z),(w,h,t),m,min(.018,t*.48))
for i in range(10):box((0,-.054+i*.004,.039),(.061,.002,.003),gold,.001)
insignia((0,.042,.0432),.22)
box((0,.1,0),(.082,.037,.028),dark,.005)
box((0,.117,.014),(.09,.028,.009),chrome,.002)
for i in range(25):box((-.043+i*.0036,.135,.014),(.0021,.019,.006),chrome,.0007)
cyl((-.042,.072,.009),.012,.018,gold,Y)
box((-.05,.045,.009),(.009,.06,.009),gold,.004,(.13,0,0))
for x in [-.027,.027]:cyl((x,.113,.021),.004,.005,black)
group=root('Cutter',parent=clip)
for i in range(22):box((-.041+i*.0039,.129,.019),(.0026,.02,.005),gold,.0008)
group=root('Razor');razor=group
for z in [-.007,.007]:
 box((-.062,0,z),(.153,.031,.009),black,.004)
 box((-.067,.009,z),(.133,.002,.01),gold,.0008)
for x in [-.126,0]:cyl((x,0,0),.006,.028,gold)
logo((-.067,-.002,.012),.013)
group=root('Blade',parent=razor)
box((.065,0,0),(.154,.014,.006),chrome,.002)
box((.089,-.009,0),(.108,.03,.004),chrome,.002)
box((.089,-.023,.002),(.107,.003,.001),gold,.0003)
for i in range(12):box((.006+i*.002,0,.003),(.001,.012,.001),dark,.0004)
sc=root('Scissors')
for s in [-1,1]:
 group=root('ShearA' if s==1 else 'ShearB',rot=(0,0,s*.18),parent=sc)
 tube([(-.082+.018*cos(i*pi/24),.013*sin(i*pi/24),s*.002) for i in range(48)],.0035,gold,True)
 tube([(-.066,0,s*.002),(-.047,-s*.004,s*.002),(0,0,s*.002)],.004,chrome)
 box((.049,0,s*.002),(.109,.009,.003),chrome,.001)
 box((.05,s*.004,s*.003),(.105,.002,.001),dark,.0003)
 if s>0:tube([(-.095,.009,0),(-.114,.014,0),(-.12,.021,0)],.0027,gold)
cyl((0,0,0),.007,.014,gold)
group=root('Comb')
box((0,0,0),(.22,.014,.006),black,.003)
for i in range(48):box((-.105+i*.00442,-.019,0),(.0025,.037,.004),dark,.001)
group=root('Station')
box((0,0,.6),(3.6,.63,1.2),black,.016)
box((0,0,1.22),(3.67,.69,.054),dark,.014)
for i in range(3):
 x=(i-1)*1.18
 box((x,.25,2.1),(.98,.06,1.53),gold,.026)
 box((x,.21,2.1),(.947,.032,1.499),chrome,.014)
 for j in range(4):
  box((x,-.331,.18+j*.288),(1.157,.034,.274),black,.015)
  box((x,-.36,.24+j*.288),(.35,.035,.018),gold,.007)
  a=x+.21+j*.083
  cyl((a,0,1.329),.037,.164,black);cyl((a,0,1.415),.022,.025,gold);cyl((a,0,1.441),.019,.038,dark);cyl((a,0,1.326),.038,.039,grip)
# bake local transforms and batch meshes per material and pivot
b.ops.object.select_all(action='DESELECT')
for o in list(b.context.scene.objects):
 if o.type=='EMPTY':continue
 o.select_set(True);b.context.view_layer.objects.active=o
b.ops.object.convert(target='MESH')
for g in [i for i in b.context.scene.objects if i.type=='EMPTY']:
 if g.type!='EMPTY':continue
 items=[o for o in g.children if o.type=='MESH']
 if not items:continue
 b.ops.object.select_all(action='DESELECT')
 for o in items:o.select_set(True)
 b.context.view_layer.objects.active=items[0]
 b.ops.object.join()
b.ops.export_scene.gltf(filepath=__import__('os').path.abspath('art/source.glb'),export_format='GLB',export_yup=True,export_texcoords=False)

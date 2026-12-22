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
# Physically differentiated grooming-tool finishes.
polished=mat('Polished stainless',(.79,.78,.75),1,.115)
satin=mat('Brushed stainless',(.55,.56,.58),.92,.29)
edge=mat('Reflective edge',(.92,.92,.90),1,.075)
toolBlack=mat('Textured polymer',(.018,.017,.016),.08,.37)
softGrip=mat('Soft-touch grip',(.011,.011,.012),.03,.72)
shell=mat('Satin dark alloy',(.045,.049,.054),.78,.255)
screw=mat('Fastener',(.34,.35,.36),.94,.23)
indicator=mat('Status indicator',(.13,.44,.24),.15,.2)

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
  o.data.resolution_u=8
  o.data.extrude=.0007
  o.data.bevel_depth=.00011
  o.data.bevel_resolution=1
  o.scale=(scale,scale,scale)
  o.location=(pos[0]-.09525*scale,pos[1]-.02343*scale,pos[2])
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
# Workstation tools: rounded contoured metal stock, layered materials and
# appropriate small visual details. Existing articulation names/pivots retained.
def profile(points,z,t,m,r=.001):
 n=len(points)
 verts=[(x,y,z-t*.5) for x,y in points]+[(x,y,z+t*.5) for x,y in points]
 faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
 mesh=b.data.meshes.new('Contour');mesh.from_pydata(verts,[],faces);mesh.update()
 o=b.data.objects.new('Machined contour',mesh);b.context.collection.objects.link(o)
 return finish(o,m,min(r,t*.45))
def screwhead(pos,r=.003,m=screw):
 x,y,z=pos
 cyl(pos,r,.0026,m,n=32,bevel=.0005)
 box((x,y,z+.0014),(r*1.48,.00065,.0004),dark,.00015)
def ellipse_points(cx,cy,rx,ry,z,n=64):
 return [(cx+rx*cos(i*2*pi/n),cy+ry*sin(i*2*pi/n),z) for i in range(n)]
# Cordless professional trimmer, broad steel T-head with recessed fasteners,
# contoured matte body, inset metal face, thumb control, lever and charge port.
group=root('Clipper');clip=group
outline=[(-.027,-.098),(.027,-.098),(.036,-.081),(.041,-.044),(.04,.035),(.033,.071),(.028,.092),(-.028,.092),(-.033,.071),(-.04,.035),(-.041,-.044),(-.036,-.081)]
profile(outline,0,.059,toolBlack,.012)
panel=[(-.026,-.079),(.026,-.079),(.033,-.049),(.032,.034),(.026,.071),(-.026,.071),(-.032,.034),(-.033,-.049)]
profile(panel,.026,.014,shell,.006)
profile([(-.024,-.066),(.024,-.066),(.03,-.04),(.027,.027),(.02,.05),(-.02,.05),(-.027,.027),(-.03,-.04)],.034,.006,satin,.0025)
for side in [-1,1]:
 x=side*.034
 box((x,-.021,.027),(.014,.093,.014),softGrip,.006)
 for j in range(13):
  box((side*.041,-.061+j*.007,.012),(.002,.004,.025),grip,.0007)
 # subtle casing separation line
 tube([(side*.028,-.085,.025),(side*.038,-.044,.025),(side*.037,.036,.025),(side*.027,.081,.025)],.0006,satin)
# Control slider, indicator window and bottom charging contact.
box((0,-.023,.039),(.024,.035,.004),toolBlack,.002)
box((0,-.017,.043),(.017,.017,.005),rubber,.002)
for j in range(3):box((0,-.022+j*.004,.046),(.013,.001,.001),satin,.0003)
box((0,-.053,.041),(.018,.006,.002),dark,.0009)
for j in range(3):box((-.005+j*.005,-.053,.0427),(.003,.002,.001),indicator,.0003)
box((0,-.096,.001),(.027,.005,.011),dark,.002)
for x in [-.006,.006]:box((x,-.099,.001),(.004,.002,.006),gold,.0007)
insignia((0,.037,.039),.25)
# Machined head assembly, broad fixed teeth and animated inner cutter.
profile([(-.028,.077),(.028,.077),(.039,.101),(.041,.12),(-.041,.12),(-.039,.101)],.004,.024,shell,.004)
box((0,.105,.016),(.086,.031,.013),satin,.0024)
box((0,.12,.023),(.09,.014,.005),polished,.0015)
for i in range(29):
 x=-.0434+i*.0031
 profile([(x-.00115,.12),(x+.00115,.12),(x+.00095,.137),(x-.00095,.137)],.0205,.004,polished,.0005)
for x in [-.026,.026]:screwhead((x,.101,.024),.004)
cyl((-.041,.068,.003),.009,.014,satin,Y,n=40)
box((-.046,.044,.008),(.011,.056,.009),satin,.004,(.10,0,0))
group=root('Cutter',parent=clip)
for i in range(26):
 x=-.039+i*.00312
 profile([(x-.00115,.119),(x+.00115,.119),(x+.00105,.132),(x-.00105,.132)],.024,.0025,edge,.0004)
# Traditional barber straight razor / shavette. Curved black scales, metal
# spacers, a rounded heel, polished face and small pivot cap.
group=root('Razor');razor=group
scale_outline=[(-.145,-.006),(-.142,-.013),(-.128,-.018),(-.082,-.020),(-.037,-.014),(.003,-.009),(.008,-.004),(.006,.007),(-.006,.013),(-.045,.017),(-.092,.018),(-.129,.013),(-.142,.006)]
for z in [-.008,.008]:
 profile(scale_outline,z,.009,toolBlack,.0036)
 inset=[(-.135,-.005),(-.123,-.012),(-.081,-.014),(-.039,-.009),(-.009,-.005),(-.004,.006),(-.042,.011),(-.088,.012),(-.125,.009)]
 profile(inset,z+(0.004 if z>0 else -.004),.002,shell,.0008)
 tube([(-.135,-.006,z),(-.12,-.015,z),(-.082,-.017,z),(-.036,-.011,z),(-.006,-.006,z)],.00065,satin)
for x in [-.129,0]:
 cyl((x,0,0),.0056,.026,satin,n=48,bevel=.0012)
 screwhead((x,0,.0145),.0038,polished)
insignia((-.068,0,.014),.47)
group=root('Blade',parent=razor)
blade_outline=[(-.013,.006),(.023,.009),(.036,.014),(.121,.014),(.135,.011),(.139,.004),(.136,-.019),(.124,-.026),(.036,-.027),(.019,-.021),(.004,-.008),(-.013,-.006)]
profile(blade_outline,0,.0055,satin,.0016)
profile([(.035,.010),(.122,.010),(.132,.007),(.133,-.016),(.122,-.023),(.037,-.024)],.003,.0018,polished,.0005)
profile([(.036,-.023),(.123,-.023),(.133,-.018),(.132,-.022),(.126,-.027),(.035,-.029)],.0006,.0011,edge,.00025)
for i in range(7):box((.009+i*.003,-.0005,.004),(.0009,.012,.0007),dark,.00025)
cyl((0,0,.004),.0045,.0025,satin,n=32,bevel=.0005)
# Offset professional hair shears. Sculpted stainless rings, elongated
# tapered visible blade faces and bevel highlights, pivot screw, finger rest.
sc=root('Scissors')
for side in [-1,1]:
 group=root('ShearA' if side==1 else 'ShearB',rot=(0,0,side*.18),parent=sc)
 z=side*.0027
 ring_x=-.089 if side==1 else -.077
 ring_y=-side*.020
 rx=.0205 if side==1 else .018
 ry=.0155 if side==1 else .0135
 tube(ellipse_points(ring_x,ring_y,rx,ry,z),.0039,polished,True)
 tube(ellipse_points(ring_x,ring_y,rx-.0041,ry-.0039,z),.0013,rubber,True)
 # Rounded handle tang merges into the pivot with slightly offset geometry.
 profile([(ring_x+rx-.003,ring_y-.003),(-.047,-side*.012),(-.022,-side*.007),(-.006,-side*.005),(.009,-side*.004),(.009,side*.007),(-.014,side*.005),(-.04,-side*.004),(ring_x+rx-.001,ring_y+.004)],z,.0075,polished,.0017)
 profile([(-.008,-side*.005),(0,-side*.007),(.026,-side*.0063),(.066,-side*.0032),(.111,0),(.107,side*.0035),(.068,side*.009),(.024,side*.012),(.007,side*.010),(-.008,side*.006)],z,.0055,satin,.00115)
 profile([(.009,-side*.0052),(.026,-side*.0057),(.066,-side*.0031),(.111,0),(.082,side*.0013),(.042,side*.0018),(.012,side*.0012)],z+side*.003,.001,edge,.0003)
 if side>0:
  tube([(-.105,-.029,z),(-.118,-.036,z),(-.126,-.044,z),(-.123,-.050,z)],.0031,polished)
  cyl((-.044,-.009,z-.005),.0035,.004,rubber,n=28)
 cyl((0,0,z+side*.004),.008,.0025,satin,n=44,bevel=.0005)
 if side>0:screwhead((0,0,z+.007),.0056,polished)
group=sc
cyl((0,0,0),.006,.014,screw,n=44,bevel=.0007)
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

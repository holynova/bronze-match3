"""Bronze Match 3 foundry. Blender 5, no add-ons or external textures.
blender -b -t 6 -P tools/foundry.py -- [--finish bronze|gold|props] [--only pan,ding] [--spin] [--out DIR]
"""
import argparse, math, pathlib, sys
from math import cos, sin, tau, pi, radians
import bpy
from mathutils import Vector, Matrix

parser = argparse.ArgumentParser()
parser.add_argument('--out', default='../atelier/exhibition')
parser.add_argument('--finish', choices=['bronze','gold','props'], default='bronze')
parser.add_argument('--only')
parser.add_argument('--spin', action='store_true')
parser.add_argument('--metal', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out = pathlib.Path(args.out).resolve() / args.finish
is_prop = args.finish == 'props'
if is_prop and args.spin:
    parser.error('Only collection objects have a turntable')
(out / 'render').mkdir(exist_ok=True, parents=True)
(out / 'spin').mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 14
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.transparent_max_bounces = 4
scene.render.film_transparent = True
scene.render.use_persistent_data = args.spin
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.compression = 15
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Very High Contrast'
scene.view_settings.exposure = {'props':.25, 'bronze':.09, 'gold':-.34}[args.finish]
if not is_prop:
    scene.view_settings.look = 'AgX - High Contrast'
scene.world = bpy.data.worlds.new('Softbox')
scene.world.color = (.39,.45,.55)
if args.metal:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type=='METAL'
    scene.cycles.device = 'GPU'
def aim(obj, at):
    obj.rotation_euler = (Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name, loc, size, power, tint):
    data = bpy.data.lights.new(name, 'AREA')
    if not is_prop:
        tint = tuple(.28+.72*x for x in tint)
        power *= .84 if name in ('Silk','Pearl') else 1.06
    if args.finish=='gold':
        if name=='Pearl':
            power *= .56
        if name=='Amber rim':
            power *= .71
    data.energy, data.color, data.size = power, tint, size
    o = bpy.data.objects.new(name,data)
    scene.collection.objects.link(o)
    o.location = loc
    aim(o,(0,0,0))
light('Silk',(-3,-4,5),3.6,540,(1,.88,.68))
light('Cool window',(4,-1,2),2.2,420,(.59,.8,1))
light('Amber rim',(1,3,3),2.1,790,(1,.65,.31))
light('Pearl',(-1,-4,-.8),1.2,105,(1,.84,.68))
light('Blue rim',(-4,2,0),1.7,360,(.34,.75,1))
cam = bpy.data.objects.new('Portrait',bpy.data.cameras.new('Ortho'))
scene.collection.objects.link(cam)
cam.data.type = 'ORTHO'
scene.camera = cam

def alloy(name,color,metal=.68,rough=.28):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*color,1)
    nodes = m.node_tree.nodes
    link = m.node_tree.links.new
    p = nodes.get('Principled BSDF')
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = .26
    grain = nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 8
    grain.inputs['Detail'].default_value = 6
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .21
    ramp.color_ramp.elements[0].color = (*(v*.25 for v in color),1)
    ramp.color_ramp.elements[1].position = .72
    ramp.color_ramp.elements[1].color = (*color,1)
    link(grain.outputs['Fac'],ramp.inputs[0])
    link(ramp.outputs[0],p.inputs['Base Color'])
    pit = nodes.new('ShaderNodeBump')
    pit.inputs['Strength'].default_value = .17
    pit.inputs['Distance'].default_value = .024
    link(grain.outputs['Fac'],pit.inputs['Height'])
    link(pit.outputs[0],p.inputs['Normal'])
    return m

def cast(name,stops,metal,rough):
    # Coordinates stay attached to the casting as the camera turns. Broad
    # corrosion mottles the alloy. Fine pits also interrupt specular reflections.
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=(*stops[1],1)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    surface=nodes.get('Principled BSDF')
    surface.inputs['Metallic'].default_value=metal
    position=nodes.new('ShaderNodeTexCoord')
    position.location=(-1090,30)
    def noise(scale,detail,y):
        node=nodes.new('ShaderNodeTexNoise')
        node.location=(-850,y)
        node.inputs['Scale'].default_value=scale
        node.inputs['Detail'].default_value=detail
        node.inputs['Roughness'].default_value=.68
        link(position.outputs['Object'],node.inputs['Vector'])
        return node.outputs['Fac']
    bloom=noise(4.5,7,330)
    grit=noise(61,3,-130)
    mix=nodes.new('ShaderNodeMixRGB')
    mix.location=(-590,260)
    mix.inputs[0].default_value=.28
    link(bloom,mix.inputs[1])
    link(grit,mix.inputs[2])
    ramp=nodes.new('ShaderNodeValToRGB')
    ramp.location=(-370,300)
    palette=ramp.color_ramp
    palette.elements.remove(palette.elements[1])
    for i,(x,rgb) in enumerate(zip((.345,.443,.547,.66),stops)):
        item=palette.elements.new(x) if i else palette.elements[0]
        item.position=x
        item.color=(*rgb,1)
    link(mix.outputs[0],ramp.inputs[0])
    link(ramp.outputs[0],surface.inputs['Base Color'])
    variation=nodes.new('ShaderNodeMapRange')
    variation.location=(-360,-30)
    variation.inputs['From Min'].default_value=.285
    variation.inputs['From Max'].default_value=.695
    variation.inputs['To Min'].default_value=rough-.09
    variation.inputs['To Max'].default_value=rough+.115
    link(mix.outputs[0],variation.inputs[0])
    link(variation.outputs[0],surface.inputs['Roughness'])
    pit=nodes.new('ShaderNodeBump')
    pit.location=(-350,-320)
    pit.inputs['Strength'].default_value=.28 if metal<.75 else .17
    pit.inputs['Distance'].default_value=.005
    link(grit,pit.inputs['Height'])
    link(pit.outputs[0],surface.inputs['Normal'])
    return mat

if is_prop:
    gold = alloy('Fire gilding',(.97,.50,.095),.84,.22)
    edge = alloy('Light gold',(1,.76,.33),.86,.19)
    bronze = alloy('Patinated alloy',(.33,.125,.036),.77,.33)
    dark = alloy('Verdigris',(.012,.095,.10),.66,.39)
    jade = alloy('Kingfisher',(.002,.69,.23),.42)
    ruby = alloy('Vermilion',(.94,.042,.009),.47)
    flame = alloy('Carnelian',(1,.17,.009),.38)
    silk = alloy('Red cord',(.76,.011,.005),.13,.44)
    ivory = alloy('Ivory',(.85,.58,.22),.19)
else:
    if args.finish=='bronze':
        body=cast('Malachite bloom',[(.018,.054,.039),(.022,.146,.108),(.096,.356,.236),(.37,.55,.325)],.49,.46)
        bright=cast('Pale carbonate',[(.034,.098,.067),(.068,.229,.146),(.206,.458,.31),(.54,.63,.388)],.53,.395)
        dark=cast('Oxide in relief',[(.022,.029,.019),(.014,.072,.052),(.035,.16,.119),(.18,.29,.151)],.62,.49)
        gold=cast('Rubbed moulding',[(.079,.056,.019),(.126,.21,.115),(.345,.408,.197),(.678,.489,.17)],.77,.336)
        edge=cast('Exposed alloy',[(.104,.132,.069),(.245,.309,.135),(.545,.49,.228),(.8,.65,.31)],.84,.29)
    else:
        body=cast('Polished ritual bronze',[(.191,.072,.009),(.477,.208,.022),(.782,.455,.086),(.91,.675,.24)],.86,.355)
        bright=cast('Burnished field',[(.307,.141,.013),(.606,.347,.057),(.859,.562,.14),(.989,.742,.31)],.9,.36)
        dark=cast('Cast shadow',[(.058,.018,.003),(.18,.063,.008),(.365,.136,.015),(.61,.295,.068)],.84,.395)
        gold=cast('Honey gold',[(.35,.169,.017),(.628,.338,.056),(.892,.569,.112),(.993,.763,.31)],.91,.264)
        edge=cast('Polished ridge',[(.479,.235,.036),(.79,.433,.077),(.98,.669,.235),(1,.825,.435)],.91,.229)
    bronze=body

def obj(data,mat):
    o = bpy.data.objects.new(data.name,data)
    col.objects.link(o)
    data.materials.append(mat)
    return o
def mesh(v,f,mat,bevel=0,smooth=False):
    d = bpy.data.meshes.new(mat.name)
    d.from_pydata(v,[],f)
    d.update()
    o = obj(d,mat)
    if smooth:
        for p in d.polygons: p.use_smooth=True
    if bevel:
        mod = o.modifiers.new('Cast edge','BEVEL')
        mod.width,mod.segments,mod.harden_normals = bevel,3,True
        o.modifiers.new('Flat faces','WEIGHTED_NORMAL')
    return o
def wire(pts,r,mat=gold,closed=False,round=False):
    d = bpy.data.curves.new('Filigree','CURVE')
    d.dimensions = '3D'
    d.bevel_depth,d.bevel_resolution = r,3
    d.use_fill_caps=True
    sp=d.splines.new('BEZIER' if round else 'POLY')
    sp.use_cyclic_u=closed
    if round:
        sp.bezier_points.add(len(pts)-1)
        for p,v in zip(sp.bezier_points,pts):
            p.co=v
            p.handle_left_type=p.handle_right_type='AUTO'
    else:
        sp.points.add(len(pts)-1)
        for p,v in zip(sp.points,pts): p.co=(*v,1)
    return obj(d,mat)
def ring(r,z,t=.024,mat=gold,rx=1,ry=1,x=0):
    return wire([(x+r*rx*cos(i*tau/80),r*ry*sin(i*tau/80),z) for i in range(80)],t,mat,True)
def oval(x,y,z,w,h,t,mat=gold):
    return wire([(x+w*cos(i*tau/48),y,z+h*sin(i*tau/48)) for i in range(48)],t,mat,True)
def lathe(profile,mat,x=0,y=0,rx=1,ry=1,n=64,warp=None):
    v,f=[],[]
    for j,(r,z) in enumerate(profile):
        for i in range(n):
            a=i*tau/n
            v.append(warp(r,z,a) if warp else (x+rx*r*cos(a),y+ry*r*sin(a),z))
            if j:
                k,l=j*n+i,j*n+(i+1)%n
                f.append((k-n,l-n,l,k))
    return mesh(v,f,mat,smooth=True)
def shaft(x,y,z,bottom,top,r,mat=gold):
    return lathe([(.001,z),(bottom,z),(top,z+r),(.001,z+r)],mat,x,y,n=32)
def jewel(x,y,z,w,h,d,mat):
    return lathe([(max(.001,w*cos(i*pi/20)),z+h*sin(i*pi/20)) for i in range(-10,11)],mat,x,y,ry=d/w,n=32)
def poly(pts,d,mat,y=0,bevel=.019):
    n=len(pts)
    v=[(x,y+s*d/2,z) for s in [-1,1] for x,z in pts]
    if sum(pts[i-1][0]*pts[i][1]-pts[i-1][1]*pts[i][0] for i in range(n))<0:
        return poly(pts[::-1],d,mat,y,bevel)
    f=[list(range(n)),list(reversed(range(n,2*n)))]
    for a in range(n):
        b=(a+1)%n
        f.append((b,a,a+n,b+n))
    return mesh(v,f,mat,bevel)
def box(x,y,z,w,d,h,mat,bevel=.026):
    return poly([(x-w/2,z-h/2),(x+w/2,z-h/2),(x+w/2,z+h/2),(x-w/2,z+h/2)],d,mat,y,bevel)
def spiral(x,y,z,w,h,t=.017,mat=gold):
    return wire([(x+a*w,y,z+b*h) for a,b in [(-.5,-.5),(-.5,.5),(.5,.5),(.5,-.5),(-.12,-.5),(-.12,.09),(.17,.09)]],t,mat)
def border(r,z,h,count=12,mat=gold,rx=1,ry=1):
    for k in range(count):
        wire([(rx*r*sin((k+a)*tau/count),-ry*r*cos((k+a)*tau/count),z+b*h) for a,b in
            [(-.42,-.5),(-.42,.5),(.42,.5),(.42,-.5),(-.1,-.5),(-.1,.08),(.14,.08)]],h*.091,mat)
def basin(mat,rad,base,z,depth):
    lathe([(.001,z),(base,z),(rad*.97,z+depth*.65),(rad,z+depth),
        (rad-.075,z+depth),(base,z+.075),(.001,z+.075)],mat)
    ring(rad,z+depth,.043,edge)
    ring(base,z,.033)
    ring(rad*.98,z+depth*.76,.018)
def pan():
    basin(body,.89,.62,-.31,.52)
    shaft(0,0,-.4,.67,.56,.1,bronze)
    ring(.65,-.388,.035)
    ring(.85,.01,.031)
    border(.83,-.084,.115,16,edge)
    shaft(0,0,.082,.785,.793,.026,bright)
    for r in [.19,.27,.6,.68]: ring(r,.115,.016,dark if r<.65 else edge)
    # Raised sun and short alternating rays in the floor of the shallow pan.
    jewel(0,0,.11,.154,.04,.154,gold)
    for j in range(12):
        a=j*tau/12
        wire([(.31*cos(a),.31*sin(a),.114),(.5*cos(a+.14),.5*sin(a+.14),.114),
              (.54*cos(a+.32),.54*sin(a+.32),.114)],.016,body)
    for s in (-1,1):
        oval(.928*s,0,.03,.179,.171,.061)
        jewel(.85*s,0,.086,.107,.129,.12,gold)
        jewel(.86*s,-.105,.115,.064,.079,.036,bright)
def dou():
    lathe([(.001,-.75),(.47,-.75),(.44,-.67),(.205,-.56),(.135,-.41),(.136,.11),(.34,.17),(.001,.18)],bright)
    for r,z in [(.46,-.732),(.39,-.64),(.16,-.44),(.17,-.18),(.16,.015)]:ring(r,z,.032)
    jewel(0,0,-.26,.18,.12,.18,gold)
    basin(bright,.865,.35,.11,.405)
    ring(.74,.284,.034)
    for j in range(16):
        a=j*tau/16
        jewel(.79*cos(a),.79*sin(a),.36,.052,.067,.055,edge)
    ring(.46,.233,.014)
    border(.401,-.672,.077,12,dark)
def gui():
    lathe([(.002,-.63),(.595,-.63),(.57,-.45),(.78,-.31),(.85,-.14),(.8,.13),(.68,.29),(.76,.46),(.66,.46),(.57,.11),(.55,-.19),(.002,-.22)],dark)
    for z,r in [(-.64,.59),(-.45,.57),(-.26,.798),(.075,.823),(.196,.76),(.46,.76)]:ring(r,z,.039)
    border(.837,-.087,.213)
    for s in (-1,1):
        oval(.908*s,0,-.01,.23,.29,.086,gold)
        jewel(.803*s,0,.234,.16,.136,.148,bronze)
        jewel(.856*s,-.116,.254,.067,.06,.051,edge)
def yi():
    def lip(r,z,a):
        tip=max(0,-cos(a))**5
        return (.69*r*cos(a)-.48*r*tip,.51*r*sin(a),z+tip*.27*r**3)
    lathe([(.001,-.42),(.63,-.416),(.86,-.24),(1,.24),(1.01,.33),(.93,.33),(.69,-.225),(.001,-.235)],dark,warp=lip)
    for r,z,t in [(1,.331,.043),(.98,.165,.023),(.91,-.065,.033),(.72,-.335,.037)]:
        wire([lip(r,z,k*tau/96) for k in range(96)],t,edge if z>.3 else gold,True)
    wire([(.56,0,.18),(.82,0,.43),(1.028,0,.39),(1.06,0,.036),(.83,0,-.182),(.57,0,-.16)],.071,gold,round=True)
    jewel(.82,0,.46,.144,.129,.11,gold)
    jewel(.84,-.1,.475,.048,.05,.027,edge)
    for x in (-.37,.37):
        for y in (-.21,.21):
            shaft(x,y,-.67,.059,.098,.355,bronze)
            jewel(x,y,-.652,.075,.049,.082,gold)
    for i in range(-4,4):
        a=i*.37
        jewel(*lip(.969,.049,a-pi/2),.044,.066,.047,gold)
def ding():
    box(0,0,-.155,1.44,1.01,.59,body,.15)
    box(0,0,.152,1.53,1.09,.283,body,.064)
    for z,w,d,h,m in [(.31,1.61,1.16,.105,gold),(.341,1.38,.934,.056,bronze),(.37,1.22,.8,.015,dark),(.021,1.51,1.107,.052,gold),(-.34,1.38,.97,.067,gold)]:
        box(0,0,z,w,d,h,m,.026)
    for x in [-.536,.536]:
        wire([(x,-.252,.33),(x,-.252,.696),(x,.252,.696),(x,.252,.33)],.077,gold)
        box(x,0,.70,.16,.59,.16,gold,.045)
        for y in (-.34,.34):
            shaft(x,y,-.838,.101,.121,.52,body)
            shaft(x,y,-.845,.113,.118,.095,gold)
            shaft(x,y,-.553,.121,.118,.056,gold)
    for x in [-.556,-.27,0,.27,.556]:spiral(x,-.553,.152,.20,.141,.018)
    for s in (-1,1):
        for j in [-.31,0,.31]:
            jewel(s*.766,j,.157,.026,.058,.06,edge)
        oval(.292*s,-.507,-.128,.153,.108,.039)
        jewel(.292*s,-.522,-.112,.096,.079,.041,dark)
    box(0,-.529,-.135,.083,.093,.295,gold)
    for x in (-.642,.642):box(x,-.478,-.128,.077,.094,.298,gold)
def ge():
    shaft(.424,0,-.988,.083,.109,1.795,body)
    for z in [-1,-.79,.11,.24,.57,.746]:
        shaft(.424,0,z,.13,.13,.083,gold)
    head=[(-1.08,.025),(-.85,.282),(-.54,.46),(-.23,.542),(.75,.542),(.78,.186),(.27,.186),(.205,-.296),(-.018,-.382),(-.04,.05),(-.49,.114),(-.87,.075)]
    poly(head,.16,bright,bevel=.038)
    poly([(-.9,.101),(-.54,.334),(-.2,.435),(.675,.435),(.675,.282),(.149,.282),(.088,-.211),(.047,-.236),(.016,.178),(-.397,.212)],.029,dark,-.084,.009)
    for x in (-.128,.086,.36,.56):jewel(x,-.104,.351,.034,.039,.027,edge)
    wire([(-1.02,-.064,.06),(-.57,-.089,.17),(-.121,-.087,.132)],.017,edge,round=True)
    box(.42,-.113,.33,.134,.049,.44,gold)
    jewel(.42,-.146,.33,.08,.116,.048,body)
    shaft(.424,0,.82,.112,.087,.082,edge)
def jian():
    # Broad, folded bronze blade with a raised median ridge.
    shape=[(-.158,-.41),(-.122,.64),(0,1.17),(.122,.64),(.158,-.41)]
    poly([(x*1.15,z) for x,z in shape],.075,edge,bevel=.024)
    poly([(-.117,-.4),(0,1.105),(.073,.674),(.115,-.4)],.027,body,-.045)
    wire([(0,-.084,-.395),(0,-.084,1.064)],.021,edge)
    shaft(0,0,-1.06,.087,.085,.65,bronze)
    for k in range(5):
        ring(.093,-.96+.096*k,.029,gold if k%2==0 else body)
    shaft(0,0,-1.083,.14,.148,.087,gold)
    poly([(-.32,-.48),(-.327,-.337),(-.123,-.364),(0,-.26),(.123,-.364),(.327,-.337),(.32,-.48),(0,-.56)],.21,gold,bevel=.041)
    jewel(0,-.12,-.416,.12,.119,.051,bronze)
    jewel(0,-.151,-.416,.091,.087,.047,body)
    for i in range(10):
        d=(i-5)*.013
        wire([(0,0,-1.04),(.198+d,0,-1.12),(.42+d,0,-.947),(.748+d,0,-.827+d*1.8)],.022,dark,round=True)
    jewel(.234,0,-1.09,.07,.075,.078,gold)
    for o in col.objects:o.matrix_world=Matrix.Rotation(.737,4,'Y') @ o.matrix_world
def fu():
    for s in [-1,1]:
        for j in range(10):
            k=1-j*.029
            box(0,0,s*(.047+j*.031),1.79*k,1.21*k,.06,dark,.021)
        box(0,0,.02*s,1.86,1.254,.064,gold)
        box(0,0,.35*s,1.29,.86,.096,bronze)
        box(0,0,.41*s,1.32,.89,.047,gold)
        for x in [-.58,-.29,0,.29,.58]:spiral(x,-.559,.164*s,.196,.146,.025)
        box(.935*s,0,0,.23,.5,.13,gold,.052)
def jue():
    def lip(r,z,a):
        return (r*cos(a)*(1+(max(z,0)*.97*abs(cos(a)))**2*3),r*.84*sin(a),z+max(z,0)*abs(cos(a))**5*.34)
    lathe([(.001,-.32),(.35,-.25),(.445,-.04),(.434,.39),(.47,.59),(.386,.59),(.33,0),(.001,-.19)],bronze,warp=lip)
    for z,r in [(-.103,.429),(.142,.442),(.595,.47)]:
        wire([lip(r,z,k*tau/88) for k in range(88)],.032,gold,True)
    border(.45,.029,.156,11,ry=.849)
    for a in [-pi/2,pi/6,pi*5/6]:
        wire([(.264*cos(a),.264*sin(a),-.155),(.542*cos(a),.542*sin(a),-.85)],.067,bronze)
    for y in [-.317,.317]:
        shaft(-.306,y,.51,.029,.035,.318,gold)
        shaft(-.306,y,.817,.098,.063,.062,gold)
    oval(.473,0,.092,.211,.253,.048)
def zun():
    jewel(0,0,-.03,.657,.752,.503,dark)
    jewel(0,0,.421,.618,.485,.427,bronze)
    ring(.391,.803,.049,gold,ry=.74)
    for s in [-1,1]:
        jewel(.593*s,.01,-.111,.148,.49,.324,bronze)
        poly([(.31*s,.661),(.608*s,1.023),(.63*s,.457)],.23,gold)
        oval(.267*s,-.387,.48,.193,.206,.059)
        jewel(.267*s,-.402,.48,.146,.155,.084,body)
        jewel(.267*s,-.465,.48,.077,.098,.049,dark)
        shaft(.29*s,0,-.873,.144,.12,.38,bronze)
        jewel(.29*s,-.116,-.838,.21,.106,.217,gold)
        spiral(.253*s,-.464,-.091,.264,.286,.032)
    poly([(-.135,.402),(0,.05),(.135,.402),(0,.521)],.23,gold,-.47)
    ring(.593,-.333,.028,rx=1,ry=.79)
def bell():
    lathe([(.665,-.714),(.707,-.703),(.59,-.1),(.527,.46),(.49,.536),(.001,.555)],dark,ry=.81)
    shaft(0,0,.523,.138,.12,.398,bronze)
    for r,z in [(.704,-.708),(.66,-.489),(.595,-.184),(.555,.264),(.514,.489)]:
        ring(r,z,.038,gold,ry=.81)
    border(.688,-.593,.126,15,ry=.81)
    for z in [-.066,.118,.33]:
        for i in range(16):
            a=(i+.5)*tau/16
            r=.61-z*.144
            jewel(r*sin(a),r*cos(a)*.806,z,.066,.069,.074,gold)
    for s in [-1,1]:
        box(0,s*.498,-.022,.103,.078,.944,gold)
        jewel(0,s*.508,-.302,.16,.145,.076,gold)
        jewel(0,s*.559,-.302,.105,.104,.066,dark)
    ring(.146,.792,.045)
    ring(.132,.907,.024,edge)

def brazier():
    lathe([(.001,-1.55),(.75,-1.55),(.73,-1.39),(.634,-1.35),(.58,-1.18),(.454,-1.1),(.457,-.45),(.585,-.38),(.641,-.29),(.64,-.22),(.35,-.161),(.34,.086),(.63,.12),(.82,.34),(.96,.5),(.96,.68),(.812,.68),(.625,.375),(.001,.37)],dark)
    for z,r,t in [(-1.49,.739,.063),(-1.20,.565,.041),(-1.108,.47,.039),(-.464,.476,.033),(-.277,.626,.056),(-.056,.348,.041),(.13,.634,.044),(.47,.93,.052),(.657,.957,.048)]:
        ring(r,z,t,bronze if z<-.1 else gold)
    border(.459,-.78,.446,8,gold)
    border(.959,.561,.104,24,gold)
    shaft(0,0,.558,.791,.805,.044,flame)
    for i in range(12):
        a=i*tau/12
        jewel(.802*cos(a),.802*sin(a),.344,.075,.09,.075,gold)
def forge():
    shaft(0,0,-1.02,.105,.117,1.611,bronze)
    for k in range(5):ring(.107,k*.123-.924,.029,gold)
    jewel(0,0,-1.012,.138,.102,.128,gold)
    box(0,0,.458,1.247,.526,.55,dark,.1)
    for s in (-1,1):
        box(s*.588,0,.458,.148,.637,.634,gold,.05)
        box(s*.30,0,.458,.079,.541,.559,gold)
    jewel(0,-.289,.458,.184,.18,.061,gold)
    jewel(0,-.328,.458,.132,.126,.061,jade)
    for o in col.objects:o.matrix_world=Matrix.Rotation(.72,4,'Y') @ o.matrix_world
def lantern():
    jewel(0,0,0,.654,.72,.654,ruby)
    for i in range(12):
        a=i*tau/12
        wire([(.656*cos(t)*cos(a),.656*cos(t)*sin(a),.72*sin(t)) for t in [j*.085 for j in range(-13,14)]],.021,gold)
    for s in [-1,1]:
        shaft(0,0,s*.67-.07,.419,.412,.14,gold)
        ring(.403,s*.69,.039)
    jewel(0,-.645,.03,.273,.332,.105,gold)
    jewel(0,-.713,.03,.205,.268,.107,flame)
    oval(0,0,.766,.194,.169,.043)
    for i in range(-4,5):
        wire([(0,0,-.708),(.04*i,0,-1.051)],.034,silk)
    ring(.139,-.8,.039)
def book():
    box(0,0,0,1.342,.155,1.127,ivory,.036)
    for s in [-1,1]:
        shaft(.649*s,0,-.76,.097,.097,1.52,gold)
        shaft(.649*s,0,-.613,.127,.127,1.226,bronze)
        for z in [-.595,.595]:ring(.13,z,.025,x=.649*s)
    for i in range(-4,5):box(i*.106,-.092,0,.095,.042,1.104,ivory,.011)
    for z in [-.399,.399]:box(0,-.128,z,1.151,.041,.061,bronze)
    oval(0,-.143,0,.3,.3,.071,dark)
    ringstone(0,-.142,0,.205)
def ringstone(x,y,z,r):
    oval(x,y,z,r,r,r*.34,jade)
    oval(x,y,z,r*1.28,r*1.28,r*.108,edge)
    oval(x,y,z,r*.67,r*.67,r*.098,gold)
def medallion():
    ringstone(0,0,0,.563)
    for i in range(8):
        jewel(.557*cos(tau*i/8),-.133,.557*sin(tau*i/8),.067,.067,.067,gold)
def star():
    poly([(sin(i*tau/10)*(.473 if i%2 else 1),cos(i*tau/10)*(.473 if i%2 else 1)) for i in range(10)],.26,gold,bevel=.07)
    jewel(0,-.136,0,.291,.288,.106,flame)
    oval(0,-.166,0,.274,.272,.04,edge)
def shuffle():
    for s in [-1,1]:
        wire([(.636*cos(i*.194)*s,0,.636*sin(i*.194)*s) for i in range(14)],.111,jade)
        poly([(x*s,z*s) for x,z in [(-.895,.58),(-.721,.025),(-.184,.292)]],.258,gold,bevel=.043)
def trophy():
    basin(gold,.694,.243,.02,.68)
    shaft(0,0,-.59,.123,.162,.631,bronze)
    ring(.155,-.305,.049)
    for s in [-1,1]:
        oval(.557*s,0,.338,.291,.228,.064)
    box(0,0,-.697,.857,.741,.245,dark)
    box(0,0,-.59,.872,.745,.054,gold)
    jewel(0,-.573,.446,.139,.129,.096,ruby)


# Wine
def turn(angle,axis='Y'):
    rotation=Matrix.Rotation(angle,4,axis)
    for o in col.objects: o.matrix_world=rotation @ o.matrix_world

def ribs(r,z,height,n=14,k=1):
    ring(r,z+height*.58,.021,edge,ry=k)
    ring(r,z-height*.58,.021,edge,ry=k)
    border(r+.004,z,height*.84,n,gold,ry=k)

def pot(profile,material,ry=1):
    # Open rim, inner wall and a foot that is visible from below.
    r,z=profile[-1]
    lathe([(.001,profile[0][1]),*profile,(r-.067,z),
        *[(max(.02,a-.074),b+.024) for a,b in profile[-2:0:-1]],(.001,profile[0][1]+.09)],material,ry=ry)
    for radius,h in [profile[0],profile[-1]]:ring(radius,h,.035,edge,ry=ry)

def mounts(x,z,r=.14):
    for s in [-1,1]:
        jewel(x*s,0,z,r,r,.16,gold)
        oval((x+.055)*s,-.044,z-r*1.26,r*.76,r*1.32,.036,edge)
        jewel((x+.035)*s,-.14,z,.064,.052,.033,dark)

def feet(top,base,r,splay=.17,size=.066):
    for a in [-pi/2,pi/6,pi*5/6]:
        x,y=cos(a),sin(a)
        wire([(r*x,r*y,top),((r+splay)*x,(r+splay)*y,base)],size,body)
        jewel(r*x,r*y,top-.04,size*1.4,size*1.2,size*1.4,gold)
        jewel((r+splay)*x,(r+splay)*y,base,size*1.16,size*.61,size*1.16,edge)

def gu():
    pot([(.49,-1),(.455,-.86),(.28,-.47),(.285,-.35),(.32,-.32),(.32,-.048),(.26,.006),(.33,.38),(.49,.73),(.73,.99)],dark)
    ribs(.322,-.19,.21,9)
    ring(.46,-.86,.024)
    for j in range(8):
        a=j*tau/8
        wire([(r*cos(a+d),r*sin(a+d),z) for r,d,z in [(.351,-.31,.39),(.47,-.15,.673),(.64,0,.9),(.47,.15,.673),(.351,.31,.39)]],.018,edge)
        wire([(.314*cos(a),.314*sin(a),-.49),(.467*cos(a),.467*sin(a),-.86)],.024,gold)

def zhi():
    pot([(.46,-.74),(.39,-.55),(.571,-.452),(.62,-.18),(.594,.012),(.436,.407),(.43,.51),(.534,.701)],bright,.76)
    ribs(.62,-.14,.19,12,.76)
    ring(.465,.38,.026,gold,ry=.76)
    ring(.4,-.54,.028,gold,ry=.76)
    for s in [-1,1]:spiral(0,.377*s,.269,.217,.125,.019,dark)

def hu():
    pot([(.45,-.96),(.425,-.79),(.626,-.633),(.703,-.33),(.686,-.128),(.51,.203),(.292,.45),(.295,.84),(.367,1)],body)
    ribs(.703,-.27,.184)
    ring(.46,-.78,.031)
    ring(.299,.574,.029)
    mounts(.536,.195,.149)
    ring(.603,.062,.025,edge)

def you():
    pot([(.473,-.9),(.495,-.74),(.641,-.57),(.669,-.36),(.575,-.04),(.515,.214),(.55,.339)],dark,.8)
    ribs(.661,-.441,.173,12,.8)
    lathe([(.001,.332),(.58,.33),(.51,.425),(.31,.541),(.001,.563)],bright,ry=.8)
    ring(.565,.351,.039,ry=.8)
    shaft(0,0,.54,.095,.186,.119,edge)
    wire([(.784*cos(t*pi/60),0,.142+.99*sin(t*pi/60)) for t in range(61)],.068,edge)
    for s in [-1,1]:
        oval(.668*s,0,.14,.139,.143,.051,gold)
        jewel(.542*s,0,.154,.158,.13,.133,bright)
        spiral(.542*s,-.133,.145,.135,.11,.02)
    ring(.547,.12,.032,ry=.8)

def lei():
    pot([(.52,-.99),(.473,-.841),(.66,-.53),(.85,.107),(.85,.41),(.789,.53),(.438,.72),(.426,.907)],dark)
    mounts(.855,.318)
    ribs(.85,.263,.247,16)
    for r,z in [(.69,-.419),(.48,-.815),(.675,.6)]:ring(r,z,.028)
    oval(0,-.68,-.465,.143,.14,.04)
    jewel(0,-.738,-.344,.104,.091,.125,bright)
    for i in range(13):
        a=i*tau/13
        wire([(.818*sin(a),.818*cos(a),.002),(.661*sin(a+.14),.661*cos(a+.14),-.48)],.018,gold)

def bu():
    pot([(.65,-.67),(.73,-.566),(.966,-.215),(.987,.084),(.928,.267),(.586,.474),(.526,.49),(.526,.642)],body)
    ribs(.985,.012,.212,18)
    ring(.942,.25,.025)
    ring(.71,-.58,.033,edge)
    for i in range(14):
        a=i*tau/14
        jewel(.799*cos(a),.799*sin(a),.36,.075,.074,.075,gold)

def jia():
    pot([(.29,-.272),(.461,-.18),(.502,.225),(.566,.542)],body)
    ribs(.498,.172,.139,12)
    feet(-.188,-.966,.32,.26,.078)
    oval(.583,0,.121,.23,.274,.061)
    for x in [-.395,.395]:
        shaft(x,-.339,.526,.041,.041,.352,gold)
        shaft(x,-.339,.872,.122,.093,.068,edge)
        jewel(x,-.339,.949,.069,.047,.069,body)

def jiao():
    def peak(r,z,a):
        return (r*cos(a)*(1+max(z,0)*1.42),r*sin(a)*.86,z+.39*abs(cos(a))**5*max(0,z/.48))
    lathe([(.001,-.31),(.395,-.202),(.472,.083),(.496,.476),(.421,.476),(.344,-.099),(.001,-.222)],dark,warp=peak)
    for z,r in [(-.058,.449),(.074,.476),(.482,.487)]:
        wire([peak(r,z,i*tau/96) for i in range(96)],.037,edge,True)
    feet(-.196,-.875,.31,.27,.074)
    oval(.04,-.453,.189,.17,.142,.033)
    spiral(.04,-.46,.19,.17,.13,.021)

def gong():
    pot([(.458,-.685),(.438,-.532),(.746,-.315),(.815,.086),(.823,.261)],dark,.59)
    ribs(.809,.074,.157,14,.59)
    oval(.852,0,-.013,.232,.356,.073,edge)
    lathe([(.001,.258),(.85,.25),(.684,.457),(.36,.573),(.001,.57)],body,ry=.59)
    ring(.839,.271,.03,ry=.59)
    jewel(-.625,0,.503,.375,.289,.357,bright)
    jewel(-.971,0,.419,.293,.134,.244,gold)
    poly([(-1.23,.335),(-.812,.17),(-.662,.322)],.32,bright)
    for s in [-1,1]:
        jewel(-.758,.31*s,.534,.091,.09,.064,dark)
        jewel(-.775,.365*s,.54,.055,.044,.03,edge)
        wire([(-.494,.17*s,.597),(-.463,.238*s,.836),(-.251,.271*s,.923)],.06,gold,round=True)
        spiral(.134,s*.372,.382,.232,.118,.023,edge)

def fangyi():
    box(0,0,-.127,1.34,1.01,1.17,dark,.046)
    for z,w,d,h in [(-.815,1.468,1.08,.14),(-.683,1.42,1.07,.11),(.267,1.423,1.046,.062),(.484,1.628,1.233,.097),(.837,.637,.514,.09),(.968,.312,.29,.144)]:
        box(0,0,z,w,d,h,gold)
    for j in range(11):
        box(0,0,.543+.027*j,1.565-.091*j,1.179-.063*j,.045,body,.012)
    for s in [-1,1]:
        for x in [-.656,0,.656]:
            box(x,s*.535,-.113,.072,.106,1.123,edge)
        for x in [-.32,.32]:
            spiral(x,s*.533,-.186,.491,.521,.038)
            spiral(x,s*.528,.366,.33,.11,.015)
        spiral(0,-.681*s,-.193,.56,.486,.035).matrix_world=Matrix.Rotation(pi/2,4,'Z')
    turn(.227,'Z')

def jin():
    for s in [-1,1]:
        box(0,0,.239*s,2.09,1.23,.122,body)
        box(0,0,.299*s,2.16,1.3,.046,edge)
        for i in range(-3,4):
            spiral(i*.282,s*.534,0,.213,.286,.037)
        for x in [-.874,.874]:
            box(x,s*.51,-.078,.165,.179,.732,dark)
            jewel(x,s*.529,.31,.126,.159,.109,gold)
            jewel(x,s*.529,-.427,.138,.057,.123,edge)
        for y in [-.26,0,.26]:oval(.938*s,y,0,.042,.161,.036)
    turn(.235,'Z')


# Banquet
def sacks():
    for a in [-pi/2,pi/6,pi*5/6]:
        x,y=cos(a),sin(a)
        lathe([(.001,-.879),(.084,-.865),(.156,-.464),(.312,-.211),(.371,.018),(.348,.179),(.217,.29),(.001,.325)],body,warp=lambda r,z,b:((.341-.207*z)*x+r*cos(b),(.341-.207*z)*y+r*sin(b),z))
        jewel(.51*x,.51*y,-.8,.113,.042,.113,gold)
        for offset in [-.22,0,.22]:
            wire([(.55*x,.55*y,-.721),(.61*cos(a+offset),.61*sin(a+offset),-.238),(.706*cos(a+offset),.706*sin(a+offset),.026)],.018,gold,round=True)

def li():
    sacks()
    pot([(.421,-.01),(.697,.081),(.682,.342),(.574,.495),(.763,.644)],dark)
    ribs(.693,.201,.189)
    for s in [-1,1]:oval(.582*s,0,.747,.088,.209,.051)

def yan():
    sacks()
    pot([(.667,.063),(.664,.194),(.531,.289),(.811,.914),(.883,1.096)],bright)
    ribs(.663,.139,.105,15)
    ring(.545,.301,.049)
    ring(.769,.799,.023)
    for s in (-1,1):oval(.843*s,0,.831,.191,.217,.06,gold)
    for i in range(16):
        a=tau*i/16
        wire([(.56*sin(a),.56*cos(a),.332),(.772*sin(a),.772*cos(a),.79)],.017,body)
    for i in range(8):
        a=tau*i/8
        wire([(.38*sin(a),.38*cos(a),.395),(-.38*sin(a),-.38*cos(a),.395)],.014,dark)

def xu():
    for s in [-1,1]:
        for k in range(6):
            box(0,0,(.072+k*.067)*s,1.722-.061*k,1.142-.041*k,.106,body,.064)
        box(0,0,s*.052,1.796,1.206,.045,edge)
        box(0,0,.461*s,1.184,.764,.13,dark,.058)
        for i in range(-2,3):spiral(i*.291,-.564,.197*s,.239,.139,.019,gold)
        oval(.936*s,0,-.09,.208,.223,.065,gold)
        jewel(.878*s,0,-.121,.113,.082,.192,bright)
    turn(.198,'Z')

def dui():
    jewel(0,0,0,.74,.718,.74,body)
    for s in (-1,1):
        ring(.732,s*.048,.036,edge)
        ring(.648,s*.342,.027,gold)
        border(.717,s*.173,.116,15,gold)
        oval(.805*s,0,0,.179,.164,.047)
        for i in range(3):
            a=i*tau/3-pi/2
            shaft(.423*sin(a),.423*cos(a),.527 if s>0 else -.82,.077,.077,.296,gold)
            jewel(.423*sin(a),.423*cos(a),.818*s,.119,.047,.116,edge)

def yu():
    pot([(.466,-.707),(.453,-.528),(.576,-.393),(.816,.308),(.876,.564)],body)
    ribs(.843,.44,.174,17)
    ring(.482,-.538,.027)
    for s in [-1,1]:
        wire([(.767*s,0,.332),(.804*s,0,.798),(1.021*s,0,.798),(1.023*s,0,.127),(.699*s,0,.089)],.057,gold)
    for i in range(17):
        a=tau*i/17
        wire([(.547*cos(a),.547*sin(a),-.41),(.806*cos(a),.806*sin(a),.3)],.015,gold)

def bi():
    # Food ladle with an elliptical bowl and long hooked shank.
    lathe([(.001,-.928),(.294,-.876),(.381,-.67),(.377,-.643),(.324,-.647),(.26,-.817),(.001,-.866)],bright,ry=1.39)
    ring(.381,-.651,.034,edge,ry=1.39)
    wire([(0,.398,-.716),(0,.577,-.391),(0,.69,.893),(0,.57,1.032),(0,.38,.984)],.082,gold,round=True)
    for i in range(4):jewel(0,.673,.686-.159*i,.098,.034,.096,dark)
    turn(.657)
    turn(.588,'X')

def zu():
    box(0,0,.195,2.19,1,.114,bright)
    for s in (-1,1):
        box(0,.458*s,.063,2.12,.112,.185,body)
        for i in range(-4,5):spiral(i*.229,s*.522,.063,.184,.119,.016)
        box(1.023*s,0,.28,.165,1.018,.083,gold)
        for y in [-.368,.368]:
            box(.824*s,y,-.189,.172,.191,.476,dark)
            box(.836*s,y,-.424,.259,.246,.09,gold)
        box(.824*s,0,-.25,.147,.78,.117,gold)
    turn(.214,'Z')

def he():
    jewel(0,0,-.066,.599,.514,.599,body)
    feet(-.321,-.847,.37,.146,.069)
    shaft(0,0,.283,.362,.38,.272,dark)
    ring(.38,.552,.045)
    jewel(0,0,.554,.412,.118,.412,gold)
    oval(0,0,.735,.119,.103,.043)
    wire([(-.42,0,.036),(-.758,0,.317),(-1.016,0,.628)],.115,edge)
    oval(.663,0,.083,.277,.363,.057,gold)
    ribs(.593,-.04,.167,14)

def jianbasin():
    pot([(.676,-.582),(.713,-.443),(.935,-.189),(.974,.191),(.918,.315),(.99,.468)],dark)
    ribs(.958,.016,.252,18)
    ring(.925,.298,.033)
    mounts(.974,.223,.172)
    for i in [-1,1]:
        jewel(0,i*.962,.166,.145,.123,.137,bright)
        oval(0,i*1.05,-.054,.175,.211,.04,edge)
        for x in [-.066,.066]:jewel(x,i*1.086,.176,.039,.039,.033,dark)

def upbell(long):
    # Mouth faces upward. Distinguish hand-held long and short stems.
    h=.034 if long else -.339
    r=.582 if long else .818
    def arc(w,z,a):return (w*cos(a),w*.522*sin(a),z+max(z-h,0)*.266*cos(a)**2)
    lathe([(.001,h),(r*.595,h),(r*.713,h+.15),(r,.799),(r-.067,.799),(r*.571,h+.16),(.001,h+.127)],dark if long else body,warp=arc)
    for z,w in [(.799,r),(.647,r*.954),(h+.08,r*.669)]:
        wire([arc(w,z,k*tau/68) for k in range(68)],.037,edge,True)
    if long:
        box(0,0,-.491,.16,.125,1.069,gold)
        for z in [-.903,-.841,-.178,-.091]:box(0,0,z,.213,.154,.04,dark)
    else:
        shaft(0,0,-.85,.193,.154,.532,dark)
        ring(.201,-.831,.031)
        ring(.167,-.529,.031)
    for s in (-1,1):
        for d in [-1,1]:spiral(s*r*.375,d*r*.411,h+.376,r*.51,.253,.031)
        box(0,s*r*.456,h+.351,.097,.052,.542,edge)
def nao():upbell(False)
def goudiao():upbell(True)
def bo():
    pot([(.478,-.438),(.561,-.246),(.634,.377),(.72,.714)],dark,.718)
    ribs(.661,.496,.198,15,.718)
    ring(.569,-.198,.033,ry=.718)
    for s in [-1,1]:
        for i in [-2,-1,0,1,2]:
            for j in range(3):
                jewel(i*.203,s*(.446-.024*i*i),-.116+j*.172,.061,.069,.071,gold)
    oval(0,0,-.727,.254,.239,.086)
    for s in [-1,1]:oval(s*.261,0,-.647,.119,.191,.051,edge)
    turn(pi,'X')
def duo():
    lathe([(.001,.1),(.318,.089),(.487,-.212),(.532,-.58),(.625,-.718),(.543,-.718),(.464,-.212),(.001,.025)],bright,ry=.79)
    ribs(.523,-.469,.157,12,.79)
    ring(.608,-.704,.042,ry=.79)
    shaft(0,0,.036,.137,.088,.889,dark)
    for z in [.146,.31,.756,.884]:ring(.126,z,.031,edge)
    shaft(0,0,-.965,.065,.047,1.039,gold)
    jewel(0,0,-.917,.111,.157,.111,gold)
    turn(-.383)
def drum():
    lathe([(.78,-.708),(.664,-.439),(.569,-.09),(.768,.262),(.809,.509),(.788,.679),(.001,.681)],body)
    ribs(.773,.35,.189,16)
    for z,r in [(-.71,.782),(-.578,.727),(-.079,.581),(.657,.823),(.694,.677),(.696,.547),(.692,.233)]:ring(r,z,.026,edge)
    shaft(0,0,.659,.793,.792,.033,dark)
    for i in range(16):
        a=i*tau/16
        wire([(r*cos(a+t),r*sin(a+t),.708) for r,t in [(.206,-.176),(.499,0),(.206,.176)]],.022,gold)
        jewel(.614*cos(a),.614*sin(a),.699,.034,.03,.037,gold)
    for s in (-1,1):oval(s*.71,0,-.021,.139,.24,.047,gold)
    turn(.412,'X')


# Travel
def haft(x,bottom,top):
    shaft(x,0,bottom,.077,.074,top-bottom,dark)
    for z in [bottom,bottom+.118,top-.261,top-.169,top-.021]:
        shaft(x,0,z,.104,.103,.039,gold)

def mao():
    haft(0,-1.198,.038)
    poly([(-.093,-.16),(-.127,.186),(-.281,.432),(-.207,.791),(0,1.211),(.207,.791),(.281,.432),(.127,.186),(.093,-.16)],.124,bright)
    for s in [-1,1]:
        poly([(0,1.127),(.169*s,.759),(.207*s,.44),(0,.221)],.026,body,-.068)
        spiral(.137*s,-.09,.478,.086,.134,.01)
    wire([(0,-.079,-.081),(0,-.079,1.087)],.041,edge)
    turn(.307)
def ji():
    haft(.19,-1.18,.856)
    poly([(-.03,.693),(.192,1.296),(.407,.693),(.273,.521),(.08,.522)],.115,edge)
    poly([(-1.001,.038),(-.562,.381),(-.067,.473),(.59,.465),(.648,.203),(.147,.201),(.115,-.291),(-.074,-.192),(-.095,.186),(-.426,.189)],.134,body)
    wire([(-.88,.001,.101),(-.46,-.073,.241),(.58,-.073,.247)],.029,edge)
    wire([(.19,-.08,-.096),(.19,-.08,1.133)],.034,gold)
    for j in range(4):shaft(.187,0,.029+j*.156,.12,.12,.059,gold)
    turn(-.171)
def yue():
    poly([(-.426,.841),(-.401,.512),(-.605,.227),(-.941,-.409),(-.59,-.574),(0,-.673),(.59,-.574),(.941,-.409),(.605,.227),(.401,.512),(.426,.841)],.165,body)
    for s in [-1,1]:
        poly([(-.92,-.423),(-.815,-.257),(0,-.47),(.815,-.257),(.92,-.423),(.57,-.577),(0,-.679),(-.57,-.577)],.033,edge,s*.086)
        for x in [-.257,.257]:
            oval(x,s*.103,.014,.165,.147,.031)
            jewel(x,s*.115,.014,.077,.076,.037,dark)
            box(x,s*.089,.623,.107,.024,.268,dark)
            spiral(x,s*.093,.284,.223,.102,.017)
        wire([(-.372,s*.11,-.182),(0,s*.11,-.281),(.372,s*.11,-.182)],.035,gold)
        box(0,s*.102,.055,.101,.068,.407,edge)
    turn(-.324)
def zuarrow():
    poly([(-.514,-.368),(0,1.012),(.514,-.368),(0,-.191)],.117,bright)
    for s in [-1,1]:
        poly([(0,.861),(.383*s,-.263),(0,-.125)],.052,dark,-.079)
    shaft(0,0,-1.006,.067,.106,.916,body)
    shaft(0,0,-.212,.122,.032,1.122,gold)
    for z in [-.271,-.473,-.56]:ring(.103,z,.017)
    turn(-.575)
def nuji():
    box(0,0,.017,1.778,.48,.434,body)
    for s in [-1,1]:
        for x in [-.506,.419]:
            jewel(x,.253*s,.025,.126,.127,.06,edge)
            jewel(x,.313*s,.025,.074,.072,.041,dark)
        box(0,s*.23,-.146,1.803,.046,.036,gold)
    poly([(-.82,.139),(-.74,.618),(-.59,.576),(-.529,.24),(-.273,.651),(-.149,.603),(-.243,.127)],.216,gold)
    poly([(.13,.165),(.216,.34),(.465,.416),(.609,.867),(.759,.837),(.67,.148)],.181,bright)
    poly([(.144,-.133),(.048,-.526),(.139,-.935),(.281,-.963),(.263,-.53),(.503,-.118)],.161,dark)
    turn(.238)

def chewei():
    lathe([(.001,-.793),(.571,-.793),(.566,-.623),(.486,-.568),(.504,.559),(.563,.599),(.564,.732),(.468,.733),(.418,-.612),(.001,-.642)],body)
    for h in [-.753,-.623,.623,.728]:ring(.567,h,.03,edge)
    ribs(.506,-.331,.187,12)
    ribs(.511,.341,.145,12)
    for s in [-1,1]:
        box(0,s*.494,.009,.214,.027,.271,dark)
        box(0,s*.511,.009,.139,.023,.17,bronze)
        jewel(.549*s,0,.494,.102,.115,.116,gold)
    turn(.973,'X')
    turn(.584)
def chexia():
    poly([(-.23,.579),(-.063,-1.013),(.067,-1.013),(.231,.579)],.192,bright)
    for i in range(3):box(0,0,.401+i*.076,.542,.314,.043,gold)
    oval(0,0,.796,.288,.236,.092,body)
    spiral(0,-.106,.153,.206,.261,.025)
    turn(.388)
def maxian():
    for s in [-1,1]:
        oval(.944*s,0,.19,.256,.292,.06,edge)
        oval(.697*s,0,.108,.114,.13,.042,body)
        wire([(.64*s,0,.072),(.151*s,0,-.164)],.066,gold)
        oval(.078*s,-.025*s,-.193,.132,.142,.045,body)
        for j in range(3):jewel((.49-.082*j)*s,0,.006-.037*j,.059,.084,.084,dark)
    turn(-.425)
def mabiao():
    wire([(-.329,0,.96),(-.076,0,.825),(.236,0,.353),(.235,0,-.187),(-.104,0,-.476),(-.209,0,-.849),(.014,0,-.99)],.104,body,round=True)
    oval(-.055,0,.124,.305,.249,.073,gold)
    for x,z in [(-.319,.966),(.064,-.982)]:
        jewel(x,0,z,.155,.144,.152,bright)
        jewel(x,-.124,z,.067,.06,.043,dark)
    for z in [-.085,.029,.374]:jewel(.248,0,z,.131,.033,.13,gold)
    turn(.452)
def danglu():
    outline=[(0,1.067),(.351,.661),(.536,.487),(.419,.08),(.125,-.536),(.224,-.751),(0,-1.023)]
    poly(outline+ [(-x,z) for x,z in outline[-2:0:-1]],.112,dark)
    wire([(x,-.073,z) for x,z in outline+[(-x,z) for x,z in outline[-2:0:-1]]],.031,edge,True)
    for s in [-1,1]:
        wire([(0,-.086,.86),(.324*s,-.086,.434),(.063*s,-.086,-.223)],.032,gold)
        jewel(.2*s,-.086,.36,.116,.103,.063,bright)
    for z in [.03,.259,.519,-.674]:jewel(0,-.072,z,.069,.094,.061,gold)
    oval(0,0,1.061,.111,.133,.043)
def jieyue():
    for s in [-1,1]:
        box(.602*s,0,0,.578,.188,.505,dark)
        box(0,0,.602*s,.505,.189,.578,body)
        for r in [.614,.826]:
            box(s*r,0,0,.056,.264,.617,gold)
            box(0,0,s*r,.617,.264,.056,gold)
    jewel(0,-.063,0,.507,.507,.223,bright)
    oval(0,-.19,0,.461,.461,.055)
    spiral(0,-.294,0,.482,.482,.036,dark)
    turn(pi/4)


# Workshop
def axe():
    haft(.244,-1.03,1.017)
    poly([(-.744,.998),(-.203,.806),(.463,.791),(.463,.421),(-.237,.414),(-.793,.164),(-.879,.562)],.197,body)
    poly([(-.744,.998),(-.589,.921),(-.619,.232),(-.793,.164),(-.879,.562)],.042,edge,-.108)
    spiral(-.235,-.109,.608,.37,.226,.025)
    box(.237,0,.6,.241,.33,.49,gold)
    turn(-.514)
def saw():
    haft(0,-1.126,-.519)
    teeth=[p for i in range(14) for p in [(.214,-.535+.112*i),(.11,-.426+.112*i)]]
    poly([(-.207,-.602),(.109,-.602),*teeth,(.169,1.115),(-.207,1.115)],.102,body,bevel=.012)
    box(-.184,0,.245,.059,.156,1.776,edge)
    for i in [-.369,.858]:jewel(-.033,-.056,i,.061,.059,.021,gold)
    turn(.861)
def ben():
    haft(.13,-.966,.833)
    box(.134,0,.71,.395,.421,.314,gold)
    poly([(-.062,.882),(-.884,.529),(-.923,.393),(.113,.599)],.421,body)
    box(-.876,0,.443,.14,.539,.084,edge)
    turn(-.83,'Z')
    turn(.164)
def zao():
    poly([(-.158,.625),(-.107,-.651),(-.163,-1.034),(.163,-1.034),(.107,-.651),(.158,.625)],.204,bright)
    box(0,0,-.977,.337,.206,.136,edge)
    box(0,0,.674,.393,.317,.556,dark)
    for z in [.411,.528,.899]:box(0,0,z,.421,.345,.061,gold)
    spiral(0,-.109,-.003,.133,.495,.021)
    turn(-.514)
def xuedao():
    oval(0,0,-.963,.151,.159,.052)
    box(0,0,-.497,.194,.171,.74,dark)
    for i in range(5):box(0,0,-.779+.121*i,.228,.189,.045,gold)
    poly([(-.157,-.201),(-.191,.676),(-.009,1.126),(.276,.963),(.181,.791),(.116,.487),(.148,-.189)],.137,body)
    wire([(.14,-.065,-.173),(.103,-.066,.487),(.17,-.071,.791),(.251,-.07,.928)],.03,edge,round=True)
    box(0,0,-.178,.463,.217,.097,gold)
    turn(1.01)
def drill():
    shaft(0,0,-1.15,.009,.087,.347,edge)
    shaft(0,0,-.804,.087,.077,1.678,body)
    shaft(0,0,.55,.158,.121,.439,dark)
    for z in [-.629,-.545,.401,.554,.852,.981]:ring(.146,z,.029)
    wire([(-.597,0,.759),(.597,0,.759)],.078,gold)
    for s in [-1,1]:jewel(.558*s,0,.759,.112,.12,.115,body)
    turn(.296)
def shovel():
    haft(0,.111,1.087)
    poly([(-.171,.357),(-.206,.15),(-.453,.11),(-.639,-.789),(-.547,-.917),(.547,-.917),(.639,-.789),(.453,.11),(.206,.15),(.171,.357)],.137,body)
    box(0,0,-.829,1.173,.164,.149,edge)
    for s in [-1,1]:wire([(.172*s,-.096,.114),(.411*s,-.096,-.681)],.023,gold)
    shaft(0,0,-.447,.024,.142,.971,dark)
    ring(.142,.491,.031)
    turn(.256)

def mirror():
    shaft(0,0,-.095,.938,.938,.178,bright)
    for r in [.938,.829,.732,.364,.223]:ring(r,.106,.027,edge)
    shaft(0,0,.088,.724,.724,.024,dark)
    jewel(0,0,.136,.198,.166,.198,gold)
    border(.827,.001,.096,17)
    for i in range(12):
        a=i*tau/12
        wire([(r*cos(a+d),r*sin(a+d),.127) for r,d in [(.253,0),(.527,-.221),(.696,0),(.527,.221)]],.022,gold,True)
        jewel(.534*cos(a),.534*sin(a),.124,.07,.041,.07,bright)
    turn(1.216,'X')
def hook():
    poly([(-.052,1.079),(-.171,.741),(-.311,.089),(-.264,-.353),(-.106,-.727),(.099,-.701),(.151,-.193),(.238,.065),(.131,.773)],.142,body)
    for i in range(3):spiral(-.044,-.083,.493-.357*i,.239,.261,.026)
    wire([(-.031,0,-.611),(.013,-.167,-.979),(.126,-.37,-1.021),(.216,-.399,-.771)],.078,gold,round=True)
    jewel(.224,-.397,-.762,.108,.141,.121,bright)
    jewel(0,.207,.576,.191,.181,.079,gold)
    wire([(0,0,.576),(0,.211,.576)],.06,body)
    turn(.354,'Z')
    turn(.694)
def lamp():
    lathe([(.001,-.93),(.536,-.93),(.487,-.804),(.197,-.701),(.126,-.566),(.102,.401),(.241,.52),(.001,.52)],dark)
    ring(.496,-.875,.043)
    for z in [-.694,-.381,.316]:ring(.144,z,.035,edge)
    basin(body,.701,.266,.403,.279)
    oval(.317,0,-.079,.234,.303,.062)
    shaft(.343,0,.517,.053,.049,.289,dark)
    jewel(.349,0,.858,.08,.161,.081,edge)
    jewel(0,0,.12,.216,.137,.211,gold)
    turn(-.47,'Z')
def burner():
    lathe([(.001,-.919),(.572,-.919),(.509,-.829),(.18,-.727),(.127,-.441),(.413,-.38),(.742,-.184),(.814,.082),(.001,.082)],dark)
    ring(.541,-.876,.035)
    ring(.802,.071,.043)
    ribs(.776,-.067,.129,14)
    for j,(r,h,count) in enumerate([(.592,.426,10),(.327,.687,7),(0,1.04,1)]):
        for k in range(count):
            a=k*tau/count
            x,y=r*cos(a),r*sin(a)
            peak=h+.111*sin(k*4)
            lathe([(.212,.049),(.161,peak*.61),(.089,peak*.78),(.019,peak)],body if k%2 else bright,x,y,n=9)
            if j<2:jewel(x+.141*cos(a),y+.141*sin(a),.168,.047,.074,.047,dark)
def quan():
    lathe([(.001,-.638),(.752,-.638),(.714,-.515),(.619,-.423),(.537,.274),(.391,.481),(.001,.487)],dark)
    oval(0,0,.586,.269,.241,.116,edge)
    ribs(.596,-.217,.217,14)
    ring(.741,-.583,.042)
    ring(.519,.303,.024)
    for i in range(13):
        a=i*tau/13
        jewel(.553*cos(a),.553*sin(a),.149,.053,.053,.053,gold)
def liang():
    pot([(.743,-.514),(.763,-.478),(.773,.482)],body)
    ring(.765,-.328,.022)
    for s in [-1,1]:
        box(.955*s,0,.193,.452,.32,.173,gold)
        box(1.181*s,0,.209,.087,.344,.222,dark)
    for k in range(6):box(0,-.781,-.236+k*.122,.282 if k%2 else .151,.026,.032,edge)
    turn(.195,'X')


# Assemblies are kept separate for later modelling or lighting work.
models = ['pan','yi','ge','jian','dou','ding','gui','fu','jue','zun','bell']
models += ['gu', 'zhi', 'hu', 'you', 'lei', 'bu', 'jia', 'jiao', 'gong', 'fangyi', 'jin']
models += ['li', 'yan', 'xu', 'dui', 'yu', 'bi', 'zu', 'he', 'jianbasin', 'nao', 'goudiao', 'bo', 'duo', 'drum']
models += ['mao', 'ji', 'yue', 'zuarrow', 'nuji', 'chewei', 'chexia', 'maxian', 'mabiao', 'danglu', 'jieyue']
models += ['axe', 'saw', 'ben', 'zao', 'xuedao', 'drill', 'shovel', 'mirror', 'hook', 'lamp', 'burner', 'quan', 'liang']
if is_prop: models = ['brazier','forge','lantern','book','medallion','star','shuffle','trophy']
def shoot(name,i):
    global col
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    globals()[name]()
    bpy.context.view_layer.update()
    points=[o.matrix_world @ Vector(p) for o in col.objects for p in o.bound_box]
    center=Vector([(min(p[q] for p in points)+max(p[q] for p in points))/2 for q in range(3)])
    distance=max((p-center).length for p in points)
    for k in range(20 if args.spin else 1):
        angle=tau*k/20+{'pan':.04,'yi':.075,'ding':.416,'fu':.415,'ge':-.11,'jian':0,'zun':.09}.get(name,.21)
        tilt={'pan':.56,'yi':.31,'ding':.287,'fu':.337,'ge':.16,'jian':.11,'bell':.10,'brazier':.13,'medallion':.12}.get(name,.34)
        cam.location=center+Vector((sin(angle),-cos(angle),tilt))*8
        aim(cam,center)
        cam.data.ortho_scale=distance*2.06
        folder='spin' if args.spin else 'render'
        fn=f'{name}-{k:02}' if args.spin else name
        scene.render.filepath=str(out / folder / (fn+'.png'))
        if args.spin:
            scene.render.resolution_x=scene.render.resolution_y=320
            scene.cycles.samples=5
        else:
            scene.render.resolution_x=scene.render.resolution_y=656
        if not pathlib.Path(scene.render.filepath).exists():
            bpy.ops.render.render(write_still=True)
    # Archive the objects together, without affecting the other studio portraits.
    cols=4 if is_prop else 8
    for o in col.objects:
        o.location+=Vector(((i%cols-(cols-1)/2)*3.4,0,(.5 if is_prop else 3.5)*3-i//cols*3))-center
    col.hide_render=True
for i,name in enumerate(models):
    if not args.only or name in args.only.split(','): shoot(name,i)
if not args.spin and not args.only:
    for c in scene.collection.children:c.hide_render=False
    cam.location=(1,-18,4)
    aim(cam,(0,0,0))
    cam.data.ortho_scale=14 if is_prop else 28
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'Bronze.blend'),compress=True)

"""Bronze Match 3 foundry. Blender 5, no add-ons or external textures.
blender -b -t 6 -P tools/foundry.py -- [--finish bronze|gold|props] [--only pan,ding] [--spin] [--out DIR]
"""
import argparse, math, pathlib, sys
from math import cos, sin, tau, pi, radians
import bpy
from mathutils import Vector, Matrix

parser = argparse.ArgumentParser()
parser.add_argument('--out', default='../atelier/patina')
parser.add_argument('--finish', choices=['bronze','gold','props'], default='bronze')
parser.add_argument('--only')
parser.add_argument('--spin', action='store_true')
parser.add_argument('--metal', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out = pathlib.Path(args.out).resolve() / args.finish
is_prop = args.finish == 'props'
if is_prop and args.spin:
    parser.error('Only the eleven bronzes have a turntable')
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


# Assemblies are kept separate for later modelling or lighting work.
models = ['pan','yi','ge','jian','dou','ding','gui','fu','jue','zun','bell']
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
    for o in col.objects:o.location+=Vector(((i%4-1.5)*3.4,0,(1-i//4)*3))-center
    col.hide_render=True
for i,name in enumerate(models):
    if not args.only or name in args.only.split(','): shoot(name,i)
if not args.spin and not args.only:
    for c in scene.collection.children:c.hide_render=False
    cam.location=(1,-18,4)
    aim(cam,(0,0,0))
    cam.data.ortho_scale=14
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'Bronze.blend'),compress=True)

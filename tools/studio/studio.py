"""Prepare the animated models in Blender 5.x and render a Cycles contact sheet source."""
from math import radians, cos, sin
from pathlib import Path
import sys
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
folder = Path(args[0] if args else '../Lvsi-studio').resolve()
draft = 'draft' in args
views = args[1:]
chosen = [k for k in ('VX-07', 'Tidewatch') if k in views] or ['VX-07', 'Tidewatch']


def material(name, color, metal=0, roughness=.52):
    obj = bpy.data.materials.new(name)
    obj.use_nodes = True
    shader = obj.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = roughness
    return obj


def area(name, location, size, energy, color=(1, 1, 1), target=(0, 0, 0)):
    source = bpy.data.lights.new(name, 'AREA')
    source.shape = 'RECTANGLE'
    source.size, source.size_y = size
    source.energy, source.color = energy, color
    lamp = bpy.data.objects.new(name, source)
    studio.objects.link(lamp)
    lamp.location = location
    lamp.rotation_euler = (Vector(target)-lamp.location).to_track_quat('-Z', 'Y').to_euler()
    return lamp


def frame_camera(name, eye, look, lens):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    obj = bpy.data.objects.new(name, data)
    studio.objects.link(obj)
    obj.location = eye
    obj.rotation_euler = (Vector(look)-obj.location).to_track_quat('-Z', 'Y').to_euler()
    obj.data.display_size = .65
    return obj


def key_camera(camera, keys):
    for f, eye, target, lens in keys:
        camera.location = eye
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.lens = lens
        camera.keyframe_insert(data_path='location',frame=f)
        camera.keyframe_insert(data_path='rotation_euler',frame=f)
        camera.data.keyframe_insert(data_path='lens',frame=f)


def background(color,strength):
    world = bpy.data.worlds.new('Environment')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (*color, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = strength
    sc.world = world


def scene_mesh(name, vertices, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    studio.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def setup_jet():
    background((.34,.43,.54),.33)
    for mat in bpy.data.materials:
        if mat.name=='Ceramic pearl':
            bsdf=mat.node_tree.nodes.get('Principled BSDF')
            bsdf.inputs['Coat Weight'].default_value = .41
            bsdf.inputs['Coat Roughness'].default_value = .174
        if mat.name in {'Satin titanium','Polished steel','Cold rolled vanes','Hot section alloy','Blued steel'}:
            nodes,links = mat.node_tree.nodes,mat.node_tree.links
            bsdf=nodes.get('Principled BSDF')
            value=bsdf.inputs['Roughness'].default_value
            coord=nodes.new('ShaderNodeTexCoord')
            coord.location=(-970,180)
            tex=nodes.new('ShaderNodeTexNoise')
            tex.location=(-708,180)
            tex.inputs['Scale'].default_value=165
            tex.inputs['Detail'].default_value=2.1
            tex.name='Micro finish'
            links.new(coord.outputs['Object'],tex.inputs[0])
            grain=nodes.new('ShaderNodeMapRange')
            grain.location=(-461,168)
            grain.inputs['To Min'].default_value=value-.083
            grain.inputs['To Max'].default_value=value+.067
            links.new(tex.outputs['Fac'],grain.inputs['Value'])
            links.new(grain.outputs[0],bsdf.inputs['Roughness'])
            bump=nodes.new('ShaderNodeBump')
            bump.location=(-457,-139)
            bump.inputs['Strength'].default_value=.116
            bump.inputs['Distance'].default_value=.0029
            links.new(tex.outputs['Fac'],bump.inputs['Height'])
            links.new(bump.outputs[0],bsdf.inputs['Normal'])
    cyc=material('Indigo paper',(.019,.031,.058),.26,.496)
    section=[(-44,-3.54),(4,-3.54)]
    for i in range(21):
        a=radians(i*90/20)
        section.append((6+7*sin(a),3.46-7*cos(a)))
    section.append((13,24))
    verts=[(x,y,z) for y,z in section for x in [-54,54]]
    sweep=scene_mesh('Sweep',verts,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(section)-1)],cyc)
    sweep.rotation_euler.z=radians(23)
    for p in sweep.data.polygons:
        p.use_smooth=True
    area('Key / silk',(-3,-3.4,6.43),(8.7,3.22),1030,(1,.913,.814))
    area('Crown strip',(1,1.22,6.1),(9.82,.711),779,(.686,.84,1))
    area('Long rim',(1.31,4.17,2.34),(11,1.32),1707,(.369,.611,1))
    area('Intake card',(-6.65,-1.12,.95),(1.25,4.31),513,(.739,.85,1),(-2.8,0,0))
    area('Blade edge',(-6.84,2.29,-.7),(1.05,3.9),333,(.77,.847,1),(-2.51,0,0))
    area('Engine kicker',(4.51,-2.53,2.46),(1.2,3.1),577,(1,.523,.232),(1.72,0,0))
    area('Fill',(-.682,-4.85,-1.31),(7.1,.52),434,(.381,.611,1))
    area('Separation',(3.97,3.98,-1.27),(4.1,.976),643,(.484,.662,1))
    area('Halo',(-.6,6.33,2.7),(8,5),2706,(.184,.452,.932),(-4.4,11.7,.4))
    cam=frame_camera('01 Product film',(-9,-9,3),(0,0,0),60)
    key_camera(cam,[
        (0,(-10.798,-9.29,3.629),(-.73,0,-.321),58.8),
        (57,(-8.156,-11.736,2.87),(-.481,0,-.243),58.1),
        (131,(-4.06,-21.934,3.581),(-.59,0,-.11),49),
        (164,(-1.12,-22.057,3.261),(-.255,0,-.094),49),
        (239,(-7.97,-11.667,2.186),(-.47,0,-.277),58.1),
        (288,(-10.798,-9.29,3.629),(-.73,0,-.321),58.8),
    ])
    sc.camera=cam
    frame_camera('02 Fan / front',(-12.63,-.74,.32),(-2.7,0,0),98)
    frame_camera('03 Exhaust',(9.671,-7.864,1.42),(.695,0,-.21),52)
    frame_camera('04 Wiring / macro',(-1.26,-6.82,1.92),(0,0,.192),55)
    for n,t in [('Ignition',0),('Spool down',34),('Separate',68),('Inspection',132),('Reassembly',170),('Run up',230)]:
        sc.timeline_markers.new(n,frame=t)
    sc.frame_set(145)
    assert abs(bpy.data.objects['Upper half'].matrix_world.translation.z - 1.36) < .01
    assert bpy.data.objects['01 Inlet cowling'].location.x < -3
    sc.frame_set(0)
    assert abs(bpy.data.objects['01 Inlet cowling'].location.x) < .001
    return [(0,'jet-studio'),(145,'jet-parts')]

def setup_island():
    import numpy as np
    background((.52,.739,1),.798)
    sun_data=bpy.data.lights.new('Morning','SUN')
    sun_data.energy=2.65
    sun_data.angle=radians(6.2)
    sun_data.color=1,.884,.719
    sun=bpy.data.objects.new('Morning',sun_data)
    studio.objects.link(sun)
    sun.location=(-13,-9.5,18.37)
    sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
    area('Sunlight',(-12,-9,21),(16,13),2518,(1,.91,.767),(0,0,2))
    area('Coast rim',(10,14,16),(15,11),4954,(.649,.882,1),(2,2,3))
    area('Village bounce',(0,-13,9),(21,9),1867,(.936,.92,1))
    mat=material('Sea / foam',(.042,.587,.821),.024,.276)
    bsdf=mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Specular IOR Level'].default_value=.258
    # Bake broad shallow-water colours into an embedded image. Micro ripples are procedural.
    n=1536
    z,x=np.mgrid[-32:32:complex(n),-32:32:complex(n)]
    d=np.full_like(x,99)
    for cx,cz,rx,rz in [
        (-2.35,3.19,5.25,2.92),(-6.5,-3,4.61,4.16),(6.95,-1.92,4.16,4.26),(8.98,3.41,2.84,2.23),(-11.57,-.12,1.87,2.18),
        (-12,5,1.09,1.12),(-10,6,.51,.49),(4.35,5.63,.86,.96),(4.7,6.86,.53,.5),
        (13,-1.8,.99,.84),(14,-2.6,.74,.79),(13.4,6,1.16,1.06),(-5.6,8,.46,.47)]:
        d=np.minimum(d,(np.hypot((x-cx)/rx,(-z-cz)/rz)-1.08)*min(rx,rz))
    d+=.119*np.sin(x*3+np.sin(z*4))+.072*np.sin(z*5+.88*np.cos(x*9))+.036*np.cos(x*4+z*17)
    current=np.sin(1.46*x+6.77*z+.758*np.sin(x*3+z*.205)+np.cos(x*.76+z*.81)*2.69+.82*np.sin(z*4.15+x*.48))
    current+=.42*np.sin(2.211*x+3.14*z+2.78*np.cos(z*2.57+x*.185))
    current*=np.clip(1-(np.abs(z)-11)/16,0,1)
    v=np.clip((d+.25)/6.4,0,1)**.73
    rgb=(1-v[...,None])*[.028,.862,.696]+v[...,None]*[.014,.277,.564]
    wave=np.clip((.193-d)*10,0,1)+np.clip(np.cos(d*7.5+.35*current)-.8,0,1)*np.clip(1.36-d,0,1)*2.85
    rgba=np.ones((n,n,4),dtype=np.float32)
    rgba[:,:,:3]=np.minimum(1,rgb*(1+.063*current[...,None])+.91*wave[...,None])
    image=bpy.data.images.new('Tide chart',n,n,alpha=False,float_buffer=False)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(rgba.flatten())
    image.pack()
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=image
    tex.extension='EXTEND'
    tex.location=(-480,380)
    links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
    coord=nodes.new('ShaderNodeTexCoord')
    coord.location=(-1300,220)
    mapping=nodes.new('ShaderNodeMapping')
    mapping.location=(-1010,160)
    mapping.inputs['Scale'].default_value=(5,5,1)
    mapping.inputs['Location'].default_value=(-2,-2,0)
    links.new(coord.outputs['Generated'],mapping.inputs['Vector'])
    links.new(mapping.outputs['Vector'],tex.inputs['Vector'])
    tex_noise=nodes.new('ShaderNodeTexNoise')
    tex_noise.location=(-713,-116)
    tex_noise.inputs['Scale'].default_value=144
    tex_noise.inputs['Detail'].default_value=2
    links.new(mapping.outputs['Vector'],tex_noise.inputs['Vector'])
    bump=nodes.new('ShaderNodeBump')
    bump.location=(-417,-102)
    bump.inputs['Strength'].default_value=.177
    bump.inputs['Distance'].default_value=.058
    links.new(tex_noise.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs[0],bsdf.inputs['Normal'])
    scene_mesh('Tidal water',[(-160,-160,0),(160,-160,0),(160,160,0),(-160,160,0)],[(0,1,2,3)],mat)
    cam=frame_camera('01 Harbor approach',(3,-40,23),(0,0,3),52)
    key_camera(cam,[
        (0,(1.5,-40,25),(-.65,0,4.287),41.74),
        (198,(6.43,-40,25.7),(-.14,0,4.23),42.46),
        (280,(8.62,-37,25.7),(.04,0,4.15),41.82),
        (480,(16,-35.47,25.13),(.64,.44,4.11),40.71)
    ])
    sc.camera=cam
    frame_camera('02 Fisher cottages',(-1.61,-16.8,6.598),(-2.1,-3.976,2.127),41)
    frame_camera('03 Beacon',(11.774,-10.521,11.19),(7.92,3.337,8.94),36)
    for n,t in [('Dock',0),('Oil',85),('Windmill',205),('Bridge',247),('Lighthouse',450)]:
        sc.timeline_markers.new(n,frame=t)
    sc.frame_set(453)
    assert abs(bpy.data.objects['Keeper'].location.z-5.46)<.01
    sc.frame_set(11)
    return [(11,'island-studio'),(325,'island-crossing')]


for project in chosen:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=24
    sc.render.engine='CYCLES'
    sc.cycles.samples=6 if draft else 80
    sc.cycles.max_bounces=6
    sc.cycles.use_denoising=True
    sc.cycles.use_adaptive_sampling=True
    sc.cycles.adaptive_threshold=.022
    sc.render.resolution_x=960 if draft else 2400
    sc.render.resolution_y=540 if draft else 1350
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=-.138 if project=='VX-07' else .16
    bpy.ops.import_scene.gltf(filepath=str(folder/(project+'.glb')))
    assert len(bpy.data.actions)==1
    action=bpy.data.actions[0]
    sc.frame_start,sc.frame_end=map(int,action.frame_range)
    sc.name=project
    studio=bpy.data.collections.new('Studio | cameras and lighting')
    sc.collection.children.link(studio)
    renders=setup_jet() if project=='VX-07' else setup_island()
    if project=='Tidewatch':
        sc.view_settings.view_transform='Khronos PBR Neutral'
        sc.view_settings.look='None'
        sc.view_settings.exposure=-.43
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                space=a.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=6
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL' if project=='VX-07' else 'VERTEX'
                space.shading.show_cavity=True
                space.shading.cavity_type='BOTH'
    sc.render.filepath='//frames/'+project+'-'
    bpy.context.preferences.filepaths.save_version=0
    if not draft:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder/(project+'.blend')),compress=True)
    for f,name in renders:
        sc.frame_set(f)
        sc.render.filepath=str(folder/(name+('-draft' if draft else '')+'.png'))
        print('Rendering',sc.render.filepath,flush=True)
        bpy.ops.render.render(write_still=True)

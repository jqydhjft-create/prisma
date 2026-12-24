"""Reopen the saved .blend files to check animation, materials, cameras and packed data."""
import sys
from pathlib import Path
import bpy
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
path = Path(args[0] if args else '../Lvsi-studio').resolve()
for title, length in [('VX-07', 288), ('Tidewatch', 480)]:
    bpy.ops.wm.open_mainfile(filepath=str(path/(title+'.blend')), load_ui=False)
    sc = bpy.context.scene
    assert sc.camera and sc.render.fps == 24 and (sc.frame_start, sc.frame_end) == (0, length)
    assert sc.render.engine == 'CYCLES'
    assert sc.render.resolution_x == 2400
    assert len(sc.timeline_markers) >= 5
    for image in bpy.data.images:
        if image.source == 'FILE' and image.filepath:
            assert image.packed_file, image.name
    assert not bpy.data.libraries
    items = bpy.data.objects
    if title=='VX-07':
        assert len([obj for obj in items if obj.name.startswith('Nozzle petal')])==18
        assert len([obj for obj in items if obj.type=='LIGHT'])>=7
        sc.frame_set(0)
        a=items['Fan rotor'].rotation_quaternion.copy()
        assert abs(items['06 Exhaust'].location.x)<.001
        sc.frame_set(15)
        assert a.rotation_difference(items['Fan rotor'].rotation_quaternion).angle>.1
        sc.frame_set(145)
        assert items['01 Inlet cowling'].location.x < -3.45
        assert items['06 Exhaust'].location.x > 3.31
        assert items['Upper half'].matrix_world.translation.z>1.35
        sc.frame_set(288)
        assert abs(items['06 Exhaust'].location.x)<.001
        assert abs(items['Lower half'].matrix_world.translation.z)<.001
    else:
        assert bpy.data.images.get('Tide chart').packed_file
        sc.frame_set(0)
        assert abs(items['Keeper'].location.z-.57)<.01
        assert items['Lamp oil / village'].scale.x>.9
        sc.frame_set(129)
        assert items['Lamp oil / carried'].scale.x>.6
        assert items['Lamp oil / village'].scale.x<.01
        assert abs(items['East pivot'].rotation_quaternion.y)>.25
        sc.frame_set(256)
        assert abs(items['East pivot'].rotation_quaternion.y)<.01
        sc.frame_set(480)
        assert items['Lamp oil / carried'].scale.x<.01
        assert abs(items['Keeper'].location.z-5.46)<.01
    print(title,'reopened and verified',len(items),'objects',len(bpy.data.actions),'actions')

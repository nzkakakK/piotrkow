"""Plik .blend -> GLB dla tools/auta.py: materiał dostaje nazwę „obiekt.materiał”, a materiały wspólne dla przodu, tyłu i szyb dzielą się według położenia.
Użycie: python blend_glb.py <plik.blend> <katalog wyjścia> <id>. Wymaga modułu bpy. Skrypty zapisane w pliku nie są uruchamiane."""
import bpy, sys, os
src, out, nr = sys.argv[1:4]
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)
POMIN = {'m3e46': ('logo', 'plates'), 'supra80': ('jpnumberplate',)}.get(nr, ())
# podział: (obiekt, materiał, warunek na środek ściany w układzie świata, przyrostek)
DZIEL = {'supra80': [('Cube.001', 'tail lights', lambda p: p.y < 0, 'przod'), ('Cube.011', 'glass', lambda p: p.y < -2.6 or p.y > 6.1 or p.z < 2.55, 'klosz')]}.get(nr, [])
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o.name.startswith(POMIN): bpy.data.objects.remove(o); continue
    bpy.context.view_layer.objects.active = o; o.data = o.data.copy(); W = o.matrix_world
    for m in list(o.modifiers): bpy.ops.object.modifier_apply({'object': o}, modifier=m.name) if 0 else None
    for s in o.material_slots:
        if s.material: n = s.material.name; s.material = s.material.copy(); s.material.name = o.name + '.' + n; s.material['stary'] = n
    for ob, mt, war, pr in DZIEL:
        if o.name != ob: continue
        i = next(k for k, s in enumerate(o.material_slots) if s.material and s.material['stary'] == mt); q = o.material_slots[i].material.copy(); q.name = f'{ob}.{mt}.{pr}'; o.data.materials.append(q); j = len(o.data.materials) - 1; n = 0
        for p in o.data.polygons:
            if p.material_index == i and war(W @ p.center): p.material_index = j; n += 1
        print('podział', ob, mt, pr, n)
os.makedirs(out, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out + '/m.glb', export_format='GLB', export_apply=True, export_animations=False, export_yup=True)

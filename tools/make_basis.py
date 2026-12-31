"""Rebuild the blank numeric layout. This is only a maintainer tool.

No existing model is read. A procedurally authored blank model is exported
with the public PSD2Live 3.9.1 libraries installed by the developer. The
browser fills only our named, fixed-length warp fields. The SDK and exporter
are not part of the site.
"""
import argparse
import base64
import itertools
import json
import os
import subprocess
import uuid
import zlib
from pathlib import Path

import jpype as jp
import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def schema(letter, free):
    variant = "OnePic.freeSpec" if free else "OnePic.letterSpec" if letter else "OnePic.spec"
    script = f"for(const n of ['rig','hands','skeleton','bodyrig'])require('./src/'+n);process.stdout.write(JSON.stringify({variant}))"
    return json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))


def start(app):
    """app is the unpacked application folder, not the jar subdirectory."""
    jars = list((app / 'app').glob('*.jar'))
    if not jars:
        raise FileNotFoundError('Expected an app subdirectory with the PSD2Live 3.9.1 jars')
    win = app / 'runtime/bin'
    if (win / 'server/jvm.dll').is_file():
        os.environ['PATH'] = str(win) + os.pathsep + os.environ.get('PATH', '')
        vm = str(win / 'server/jvm.dll')
    else:
        vm = jp.getDefaultJVMPath()
    jp.startJVM(vm, '-Xmx1g', '-Djava.awt.headless=true', '-Dfile.encoding=UTF-8',
                classpath=[str(j) for j in jars], convertStrings=True)


J = jp.JClass
F, I, B = jp.JFloat, jp.JInt, jp.JBoolean


def model_class(name):
    return J('org.umamo.runtime.model.' + name)


def new(typ, *args):
    # Kotlin value-class constructors have a trailing marker on the JVM.
    for c in typ.class_.getConstructors():
        if c.getParameterCount() == len(args)+1 and 'DefaultConstructorMarker' in str(c):
            return c.newInstance(*args, None)
    raise TypeError(typ)


def seq(items=()):
    res = J('java.util.ArrayList')()
    for item in items:
        res.add(item)
    return res


def floats(a):
    return jp.JArray(F)(np.asarray(a, dtype='<f4').ravel())


def ints(a):
    return jp.JArray(I)(np.asarray(a, dtype='<i4').ravel())


def uid(key):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'OnePicLive/' + key))


def form(axes, fn, kind):
    M = model_class
    channels = seq(new(M('KeyformAxis'), 'Param'+k, floats(values)) for k, values in axes)
    cells = seq()
    for number, index in enumerate(itertools.product(*(range(len(v)) for _, v in axes))):
        cells.add(M('KeyformCell')(ints(index), kind(fn(number))))
    return M('KeyformGrid')(channels, cells)


def grid(nx, ny):
    return np.stack(np.meshgrid(np.linspace(0, 1, nx+1),
                                np.linspace(0, 1, ny+1)), -1).reshape(-1, 2)


def geometry(m, spec):
    nx, ny = m['nx'], m['ny']
    p = grid(nx, ny)
    indices = np.arange((nx+1)*(ny+1)).reshape(ny+1, nx+1)[:-1, :-1].ravel()
    tri = np.column_stack([indices, indices+nx+1, indices+1,
                           indices+1, indices+nx+1, indices+nx+2])
    page, x, y, w, h = m['uv']
    uv = p * [w, h] + [x, y]
    if m['id'] == 'Portrait':
        a, b, c, d = spec['span']
        p = (p * spec['size'] - [a, b]) / [c, d]
    return p, uv, tri


def puppet(spec, controls):
    M = model_class
    white, black = M('ColorRgb')(1, 1, 1), M('ColorRgb')(0, 0, 0)
    empty = M('ChannelGrids')(J('java.util.HashMap')())
    params = seq(new(M('Parameter'), 'Param'+k, k, F(lo), F(hi), F(default),
                     M('ParameterKind').NORMAL, B(False), None)
                 for k, (lo, hi, default) in spec['ids'].items())
    warps, draw, art, tiles = seq(), seq(), seq(), seq()
    for n in spec['tree']:
        forms = form(n['axes'], lambda i: floats(controls[n['id']][i]), M('WarpLatticeForm'))
        warps.add(new(M('Deformer$Warp'), n['id'], n['id'], n['parent'], 'PartPortrait',
                      I(n['ny']), I(n['nx']), B(True), forms, empty, F(1), white, black,
                      B(True), B(True), B(True), seq()))
    draw_ids = []
    for j, m in enumerate(spec['layers']):
        name = m['id']
        did = 'ArtMesh_' + name
        draw_ids.append(did)
        tex_id = uid(name)
        p, uv, tri = geometry(m, spec)
        page, x, y, w, h = m['uv']
        side = 2048 if page == 0 else 1024
        tx, ty, width, height = [round(z*side) for z in (x, y, w, h)]
        art.add(M('ArtSourceLayer')(name, name, '', tx, ty, width, height, True,
                                    True, None, False, False, False))
        tiles.add(new(M('AtlasTile'), tex_id, name, I(width), I(height),
                      M('AtlasPlacement')(page, tx, ty, 1, 1, 0),
                      new(M('SourceLayerRef'), uid('source'), name, B(False)), B(False), None))
        geo = M('DrawableMesh')(floats(p), floats(uv), ints(tri))
        shape = form([], lambda i: floats(np.zeros_like(p)), M('MeshDeltaForm'))
        channels, opacity = empty, 1
        if m['fade']:
            axis, keys, values = m['fade']
            opacity = values[keys.index(spec['ids'][axis][2])]
            mapping = J('java.util.HashMap')()
            mapping.put(M('FormChannel').OPACITY,
                        form([(axis, keys)], lambda i: F(values[i]), M('ChannelValue$Scalar')))
            channels = M('ChannelGrids')(mapping)
        draw.add(new(M('Drawable'), did, name, m['parent'], M('BlendMode').Normal, seq(),
                     geo, shape, channels, F(100+j*4), F(opacity), white, black,
                     B(False), M('AlphaBlendMode').Over, B(False), B(True), B(True),
                     None, I(page), tex_id, seq(), ''))
    children = seq(new(M('OrgChild$Drawable'), x) for x in reversed(draw_ids))
    part = new(M('Part'), 'PartPortrait', 'Portrait', children, B(True), B(False), B(True),
               M('PartGroupMode$PassThrough').INSTANCE, I(500), empty, M('PartComposite')(), seq())
    tree = seq(new(M('ParameterNode$Param'), 'Param'+k) for k in spec['ids'])
    render = new(M('RenderGroup'), None, I(500),
                 seq(new(M('RenderDrawable'), x) for x in draw_ids), empty, M('PartComposite')())
    pages = 1 + max(m['uv'][0] for m in spec['layers'])
    atlas = M('PuppetAtlas')(seq(M('AtlasPage')(s, s) for s in [2048] + [1024]*(pages-1)),
                              tiles, True, M('AtlasComposition')(1, 5))
    source = new(M('ArtSource'), uid('source'), 'Portrait.psd', 'Portrait.psd', 'psd',
                 art, None, None)
    s = spec['size']
    return new(M('PuppetModel'), params, seq([part]), warps, draw,
               seq([new(M('OrgChild$Part'), 'PartPortrait')]), '__RootPart__',
               seq(), render, seq(), tree, F(s), F(s), F(s/2), F(-s/2), None,
               M('RuntimeTarget').Cubism50, B(False), atlas, seq([source]), seq(), seq())


def emit(spec, values):
    model = puppet(spec, values)
    writer = J('org.umamo.interop.moc3.export.Moc3Export').INSTANCE
    version = J('org.umamo.format.moc3.moc.MocVersion').V50
    callback = jp.JProxy('kotlin.jvm.functions.Function2', dict(invoke=lambda _, coords: coords))
    result = writer.write(model, version, callback, J('org.umamo.interop.moc3.Moc3ExportOptions')())
    if 'notices=[]' not in str(result.getSecond()):
        raise ValueError(str(result.getSecond()))
    return bytes(result.getFirst())


def sample(spec, offset):
    # Distinct tame test lattices. The values are overwritten, never shipped.
    controls = {}
    slot = 0
    for n in spec['tree']:
        count = int(np.prod([len(vals) for _, vals in n['axes']]))
        forms = controls[n['id']] = []
        for i in range(count):
            p = grid(n['nx'], n['ny'])
            p = (p * .97 + .008 + (slot+offset) * .000075)
            if not n['parent']:
                p = p*spec['span'][2] + spec['span'][0]
            forms.append(np.asarray(p, '<f4'))
            slot += 1
    return controls


def local_values(spec, groups):
    for n in spec['tree']:
        data = groups[n['id']]
        # The root is in canvas-centered units; nested grids use parent UV.
        yield n['id'], data if n['parent'] else [p/spec['size']-.5 for p in data]


def basis(spec):
    values = sample(spec, 0)
    full = emit(spec, values)
    data = bytearray(full)
    locations = {}
    for group, forms in local_values(spec, values):
        fields = locations[group] = []
        for lattice in forms:
            raw = lattice.tobytes()
            at = full.find(raw)
            if at < 0 or at % 4 or full.count(raw) != 1:
                raise ValueError(('Expected a distinct float field', group, at))
            data[at:at+len(raw)] = bytes(len(raw))
            fields.append(at // 4)
    # Prove we can reproduce a second, independently emitted model byte for byte.
    other = sample(spec, .5)
    check = bytearray(data)
    for group, forms in local_values(spec, other):
        for at, lattice in zip(locations[group], forms):
            check[at*4:at*4+lattice.nbytes] = lattice.tobytes()
    if bytes(check) != emit(spec, other):
        raise ValueError('Layout does not match a second export')
    return dict(schema=spec, slots=locations, length=len(data),
                deflate=base64.b64encode(zlib.compress(data, 9)).decode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app', type=Path, help='Folder containing app/*.jar and runtime/')
    parser.add_argument('--letter', action='store_true', help='Build the optional letter and hand topology')
    parser.add_argument('--free', action='store_true', help='Build the joint editor topology')
    args = parser.parse_args()
    start(args.app.resolve())
    result = basis(schema(args.letter, args.free))
    name = 'freeBasis' if args.free else 'handBasis' if args.letter else 'basis'
    text = '// Generated blank rig layout. Rebuild with tools/make_basis.py.\n'
    text += 'OnePic.'+name+'=' + json.dumps(result, separators=(',', ':')) + ';\n'
    (ROOT / ('src/'+name.lower()+'.js')).write_text(text, encoding='ascii', newline='\n')
    print('Blank layout:', result['length'], 'bytes;', len(text), 'bundled')

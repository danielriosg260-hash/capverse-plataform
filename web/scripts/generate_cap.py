"""Build CAPVERSE's original glTF pilot. Run with Python 3.12, standard library only."""
import json
import math as m
from pathlib import Path
import struct
import zlib

TAU = m.tau
materials = []
meshes = []
nodes = []
views = []
accessors = []
binary = bytearray()


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def mul(a, k):
    return tuple(x * k for x in a)


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def unit(a):
    return mul(a, 1 / max(1e-12, m.hypot(*a)))


def view(data, target=None):
    binary.extend(b"\0" * (-len(binary) % 4))
    entry = {"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)}
    if target:
        entry["target"] = target
    views.append(entry)
    binary.extend(data)
    return len(views) - 1


def accessor(values, width, bounds=False):
    floats = width != 1
    flat = [x for v in values for x in v] if floats else values
    code = "f" if floats else "H"
    entry = {"bufferView": view(struct.pack(f"<{len(flat)}{code}", *flat), 34962 if floats else 34963),
             "componentType": 5126 if floats else 5123, "count": len(values),
             "type": {1: "SCALAR", 2: "VEC2", 3: "VEC3"}[width]}
    if bounds:
        entry.update(min=[min(col) for col in zip(*values)], max=[max(col) for col in zip(*values)])
    accessors.append(entry)
    return len(accessors) - 1


class Geometry:
    def __init__(self):
        self.vertices, self.uv, self.indices = [], [], []

    def surface(self, cols, rows, point, uv=None, reverse=False):
        start = len(self.vertices)
        for j in range(rows + 1):
            for i in range(cols + 1):
                u, v = i / cols, j / rows
                self.vertices.append(point(u, v))
                self.uv.append(uv(u, v) if uv else (u, v))
        for j in range(rows):
            for i in range(cols):
                a = start + j * (cols + 1) + i
                b, c = a + 1, a + cols + 1
                faces = ((a, b, c), (b, c + 1, c))
                self.indices.extend(k for face in faces for k in (face[::-1] if reverse else face))

    def tube(self, points, radius, sides=7):
        frames = []
        for i, p in enumerate(points):
            tangent = unit(sub(points[min(i+1, len(points)-1)], points[max(i-1, 0)]))
            ref = (0, 1, 0) if abs(tangent[1]) < .85 else (0, 0, 1)
            normal = unit(cross(tangent, ref))
            frames.append((p, normal, cross(tangent, normal)))

        def point(u, v):
            p, a, b = frames[round(v * (len(points)-1))]
            return add(p, mul(add(mul(a, m.cos(u*TAU)), mul(b, m.sin(u*TAU))), radius))

        self.surface(sides, len(points) - 1, point)

    def emit(self, name, mat):
        normals = [(0., 0., 0.) for _ in self.vertices]
        for a, b, c in zip(self.indices[::3], self.indices[1::3], self.indices[2::3]):
            v = cross(sub(self.vertices[b], self.vertices[a]), sub(self.vertices[c], self.vertices[a]))
            for i in (a, b, c):
                normals[i] = add(normals[i], v)
        normalized = [unit(v) if m.hypot(*v) > 1e-12 else (0, 1, 0) for v in normals]
        attrs = {"POSITION": accessor(self.vertices, 3, True), "NORMAL": accessor(normalized, 3),
                 "TEXCOORD_0": accessor(self.uv, 2)}
        meshes.append({"name": name, "primitives": [{"attributes": attrs, "indices": accessor(self.indices, 1), "material": mat}]})
        nodes.append({"name": name, "mesh": len(meshes) - 1})


def material(name, color, roughness=.84, metal=0, weave=False, double=False):
    entry = {"name": name, "pbrMetallicRoughness": {"baseColorFactor": [*color, 1],
              "roughnessFactor": roughness, "metallicFactor": metal}, "doubleSided": double}
    if weave:
        entry["normalTexture"] = {"index": 0, "scale": .25}
    materials.append(entry)
    return len(materials) - 1


def crown(t, v, expansion=0):
    phi = .002 + (m.pi / 2 - .002) * v
    r = m.sin(phi) ** .78
    notch = .048 * m.exp(-((m.pi - abs(t)) / .365) ** 4) * v**4
    center = -.014 - .022 * (1-r)
    return ((.099 + expansion)*r*m.sin(t),
            .113*m.cos(phi)**1.13 + notch + .0025*v*m.cos(t),
            center + (.103 + expansion)*r*m.cos(t))


def brim(u, v, thickness=0):
    x = 2*u-1
    width = .095 + .014*m.sin(v*m.pi) - .018*v**4
    base_z = .087 - .082*abs(x)**2.4
    tip_z = .179 - .087*abs(x)**2.35
    return (x*width, .001 - .025*x*x*v - .011*v*v + thickness, base_z+(tip_z-base_z)*v)


def curve(fn, steps=24):
    return [fn(i/steps) for i in range(steps+1)]


def oval_box(name, mat, center, size, radius):
    geo = Geometry()
    # Superellipse makes each edge and corner round without a disconnected bevel.
    def point(u, v):
        t, ph = u*TAU, (v-.5)*(m.pi-.004)
        def rounded(value):
            return m.copysign(abs(value)**radius, value)
        f = rounded(m.cos(ph))
        x, y, z = size
        return add(center, (x*f*rounded(m.sin(t)), y*rounded(m.sin(ph)), z*f*rounded(m.cos(t))))
    geo.surface(28, 16, point)
    geo.emit(name, mat)


crown_mat = material("mat_crown", (.03, .037, .052), weave=True, double=True)
brim_mat = material("mat_brim", (.022, .029, .042), weave=True)
button_mat = material("mat_button", (.03, .037, .052), weave=True)
strap_mat = material("mat_strap", (.026, .032, .042), weave=True)
thread = material("mat_stitching", (.047, .055, .069), .94)
hardware = material("mat_hardware", (.12, .14, .17), .4, .66)
logo_mat = material("mat_logo", (.48, .54, .59), .93)
band_mat = material("mat_inner_band", (.035, .04, .055), .97, double=True)

for panel in range(6):
    start = -m.pi + panel*TAU/6
    geo = Geometry()
    geo.surface(22, 32, lambda u, v: crown(start+u*TAU/6, v),
                lambda u, v: ((panel+u)/6, v), reverse=True)
    geo.emit(f"crown_panel_{panel+1:02}", crown_mat)

geo = Geometry()
geo.surface(48, 22, lambda u,v: brim(u,v,.0022), reverse=True)
geo.surface(48, 22, lambda u,v: brim(u,v,-.0022))
for end in (0,1):
    geo.surface(48, 2, lambda u,v,edge=end: brim(u,edge,.0022-.0044*v), reverse=end == 1)
    geo.surface(22, 2, lambda u,v,edge=end: brim(edge,u,.0022-.0044*v), reverse=end == 0)
geo.emit("brim", brim_mat)
oval_box("top_button", button_mat, (0,.113,-.036), (.008,.0038,.008), .83)
oval_box("back_strap", strap_mat, (0,.012,-.111), (.037,.007,.0038), .31)

geo = Geometry()
for x in (-.012,.012):
    geo.tube([(x,.006,-.116),(x,.020,-.116)], .00165)
for y in (.006,.020):
    geo.tube([(-.012,y,-.116),(.012,y,-.116)], .00165)
geo.emit("buckle", hardware)

geo = Geometry()
geo.surface(108, 4, lambda u,v: crown(-m.pi+u*TAU, .965+.035*v, -.004))
geo.emit("inner_band", band_mat)

geo = Geometry()
for seam in range(6):
    angle = -m.pi + seam*TAU/6
    for delta in (-.024,.024):
        for stitch in range(23):
            v = .10 + stitch*.038
            geo.tube([crown(angle+delta, v, .00085), crown(angle+delta, v+.025, .00085)], .00043, 5)
for row in (.48,.62,.76,.89):
    for stitch in range(32):
        u = .06+stitch*.028
        geo.tube([brim(u,row,.00265),brim(u+.018,row,.00265)], .00039, 5)
geo.tube(curve(lambda u: brim(u,1,.00055), 46), .00125)
geo.emit("stitching", thread)

geo = Geometry()
for panel in range(6):
    t = -m.pi+(panel+.5)*TAU/6
    geo.tube(curve(lambda u: crown(t+.029*m.sin(TAU*u), .58+.020*m.cos(TAU*u), .00125), 20), .00102)
geo.emit("eyelets", thread)

geo = Geometry()
# A small original chevron follows the curvature of the front panels.
for points in [[(-.17,.56),(-.28,.63),(-.05,.76)],[(.15,.56),(.04,.63),(.26,.76)]]:
    for (t0,v0),(t1,v1) in zip(points,points[1:]):
        geo.tube(curve(lambda u: crown(t0+(t1-t0)*u,v0+(v1-v0)*u,.0023), 12), .00155)
geo.emit("front_logo", logo_mat)
nodes.append({"name": "avatar_anchor", "translation": [0, 0, -.014]})

def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def weave_png():
    n = 128
    pixels = bytearray()
    for y in range(n):
        pixels.append(0)
        for x in range(n):
            dx = .095*m.sin(TAU*(x-y)/8) + .055*m.sin(TAU*x/4)
            dy = -.095*m.sin(TAU*(x-y)/8) + .055*m.sin(TAU*y/4)
            pixels.extend(round(127.5+127.5*c) for c in unit((dx,dy,1)))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR",struct.pack(">IIBBBBB",n,n,8,2,0,0,0)) + chunk(b"IDAT", zlib.compress(pixels,9)) + chunk(b"IEND",b"")


texture = view(weave_png())
binary.extend(b"\0" * (-len(binary)%4))
gltf = {"asset":{"version":"2.0","generator":"CAPVERSE procedural pilot"}, "scene":0,
        "scenes":[{"name":"Urban Cap Classic pilot","nodes":list(range(len(nodes)))}],
        "nodes":nodes,"meshes":meshes,"materials":materials,"accessors":accessors,
        "buffers":[{"byteLength":len(binary)}],"bufferViews":views,
        "images":[{"name":"twill_normal","bufferView":texture,"mimeType":"image/png"}],
        "textures":[{"source":0}]}
header = json.dumps(gltf,separators=(",",":")).encode()
header += b" " * (-len(header)%4)
payload = struct.pack("<I4s",len(header),b"JSON")+header+struct.pack("<I4s",len(binary),b"BIN\0")+binary
output = Path(__file__).resolve().parents[1]/"public/models/caps/pilot.glb"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_bytes(struct.pack("<4sII",b"glTF",2,12+len(payload))+payload)
print(f"{output.name}: {output.stat().st_size} bytes, {len(meshes)} meshes, "
      f"{sum(accessors[p['indices']]['count']//3 for mesh in meshes for p in mesh['primitives'])} triangles")

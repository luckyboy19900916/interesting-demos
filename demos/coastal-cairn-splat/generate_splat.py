#!/usr/bin/env python3
"""《岬角石冢 · Coastal Cairn》 — an original, deterministic miniature.

MIT License
Copyright (c) 2026 D12 Coastal Cairn contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

No photographs, captures, pretrained models, imported geometry, textures, or
third-party assets are used. All geometry, materials and lighting below are
analytic constructions. Lighting is baked sRGB artwork, not captured radiance.
The output is the headerless antimatter15 32-byte splat interchange format;
it is synthetic Gaussian geometry, not a trained photogrammetry reconstruction.

Run: python3 generate_splat.py
Only Python's standard library is required. No command-line dependencies.
"""

import math
import struct
import random
import json
import hashlib
from pathlib import Path


SEED = 20261202
TAU = math.tau
GOLDEN = math.pi * (3.0 - math.sqrt(5.0))
RECORD = struct.Struct('<3f3f4B4B')
ROOT = Path(__file__).resolve().parent
BEACON = (-0.15, 2.105, -0.10)
MIT = __doc__.split('MIT License\n', 1)[1].split('\n\nNo photographs', 1)[0]


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def mul(a, k):
    return tuple(x * k for x in a)


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def cross(a, b):
    return (a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2],
            a[0]*b[1] - a[1]*b[0])


def unit(a):
    length = math.sqrt(dot(a, a))
    if length < 1e-12:
        raise ValueError('Degenerate orientation')
    return mul(a, 1.0 / length)


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def mix(a, b, t):
    return tuple(x*(1-t) + y*t for x, y in zip(a, b))


def matrix_to_quaternion(x, y, z):
    m = ((x[0], y[0], z[0]), (x[1], y[1], z[1]), (x[2], y[2], z[2]))
    tr = m[0][0] + m[1][1] + m[2][2]
    if tr > 0:
        s = math.sqrt(tr + 1.) * 2
        q = (s/4, (m[2][1]-m[1][2])/s, (m[0][2]-m[2][0])/s,
             (m[1][0]-m[0][1])/s)
    else:
        i = max(range(3), key=lambda k: m[k][k])
        j, k = (i+1) % 3, (i+2) % 3
        s = math.sqrt(1. + m[i][i] - m[j][j] - m[k][k]) * 2
        xyz = [0., 0., 0.]
        xyz[i], xyz[j], xyz[k] = s/4, (m[j][i]+m[i][j])/s, (m[k][i]+m[i][k])/s
        q = ((m[k][j]-m[j][k])/s, *xyz)
    q = unit(q)
    return tuple(-v for v in q) if q[0] < 0 else q


def quaternion(normal, spin=0.0):
    """Local Y follows normal/tangent; X,Z form a right-handed tangent frame."""
    y = unit(normal)
    ref = (0., 0., 1.) if abs(y[2]) < .9 else (1., 0., 0.)
    x = unit(cross(y, ref))
    z = cross(x, y)
    x, z = add(mul(x, math.cos(spin)), mul(z, math.sin(spin))), add(
        mul(x, -math.sin(spin)), mul(z, math.cos(spin)))
    return matrix_to_quaternion(x, y, z)


def frame_quaternion(u_axis, normal):
    """Right-handed tangent frame: local X = u_axis, local Y = normal, local Z = cross(X, Y)."""
    y = unit(normal)
    proj = sub(u_axis, mul(y, dot(u_axis, y)))
    if dot(proj, proj) < 1e-12:
        return quaternion(y, 0.0)
    x = unit(proj)
    z = cross(x, y)
    return matrix_to_quaternion(x, y, z)


class Diorama:
    def __init__(self):
        self.rng = random.Random(SEED)
        self.splats = []
        self.parts = {}
        self.part = None
        self.max_quaternion_error = 0.

    def begin(self, name):
        self.part = name
        self.parts[name] = 0

    def _push(self, p, scales, color, alpha, q):
        values = (*p, *scales, *q)
        if not all(math.isfinite(v) for v in values):
            raise ValueError('Non-finite Gaussian')
        if not all(.008 <= s <= .45 for s in scales):
            raise ValueError('Scale out of range: ' + repr(scales))
        error = abs(math.sqrt(dot(q, q)) - 1)
        if error >= 1e-5 or q[0] < 0:
            raise ValueError('Invalid quaternion')
        self.max_quaternion_error = max(error, self.max_quaternion_error)
        rgba = tuple(int(clamp(round(v), 0, 255)) for v in (*color, alpha))
        rot = tuple(int(clamp(round(v*128 + 128), 0, 255)) for v in q)
        self.splats.append((tuple(p), tuple(scales), rgba, rot))
        self.parts[self.part] += 1

    def emit(self, p, scales, color, alpha=245, normal=(0, 1, 0), spin=0.):
        self._push(p, scales, color, alpha, quaternion(normal, spin))

    def emit_aligned(self, p, scales, color, alpha, u_axis, normal):
        self._push(p, scales, color, alpha, frame_quaternion(u_axis, normal))

    def quad_grid(self, p00, p10, p11, p01, nu, nv, base, overlap=.58, thick=.0105,
                  moss=False, grain=False, ao_v=0.0, darken=1.0, alpha=254, warm=1.0,
                  edge_trim=.66):
        """Regular deterministic grid of tightly overlapped face-aligned surfels.
        Insets and trims boundary surfels so 3-sigma Gaussian tails terminate cleanly
        at architectural edges with zero protruding whiskers or Poisson holes.
        """
        for j in range(nv):
            if nv >= 2 and j == 0:
                v, sv_mul = .62 / nv, edge_trim
            elif nv >= 2 and j == nv - 1:
                v, sv_mul = (nv - .62) / nv, edge_trim
            else:
                v, sv_mul = (j + .5) / nv, 1.0
            row0 = mix(p00, p01, v)
            row1 = mix(p10, p11, v)
            for i in range(nu):
                if nu >= 2 and i == 0:
                    u, su_mul = .62 / nu, edge_trim
                elif nu >= 2 and i == nu - 1:
                    u, su_mul = (nu - .62) / nu, edge_trim
                else:
                    u, su_mul = (i + .5) / nu, 1.0
                p = mix(row0, row1, u)
                du = sub(row1, row0)
                col0 = mix(p00, p10, u)
                col1 = mix(p01, p11, u)
                dv = sub(col1, col0)
                lu = math.sqrt(dot(du, du))
                lv = math.sqrt(dot(dv, dv))
                n = unit(cross(du, dv))
                su = clamp((lu / nu) * overlap * su_mul, .0082, .062)
                sv = clamp((lv / nv) * overlap * sv_mul, .0082, .062)
                color = self.shade(base, p, n, moss=moss, warm=warm)
                if ao_v > 0.0:
                    edge = abs(v - .5) * 2.0
                    if edge > .68:
                        color = mul(color, 1.0 - ao_v * ((edge - .68) / .32))
                if grain:
                    color = mul(color, .90 + .12 * math.sin(p[2] * 38. + p[0] * 85.))
                if darken != 1.0:
                    color = mul(color, darken)
                self.emit_aligned(p, (su, thick, sv), color, alpha, du, n)

    def sharp_box(self, center, size, grids, base, moss=False, grain=False,
                  side_darken=1.0, ao_v=0.0, overlap=.58, warm=1.0):
        """Architectural box built from deterministic face-aligned grids on all 6 faces.
        grids = {'top':(nu,nv), 'bottom':..., 'front':..., 'back':..., 'left':..., 'right':...}
        """
        hx, hy, hz = (s / 2 for s in size)
        cx, cy, cz = center
        # Each quad (p00, p10, p11, p01) is oriented so cross(p10-p00, p01-p00) points OUTWARD.
        faces = {
            'top':    ((cx-hx, cy+hy, cz+hz), (cx+hx, cy+hy, cz+hz), (cx+hx, cy+hy, cz-hz), (cx-hx, cy+hy, cz-hz), 1.0, 0.0),
            'bottom': ((cx-hx, cy-hy, cz-hz), (cx+hx, cy-hy, cz-hz), (cx+hx, cy-hy, cz+hz), (cx-hx, cy-hy, cz+hz), .55, 0.0),
            'front':  ((cx-hx, cy-hy, cz+hz), (cx+hx, cy-hy, cz+hz), (cx+hx, cy+hy, cz+hz), (cx-hx, cy+hy, cz+hz), side_darken, ao_v),
            'back':   ((cx+hx, cy-hy, cz-hz), (cx-hx, cy-hy, cz-hz), (cx-hx, cy+hy, cz-hz), (cx+hx, cy+hy, cz-hz), side_darken, ao_v),
            'right':  ((cx+hx, cy-hy, cz+hz), (cx+hx, cy-hy, cz-hz), (cx+hx, cy+hy, cz-hz), (cx+hx, cy+hy, cz+hz), side_darken, ao_v),
            'left':   ((cx-hx, cy-hy, cz-hz), (cx-hx, cy-hy, cz+hz), (cx-hx, cy+hy, cz+hz), (cx-hx, cy+hy, cz-hz), side_darken, ao_v),
        }
        for name, spec in grids.items():
            if not spec:
                continue
            nu, nv = spec
            p00, p10, p11, p01, dk, av = faces[name]
            self.quad_grid(p00, p10, p11, p01, nu, nv, base, overlap=overlap,
                           moss=(moss and name == 'top'), grain=grain, ao_v=av, darken=dk, warm=warm)

    def sharp_slab(self, center, halfwidth, height, color, turn=0.,
                   side_grid=(4, 4), bevel_nu=4, top_rings=3, top_per_seg=4,
                   mortar=True, bottom_ring=0):
        """Chamfered 8-sided stone course with continuous regular-grid faces & mortar recess.
        Allocates proportionally denser columns to the 4 wide cardinal facets (j odd)
        than the 4 narrow corner chamfers (j even), preserving exact 8*k splat budget
        while eliminating elongated horizontal Gaussian tails at corners.
        """
        outline = ((1,.64),(.64,1),(-.64,1),(-1,.64),(-1,-.64),(-.64,-1),(.64,-1),(1,-.64))
        def seg_n(avg_n, j):
            if avg_n <= 1:
                return avg_n
            delta = max(1, avg_n // 2)
            return avg_n + delta if (j % 2 == 1) else max(1, avg_n - delta)
        def ring_pts(y_off, sc):
            pts = []
            ct, st = math.cos(turn), math.sin(turn)
            for ox, oz in outline:
                xx, zz = ox * halfwidth * sc, oz * halfwidth * sc
                pts.append(add(center, (xx*ct - zz*st, y_off, xx*st + zz*ct)))
            return pts
        y_bot = -height / 2
        y_top = height / 2
        r_bot = ring_pts(y_bot, .83)
        r_low = ring_pts(y_bot + .018, 1.0)
        r_hi  = ring_pts(y_top - .018, 1.0)
        r_top = ring_pts(y_top, .89)
        nu_s, nv_s = side_grid
        # 8 main vertical stone faces (outward normal = cross(next-curr, up)).
        for j in range(8):
            k = (j + 1) % 8
            self.quad_grid(r_low[k], r_low[j], r_hi[j], r_hi[k], seg_n(nu_s, j), nv_s, color,
                           overlap=.56, thick=.011, ao_v=.24, warm=.95, edge_trim=.62)
        # 8 crisp upper chamfer facets
        if bevel_nu > 0:
            for j in range(8):
                k = (j + 1) % 8
                self.quad_grid(r_hi[k], r_hi[j], r_top[j], r_top[k], seg_n(bevel_nu, j), 1, color,
                               overlap=.54, thick=.011, darken=1.03, warm=.95, edge_trim=.60)
        # Crisp dark recessed mortar shadow seam tucked right under the stone course
        if mortar:
            r_m0 = ring_pts(y_bot - .008, .90)
            r_m1 = ring_pts(y_bot + .012, .93)
            for j in range(8):
                k = (j + 1) % 8
                self.quad_grid(r_m0[k], r_m0[j], r_m1[j], r_m1[k], seg_n(bevel_nu, j), 1,
                               (58, 54, 49), overlap=.54, thick=.011, darken=.78, warm=.3, edge_trim=.60)
        # Structured concentric top plane inset cleanly inside the chamfered rim
        if top_rings > 0:
            for r_idx in range(top_rings):
                s0 = .84 * (r_idx / top_rings)
                s1 = .84 * ((r_idx + 1) / top_rings)
                inner = ring_pts(y_top, max(.06, s0))
                outer = ring_pts(y_top, s1)
                for j in range(8):
                    k = (j + 1) % 8
                    self.quad_grid(outer[k], outer[j], inner[j], inner[k], seg_n(top_per_seg, j), 1, color,
                                   overlap=.56, thick=.011, warm=1.0, edge_trim=.60)
        # Shadowed underside soffit ring inset cleanly inside the overhanging rim
        if bottom_ring > 0:
            inner = ring_pts(y_bot, .32)
            for j in range(8):
                k = (j + 1) % 8
                self.quad_grid(r_bot[j], r_bot[k], inner[k], inner[j], seg_n(bottom_ring, j), 1, color,
                               overlap=.56, thick=.011, darken=.58, warm=1.4, edge_trim=.60)

    def shade(self, base, p, n, moss=False, warm=.8):
        sky = max(0., dot(unit(n), unit((-1.4, 2.8, 1.1))))
        facing = max(0., dot(unit(n), unit(sub(BEACON, p))))
        distance2 = dot(sub(BEACON, p), sub(BEACON, p))
        bounce = warm * facing / (1. + distance2*1.5)
        noise = self.rng.uniform(-5., 5.)
        color = tuple(base[i]*(.65 + .37*sky) + (34, 20, 4)[i]*bounce
                      + (0, 3, 7)[i]*(1-sky) + noise for i in range(3))
        if moss and n[1] > .4:
            patch = math.sin(p[0]*16+p[2]*4)*math.cos(p[2]*13-p[1]*9)
            if patch > -.12:
                color = mix(color, (84+16*sky, 112+21*sky, 65+10*sky), .75)
        return color

    def ellipsoid(self, center, radii, count, base, rock=False, leaf=False,
                  alpha=249, spin=0.):
        # Low-discrepancy coverage on a true closed 3D surface.
        area = 4*math.pi*((radii[0]*radii[1])**1.6075 +
                         (radii[0]*radii[2])**1.6075 +
                         (radii[1]*radii[2])**1.6075)**(1/1.6075) / 3**(1/1.6075)
        footprint = clamp(math.sqrt(area/count)*.69, .025, .105)
        for i in range(count):
            v = 1 - 2*(i+.5)/count
            a = i*GOLDEN + spin
            rr = math.sqrt(1-v*v)
            d = (rr*math.cos(a), v, rr*math.sin(a))
            ripple = (1 + .055*math.sin(7*a+v*9) + .025*math.cos(19*v)) if rock else 1
            p = add(center, tuple(radii[k]*d[k]*ripple for k in range(3)))
            n = unit(tuple(d[k]/radii[k] for k in range(3)))
            color = self.shade(base, p, n, moss=rock)
            if leaf:
                color = mix(color, (70, 111, 80), .26*max(n[1], 0))
            self.emit(p, (footprint*1.15, .022 if rock else .025,
                          footprint*.91), color, alpha, n, a*.25)

    def mesh(self, triangles, count, base, moss=False, grain=False, sharp=False, ao_center=None, ao_half_h=0.0):
        areas = []
        total = 0.
        for a, b, c in triangles:
            area = math.sqrt(dot(cross(sub(b, a), sub(c, a)), cross(sub(b, a), sub(c, a))))/2
            total += area
            areas.append(total)
        footprint = clamp(math.sqrt(total/count)*(.52 if sharp else .73), .011 if sharp else .024, .036 if sharp else .10)
        thick = .0085 if sharp else .014
        face = 0
        for i in range(count):
            value = (i+.5)*total/count
            while value > areas[face]:
                face += 1
            a, b, c = triangles[face]
            u = math.sqrt(self.rng.random())
            v = self.rng.random()
            p = add(mul(a, 1-u), add(mul(b, u*(1-v)), mul(c, u*v)))
            n = unit(cross(sub(b, a), sub(c, a)))
            color = self.shade(base, p, n, moss=moss)
            if sharp and n[1] < -0.25:
                # Deep underside eave / overhang shadow for crisp architectural contrast.
                color = mul(color, .62)
            if sharp and ao_center is not None and ao_half_h > 0:
                # Subtle chiseled mortar / seam ambient occlusion near top & bottom edges.
                edge_t = abs(p[1] - ao_center[1]) / ao_half_h
                if edge_t > 0.72:
                    color = mul(color, .74)
            if grain:
                color = mul(color, .86+.18*math.sin(p[0]*96+p[2]*8))
                if sharp and abs(n[0]) > 0.5:
                    color = mul(color, .68)
            self.emit(p, (footprint, thick, footprint), color, 254 if sharp else 252, n)

    def box(self, center, size, count, base, moss=False, grain=False, sharp=False):
        x, y, z = (s/2 for s in size)
        verts = [add(center, p) for p in ((-x,-y,-z), (x,-y,-z), (x,y,-z),
                 (-x,y,-z), (-x,-y,z), (x,-y,z), (x,y,z), (-x,y,z))]
        triangles = []
        for a, b, c, d in ((0,3,2,1), (4,5,6,7), (0,4,7,3),
                           (1,2,6,5), (3,7,6,2), (0,1,5,4)):
            triangles.extend(((verts[a],verts[b],verts[c]), (verts[a],verts[c],verts[d])))
        self.mesh(triangles, count, base, moss, grain, sharp=sharp, ao_center=center if sharp else None, ao_half_h=y if sharp else 0.0)

    def tube(self, points, radius, count, base, taper=.6):
        # Piecewise curved centerline, closed radial cross-section; long Y
        # ellipsoids are aligned to actual branch/piling/rope tangents.
        lengths = [math.sqrt(dot(sub(b,a), sub(b,a))) for a,b in zip(points, points[1:])]
        total = sum(lengths)
        for i in range(count):
            t = (i+.5)/count
            distance = t*total
            segment = 0
            while segment < len(lengths)-1 and distance > lengths[segment]:
                distance -= lengths[segment]
                segment += 1
            a, b = points[segment:segment+2]
            tangent = unit(sub(b, a))
            ref = (0,1,0) if abs(tangent[1]) < .9 else (0,0,1)
            u = unit(cross(tangent, ref))
            v = cross(tangent, u)
            angle = i*GOLDEN
            n = add(mul(u, math.cos(angle)), mul(v, math.sin(angle)))
            r = radius*(1-t*(1-taper))*(1+.07*math.sin(angle*5))
            p = add(mix(a,b,distance/lengths[segment]), mul(n,r))
            self.emit(p, (max(.014,r*.58), clamp(total/count*3.4,.026,.095),
                          max(.014,r*.58)), self.shade(base,p,n), 253, tangent)

    def slab(self, center, halfwidth, height, count, color, turn=0., sharp=True):
        # Eight-sided chamfered square, bevelled along both stone edges.
        outline = ((1,.64),(.64,1),(-.64,1),(-1,.64),(-1,-.64),(-.64,-1),(.64,-1),(1,-.64))
        rings = []
        for y, scale in ((-height/2,.88),(-height/2+.025,1),
                         (height/2-.025,1),(height/2,.88)):
            ring = []
            for x,z in outline:
                xx, zz = x*halfwidth*scale, z*halfwidth*scale
                ring.append(add(center,(xx*math.cos(turn)-zz*math.sin(turn),y,
                                        xx*math.sin(turn)+zz*math.cos(turn))))
            rings.append(ring)
        triangles = []
        for lower, upper in zip(rings,rings[1:]):
            for j in range(8):
                k = (j+1)%8
                triangles.extend(((lower[j],upper[j],upper[k]),(lower[j],upper[k],lower[k])))
        for j in range(8):
            k=(j+1)%8
            triangles.append((add(center,(0,height/2,0)),rings[-1][k],rings[-1][j]))
            triangles.append((add(center,(0,-height/2,0)),rings[0][j],rings[0][k]))
        self.mesh(triangles,count,color,sharp=sharp,ao_center=center,ao_half_h=height/2)


def water(d):
    d.begin('tidal_water_foam_and_beacon_reflections')
    for i in range(2300):
        r = 2.78*math.sqrt((i+.5)/2300)
        a = i*GOLDEN
        x,z = r*math.cos(a), r*math.sin(a)
        near = math.exp(-((x+.25)**2+(z+.1)**2)/2.0)
        color = mix((16,40,54),(68,150,145),near)
        ridge = math.sin(r*32 + .8*math.sin(a*5))
        color = add(color,(ridge*3,ridge*5,ridge*5))
        d.emit((x,-.025+.009*ridge,z),(.112+.024*d.rng.random(),.012,.12+.025*d.rng.random()),
               color, 205 if r < 2.62 else 175, spin=a)
    collars = [(-.35,-.2,1.22,.97,280),(-1.3,.32,.54,.53,80),(1.78,-.84,.32,.34,50),
               (1.75,-.55,.25,.25,30)]
    for cx,cz,rx,rz,count in collars:
        for i in range(count):
            a=TAU*(i+.5)/count
            r=1+.025*math.sin(13*a)+d.rng.uniform(-.022,.022)
            p=(cx+rx*r*math.cos(a),.012+d.rng.uniform(0,.014),cz+rz*r*math.sin(a))
            d.emit(p,(.044,.009,.026),mix((119,183,174),(232,235,209),d.rng.random()),
                   d.rng.randrange(100,166),spin=-a)
    for i in range(260):
        t=(i+.5)/260
        x=.16+1.35*t + d.rng.uniform(-.10,.10)*(.5+t)
        z=.18+1.93*t + .09*math.sin(t*75)
        fade=1-t*.67
        d.emit((x,.024,z),(.041+.034*t,.009,.020+.012*t),
               mix((247,193,93),(135,119,72),t),int(72+70*fade),spin=.15)


def basalt(d):
    d.begin('basalt_headland_arch_and_carved_stair')
    lobes = [((-.32,.39,-.19),(.98,.65,.78),1050),
             ((-.99,.20,.20),(.65,.38,.63),650),
             ((-.53,.23,-.81),(.70,.43,.45),550),
             ((.20,.16,.49),(.68,.36,.48),600),
             ((.57,.23,-.19),(.43,.44,.47),400),
             ((-1.61,.02,.24),(.38,.20,.38),110),
             ((1.80,.04,-.84),(.31,.23,.31),90)]
    for center,radii,count in lobes:
        d.ellipsoid(center,radii,count,(62,76,83),rock=True,spin=d.rng.random()*TAU)
    # A half-elliptical stone tube leaves an actual empty arch opening.
    for i in range(650):
        t=math.pi*(i+.5)/650
        a=i*GOLDEN
        radial=unit((math.cos(t),math.sin(t),0))
        n=add(mul(radial,math.cos(a)),(0,0,math.sin(a)))
        p=(1.23+(.59+.14*math.cos(a))*math.cos(t),
           .075+(.77+.14*math.cos(a))*math.sin(t),-.88+.23*math.sin(a))
        d.emit(p,(.052,.025,.045),d.shade((57,71,78),p,n,moss=True),252,n,t)
    for i in range(5):
        # 80 regular face-aligned surfels per carved basalt step: crisp treads & shaded risers.
        d.sharp_box((-.93+i*.055,.065+i*.125,1.11-i*.16),(.54,.14,.215),
                    {'top':(8,4),'front':(8,3),'left':(4,3),'right':(4,3)},
                    (99,105,99),moss=True,side_darken=.74,ao_v=.18,overlap=.70)


def cairn(d):
    d.begin('cairn_stone_lantern_copper_roof_and_glow')
    # 5 stacked octagonal masonry courses (340 splats each = 1700):
    # 8*(4x4)=128 side + 8*4=32 bevel + 8*4=32 mortar shadow + 3*8*4=96 top + 52 underside/collar = 340!
    for i,(y,w,h) in enumerate(((1.075,.51,.16),(1.25,.445,.17),(1.425,.395,.16),
                                 (1.585,.345,.14),(1.745,.36,.16))):
        col = (148,68,52) if i==2 else (204-i*3,193-i*3,172-i*3)
        d.sharp_slab((-.15,y,-.1),w,h,col,turn=(i%2-.5)*.06,
                     side_grid=(5,4),bevel_nu=4,top_rings=2,top_per_seg=4,mortar=True,bottom_ring=6)
        # 5*4*8=160 + 4*8=32 + 4*8=32 + 2*4*8=64 + 6*8=48 = 336; add 4 subtle center stone cap fills -> 340
        for cx_off, cz_off in ((-.08,-.08),(.08,-.08),(.08,.08),(-.08,.08)):
            p = (-.15+cx_off, y+h/2, -.1+cz_off)
            d.emit_aligned(p, (.09,.0085,.09), d.shade(col,p,(0,1,0)), 254, (1,0,0), (0,1,0))
    # Lantern chamber base plinth (160 splats): 8*(4x2)=64 + 8*3=24 bevel + 8*3=24 mortar + 2*8*3=48 top = 160
    d.sharp_slab((-.15,1.855,-.1),.37,.09,(220,210,188),
                 side_grid=(4,2),bevel_nu=3,top_rings=2,top_per_seg=3,mortar=True,bottom_ring=0)
    # Lantern upper cornice lintel (140 splats): 8*(4x2)=64 + 8*2=16 bevel + 8*2=16 mortar + 8*5=40 soffit + 4 = 140
    d.sharp_slab((-.15,2.325,-.1),.36,.075,(188,180,158),
                 side_grid=(4,2),bevel_nu=2,top_rings=0,top_per_seg=0,mortar=True,bottom_ring=5)
    for cx_off, cz_off in ((-.09,-.09),(.09,-.09),(.09,.09),(-.09,.09)):
        p = (-.15+cx_off, 2.288, -.1+cz_off)
        d.emit_aligned(p, (.09,.0085,.09), d.shade((135,126,105),p,(0,-1,0),warm=1.6), 254, (1,0,0), (0,-1,0))
    # 4 razor-crisp stone lantern corner pillars (150 regular face-aligned surfels each = 600)
    for x in (-.395,.095):
        for z in (-.345,.145):
            d.sharp_box((x,2.095,z),(.088,.425,.088),
                        {'front':(3,12),'back':(3,12),'left':(3,12),'right':(3,12),'top':(2,1),'bottom':(2,2)},
                        (212,201,179),side_darken=.96,ao_v=.16,overlap=.72,warm=1.35)
    # Crisp four-sided oxidized copper pagoda roof (384 top + 88 soffit + 88 outer eave trim = 560)
    corners=[(-1,-1),(-1,1),(1,1),(1,-1)]
    apex=(-.15,2.605,-.1)
    under_apex=(-.15,2.365,-.1)
    for side in range(4):
        ca,cb=corners[side],corners[(side+1)%4]
        e0=(-.15+ca[0]*.485,2.415,-.1+ca[1]*.485)
        e1=(-.15+cb[0]*.485,2.415,-.1+cb[1]*.485)
        a0=mix(apex,e0,.08)
        a1=mix(apex,e1,.08)
        # Main sloped verdigris copper roof plane (12x8 = 96 regular surfels per side)
        d.quad_grid(e1,e0,a0,a1,12,8,(74,136,124),overlap=.56,thick=.0105,ao_v=.14,warm=.6,edge_trim=.62)
        # Crisp shadowed eave soffit underside (11x2 = 22 per side)
        u0=add(e0,(0,-.028,0))
        u1=add(e1,(0,-.028,0))
        in0=mix(under_apex,u0,.42)
        in1=mix(under_apex,u1,.42)
        d.quad_grid(u0,u1,in1,in0,11,2,(44,86,79),overlap=.56,thick=.0105,darken=.62,warm=1.1,edge_trim=.60)
        # Crisp continuous hammered-copper outer eave fascia rim (22x1 = 22 per side)
        d.quad_grid(u1,u0,e0,e1,22,1,(102,158,144),overlap=.52,thick=.0105,warm=.7,edge_trim=.58)
    for x,z in corners:
        d.tube([(-.15+x*.48,2.44,-.1+z*.48),(-.15+x*.22,2.51,-.1+z*.22),
                (-.15,2.607,-.1)],.012,20,(142,172,134),taper=.7)
    d.ellipsoid((-.15,2.615,-.1),(.052,.020,.052),10,(166,140,78))
    # Small nested luminous volumes are bright but preserve crisp pillar occlusion.
    for i in range(200):
        a=i*GOLDEN
        y=1.965+.275*(i+.5)/200
        r=.052*(.6+.4*math.sin(math.pi*(i+.5)/200))
        p=(-.15+r*math.cos(a),y,-.1+r*math.sin(a))
        d.emit(p,(.024,.032,.024),mix((255,246,204),(255,182,70),abs(y-2.1)*4),
               244,normal=(0,1,0))
    for i in range(280):
        a=i*GOLDEN
        v=1-2*(i+.5)/280
        r=.08+.10*((i%7)/6)
        p=add(BEACON,(r*math.sqrt(1-v*v)*math.cos(a),r*v*.85,
                     r*math.sqrt(1-v*v)*math.sin(a)))
        d.emit(p,(.042,.048,.042),(255,178+int(35*(1-r/.19)),73),
               int(12+24*(1-r/.19)),normal=sub(p,BEACON))
    d.tube([(-.15,2.60,-.1),(-.15,2.755,-.1)],.018,40,(198,162,82),taper=.28)
    d.ellipsoid((-.15,2.729,-.1),(.028,.034,.028),30,(226,188,104))


def pines(d):
    d.begin('two_windswept_black_pines')
    root=(-1.12,.58,.21)
    top=(-1.63,1.91,.17)
    d.tube([root,(-1.21,.93,.23),(-1.49,1.26,.20),(-1.48,1.60,.14),top],.075,240,
           (112,68,47),taper=.28)
    pads=[((-1.93,1.48,.32),(.49,.135,.32),200),
          ((-1.34,1.53,.34),(.40,.13,.31),190),
          ((-1.84,1.76,.11),(.43,.14,.32),210),
          ((-1.29,1.80,.02),(.36,.13,.28),180),
          ((-1.65,2.015,.12),(.44,.14,.31),230),
          ((-1.52,1.55,-.20),(.33,.12,.27),140),
          ((-2.09,1.64,.11),(.30,.10,.26),140)]
    for j,(p,r,n) in enumerate(pads):
        attach=(-1.46,1.15+j*.09,.19)
        d.tube([attach,mix(attach,p,.63),add(p,(0,-.06,0))],.034,30,(116,72,48),taper=.22)
        d.ellipsoid(p,r,n,(38+j%3*5,77+j%3*5,58),leaf=True,spin=j*.7)
    d.tube([(-1.1,.61,.24),(-1.4,.47,.50),(-1.55,.39,.54)],.04,10,(108,72,52),taper=.3)
    root=(.83,.58,-.58)
    d.tube([root,(.94,.87,-.65),(1.16,1.12,-.69),(1.28,1.48,-.67)],.057,170,
           (111,68,46),taper=.28)
    pads=[((.84,1.19,-.66),(.34,.12,.28),160),
          ((1.34,1.33,-.65),(.39,.13,.29),180),
          ((1.16,1.54,-.69),(.36,.13,.29),180),
          ((1.56,1.47,-.67),(.27,.10,.24),110),
          ((1.29,1.68,-.68),(.28,.12,.24),100)]
    for j,(p,r,n) in enumerate(pads):
        a=(1.07,1.02+j*.085,-.67)
        d.tube([a,mix(a,p,.6),add(p,(0,-.05,0))],.027,30,(113,70,46),taper=.25)
        d.ellipsoid(p,r,n,(39,79+j*3,62+j),leaf=True,spin=j)


def jetty(d):
    d.begin('cedar_jetty_rope_dock_lantern_and_signal_buoy')
    # 12 cleanly separated weathered cedar planks (0.068 wide on 0.090 pitch = crisp 0.022 dark gap!)
    # 65 regular face-aligned surfels per plank = 780 exact.
    for j in range(12):
        tone = (142+(j%3)*10-(j%2)*6, 114+(j%3)*8-(j%2)*5, 80+(j%3)*5-(j%2)*4)
        d.sharp_box((.69+j*.09,.175,1.04),(.068,.058,.465),
                    {'top':(2,12),'left':(12,1),'right':(12,1),'front':(2,2),'back':(2,2),'bottom':(3,3)},
                    tone,grain=True,side_darken=.40,overlap=.66)
    for x in (.81,1.56):
        for z in (.845,1.235):
            d.tube([(x,-.19,z),(x,.29,z)],.042,55,(98,77,54),taper=.91)
            d.ellipsoid((x,.292,z),(.044,.012,.044),10,(163,137,96))
    for z in (.87,1.21):
        d.sharp_box((1.2,.105,z),(.99,.068,.062),
                    {'front':(15,1),'back':(15,1),'top':(15,1)},
                    (82,64,45),grain=True,side_darken=.78,overlap=.72)
    # A three-turn coil, each ring inhabiting the actual dock plane.
    for i in range(140):
        t=(i+.5)/140
        a=TAU*3*t
        r=.035+.095*t
        p=(1.28+r*math.cos(a),.229+.008*math.sin(a*2),1.04+r*math.sin(a))
        tangent=unit((-math.sin(a),.012,math.cos(a)))
        d.emit(p,(.011,.024,.011),(183,162,116),253,tangent)
    d.tube([(1.57,.29,1.23),(1.57,.63,1.23),(1.46,.70,1.23),(1.38,.64,1.23)],
           .016,70,(86,73,55),taper=.8)
    d.sharp_box((1.38,.53,1.23),(.095,.135,.095),
                {'front':(3,5),'back':(3,5),'left':(3,5),'right':(3,5)},
                (234,166,74),side_darken=1.0,overlap=.72)
    d.sharp_box((1.38,.62,1.23),(.142,.032,.142),
                {'top':(3,3),'bottom':(3,3),'front':(3,1),'back':(3,1),'left':(3,1),'right':(3,1)},
                (65,102,92),side_darken=.82,overlap=.72)
    for i in range(60):
        a=i*GOLDEN
        v=1-2*(i+.5)/60
        p=(1.38+.075*math.sqrt(1-v*v)*math.cos(a),.53+.1*v,
           1.23+.075*math.sqrt(1-v*v)*math.sin(a))
        d.emit(p,(.045,.055,.045),(255,187,83),28)
    # Crimson hull, ivory shoulder and a narrow red daymark mast.
    d.ellipsoid((1.75,.09,-.55),(.155,.13,.155),140,(201,75,59))
    d.ellipsoid((1.75,.195,-.55),(.105,.07,.105),70,(242,232,213))
    d.tube([(1.75,.22,-.55),(1.75,.53,-.55)],.023,50,(195,65,46),taper=.8)
    d.slab((1.75,.46,-.55),.09,.075,30,(207,72,49),turn=math.pi/4)
    d.ellipsoid((1.75,.545,-.55),(.025,.025,.025),20,(252,225,161))


def atmosphere(d):
    d.begin('coastal_mist_and_lantern_motes')
    for i in range(310):
        a=i*GOLDEN
        r=1.8+.85*d.rng.random()
        x,z=r*math.cos(a),r*math.sin(a)
        # Broken low wisps, not a solid fog sphere enclosing the scene.
        y=.055+.10*d.rng.random()
        d.emit((x,y,z),(.13+.06*d.rng.random(),.027,.065),
               (128,171,174),d.rng.randrange(7,18),spin=-a)
    for i in range(90):
        a=i*GOLDEN
        r=.23+.56*d.rng.random()
        p=(-.15+r*math.cos(a),1.65+.90*d.rng.random(),-.1+r*.65*math.sin(a))
        d.emit(p,(.008,.012,.008),(255,213,123),d.rng.randrange(75,150),
               normal=(.3,1,.1))


def validate_binary(data, expected_count):
    """Re-read packed float32 values; validate the representation we deliver."""
    if len(data) != expected_count*32 or len(data) % RECORD.size:
        raise ValueError('Invalid byte length')
    lo=[float('inf')]*3
    hi=[-float('inf')]*3
    decoded=[]
    for record in RECORD.iter_unpack(data):
        p,s,rot=record[:3],record[3:6],record[10:14]
        if not all(math.isfinite(v) for v in (*p,*s)):
            raise ValueError('Non-finite packed record')
        # .008 is rounded slightly upward in IEEE float32; allow only the
        # float32 representation of each documented boundary.
        lower=struct.unpack('<f',struct.pack('<f',.008))[0]
        upper=struct.unpack('<f',struct.pack('<f',.45))[0]
        if not all(lower <= v <= upper for v in s):
            raise ValueError('Invalid packed scale')
        q=tuple((v-128)/128 for v in rot)
        if q[0] < 0 or dot(q,q) == 0 or abs(math.sqrt(dot(q,q))-1) > .016:
            raise ValueError('Invalid quantized quaternion')
        for k in range(3):
            lo[k]=min(lo[k],p[k])
            hi[k]=max(hi[k],p[k])
        decoded.append(p)
    center=tuple((a+b)/2 for a,b in zip(lo,hi))
    radius=max(math.sqrt(dot(sub(p,center),sub(p,center))) for p in decoded)
    return {'min':lo,'max':hi,'center':list(center),'radius':radius}


def main():
    d=Diorama()
    for build in (water,basalt,cairn,pines,jetty,atmosphere):
        build(d)
    expected={
        'tidal_water_foam_and_beacon_reflections':3000,
        'basalt_headland_arch_and_carved_stair':4500,
        'cairn_stone_lantern_copper_roof_and_glow':3800,
        'two_windswept_black_pines':2800,
        'cedar_jetty_rope_dock_lantern_and_signal_buoy':1800,
        'coastal_mist_and_lantern_motes':400,
    }
    if d.parts != expected:
        raise ValueError('Component count mismatch: '+repr(d.parts))
    count=len(d.splats)
    if not 15000 <= count <= 18500:
        raise ValueError('Splat budget exceeded')
    # Stable component order; a WebGL renderer performs view-dependent sorting.
    data=b''.join(RECORD.pack(*p,*s,*rgba,*q) for p,s,rgba,q in d.splats)
    bounds=validate_binary(data,count)
    sha256=hashlib.sha256(data).hexdigest()
    provenance={
        'asset':'coastal-cairn.splat',
        'title':'岬角石冢 · Coastal Cairn',
        'origin':'100% original procedurally synthesized 3D Gaussian Splatting binary (generated locally by demos/d12/generate_splat.py; NOT a third-party academic or external capture)',
        'license':'MIT',
        'license_text':'MIT License\n'+MIT,
        'format':'antimatter15-splat-32B (3f32 pos, 3f32 scale, 4u8 rgba, 4u8 rot_wxyz)',
        'seed':SEED,
        'splat_count':count,
        'byte_length':len(data),
        'sha256':sha256,
        'bounds':bounds,
        'bounds_definition':'AABB and enclosing radius of decoded float32 Gaussian centers; Gaussian support extends beyond these bounds.',
        'recommended_camera':{'target':[-.10,.90,0.0],'distance':7.6,'yaw':.63,'pitch':.34},
        'camera_convention':'Radians; camera = target + distance * [sin(yaw)*cos(pitch), sin(pitch), cos(yaw)*cos(pitch)]; Y-up.',
        'part_counts':d.parts,
        'generator':{
            'path':'demos/d12/generate_splat.py',
            'sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
            'dependencies':'Python 3 standard library only: math, struct, random, json, hashlib, pathlib',
            'method':'Analytic closed surfaces, area-weighted triangle surfels, oriented curve tubes, low-discrepancy water discs, procedural baked lighting; no machine learning or captured input.',
            'external_assets':[],
            'determinism':'Fixed local random.Random seed, stable iteration order, no timestamps or environment-dependent metadata. Byte-identical reruns on the same Python/math runtime; last-bit libm differences across platforms are possible.',
        },
        'validation':{'record_size_bytes':RECORD.size,'all_records_checked':True,
                      'finite_positions_and_scales':True,'linear_scale_range':[.008,.45],
                      'quaternion_order':'wxyz','canonical_qw_nonnegative':True,
                      'max_prequantization_quaternion_norm_error':d.max_quaternion_error,
                      'quantization':'clamp(round(q * 128 + 128), 0, 255); normalize after decoding',
                      'byte_length_equals_count_times_32':True},
        'rendering_notes':'Real 3D anisotropic Gaussians with baked sRGB color/opacity. Pixelation is a viewer effect. Mobile frame rate depends on renderer, resolution, sorting, and GPU; no performance benchmark is claimed.',
    }
    assets=ROOT/'assets'
    assets.mkdir(exist_ok=True)
    binary_path=assets/'coastal-cairn.splat'
    metadata_path=assets/'PROVENANCE.json'
    binary_path.write_bytes(data)
    metadata_path.write_text(json.dumps(provenance,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
    # Read both actual output files back, not just in-memory construction data.
    written=binary_path.read_bytes()
    metadata=json.loads(metadata_path.read_text(encoding='utf-8'))
    if validate_binary(written,metadata['splat_count']) != metadata['bounds']:
        raise ValueError('Written bounds do not match metadata')
    if hashlib.sha256(written).hexdigest() != metadata['sha256']:
        raise ValueError('Written checksum mismatch')
    print(json.dumps({'asset':str(binary_path.relative_to(ROOT)),
                      'splat_count':count,'byte_length':len(written),'sha256':sha256,
                      'part_counts':d.parts},ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()

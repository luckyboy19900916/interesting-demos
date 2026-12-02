from cameras import *
from scipy.spatial import Delaunay
import json
from PIL import Image

v = (np.load(root / "cam.npy")[16:18]).mean(axis=0)
m = matrix(v[None])[0]
inv = m.T / v[2] ** 2
n = np.cross(m[1], m[0]) / v[2] ** 2
im = Image.open(root / "passing.jpg")
im.crop((383, 437, 776, 657)).save(root / "views/hatch.webp", quality=96)
origin_x = -0.266
p3 = []
uv = []
indices = []
# Landmark coordinates in a 2x crop; project roof and wheel landmarks into their physical planes.
landmarks = {
    "f1": (37, 257, "x", -2.61),
    "f2": (46, 236, "x", -2.58),
    "hoodfar": (179, 192, "y", 0.73),
    "windfar": (199, 182, "y", 0.77),
    "pillfar": (301, 94, "y", 1.31),
    "roofbackfar": (547, 47, "y", 1.38),
    "reartop": (599, 54, "y", 1.36),
    "pillnear": (423, 143, "y", 1.35),
    "roofnear": (566, 113, "y", 1.36),
    "roofend": (630, 101, "y", 1.31),
    "windnear": (319, 268, "z", 4.97),
    "winda": (336, 259, "z", 5.01),
    "backwin": (717, 184, "z", 5.00),
    "rearend": (730, 196, "z", 4.99),
    "tailtip": (739, 260, "z", 4.99),
    "tailbottom": (676, 307, "z", 5.01),
    "sill2": (598, 318, "z", 4.98),
    "sill": (345, 365, "z", 4.99),
    "nearcorner": (172, 311, "x", -2.64),
    "bumper": (171, 385, "x", -2.61),
    "bumperL": (86, 366, "x", -2.62),
    "bumperfar": (36, 326, "x", -2.60),
    "wheel1top": (280, 319, "z", 5.02),
    "wheel1left": (250, 344, "z", 5.02),
    "wheel1lt": (246, 378, "z", 5.02),
    "wheel1bottom": (268, 405, "z", 5.01),
    "wheel1br": (296, 405, "z", 5.01),
    "wheel1right": (323, 384, "z", 5.01),
    "wheel1rt": (328, 348, "z", 5.01),
    "wheel2top": (648, 242, "z", 5.01),
    "wheel2left": (615, 259, "z", 5.01),
    "wheel2lt": (604, 299, "z", 5.02),
    "wheel2bottom": (624, 325, "z", 5.01),
    "wheel2br": (651, 323, "z", 5.01),
    "wheel2right": (674, 300, "z", 5.01),
    "wheel2rt": (680, 267, "z", 5.01),
    "lowerfront": (236, 388, "z", 4.98),
    "midbelt": (502, 236, "z", 5.02),
    "midbot": (496, 348, "z", 5.01),
}
ids = {}
for key, (x, y, axis, value) in landmarks.items():
    xy = [383 + x / 2, 437 + y / 2]
    base = inv @ (xy - v[3:])
    direction = {
        "x": np.array([1, 0, -0.061]),
        "z": np.array([0.061, 0, 1]),
        "y": np.array([0, 1, 0]),
    }[axis]
    point = base + n * ((value - direction @ base) / (direction @ n))
    point[0] -= origin_x
    ids[key] = len(p3)
    p3.append(point.round(5).tolist())
    uv.append([x / 786, 1 - y / 440])


def face(s):
    labels = s.split()
    coords = np.float32([uv[ids[l]] for l in labels])
    for tri in Delaunay(coords).simplices:
        indices.extend([ids[labels[j]] for j in tri])


face("f1 f2 hoodfar windfar windnear nearcorner")
face("windfar pillfar pillnear windnear")
face("pillfar roofbackfar reartop roofend roofnear pillnear")
face("windnear winda pillnear roofnear roofend backwin rearend midbelt")
face("f1 nearcorner bumper bumperL bumperfar")
face(
    "nearcorner windnear winda midbelt rearend tailtip tailbottom wheel2rt wheel2top wheel2left wheel2lt sill2 midbot sill wheel1rt wheel1top wheel1left wheel1lt lowerfront bumper"
)
face("wheel1top wheel1left wheel1lt wheel1bottom wheel1br wheel1right wheel1rt")
face("wheel2top wheel2left wheel2lt wheel2bottom wheel2br wheel2right wheel2rt")
(root / "views/car.json").write_text(
    json.dumps(dict(positions=p3, uv=uv, indices=indices))
)

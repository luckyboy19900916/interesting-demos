from depth import *
from PIL import Image

indices = [
    0,
    1,
    2,
    3,
    4,
    6,
    8,
    10,
    12,
    13,
    14,
    16,
    17,
    18,
    19,
    20,
    21,
    23,
    25,
    27,
    29,
    32,
    35,
    38,
    42,
    46,
    49,
]


def make(i):
    pinv, normal = projection(i)
    O = ((uv - cam[i, 3:]) @ pinv.T).astype("float32")
    N = normal
    P = O.copy()
    P[:, :, 2] += 0.061 * O[:, :, 0]
    V = N.copy()
    V[2] += 0.061 * N[0]
    X = [1, 0, 0]
    Y = [0, 1, 0]
    Z = [0, 0, 1]

    def volume(planes):
        low = np.full(xx.shape, -100.0, np.float32)
        high = -low
        for axis, lo, hi in planes:
            vec = np.array(axis, np.float32)
            base = P @ vec
            d = V @ vec
            if abs(d) < 1e-6:
                high = np.where((base >= lo) & (base <= hi), high, -100)
                continue
            a = (lo - base) / d
            b = (hi - base) / d
            low = np.maximum(low, np.minimum(a, b))
            high = np.minimum(high, np.maximum(a, b))
        return np.where(low <= high, high, -100)

    def box(x, y, z, extra=()):
        return volume([(X, *x), (Y, *y), (Z, *z), *extra])

    road = (-0.105 - P[:, :, 1]) / V[1]
    wall = (-2.98 - P[:, :, 2]) / V[2]
    d = np.maximum(road, wall)
    solids = [
        box((-100, 100), (-0.15, 0.035), (-3.2, -0.81)),
        box((-2.17, 0.44), (2.03, 2.70), (-3.04, -1.60), [([0, 1, 0.37], 1.465, 1.56)]),
        box((0.95, 1.15), (1.87, 3.25), (-2.95, -1.71)),
        box((3.0, 3.12), (-0.02, 8), (-1.42, -1.29)),
        box((-2.28, -1.02), (0.025, 0.52), (-2.78, -2.02)),
        box((-1.48, -1.04), (0.49, 1.02), (-2.53, -1.98)),
        box((-1.39, -1.15), (1.0, 1.23), (-2.21, -1.96)),
        box((-1.30, -0.91), (0.05, 0.61), (-2.11, -1.48)),
        box((-1.22, 3.40), (0.13, 0.71), (-0.76, 0.94)),
        box((-1.15, 3.24), (0.64, 0.80), (-0.68, 0.88)),
        box(
            (0.05, 2.84),
            (0.71, 1.34),
            (-0.65, 0.85),
            [
                ([-0.75, 1, 0], -10, 0.70),
                ([1.04, 1, 0], -10, 3.68),
                ([0, 1, 0.92], -10, 1.96),
                ([0, 1, -0.98], -10, 1.85),
            ],
        ),
        box((-0.45, 0.1), (-0.10, 0.49), (0.59, 0.94)),
        box((2.21, 2.76), (-0.10, 0.49), (0.43, 0.9)),
    ]
    for obj in solids:
        d = np.maximum(d, obj)
    prior = d.copy()
    path = assets / f"d{i}.png"
    if path.exists() and i in ref_indices:
        raw = np.asarray(Image.open(path), dtype=float)
        stereo_d = cv.resize(
            ((raw[:, :, 0] * 256 + raw[:, :, 1]) / 2047 - 16).astype(np.float32),
            (800, 800),
        )
        d += (
            np.clip(cv.bilateralFilter(stereo_d, 7, 0.25, 3) - prior, -0.18, 0.18)
            * 0.69
        )
    # Keep pavement exactly planar and stratify remaining depth at visible object boundaries.
    d = np.where(abs(prior - road) < 0.004, road, d)
    world = O + d[:, :, None] * N
    color = cv.imread(str(cache / f"{i:02d}.png"))
    if 14 <= i <= 20:
        cx = -0.266 - (i / 2 - 8.25) * 5.7
        mask = box((cx - 4.7, cx + 4.1), (-0.22, 1.56), (2.93, 5.93)) > -90
        weight = cv.GaussianBlur(
            cv.dilate(mask.astype("float32"), np.ones((9, 9), np.uint8)), (17, 17), 4
        )
        clean = []
        for j in (13, 21):
            coord = (world @ m[j].T + cam[j, 3:]).astype("float32")
            ref = cv.imread(str(cache / f"{j:02d}.png"))
            clean.append(
                cv.remap(
                    ref,
                    coord[:, :, 0],
                    coord[:, :, 1],
                    cv.INTER_LINEAR,
                    borderMode=cv.BORDER_REPLICATE,
                )
            )
        w = (i - 13) / 8
        replacement = (1 - w) * clean[0] + w * clean[1]
        color = np.clip(
            color * (1 - weight[:, :, None]) + replacement * weight[:, :, None], 0, 255
        ).astype("uint8")
    cv.imwrite(str(assets / f"v{i}.webp"), color, [cv.IMWRITE_WEBP_QUALITY, 93])
    # The depth grid and photographic colors are independent of the animated effects.
    s = cv.resize(d, (240, 240), interpolation=cv.INTER_AREA)
    q = np.clip(np.rint((s + 16) * 2047), 0, 65535).astype(np.uint16)
    Image.fromarray(np.dstack([q >> 8, q & 255, q * 0]).astype(np.uint8)).save(
        assets / f"p{i}.png"
    )


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(make, indices))
    (assets / "cams.json").write_text(
        json.dumps({"ids": indices, "cams": cam.round(7).tolist()})
    )

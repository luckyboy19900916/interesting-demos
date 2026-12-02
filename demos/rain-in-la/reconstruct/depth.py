from cameras import *
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import json

cv.setNumThreads(1)
cam = np.load(root / "cam.npy")
m = matrix(cam)
ref_indices = [0, 1, 3, 6, 10, 13, 21, 25, 29, 35, 42, 49]
assets = root / "views"
assets.mkdir(parents=True, exist_ok=True)
N = 800
yy, xx = np.mgrid[:N, :N].astype("float32")
uv = np.stack([xx, yy], axis=-1)
gray_images = [gray(i) for i in range(50)]


def projection(i):
    unit = m[i] / cam[i, 2]
    normal = np.cross(unit[1], unit[0])
    return m[i].T / (cam[i, 2] ** 2), normal


def stereo(i, j):
    # Orthographic epipolar rectification; the horizontal disparity is linear in metric depth.
    pinv, norm = projection(i)
    affine = m[j] @ pinv
    offs = cam[j, 3:] - affine @ cam[i, 3:]
    k = np.linalg.solve(affine, m[j] @ norm)
    metric = np.linalg.norm(k)
    dx, dy = -k / metric
    rotate = np.array([[dx, dy], [-dy, dx]])
    side = 1128
    offset = np.ones(2) * side / 2 - rotate @ np.ones(2) * 400
    rect_a = np.c_[rotate, offset]
    B = rotate @ np.linalg.inv(affine)
    rect_b = np.c_[B, offset - B @ offs]
    a = cv.warpAffine(
        gray_images[i], rect_a, (side, side), borderMode=cv.BORDER_REPLICATE
    )
    b = cv.warpAffine(
        gray_images[j], rect_b, (side, side), borderMode=cv.BORDER_REPLICATE
    )
    lo = int(np.floor(-6 * metric))
    nd = int(np.ceil(14 * metric / 16)) * 16
    engine = cv.StereoSGBM_create(
        minDisparity=lo,
        numDisparities=nd,
        blockSize=5,
        P1=100,
        P2=950,
        disp12MaxDiff=2,
        uniquenessRatio=5,
        speckleWindowSize=60,
        speckleRange=2,
        mode=cv.STEREO_SGBM_MODE_SGBM,
    )
    disp = engine.compute(a, b).astype("float32") / 16
    depth = cv.warpAffine(
        disp,
        rect_a,
        (N, N),
        flags=cv.INTER_NEAREST | cv.WARP_INVERSE_MAP,
        borderValue=lo - 1,
    )
    depth[depth < lo] = np.nan
    return depth / metric


def prepare(i):
    pinv, normal = projection(i)
    angles = (
        np.arccos(
            np.clip(np.array([projection(j)[1] @ normal for j in range(50)]), -1, 1)
        )
        * 180
        / np.pi
    )
    usable = np.array([j for j in range(50) if j not in range(14, 21)])
    choices = set()
    for pool in (usable[usable < i], usable[usable > i]):
        for target in [5, 12, 19]:
            if len(pool):
                j = pool[np.argmin(abs(angles[pool] - target))]
                if angles[j] > 2.5:
                    choices.add(j)
    raws = [stereo(i, j) for j in sorted(choices)]
    with np.errstate(invalid="ignore"):
        import warnings

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            depth = np.nanmedian(raws, axis=0)
    origin = (uv - cam[i, 3:]) @ pinv.T
    road_depth = (-0.11 - origin[:, :, 1]) / normal[1]
    road = origin + road_depth[:, :, None] * normal
    # Strong priors on flat asphalt and the facade stabilize the homogeneous untextured regions.
    # Intersect camera rays with a conservative oriented box around the parked car.
    wc = origin.copy()
    wc[:, :, 2] += 0.061 * wc[:, :, 0]
    wn = normal.copy()
    wn[2] += 0.061 * wn[0]
    bounds0 = np.array([-1.41, -0.16, -0.99])
    bounds1 = np.array([3.44, 1.53, 1.19])
    ab = (bounds0 - wc) / wn
    cd = (bounds1 - wc) / wn
    enter = np.minimum(ab, cd).max(axis=2)
    leave = np.maximum(ab, cd).min(axis=2)
    in_car = leave > enter
    facade = (-3.5 - origin[:, :, 2] - 0.061 * origin[:, :, 0]) / (
        normal[2] + 0.061 * normal[0]
    )
    street = (road[:, :, 2] + 0.061 * road[:, :, 0] > -0.81) & ~in_car
    if np.all(~np.isfinite(depth)):
        raise RuntimeError("no estimated depths")
    bad = ~np.isfinite(depth)
    depth = cv.inpaint(
        np.nan_to_num(depth).astype("float32"), bad.astype("uint8"), 5, cv.INPAINT_NS
    )
    depth = cv.medianBlur(depth, 5)
    # Stereo is least constrained on wet specular paving. Impose the known road height.
    depth = np.where(street, road_depth, depth)
    depth = np.maximum(depth, np.maximum(road_depth - 0.15, facade - 0.5))
    pos = origin + depth[:, :, None] * normal
    # The fitted facade plane is used only when a pixel has no plausible stereo observation.
    depth = np.where(bad & ~in_car & ~street, np.maximum(road_depth, facade), depth)
    depth = np.clip(depth, -16, 16).astype("float32")
    color = cv.imread(str(cache / f"{i:02d}.png"))
    # Preserve the unusually dark, dithered color treatment of the source.
    cv.imwrite(str(assets / f"v{i}.webp"), color, [cv.IMWRITE_WEBP_QUALITY, 93])
    small = cv.resize(depth, (320, 320), interpolation=cv.INTER_AREA)
    quant = np.clip(np.round((small + 16) * 2047), 0, 65535).astype(np.uint16)
    Image.fromarray(
        np.dstack([quant >> 8, quant & 255, np.zeros_like(quant)]).astype(np.uint8)
    ).save(assets / f"d{i}.png")
    print(
        "view",
        i,
        "other frames",
        sorted(choices),
        "depth range",
        np.percentile(depth, [5, 95]).round(2),
        flush=True,
    )


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(prepare, ref_indices))
    (assets / "cams.json").write_text(
        json.dumps({"ids": ref_indices, "cams": cam.round(7).tolist()})
    )

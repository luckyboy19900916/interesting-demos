from pathlib import Path
import cv2 as cv, numpy as np
from scipy.optimize import least_squares
from scipy import sparse

cv.setNumThreads(3)
root = Path(__file__).resolve().parents[1] / ".build"
cache = root / "clean"
times = np.arange(0, 24.51, 0.5)


def extract_frames(source):
    cache.mkdir(parents=True, exist_ok=True)
    cap = cv.VideoCapture(str(source))
    for j, t in enumerate(times):
        center = int(t * 60)
        cap.set(cv.CAP_PROP_POS_FRAMES, max(0, center - 4))
        ims = []
        for i in range(9):
            ok, im = cap.read()
            if not ok:
                raise ValueError(f"Missing image at {t:.1f} s")
            ims.append(im)
        avg = np.median(ims, axis=0).astype(np.uint8)
        cv.imwrite(str(cache / f"{j:02d}.png"), avg)
    cap.release()


def matrix(p):
    theta, elev, scale, tx, ty = p.T
    c, s = np.cos(theta), np.sin(theta)
    h, v = np.cos(elev), np.sin(elev)
    return (
        np.stack([c, 0 * c, s, -s * v, -h, c * v], axis=-1).reshape(-1, 2, 3)
        * scale[:, None, None]
    )


def gray(j):
    a = cv.imread(str(cache / f"{j:02d}.png"), 0)
    return cv.createCLAHE(2, (6, 6)).apply(a)


if __name__ == "__main__":
    # Follow persistent corners of the architecture and parked vehicle.
    images = [gray(j) for j in range(len(times))]
    tracks = []
    active = np.array([], int)
    points = np.empty((0, 2), np.float32)
    for j, im in enumerate(images):
        if j:
            a, ok, _ = cv.calcOpticalFlowPyrLK(
                images[j - 1], im, points, None, winSize=(23, 23), maxLevel=3
            )
            b, back, _ = cv.calcOpticalFlowPyrLK(
                im, images[j - 1], a, None, winSize=(23, 23), maxLevel=3
            )
            keep = (
                (ok[:, 0] > 0)
                & (back[:, 0] > 0)
                & (np.linalg.norm(b - points, axis=1) < 0.8)
                & (a.min(axis=1) > 8)
                & (a.max(axis=1) < 792)
            )
            points = a[keep]
            active = active[keep]
            for k, xy in zip(active, points):
                tracks[k].append((j, *xy))
        if j % 3 == 0:
            mask = np.zeros(im.shape, np.uint8)
            mask[8:540, 8:-8] = 255
            for x, y in points:
                cv.circle(mask, (round(x), round(y)), 11, 0, -1)
            q = cv.goodFeaturesToTrack(im, 650, 0.006, 10, mask=mask, blockSize=5)
            if q is not None:
                q = q[:, 0]
                active = np.r_[active, np.arange(len(tracks), len(tracks) + len(q))]
                points = np.vstack([points, q])
                tracks += [[(j, *xy)] for xy in q]
    tracks = [t for t in tracks if len(t) >= 8 and t[0][0] < 39]
    print("tracks", len(tracks), flush=True)
    # Robust orthographic bundle adjustment. Camera orientation and scale vary by frame.
    ix = np.array([i for i, t in enumerate(tracks) for _ in t])
    obs = np.array([v for t in tracks for v in t])
    j = obs[:, 0].astype(int)
    xy = obs[:, 1:]
    n = len(times)
    k = len(tracks)
    phase = np.minimum(times / 20, 1)
    cam = np.stack(
        [
            np.radians(44 * (1 - phase) + 3 * phase),
            np.radians(48 * (1 - phase) + 20 * phase),
            86 + 0 * phase,
            400 + 0 * phase,
            480 + 0 * phase,
        ],
        1,
    )

    def tri(i):
        m = matrix(cam)[j[ix == i]].reshape(-1, 3)
        return np.linalg.lstsq(
            m, (xy[ix == i] - cam[j[ix == i], 3:]).ravel(), rcond=None
        )[0]

    world = np.array([tri(i) for i in range(k)])
    var = np.r_[cam.ravel(), world.ravel()]

    def residual(v):
        p = v[: 5 * n].reshape(-1, 5)
        w = v[5 * n :].reshape(-1, 3)
        pred = np.einsum("nij,nj->ni", matrix(p)[j], w[ix]) + p[j, 3:]
        gauge = (
            p[42] - np.array([np.radians(4), np.radians(20), 86, 400, 480])
        ) * np.array([400, 10, 5, 4, 4])
        return np.r_[(pred - xy).ravel(), gauge, (p[0, 4] - 480) * 2]

    nr = 2 * len(xy)
    ri = np.arange(nr)
    sp = sparse.lil_matrix((nr + 6, len(var)), dtype=np.uint8)
    for c in range(5):
        sp[ri, np.repeat(5 * j, 2) + c] = 1
    for c in range(3):
        sp[ri, 5 * n + np.repeat(3 * ix, 2) + c] = 1
    for c in range(5):
        sp[nr + c, 42 * 5 + c] = 1
    sp[-1, 4] = 1
    # Reduce gross outliers in stages so that droplet corners have little leverage.
    result = least_squares(
        residual,
        var,
        jac_sparsity=sp.tocsr(),
        x_scale="jac",
        loss="soft_l1",
        f_scale=0.8,
        max_nfev=85,
        ftol=2e-5,
    )
    cam = result.x[: 5 * n].reshape(-1, 5)
    err = np.linalg.norm(residual(result.x)[:nr].reshape(-1, 2), axis=1)
    print(
        "error median/90",
        np.percentile(err, [50, 90]),
        "evals",
        result.nfev,
        flush=True,
    )
    print(np.c_[np.degrees(cam[::5, :2]), cam[::5, 2:]], flush=True)
    np.save(root / "cam.npy", cam)

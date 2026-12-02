"""Rebuild the single-file interactive scene using a local copy of the reference."""

import argparse
import base64
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

PROJECT = Path(__file__).resolve().parent
BUILD = PROJECT / ".build"
SOURCE = PROJECT / "reconstruct"
VIEWS = BUILD / "views"
REFERENCE_HASH = "ff32542cbd9fce45471bc07c4d3bc313374009ce0c22578b88e0c68be2db1739"


def uri(filename, mime):
    encoded = base64.b64encode((VIEWS / filename).read_bytes()).decode("ascii")
    return f"data:image/{mime};base64,{encoded}"


def prepare(source, refit):
    capture = cv2.VideoCapture(str(source))
    metadata = tuple(
        capture.get(prop)
        for prop in (
            cv2.CAP_PROP_FRAME_WIDTH,
            cv2.CAP_PROP_FRAME_HEIGHT,
            cv2.CAP_PROP_FPS,
            cv2.CAP_PROP_FRAME_COUNT,
        )
    )
    capture.release()
    if (
        metadata[:2] != (800, 800)
        or abs(metadata[2] - 60) > 0.01
        or abs(metadata[3] - 1500) > 1
    ):
        raise SystemExit(
            f"Expected the 800 × 800, 60 fps, 25 second source cut. Found {metadata}."
        )
    if hashlib.sha256(source.read_bytes()).hexdigest() != REFERENCE_HASH:
        print(
            "Source encoding differs from the verified copy. Check framing and timing before using the result.",
            file=sys.stderr,
        )
    VIEWS.mkdir(parents=True, exist_ok=True)
    sys.path.insert(0, str(SOURCE))
    from cameras import extract_frames

    extract_frames(source)
    if refit:
        subprocess.run([sys.executable, str(SOURCE / "cameras.py")], check=True)
    else:
        np.save(
            BUILD / "cam.npy", json.loads((SOURCE / "calibration.json").read_text())
        )
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-ss",
            "8.25",
            "-i",
            str(source),
            "-frames:v",
            "1",
            "-q:v",
            "2",
            "-y",
            str(BUILD / "passing.jpg"),
        ],
        check=True,
    )
    for step in ("depth", "refine", "car"):
        subprocess.run([sys.executable, str(SOURCE / f"{step}.py")], check=True)


def pack():
    library = BUILD / "three.bundle.js"
    subprocess.run(
        [
            "node",
            "-e",
            "require('esbuild').buildSync({entryPoints:['node_modules/three/build/three.module.js'],bundle:true,minify:true,format:'iife',globalName:'THREE',outfile:process.argv[1]})",
            str(library),
        ],
        cwd=PROJECT,
        check=True,
    )
    data = json.loads((VIEWS / "cams.json").read_text())
    data["photos"] = {i: uri(f"v{i}.webp", "webp") for i in data["ids"]}
    data["depths"] = {i: uri(f"p{i}.png", "png") for i in data["ids"]}
    data["vehicle"] = json.loads((VIEWS / "car.json").read_text())
    data["carPhoto"] = uri("hatch.webp", "webp")
    license = (PROJECT / "node_modules/three/LICENSE").read_text()
    page = (PROJECT / "src/page.tpl").read_text()
    page = page.replace("/*LIBRARY*/", "/*\n" + license + "*/\n" + library.read_text())
    page = page.replace("/*DATA*/", json.dumps(data, separators=(",", ":")))
    page = page.replace("/*SCENE*/", (PROJECT / "src/scene.js").read_text())
    out = PROJECT / "dist/rain-in-la.html"
    out.parent.mkdir(exist_ok=True)
    temp = out.with_suffix(".partial")
    temp.write_text(page)
    temp.replace(out)
    print(out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "video", type=Path, help="Your local copy of Eddie Lee's 25 second source clip"
    )
    parser.add_argument(
        "--refit",
        action="store_true",
        help="Refit the 50 camera poses instead of using the measured calibration",
    )
    args = parser.parse_args()
    prepare(args.video.resolve(), args.refit)
    pack()

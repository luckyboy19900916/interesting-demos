const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core"),
  path = require("path"),
  fs = require("fs"),
  { spawn } = require("child_process"),
  { once } = require("events");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--enable-unsafe-swiftshader",
    ],
  });
  const out = path.resolve(__dirname, "dist");
  const temp = path.join(out, "rain-in-la.partial.mp4");
  const proc = spawn("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "image2pipe",
    "-framerate",
    "30",
    "-vcodec",
    "mjpeg",
    "-i",
    "pipe:0",
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "16",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-metadata",
    "title=洛杉矶雨夜 · Three.js 场景复刻",
    "-metadata",
    "comment=Reference: heavy rain in LA tonight by Eddie Lee (@eddietree). Reconstructed from multiple views and rendered with real-time effects.",
    temp,
  ]);
  proc.stderr.on("data", (b) => process.stderr.write(b));
  const done = once(proc, "close");
  try {
    const page = await browser.newPage({
      viewport: { width: 800, height: 800 },
      offline: true,
    });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    await page.goto(pathToFileURL(path.join(out, "rain-in-la.html")).href);
    await page.waitForFunction(() => !!window.rainScene, undefined, {
      timeout: 60000,
    });
    for (let i = 0; i < 750; i++) {
      const encoded = await page.evaluate((t) => {
        rainScene.renderAt(t, 800);
        return document
          .querySelector("#film")
          .toDataURL("image/jpeg", 0.97)
          .slice(23);
      }, i / 30);
      if (errors.length) throw new Error(errors.join("\n"));
      if (!proc.stdin.write(Buffer.from(encoded, "base64")))
        await once(proc.stdin, "drain");
      if (i % 150 === 0) console.log(i + "/750");
    }
    proc.stdin.end();
    const [code] = await done;
    if (code !== 0) throw new Error("ffmpeg exited " + code);
    fs.renameSync(temp, path.join(out, "rain-in-la.mp4"));
    console.log("Exported 750 frames.");
  } finally {
    if (!proc.stdin.writableEnded) proc.stdin.end();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

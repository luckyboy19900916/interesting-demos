const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core"),
  path = require("path"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await b.newPage({
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const external = [],
      errors = [];
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) external.push(r.url());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(
      pathToFileURL(path.resolve(__dirname, "dist/rain-in-la.html")).href,
    );
    await page.waitForFunction(() => window.rainScene?.state.time > 0.16);
    const box = await page.locator("canvas").boundingBox();
    assert(Math.abs(box.width - box.height) < 1);
    await page.locator("canvas").tap();
    await page.locator("#play").tap();
    const paused = await page.evaluate(() => rainScene.state.time);
    await page.waitForTimeout(180);
    assert.equal(await page.evaluate(() => rainScene.state.time), paused);
    await page.locator("#seek").fill("8.25");
    assert.equal(await page.evaluate(() => rainScene.state.time), 8.25);
    await page.mouse.move(80, 430);
    await page.mouse.down();
    await page.mouse.move(198, 442, { steps: 4 });
    await page.mouse.up();
    assert.equal(await page.evaluate(() => rainScene.state.manual), true);
    await page.locator("#resume").tap();
    assert.equal(await page.evaluate(() => rainScene.state.look), 8.25);
    await page.locator("#play").tap();
    await page.waitForFunction(() => rainScene.state.time > 8.4);
    assert.equal(external.length, 0);
    assert.equal(errors.length, 0);
    console.log(
      "Verified offline load, square mobile viewport, animation, pause, seek, drag and camera reset, zero external requests or JS/WebGL errors.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

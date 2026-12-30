// Exercise the shipped Pages bundle with native Chromium contacts. The test-only
// reference lets us project the same world point after each gesture.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { accessCampus } from "./aurelia-access-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";

const output = process.argv[2] ?? "test-results/g210-touch";
const before = process.argv.includes("--before");
const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
const { g } = accessCampus();
const { CAMERA_MOTION_MS } = load("src/tycoon/art/cameraMath.ts");
g.guideHidden = true;
const results = {}, errors = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(120000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://**", route => route.abort());
  await page.route("**/assets/index-*.js", async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace("this.camera.lookAt(this.camTarget)",
      "window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body, /window\.probe=this/);
    await route.fulfill({ response, body });
  });
  await page.addInitScript(game => {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
  }, g);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.getByTestId("campus-scene").locator("canvas").waitFor();
  await page.waitForFunction(() => window.probe?.renderedFrames > 0);
  await page.evaluate(() => {
    const c = window.probe;
    c.stopCameraMotion();
    c.setZoomSpan(27);
    window.taps = 0;
    const click = c.handleClick.bind(c);
    c.handleClick = e => { window.taps++; return click(e); };
  });

  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const point = (id, x, y) => ({ id, x, y });
  const mid = (a, b) => ({ x: (a.x+b.x)/2, y: (a.y+b.y)/2 });
  const anchor = pos => page.evaluate(({ x, y }) => {
    const c = window.probe;
    return { world: c.getGroundIntersection(x, y).toArray(), zoom: c.currentZoom };
  }, pos);
  const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
  async function measure(label, ref, pos, contacts, ratio = 1) {
    const data = await page.evaluate(({ ref, pos }) => {
      const c = window.probe, r = c.renderer.domElement.getBoundingClientRect();
      c.camera.updateMatrixWorld(true);
      const p = c.camTarget.clone().fromArray(ref.world).project(c.camera);
      const x = r.left + (p.x+1)*r.width/2, y = r.top + (1-p.y)*r.height/2;
      return { drift: Math.hypot(x-pos.x, y-pos.y), ratio: c.currentZoom/ref.zoom, x, y,
        contacts: c.activePointers.size, moving: !!c.cameraMotion, angle: c.cameraAngle,
        velocity: Math.hypot(c.panVelocity.x, c.panVelocity.z), taps: window.taps };
    }, { ref, pos });
    results[label] = { ...data, expected: { ...pos, ratio } };
    assert.equal(data.contacts, contacts, label);
    assert.equal(data.moving, false, label);
    if (!before) {
      assert.ok(data.drift < 1, label + ": drift " + data.drift);
      if (ratio !== null) assert.ok(Math.abs(data.ratio-ratio) < .001, label + ": scale " + data.ratio);
      assert.equal(data.taps, 0, label);
      if (!contacts) assert.equal(data.velocity, 0, label);
    }
    return data;
  }
  async function frame(label) {
    const previous = await page.evaluate(() => window.probe.renderedFrames);
    await page.waitForFunction(n => window.probe.renderedFrames > n, previous);
    await page.screenshot({path: output + "/" + label + ".png"});
  }

  const a = point(1, 84, 337), b = point(2, 222, 337), b2 = point(2, 273, 363);
  const ref = await anchor(mid(a, b));
  await touch("touchStart", a, b);
  await touch("touchMove", a, b2);
  await measure("pinch", ref, mid(a, b2), 2, distance(a, b)/distance(a, b2));
  await frame("pinch");

  // CDP touchEnd lists the contacts to lift. Drop the first of three,
  // then move a survivor. The new pair must use its own distance and centre.
  const d = point(3, 92, 520), b3 = point(2, 293, 376);
  await touch("touchStart", a, b2, d);
  await touch("touchEnd", a);
  const pair = await anchor(mid(b2, d));
  await touch("touchMove", b3, d);
  await measure("newPair", pair, mid(b3, d), 2, distance(b2, d)/distance(b3, d));
  await frame("newPair");
  await touch("touchEnd", d);
  const solo = await anchor(b3), b4 = point(2, 228, 397);
  await touch("touchMove", b4);
  await measure("pan", solo, b4, 1);
  await touch("touchEnd");
  await measure("release", solo, b4, 0);

  // Large coalesced horizontal move. The point under the stationary finger
  // must not slide, even if the midpoint alone stays anchored.
  const near = point(2, 168, 337), far = point(2, 266, 337);
  const stationary = await anchor(a);
  await touch("touchStart", a, near);
  await touch("touchMove", a, far);
  await measure("stationary", stationary, a, 2, distance(a, near)/distance(a, far));
  const cancel = await anchor(a);
  await touch("touchCancel");
  await measure("cancel", cancel, a, 0);

  // Advance a real turn halfway during event capture, just before ThreeCampus
  // receives the contact. No sleep races on slower software GPUs.
  await page.evaluate(duration => {
    addEventListener("pointerdown", () => {
      const c = window.probe;
      c.rotateView(1);
      const m = c.cameraMotion;
      c.advanceCameraMotion(m.start + duration/2);
      window.interrupted = { start: m.fromAngle, current: c.cameraAngle, end: m.toAngle };
    }, { capture: true, once: true });
  }, CAMERA_MOTION_MS);
  const a2 = point(1, 164, 362);
  await touch("touchStart", a);
  const rotation = await anchor(a);
  await touch("touchMove", a2);
  const held = await measure("interrupt", rotation, a2, 1);
  const { start, current, end } = await page.evaluate(() => window.interrupted);
  assert.ok(Math.abs(start-current) > .1 && Math.abs(end-current) > .1);
  assert.ok(Math.abs(held.angle-current) < .001);
  await touch("touchCancel");
  await measure("interruptCancel", rotation, a2, 0);

  // On a hybrid device opposite wheel steps at the same off-centre cursor
  // should return to the exact original scale, with no slide on either step.
  const cursor = { x: 118, y: 409 };
  await page.mouse.move(cursor.x, cursor.y);
  const wheel = await anchor(cursor);
  await page.mouse.wheel(0, -100);
  await page.waitForFunction(z => window.probe.currentZoom < z, wheel.zoom);
  const zoomIn = await measure("wheelIn", wheel, cursor, 0, null);
  await page.mouse.wheel(0, 100);
  await page.waitForFunction(z => window.probe.currentZoom > z, wheel.zoom*zoomIn.ratio + .001);
  await measure("wheelOut", wheel, cursor, 0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const turn = await page.evaluate(() => {
    const c = window.probe, from = c.cameraAngle;
    c.rotateView(-1);
    return { delta: c.cameraAngle-from, moving: !!c.cameraMotion };
  });
  results.reducedTurn = turn;
  assert.equal(turn.moving, false);
  assert.ok(Math.abs(turn.delta - Math.PI/2) < .001);
  const recovery = await anchor(a);
  await touch("touchStart", a);
  await touch("touchMove", a2);
  await measure("recovery", recovery, a2, 1);
  await touch("touchEnd");
  await measure("reducedRelease", recovery, a2, 0);

  // Returning to the start after a long drag must never turn it into a tap.
  const loop = await anchor(a);
  await touch("touchStart", a);
  await touch("touchMove", a2);
  await measure("out", loop, a2, 1);
  await touch("touchMove", a);
  await touch("touchEnd");
  const back = await measure("back", loop, a, 0);
  await page.touchscreen.tap(a.x, a.y);
  results.nextTap = await page.evaluate(() => window.taps) - back.taps;
  assert.equal(results.nextTap, 1, "Normal taps must still work after the pan");
  assert.equal(await page.getByTestId("campus-scene").locator("canvas").getAttribute("data-render-error"), null);
  assert.deepEqual(errors, []);
} finally {
  await writeFile(output + "/touch.json", JSON.stringify({ results, errors }, null, 2));
  console.table(results, ["drift", "ratio", "contacts", "velocity", "moving", "taps"]);
  await browser.close();
}

import test from "node:test";
import assert from "node:assert/strict";
import {getEventListeners} from "node:events";
import {createPreviewQueue} from "../src/tycoon/art/previewQueue.ts";

function fixture(options = {}) {
  const ticks = new Map(), draws = [];
  let tick = 0, releases = 0;
  const request = createPreviewQueue(() => { releases++; }, {
    ...options,
    nextFrame: callback => { ticks.set(tick, callback); return tick++; },
    cancelFrame: id => ticks.delete(id),
  });
  const image = (name, controller) => request(name, async () => {
    draws.push(name);
    return name + "!";
  }, controller?.signal);
  async function frame() {
    assert.equal(ticks.size, 1);
    const [id, next] = ticks.entries().next().value;
    ticks.delete(id);
    await next();
  }
  return {request, image, frame, ticks, draws, releases: () => releases};
}

test("G2.12 · leaving a catalogue skips stale cards without spending a frame per request", async () => {
  const q = fixture();
  const old = new AbortController();
  const first = q.image("pilot", old);
  const rest = ["qc","discovery","lounge"].map(id => q.image(id, old));
  await q.frame();
  old.abort();
  const fresh = q.image("bilancia");
  assert.equal(await first, "pilot!");
  assert.deepEqual(await Promise.all(rest), [undefined, undefined, undefined]);
  assert.equal(q.releases(), 0);
  await q.frame();
  assert.equal(await fresh, "bilancia!");
  assert.deepEqual(q.draws, ["pilot","bilancia"]);
  assert.equal(q.releases(), 1);
  assert.equal(q.ticks.size, 0);
});

test("G2.12 · shared thumbnails stay queued until the last owner leaves", async () => {
  const q = fixture(), a = new AbortController(), b = new AbortController();
  const current = q.image("pilot", a);
  assert.equal(current, q.image("pilot", a));
  assert.equal(current, q.image("pilot", b));
  assert.equal(getEventListeners(a.signal, "abort").length, 1);
  a.abort();
  assert.equal(await q.image("pilot", a), undefined);
  await q.frame();
  assert.equal(await current, "pilot!");
  assert.equal(getEventListeners(b.signal, "abort").length, 0);
  const stopped = q.image("qc", b);
  b.abort();
  assert.equal(await stopped, undefined);
  assert.equal(q.ticks.size, 0);
  assert.deepEqual(q.draws, ["pilot"]);
});

test("G2.12 · unscoped exports retain work even after the panel closes", async () => {
  const q = fixture(), c = new AbortController();
  const first = q.image("api", c);
  assert.equal(q.image("api"), first);
  c.abort();
  await q.frame();
  assert.equal(await first, "api!");
  assert.equal(await q.image("api"), "api!");
  assert.deepEqual(q.draws, ["api"]);
});

test("G2.12 · an abandoned GLB load cannot overwrite a new portrait of the same identity", async () => {
  const q = fixture(), c = new AbortController();
  let resume;
  const wait = new Promise(resolve => { resume = resolve; });
  let stillWanted;
  const first = q.request("staff", async wanted => {
    await wait;
    stillWanted = wanted();
    return "stale";
  }, c.signal);
  const drawing = q.frame();
  c.abort();
  assert.equal(await first, undefined);
  const second = q.image("staff");
  assert.notEqual(second, first);
  assert.equal(q.ticks.size, 0);
  resume();
  await drawing;
  assert.equal(stillWanted, false);
  assert.equal(q.releases(), 0);
  await q.frame();
  assert.equal(await second, "staff!");
  assert.equal(await q.image("staff"), "staff!");
  assert.equal(q.releases(), 1);
});

test("G2.12 · renderer failure does not poison the next image or cache a failed result", async () => {
  const q = fixture();
  const failed = q.request("freezer", async () => { throw Error("unavailable"); });
  const next = q.image("table");
  await q.frame();
  assert.equal(await failed, undefined);
  await q.frame();
  assert.equal(await next, "table!");
  const retry = q.image("freezer");
  await q.frame();
  assert.equal(await retry, "freezer!");
  assert.equal(q.releases(), 2);
});

test("G2.12 · recency, entry count and encoded payload limit include long room layout keys", async () => {
  for (const options of [{maxEntries:2},{maxChars:6}]) {
    const q = fixture(options);
    async function add(id) { const result = q.image(id); await q.frame(); return result; }
    await add("a"); await add("b");
    assert.equal(await q.image("a"), "a!");
    await add("c");
    assert.equal(await q.image("a"), "a!");
    await add("b");
    assert.deepEqual(q.draws, ["a", "b", "c", "b"]);
    if (options.maxChars) {
      assert.equal(await add("pilot"), "pilot!");
      assert.equal(await add("pilot"), "pilot!");
      assert.equal(await q.image("a"), "a!");
    }
  }
});

test("G2.12 · switching 3600 panels leaves no request, listener or frame behind",async()=>{
  const q=fixture();
  for(let i=0;i<3600;i++){
    const panel=new AbortController();
    const stale=q.image("skip-"+i,panel);
    const key="keep-"+i;
    const pending=q.image(key);
    panel.abort();
    await q.frame();
    assert.equal(await stale,undefined);
    assert.equal(await pending,key+"!");
    assert.equal(getEventListeners(panel.signal,"abort").length,0);
    assert.equal(q.ticks.size,0);
    assert.equal(await q.image(key),key+"!");
  }
  assert.equal(q.draws.length,3600);
  assert.equal(q.releases(),3600);
  // Only 64 items can remain resident. A first-page request must draw again.
  const again=q.image("keep-0");
  await q.frame();
  assert.equal(await again,"keep-0!");
});

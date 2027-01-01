// AURELIA_TEST_URL=... node scripts/eco1a-browser.mjs test-results/eco1a [390|1280]
import assert from "node:assert/strict";
import { runJourneys } from "./world2-browser.mjs";
import { ready } from "./eco1a-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const ids = ["continuo", "stabilita", "asettico"];
async function team({ id, btn, page, read, press, center, settle, snapshot, week }) {
  const tab = () => press(btn("Tecnologie", id("campus-command-dock")));
  const shot = async (name) => {
    await settle();
    await snapshot(name);
    assert.deepEqual(
      await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            ".project-agenda,.project-link,.project-quote,.project-swap,.project-intro,.aurelia-atlas-command,.aurelia-tech-card,.atelier-transport",
          ),
        )
          .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
          .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
      ),
      [],
    );
  };
  const start = await read();
  await tab();
  await press(btn("Catalogo", id("technology-console")));
  const search = page.locator("#technology-search");
  for (const key of ids) {
    await search.fill(m.techDef(key).name);
    const fund = id("fund-" + key);
    await center(id("project-quote-" + key));
    if (key === "continuo") {
      assert.match(await id("project-quote-continuo").innerText(), /S82/);
      await shot("01-finanzia");
    }
    await press(fund);
    await fund.waitFor({ state: "hidden" });
    assert.ok(!(await read()).tech.includes(key));
  }
  const g = await read();
  assert.equal(g.cash, start.cash - ids.reduce((s, k) => s + m.techDef(k).cash, 0));
  assert.deepEqual(
    g.adoption.queue.map((p) => p.id),
    ids,
  );
  await press(btn("Albero", id("technology-console")));
  await press("projects-open");
  assert.match(await id("project-row-stabilita").innerText(), /S84/);
  await shot("02-priorita");
  await press("prioritize-stabilita");
  const next = await read();
  assert.equal(next.cash, g.cash);
  assert.deepEqual(
    m.adoptionPlan(next).map((t) => t.due),
    [81, 84, 86],
  );
  await shot("03-anticipo");
  await press(btn("Chiudi progetti"));
  await week(80);
  await press("projects-open");
  assert.match(await id("project-row-stabilita").innerText(), /50%/);
  await shot("04-lavoro");
  await press(btn("Chiudi progetti"));
  const at80 = await read();
  await page.reload({ waitUntil: "domcontentloaded" });
  await tab();
  assert.deepEqual((await read()).adoption, at80.adoption);
  const after = await week(81);
  assert.ok(after.tech.includes("stabilita"));
  assert.equal(after.adoption.queue[0].id, "continuo");
  await press("projects-open");
  await shot("05-ripartenza");
  await press(btn("Chiudi progetti"));
  for (let t = 82; t <= 85; t++) await week(t);
  const last = await read();
  assert.ok(last.tech.includes("continuo"));
  assert.equal(last.adoption.queue[0].remaining, 2);
  await press("projects-open");
  await shot("06-ultimo");
  await press(btn("Chiudi progetti"));
  await press(btn("Avanza di una settimana"));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === 86);
  const end = await read();
  assert.equal(end.adoption.queue.length, 0);
  for (const k of ids) assert.ok(end.tech.includes(k));
  console.log("S86", end.stats.batches, end.cash);
}
await runJourneys("eco1a", { campus: [ready, team] });

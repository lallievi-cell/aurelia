import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { debtPreview, acquireRivalPreview } = load("src/tycoon/engine/financeCapital.ts");
const { campusHint } = load("src/tycoon/engine/guidance.ts");
const { shouldPauseForDistress } = load("src/tycoon/engine/session.ts");
const { technologyOverview } = load("src/tycoon/engine/technologyOverview.ts");
const { matchesTechnology } = load("src/tycoon/engine/technologyAreas.ts");
const { researchLabMap } = load("src/tycoon/engine/researchLabMap.ts");
const { researchPath, launchSupplyPreview } = load("src/tycoon/engine/researchPath.ts");
const { calculateProductSale } = load("src/tycoon/engine/productSupply.ts");

// E05: exact shortage purchase & inbound space awareness
test("E05 minimum lot purchase works when cash covers 1 unit but not 8", () => {
  let { game: g, errors } = setupPilot(model.newGame("UX83b", "sintesi", 2));
  assert.deepEqual(errors, []);
  g.api = 0;
  g.autoBuy = false;
  const price = model.matPrice(g, "api");
  g.cash = price;
  const one = model.orderMat(g, "api", 1);
  assert.equal(typeof one, "object");
  assert.equal(one.api, 1);
  assert.equal(one.cash, 0);
  const eight = model.orderMat(g, "api", 8);
  assert.equal(eight.api, 0);
  assert.equal(eight.cash, price);
});

// E09: debtPreview predicts current-turn and next-turn interest after rating shift A -> B
test("E09 debtPreview matches actual two-turn interest charge on A->B rating shift", () => {
  let g = model.newGame("UX83b", "sintesi", 2);
  const preview = debtPreview(g, "borrow", 200000);
  assert.equal(preview.gate, null);
  assert.equal(preview.ratingBefore, "A");
  assert.equal(preview.ratingAfter, "B");
  assert.equal(preview.interestAfter, 206);
  assert.equal(preview.interestNextTurn, 454);

  g = model.borrowMoney(g, 200000);
  assert.equal(typeof g, "object");
  g = model.tick(g);
  assert.equal(g.lastWeekSummary.expenses.interest, 206);
  g = model.tick(g);
  assert.equal(g.lastWeekSummary.expenses.interest, 454);
});

// E10: Sandbox suppresses closure alarms and auto-pause; Standard pauses once on 0->1
test("E10 sandbox never triggers closure hint or distress auto-pause", () => {
  const sb = model.newGame("UX83b Sandbox", "sintesi", 2, "sandbox");
  sb.cash = -50000;
  assert.notEqual(campusHint(sb).title, "Rischio chiusura");
  const sbNext = { ...sb, distress: { negativeWeeks: 1, bankrupt: false } };
  assert.equal(shouldPauseForDistress(sb, sbNext), false);

  const std = model.newGame("UX83b Standard", "sintesi", 2, "standard");
  std.cash = -50000;
  assert.equal(campusHint(std).title, "Rischio chiusura");
  const std1 = { ...std, distress: { negativeWeeks: 1, bankrupt: false } };
  const std2 = { ...std, distress: { negativeWeeks: 2, bankrupt: false } };
  assert.equal(shouldPauseForDistress(std, std1), true);
  assert.equal(shouldPauseForDistress(std1, std2), false);
});

// E11: acquireRivalPreview & acquireRival log reflect actual capped share gain
test("E11 rival acquisition preview and log respect campus share ceiling", () => {
  const cappedGame = model.newGame("UX83b MA", "sintesi", 2, "standard");
  cappedGame.cash = 100_000_000;
  cappedGame.playerShare = 34;
  const roomsBefore = cappedGame.rooms.length;
  const preview = acquireRivalPreview(cappedGame, "helix");
  assert.ok(preview);
  assert.equal(preview.actualShareGain, 0);
  assert.equal(preview.capped, true);
  assert.equal(preview.shareCap, 34);
  const after = model.acquireRival(cappedGame, "helix");
  assert.equal(typeof after, "object");
  assert.equal(after.playerShare, 34);
  assert.equal(after.rooms.length, roomsBefore);
  assert.doesNotMatch(after.log[0].text, /\+23%/);
  assert.match(after.log[0].text, /tetto/i);

  const freeGame = model.newGame("UX83b Free", "sintesi", 2, "standard");
  freeGame.cash = 100_000_000;
  freeGame.playerShare = 5;
  const freePreview = acquireRivalPreview(freeGame, "helix");
  assert.ok(freePreview.actualShareGain > 0);
  const freeAfter = model.acquireRival(freeGame, "helix");
  assert.equal(typeof freeAfter, "object");
  assert.equal(freeAfter.playerShare, freePreview.shareAfter);
  assert.match(freeAfter.log[0].text, new RegExp(`\\+${freePreview.actualShareGain}%`));
});

// R3: player-language search keywords without breaking exact lookups
test("R3 technology search finds problem keywords and keeps Jukebox unique", () => {
  const g = model.newGame("UX83b Tech", "sintesi", 2);
  const rows = technologyOverview(g).rows;
  const ids = (q) => rows.filter((r) => matchesTechnology(r, q)).map((r) => r.tech.id);

  assert.ok(ids("riparazione").includes("manutenzione"));
  assert.ok(ids("riparazione").includes("interventi-coordinati"));
  assert.ok(ids("meno scarti").includes("analitica"));
  assert.ok(ids("secondo progetto").includes("piattaforma"));
  assert.ok(ids("farmacia").includes("clinica1"));
  assert.deepEqual(ids("Jukebox"), ["formazione"]);
  assert.ok(ids("Ripartitore").includes("rete-campus"));
  assert.ok(ids("Terminale manutenzioni").includes("interventi-coordinati"));
});

const { campusNavigation } = load("src/tycoon/engine/navigation.ts");

function placeFreeRoom(g, type) {
  const def = model.roomDef(type);
  const nav = campusNavigation(g);
  const candidates = [];
  for (let r = 0; r < g.tiles.length; r++) {
    for (let c = 0; c < g.tiles[r].length; c++) {
      if (model.canPlace(g, type, c, r)) continue;
      let touches = false;
      for (let i = 0; i < def.w; i++) {
        if (nav.reachable.has(`${c + i},${r - 1}`) || nav.reachable.has(`${c + i},${r + def.h}`)) touches = true;
      }
      for (let i = 0; i < def.h; i++) {
        if (nav.reachable.has(`${c - 1},${r + i}`) || nav.reachable.has(`${c + def.w},${r + i}`)) touches = true;
      }
      candidates.push({ c, r, touches });
    }
  }
  candidates.sort((a, b) => Number(b.touches) - Number(a.touches));
  for (const { c, r } of candidates) {
    const res = model.placeRoom(g, type, c, r);
    if (typeof res === "object") return res;
  }
  throw new Error(`No free cell for ${type}`);
}

// R4: researchLabMap distinguishes paused_by_priority from auto_queue
test("R4 researchLabMap marks manual knowledge priority pause and sacrificed science", () => {
  let { game: g } = setupPilot(model.newGame("UX83b Lab", "sintesi", 2));
  g.tech.push("scoperta");
  g.cash = 500000;
  g = placeFreeRoom(g, "discovery");
  const lab = g.rooms.find((r) => r.type === "discovery");
  const power = g.rooms.find((r) => r.type === "power");
  if (power) g = model.upgradeRoom(g, power.id);
  g = model.installGear(g, lab.id, 0, "banco");
  assert.equal(typeof g, "object", String(g));
  g = model.hire(g, "scientist");
  assert.equal(typeof g, "object", String(g));
  const sci = g.staff.find((s) => s.role === "scientist");
  g = model.assign(g, sci.id, lab.id);
  assert.equal(typeof g, "object", String(g));
  g = model.startProgram(g, "Oncologia");
  assert.equal(typeof g, "object", String(g));

  const projectsView = researchLabMap(model.setResearchPriority(g, "projects"));
  assert.equal(projectsView.studies[0].queueKind, "active");
  assert.ok(projectsView.scienceSacrificed > 0);

  const knowledgeView = researchLabMap(model.setResearchPriority(g, "knowledge"));
  assert.equal(knowledgeView.studies[0].queueKind, "paused_by_priority");
  assert.ok(knowledgeView.scienceSacrificed > 0);
});

// R5: researchPath distinguishes entry permission from operational work readiness
test("R5 researchPath detects missing staff in next-stage room before spending", () => {
  let { game: g } = setupPilot(model.newGame("UX83b Path", "sintesi", 2));
  g.tech.push("scoperta", "preclinica");
  g.cash = 500000;
  g = placeFreeRoom(g, "preclinical");
  const room = g.rooms.find((r) => r.type === "preclinical");
  const power = g.rooms.find((r) => r.type === "power");
  if (power) g = model.upgradeRoom(g, power.id);
  g = model.installGear(g, room.id, 0, "saggi");
  assert.equal(typeof g, "object", String(g));
  g.pipeline.push({
    id: "p-lead",
    code: "UX-099",
    indication: "Oncologia",
    stage: "lead",
    modality: "chimica",
    patented: false,
    progress: 100,
    waiting: true,
  });
  const prog = g.pipeline[0];

  const path = researchPath(g, prog);
  assert.ok(path.nextStageWork);
  assert.equal(path.nextStageWork.ready, false);
  assert.ok(path.nextStageWork.missingStaffRole);
});

// R6 / E07: launchSupplyPreview and outsourcing formula stability
test("R6 launchSupplyPreview and E07 calculateProductSale stay exact", () => {
  const saleIn = calculateProductSale({
    stock: 4,
    weeklyDemand: 10,
    grossRevenue: 10000,
    mode: "inhouse",
    outsourceMarginMul: 0.62,
  });
  const saleOut = calculateProductSale({
    stock: 4,
    weeklyDemand: 10,
    grossRevenue: 10000,
    mode: "outsource",
    outsourceMarginMul: 0.62,
  });
  assert.equal(saleIn.revenue, 4000);
  assert.equal(saleOut.revenue, 7720);
  assert.equal(saleOut.soldFromStock, 4);
  assert.equal(saleOut.soldOutsourced, 6);

  let { game: g } = setupPilot(model.newGame("UX83b Launch", "sintesi", 2));
  g.pipeline.push({
    id: "p-approved",
    code: "UX-101",
    indication: "Oncologia",
    stage: "approved",
    modality: "chimica",
    patented: true,
    progress: 100,
    waiting: false,
  });
  const preview = launchSupplyPreview(g, "p-approved");
  assert.ok(preview);
  assert.equal(preview.mode, "inhouse");
  assert.ok(preview.initialStock >= 16);
});

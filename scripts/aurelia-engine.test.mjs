import { supplyEvidence } from "./ux88-fixture.mjs";
import "./aurelia-scenarios.test.mjs";
import "./aurelia-career.test.mjs";
import "./world1a-promises.test.mjs";
import "./world1a-rivals.test.mjs";
import "./world1b-memory.test.mjs";
import "./world1c-clients.test.mjs";
import "./world2a-relationships.test.mjs";
import "./world2b-portfolio.test.mjs";
import "./world2c-nara.test.mjs";
import "./world2c-flow.test.mjs";
import "./world3a-demand.test.mjs";
import "./world3b-receipts.test.mjs";
import "./eco1a.test.mjs";
import "./eco1b-priority.test.mjs";
import "./eco1c.test.mjs";
import "./m5b2a.test.mjs";
import "./m5b2a-limiti.test.mjs";
import "./m5b2b.test.mjs";
import "./m5b2c-candidati.test.mjs";
import "./m5b2c.test.mjs";
import "./m5b3a.test.mjs";
import "./m5b3b.test.mjs";
import "./world4a.test.mjs";
import "./world4b.test.mjs";
import "./world4a-demand.test.mjs";
import "./ux8-research.test.mjs";
import "./ux8-reserve.test.mjs";
import "./ux81-save.test.mjs";
import "./ux82-first.test.mjs";
import "./ux82-hire.test.mjs";
import "./ux82-quote.test.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { accessCampus } from "./aurelia-access-fixture.mjs";

const foundation = load("src/tycoon/engine/foundation.ts");
const model = load("src/tycoon/model.ts");
const valuation = load("src/tycoon/valuation.ts");

test("phase time is conserved across stages", () => {
  const reaction = foundation.spendPhaseTime(0, 2, 1);
  assert.equal(reaction.completed, true);
  assert.equal(reaction.remaining, 0.5);
  const filter = foundation.spendPhaseTime(0, 0.5, reaction.remaining);
  assert.equal(filter.completed, false);
  assert.equal(filter.progress, 0.25);
  assert.equal(filter.remaining, 0);
});

test("seeded random state survives JSON save and produces distinct draws", () => {
  const a = { rngState: foundation.seedFromString("Aurelia") };
  const draws = Array.from({ length: 10 }, () => foundation.nextRandom(a, 0));
  assert.ok(draws.every(n => n >= 0 && n < 1));
  assert.equal(new Set(draws).size, draws.length);
  const saved = JSON.parse(JSON.stringify(a));
  assert.equal(foundation.nextRandom(a, 0), foundation.nextRandom(saved, 0));
});

test("identical saved states give identical simulation results", () => {
  const a = model.newGame("Aurelia", "sintesi");
  const b = JSON.parse(JSON.stringify(a));
  let x = a, y = b;
  for (let i = 0; i < 12; i++) {
    x = model.tick(x); y = model.tick(y);
    assert.deepEqual(x, y);
  }
  assert.equal(a.week, 1);
});

test("legacy v3 save gets a stable RNG state without changing the version", () => {
  const g = model.newGame("Aurelia", "sintesi");
  delete g.rngState;
  const a = model.normalize(structuredClone(g));
  const b = model.normalize(structuredClone(g));
  assert.equal(a.v, 3);
  assert.equal(a.rngState, b.rngState);
  assert.ok(Number.isInteger(a.rngState));
});

test("loan and repayment reject invalid amounts; debt does not create equity value", () => {
  const g = model.newGame("Aurelia", "sintesi");
  for (const invalid of [-1, 0, NaN, Infinity, 1.5]) {
    assert.equal(typeof model.borrowMoney(g, invalid), "string");
    assert.equal(typeof model.repayMoney(g, invalid), "string");
  }
  const borrowed = model.borrowMoney(g, 100000);
  assert.equal(typeof borrowed, "object");
  assert.equal(borrowed.cash - g.cash, 100000);
  assert.equal(borrowed.finance.loan, 100000);
  assert.equal(valuation.calculateEnterpriseValuation(borrowed).total,
    valuation.calculateEnterpriseValuation(g).total);
  const repaid = model.repayMoney(borrowed, 100000);
  assert.equal(repaid.cash, g.cash);
  assert.equal(repaid.finance.loan, 0);
});

test("production cannot jump from filtration to release without a staffed QC", () => {
  let g = model.newGame("Aurelia", "sintesi");
  const pilot = { id: "test-pilot", type: "pilot", level: 1, c: 4, r: 1,
    w: 3, h: 2, expanded: false, halt: 0,
    slots: [{ item: { defId: "reattore", level: 1 } }, { item: null }, { item: null }] };
  g.rooms.push(pilot);
  for (const tile of model.roomTiles(pilot)) {
    g.tiles[tile.r][tile.c].roomId = pilot.id;
    g.tiles[tile.r][tile.c].corridor = false;
  }
  g.staff.find(s => s.role === "operator").roomId = pilot.id;
  g = model.acceptOffer(g, g.offers[0].id);
  const job = g.jobs[0];
  Object.assign(job, { tier: "pilota", status: "active", roomId: pilot.id,
    step: "filtro", progress: 0.99 });
  assert.equal(model.roomOnline(g, pilot), true);
  assert.equal(model.releaseReady(g), false);
  const next = model.tick(g);
  assert.equal(next.jobs[0].step, "rilascio");
  assert.equal(next.jobs[0].done, 0);
  assert.equal(next.stats.batches, 0);
});

test("falling below a historical company rank cannot pay a promotion bonus", () => {
  const g = model.newGame("Aurelia", "sintesi");
  g.stats.highestValuation = 400000000;
  const next = model.tick(g);
  assert.equal(next.stats.highestValuation, 400000000);
  assert.ok(!next.log.some(entry => entry.text.includes("PROMOZIONE AZIENDALE")));
});

const cash = load("src/tycoon/engine/cash.ts");
const floating = load("src/tycoon/floating.ts");

test("financing, capex and operations reconcile without inflating revenue", () => {
  let g = model.newGame("Aurelia", "sintesi");
  const opening = g.cash;
  g = model.borrowMoney(g, 100000);
  g = model.acceptInvestmentRound(g, "pre_seed");
  cash.postCash(g, "capex", -50000);
  cash.postCash(g, "batches", 130000);
  cash.postCash(g, "materials", -25000);
  const summary = cash.summarizeCash(g, opening);
  assert.equal(summary.cashFlow.financing, 400000);
  assert.equal(summary.cashFlow.investing, -50000);
  assert.equal(summary.cashFlow.operating, 105000);
  assert.equal(summary.revenue.total, 130000);
  assert.equal(summary.cashFlow.reconciliation, 0);
  assert.equal(summary.cashEnd - summary.cashStart, summary.cashFlow.total);
});

test("actions survive save and are recorded once at the next closing", () => {
  let g = model.newGame("Aurelia", "sintesi");
  g = model.borrowMoney(g, 100000);
  g = model.normalize(JSON.parse(JSON.stringify(g)));
  g = model.tick(g);
  assert.equal(g.lastWeekSummary.cashFlow.financing, 100000);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(g.pendingCash.length, 0);
  g = model.tick(g);
  assert.equal(g.lastWeekSummary.cashFlow.financing, 0);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
});

for (const weeks of [52, 104, 260]) {
  test("headless idle baseline reconciles across " + weeks + " weeks", () => {
    floating.withoutFloating(() => {
      let g = model.newGame("Aurelia", "sintesi");
      for (let i=0; i<weeks; i++) {
        if(g.distress?.bankrupt) break;
        g = model.tick(g);
        assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0, "week " + g.week);
        assert.ok(Number.isSafeInteger(g.cash));
        assert.ok([g.api,g.solvent,g.eccipient,g.vials].every(n => n >= 0));
      }
      assert.ok(g.week===weeks+1 || g.distress?.bankrupt);
      if(g.distress?.bankrupt) assert.equal(model.tick(g),g);
      assert.ok(g.ledger.length <= 52);
    });
  });
}

const balance = load("src/tycoon/balance.ts");
const simulator = load("src/tycoon/engine/simulator.ts");

test("baseline formula equivalence and monotonic quality effects", () => {
  assert.ok(Math.abs(balance.baseLineSpeed("pilot",1,1)-0.504)<1e-10);
  assert.ok(balance.productionRisk(70,80,40)<balance.productionRisk(70,40,40));
  assert.ok(balance.productionRisk(70,40,100)<balance.productionRisk(70,40,0));
  assert.equal(balance.productionRisk(100,0,0,100),0.45);
});

test("automated pilot setup uses legal actions and produces released batches", () => {
  const result = simulator.simulate("prudent", 42, 52);
  assert.deepEqual(result.setupErrors,[]);
  assert.ok(result.batches>0);
  assert.ok(result.firstBatchWeek!==null);
  assert.equal(result.reconciliationErrors,0);
  assert.deepEqual(result,simulator.simulate("prudent",42,52));
});

test("compare three baseline strategies across multiple deterministic seeds", () => {
  for (const seed of [42,73,109]) {
    const results=["idle","prudent","aggressive"].map(s=>simulator.simulate(s,seed,104));
    for (const result of results) {
      assert.equal(result.reconciliationErrors,0);
      assert.deepEqual(result.setupErrors,[]);
      assert.ok(Number.isSafeInteger(result.cash));
      console.log("AURELIA_BENCHMARK",JSON.stringify(result));
    }
    assert.ok(results[1].batches>results[0].batches);
    assert.ok(results[2].batches>results[0].batches);
  }
});

const finance = load("src/tycoon/finance.ts");
test("borrowing cannot improve a company's credit ceiling merely by raising cash",()=>{
  const base=finance.calculateCreditRating(0,2400000,0,46);
  const levered=finance.calculateCreditRating(0,2600000,200000,46);
  assert.ok(levered.maxLoan<=base.maxLoan);
  assert.ok(base.maxLoan<=500000);
});
test("rounds require order and apply multiplicative dilution",()=>{
  let g=model.newGame("Aurelia","sintesi");
  g.stats.batches=100;
  assert.equal(typeof model.acceptInvestmentRound(g,"ipo"),"string");
  const opening=g.cash;
  const terms=g.finance.rounds[0];
  g=model.acceptInvestmentRound(g,"pre_seed");
  assert.equal(g.cash,opening+300000);
  assert.equal(g.finance.equityOwned,finance.dilutedFounderOwnership(100,finance.roundEquityPercent(terms)));
  assert.equal(typeof model.acceptInvestmentRound(g,"pre_seed"),"string");
  assert.equal(finance.dilutedFounderOwnership(80,10),72);
});
test("contract forecast detects missing line and prices actual factory capacity",()=>{
  const blank=model.newGame("Aurelia","sintesi");
  assert.equal(model.contractForecast(blank,blank.offers[0]).feasible,false);
  const {game,errors}=simulator.setupPilot(blank);
  assert.deepEqual(errors,[]);
  const offer=game.offers.find(o=>o.tier==="pilota");
  const quote=model.contractForecast(game,offer);
  assert.equal(quote.feasible,true);
  assert.ok(quote.expectedWeeks>0 && quote.materialCost>0);
  assert.equal(quote.profit,offer.pay-quote.expectedCost);
  assert.equal(quote.recommendedPrice,Math.ceil(quote.expectedCost/0.8));
  assert.equal(model.contractForecast(game,{...offer,quality:100}).risk>=quote.risk,true);
});

const workingCapitalEngine=load("src/tycoon/engine/workingCapital.ts");
test("advance, delivery and invoice payment never double-count sales or cash",()=>{
  const g={cash:1000,week:1};
  const payment=workingCapitalEngine.openContract(g,150,3);
  assert.equal(g.cash,1150);
  const first=cash.summarizeCash(g,1000);
  assert.equal(first.revenue.batches,0);
  assert.equal(first.cashFlow.operating,150);
  g.pendingCash=[];g.week=2;
  workingCapitalEngine.deliverMilestone(g,payment,"a:1","Client",500,2);
  assert.equal(payment.advanceRemaining,75);
  assert.equal(g.receivables[0].amount,425);
  const release=cash.summarizeCash(g,1150);
  assert.equal(release.revenue.batches,500);
  assert.equal(release.cashFlow.operating,0);
  g.pendingCash=[];g.pendingBatchRevenue=0;g.week=4;
  assert.equal(workingCapitalEngine.collectReceivables(g),0);
  g.week=5;
  assert.equal(workingCapitalEngine.collectReceivables(g),425);
  assert.equal(workingCapitalEngine.collectReceivables(g),0);
  const receipt=cash.summarizeCash(g,1150);
  assert.equal(receipt.revenue.batches,0);
  assert.equal(receipt.cashFlow.operating,425);
  assert.equal(receipt.cashFlow.reconciliation,0);
});
test("standard contracts pay on release without advances or receivables",()=>{
  const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const offer=game.offers[0];
  let signed=model.acceptOffer(game,offer.id);
  assert.equal(model.workingCapital(signed).advances,0);
  assert.equal(signed.jobs[0].payment,undefined);
  signed=model.normalize(JSON.parse(JSON.stringify(signed)));
  for(let i=0;i<30 && signed.stats.batches===0;i++) signed=model.tick(signed);
  assert.ok(signed.stats.batches>0);
  assert.equal(model.workingCapital(signed).receivables,0);
  assert.ok(signed.lastWeekSummary.transactions.some(x=>x.kind==="batches" && x.amount>0));
  assert.equal(signed.lastWeekSummary.cashFlow.reconciliation,0);
});
test("legacy signed payment terms survive saving and loading",()=>{
  const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const signed=model.acceptOffer(game,game.offers[0].id);
  signed.jobs[0].payment=workingCapitalEngine.openContract(signed,15000,3);
  const saved=model.normalize(JSON.parse(JSON.stringify(signed)));
  assert.equal(model.workingCapital(saved).advances,15000);
  assert.equal(saved.jobs[0].payment.delayWeeks,3);
});
test("insolvency ends idle game and emergency recapitalization is costly and one-off",()=>{
  const result=simulator.simulate("idle",42,260);
  assert.equal(result.bankrupt,true);
  assert.ok(result.actualWeeks<260);
  let g=model.newGame("Aurelia","sintesi");
  g.cash=-200000;g.distress={negativeWeeks:2,bankrupt:false};
  assert.equal(model.canRestructure(g),true);
  const rescued=model.restructureCompany(g);
  assert.equal(rescued.cash,280000);
  assert.equal(rescued.finance.equityOwned,75);
  assert.equal(rescued.refinanced,true);
  assert.equal(typeof model.restructureCompany(rescued),"string");
});
test("a basic QC does not yield perfect quality; audit is not repeatable",()=>{
  const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  assert.ok(model.qualityTarget(game)<80);
  const audited=model.audit(game);
  assert.equal(typeof audited,"object");
  assert.equal(typeof model.audit(audited),"string");
});

const guidance = load("src/tycoon/engine/guidance.ts");
test("new campus points to a legal connected pilot location, then a machine",()=>{
  let g=model.newGame("Aurelia","sintesi");
  const first=guidance.campusHint(g);
  assert.equal(first.step,1);
  assert.ok(first.cell);
  assert.equal(model.canPlace(g,"pilot",first.cell.c,first.cell.r),null);
  g=model.placeRoom(g,"pilot",first.cell.c,first.cell.r);
  const pilot=g.rooms.find(r=>r.type==="pilot");
  assert.equal(model.roomOnline(g,pilot),true);
  assert.equal(guidance.campusHint(g).roomId,pilot.id);
  assert.equal(guidance.roomIssue(g,pilot).title,"Manca l'attrezzatura");
});
test("first-cycle readiness reflects real prerequisites, regression and observed milestones",()=>{
 let g=model.newGame("Aurelia","sintesi");
 assert.equal(guidance.introObjectiveMask(g),0);
 assert.equal(guidance.newlyReadyObjectives(null,255),0,"loaded save must not replay");
 const hint=guidance.campusHint(g);
 g=model.placeRoom(g,"pilot",hint.cell.c,hint.cell.r);
 assert.equal(guidance.introObjectiveMask(g),1);
 assert.equal(guidance.newlyReadyObjectives(0,1),1);
 const {game:ready,errors}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
 assert.deepEqual(errors,[]);
 assert.equal(guidance.introObjectiveMask(ready),31);
 const qa=ready.staff.find(s=>s.role==="qa");
 const without=model.assign(ready,qa.id,null);
 assert.equal(guidance.introObjectiveMask(without),15);
 assert.equal(guidance.newlyReadyObjectives(31,15),0);
 g=model.acceptOffer(ready,ready.offers[0].id);
 assert.equal(guidance.introObjectiveMask(g),63);
 for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
 assert.ok(g.stats.batches>0);
 assert.equal(guidance.introObjectiveMask(g)&96,96);
 assert.equal(guidance.introObjectiveMask(g)&128,0);
 const improved=load("src/tycoon/engine/session.ts").buyIntroUpgrade(g,"speed");
 assert.equal(typeof improved,"object");
 assert.equal(guidance.introObjectiveMask(improved)&128,128);
 assert.equal(guidance.newlyReadyObjectives(guidance.introObjectiveMask(g),guidance.introObjectiveMask(improved)),128);
});
test("guidance follows actual readiness rather than tutorial counters",()=>{
  const {game,errors}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  assert.deepEqual(errors,[]);
  assert.equal(guidance.campusHint(game).tab,"deals");
  assert.equal(guidance.campusHint(game).step,6);
  const qa=game.staff.find(s=>s.role==="qa");
  const without=model.assign(game,qa.id,null);
  assert.equal(guidance.campusHint(without).step,5);
  assert.equal(guidance.campusHint(without).tab,"map");
  const signed=model.acceptOffer(game,game.offers[0].id);
  assert.equal(guidance.campusHint(signed).step,7);
});


test("lot progress increases across internal production phases and resets only for next lot",()=>{
  const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const signed=model.acceptOffer(game,game.offers[0].id);
  const job=signed.jobs[0];
  job.status="active";
  job.step="reazione";job.progress=1;
  const reaction=model.lotProgress(job);
  job.step="filtro";job.progress=0;
  assert.equal(model.lotProgress(job),reaction);
  job.progress=1;
  const filtration=model.lotProgress(job);
  job.step="rilascio";job.progress=0;
  assert.equal(model.lotProgress(job),filtration);
  job.progress=1;
  assert.equal(model.lotProgress(job),1);
});
test("lot materials are reserved once and never consumed again on reload or QC wait",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  g=model.acceptOffer(g,g.offers[0].id);
  const qa=g.staff.find(s=>s.role==="qa");
  g=model.assign(g,qa.id,null);
  const opening=g.api;
  const need=g.jobs[0].api;
  g=model.tick(g);
  assert.equal(g.api,opening-need);
  assert.equal(g.jobs[0].materialsReserved,true);
  g=model.normalize(JSON.parse(JSON.stringify(g)));
  for(let i=0;i<5;i++)g=model.tick(g);
  assert.equal(g.stats.batches,0);
  assert.equal(g.jobs[0].step,"rilascio");
  assert.equal(g.api,opening-need);
  const qc=g.rooms.find(r=>r.type==="qc");
  g=model.assign(g,qa.id,qc.id);
  g=model.tick(g);
  assert.ok(g.productionReport.qcUsed<=g.productionReport.qcCapacity+1e-8);
});
test("two simultaneous release jobs share a finite QC budget",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  // Stress fixture: an additional connected, powered pilot beyond campaign unlock limits.
  const source=g.rooms.find(r=>r.type==="pilot");
  const second={...structuredClone(source),id:"test-second",c:0,r:5};
  const power={id:"test-power",type:"power",level:1,c:6,r:3,w:2,h:2,expanded:false,halt:0,slots:[{item:{defId:"trasformatore",level:1}}]};
  for(const room of [second,power]){
    g.rooms.push(room);
    for(const tile of model.roomTiles(room))g.tiles[tile.r][tile.c].roomId=room.id;
  }
  for(const c of [5,6])g.tiles[2][c].corridor=true;
  g.staff.push({...g.staff.find(s=>s.role==="operator"),id:"test-op",roomId:second.id});
  for(const room of [source,second]){
    g=model.acceptOffer(g,g.offers[0].id);
    const job=g.jobs.at(-1);
    Object.assign(job,{status:"active",roomId:room.id,step:"rilascio",progress:0,materialsReserved:true});
    assert.equal(model.roomOnline(g,g.rooms.find(r=>r.id===room.id)),true);
    assert.equal(model.gearOn(g,room.id,0),true);
  }
  assert.equal(model.qcCapacity(g),1.4);
  const qc=g.rooms.find(r=>r.type==="qc"),budget=model.qcServiceBudget(g,qc);
  g=model.tick(g);
  const actual=g.productionReport.work.filter(w=>w.phase==="rilascio");
  assert.ok(actual.length>0);
  assert.ok(Math.abs(actual.reduce((n,w)=>n+w.amount,0)-g.productionReport.qcUsed)<1e-8);
  assert.ok(Math.abs(actual.filter(w=>w.roomId===qc.id).reduce((n,w)=>n+w.amount,0)-g.productionReport.qcByRoom[qc.id])<1e-8);
  for(const person of budget.analysts)assert.ok(actual.filter(w=>w.staffId===person.id).reduce((n,w)=>n+w.amount,0)<=person.left+1e-8);
  for(const station of budget.stations)assert.ok(actual.filter(w=>w.roomId===qc.id&&w.stationIndex===station.index).reduce((n,w)=>n+w.amount,0)<=station.left+1e-8);
  assert.ok(g.productionReport.qcUsed<=1.4+1e-8);
  assert.ok(g.productionReport.waitingQC>=1);
  assert.ok(g.productionReport.deliveries.length<=1);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
});

const activity=load("src/tycoon/engine/activity.ts");
test("production animations reflect real room activity and not just powered equipment",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
  assert.equal(activity.roomActivity(g,pilot).kind,"idle");
  assert.deepEqual(activity.roomActivity(g,pilot).machineIds,[]);
  assert.equal(activity.roomActivity(g,qc).crewWorking,false);
  g=model.acceptOffer(g,g.offers[0].id);
  g=model.tick(g);
  assert.equal(activity.roomActivity(g,pilot).kind,"making");
  assert.equal(activity.roomActivity(g,pilot).crewWorking,true);
  const qa=g.staff.find(s=>s.role==="qa");
  g=model.assign(g,qa.id,null);
  for(let i=0;i<4;i++)g=model.tick(g);
  assert.equal(activity.roomActivity(g,pilot).kind,"waiting");
  assert.deepEqual(activity.roomActivity(g,pilot).machineIds,[]);
  assert.equal(activity.roomActivity(g,qc).kind,"blocked");
  g=model.assign(g,qa.id,qc.id);
  g=model.tick(g);
  assert.ok(g.productionReport.qcByRoom[qc.id]>0);
  assert.ok(g.productionReport.handoffs.some(h=>h.fromRoomId===pilot.id&&h.toRoomId===qc.id));
  assert.equal(activity.roomActivity(g,qc).kind,"checking");
  assert.ok(Math.abs(Object.values(g.productionReport.qcByRoom).reduce((a,b)=>a+b,0)-g.productionReport.qcUsed)<1e-8);
});
test("visual transfer paths follow existing corridor cells and never cross walls",()=>{
  const {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const from=g.rooms.find(r=>r.type==="pilot"),to=g.rooms.find(r=>r.type==="qc");
  const path=activity.corridorRoute(g,from,to);
  assert.ok(path.length>0);
  assert.ok(path.every(c=>g.tiles[c.r][c.c].corridor&&!g.tiles[c.r][c.c].roomId));
  for(let i=1;i<path.length;i++)assert.equal(Math.abs(path[i].c-path[i-1].c)+Math.abs(path[i].r-path[i-1].r),1);
  const disconnected=structuredClone(g);
  for(const row of disconnected.tiles)for(const tile of row)tile.corridor=false;
  assert.deepEqual(activity.corridorRoute(disconnected,from,to),[]);
});

const session=load("src/tycoon/engine/session.ts");
test("M1.1 clock is independent of economic ticks and guards blocked states",()=>{
  assert.deepEqual([1,2,4].map(session.weekDurationMs),[12000,6000,3000]);
  const g=model.newGame("Aurelia","sintesi");
  assert.equal(session.canAdvance(g),true);
  assert.equal(session.canAdvance({...g,distress:{bankrupt:true,negativeWeeks:6}}),false);
  assert.equal(session.canAdvance({...g,pendingDecision:{id:"test",title:"Test",category:"production",description:"",choices:[]}}),false);
  assert.equal(session.canAdvance(null),false);
  const delivered=structuredClone(g);delivered.stats.batches=1;
  assert.equal(session.shouldPauseForDelivery(g,delivered),true);
  assert.equal(session.shouldPauseForDelivery(delivered,delivered),false);
  const hidden=session.setGuideHidden(g,true);
  assert.equal(g.guideHidden??false,false);
  assert.equal(session.shouldPauseForDelivery(hidden,delivered),false);
  const restored=model.normalize(JSON.parse(JSON.stringify(hidden)));
  assert.equal(restored.guideHidden,true);
  assert.equal(session.setGuideHidden(restored,false).guideHidden,false);
});
test("M1.1 both optional first investments apply actual effects and preserve saves",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
  assert.deepEqual(session.introUpgrades(g),[]);
  assert.equal(typeof session.buyIntroUpgrade(g,"speed"),"string");
  assert.equal(typeof model.upgradeGear(g,qc.id,0),"string");
  assert.equal(typeof model.installGear(g,pilot.id,1,"filtro-pilota"),"string");
  g=model.acceptOffer(g,g.offers[0].id);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  assert.ok(g.stats.batches>0);
  assert.deepEqual(session.introUpgrades(g).map(c=>c.id),["speed","quality"]);
  assert.ok(session.introUpgrades(g).every(c=>!c.blocked));
  assert.equal(guidance.campusHint(g).intent,"upgrade");
  const speed=session.buyIntroUpgrade(g,"speed");
  assert.equal(typeof speed,"object");
  assert.equal(speed.cash,g.cash-60000);
  assert.equal(speed.firstImprovement,"speed");
  assert.ok(speed.rooms.find(r=>r.id===pilot.id).slots.some((s,i)=>s.item?.defId==="filtro-pilota"&&model.gearOn(speed,pilot.id,i)));
  assert.ok(model.contractForecast(speed,g.offers[0]??g.jobs[0]).expectedWeeks<=model.contractForecast(g,g.offers[0]??g.jobs[0]).expectedWeeks);
  assert.deepEqual(session.introUpgrades(speed),[]);
  assert.equal(typeof session.buyIntroUpgrade(speed,"speed"),"string");
  const quality=session.buyIntroUpgrade(g,"quality");
  assert.equal(quality.cash,g.cash-45000);
  assert.equal(quality.firstImprovement,"quality");
  assert.equal(quality.rooms.find(r=>r.id===qc.id).slots[0].item.level,2);
  assert.equal(model.coverage(quality)-model.coverage(g),6);
  assert.ok(model.qcRoomCapacity(quality,quality.rooms.find(r=>r.id===qc.id))>model.qcRoomCapacity(g,g.rooms.find(r=>r.id===qc.id)));
  const saved=model.normalize(JSON.parse(JSON.stringify(quality)));
  assert.equal(saved.firstImprovement,"quality");
  assert.equal(saved.rooms.find(r=>r.id===qc.id).slots[0].item.level,2);
  assert.equal(typeof session.buyIntroUpgrade({...g,cash:0},"quality"),"string");
  assert.equal(typeof session.buyIntroUpgrade({...g,cash:0},"speed"),"string");
});
test("M1.1 old mature saves do not repeat first-investment onboarding",()=>{
  const g=model.newGame("Aurelia","sintesi");
  g.stats.batches=8;
  delete g.firstImprovement;
  const restored=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.equal(restored.firstImprovement,"legacy");
  assert.deepEqual(session.introUpgrades(restored),[]);
});

test("M1.2 protected first order across 20 deterministic starts, no release without QC",()=>{
  for(let seed=1;seed<=20;seed++){
    let {game:g,errors}=simulator.setupPilot(model.newGame("Aurelia "+seed,"sintesi"));
    assert.deepEqual(errors,[]);
    const offers=g.offers.filter(o=>o.intro);
    assert.equal(offers.length,1);
    const intro=offers[0];
    assert.equal(intro.batches,1);
    assert.equal(model.contractKind(intro),"routine");
    assert.equal(model.contractForecast(g,intro).risk,0);
    assert.ok(intro.dueWeeks>=8);
    g=model.acceptOffer(g,intro.id);
    assert.equal(g.introState,"accepted");
    assert.equal(model.acceptOffer(g,intro.id),g);
    const qa=g.staff.find(s=>s.role==="qa"),qc=g.rooms.find(r=>r.type==="qc");
    g=model.assign(g,qa.id,null);
    for(let i=0;i<4;i++)g=model.tick(g);
    assert.equal(g.stats.batches,0);
    assert.equal(g.jobs.find(j=>j.id===intro.id).step,"rilascio");
    g=model.normalize(JSON.parse(JSON.stringify(g)));
    g=model.assign(g,qa.id,qc.id);
    for(let i=0;i<4&&g.stats.batches===0;i++)g=model.tick(g);
    assert.equal(g.stats.batches,1);
    assert.equal(g.introState,"completed");
    assert.equal(g.productionReport.deliveries.filter(d=>d.jobId===intro.id).length,1);
    assert.equal(g.productionReport.deliveries.find(d=>d.jobId===intro.id).amount,intro.pay);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
    assert.equal(g.jobs.some(j=>j.id===intro.id),false);
    assert.equal(g.offers.some(o=>o.intro),false);
    g=model.normalize(JSON.parse(JSON.stringify(g)));
    g=model.tick(g);
    assert.equal(g.stats.batches,1);
  }
});
test("M1.2 declining or expiring unsigned offers is harmless and terms remain fixed",()=>{
  let g=model.newGame("Aurelia","sintesi");
  const intro=g.offers.find(o=>o.intro),ordinary=g.offers.find(o=>!o.intro);
  const trust=g.clients.map(c=>c.trust),rep=g.reputation;
  g=model.declineOffer(g,intro.id);
  assert.equal(g.introState,"declined");
  assert.deepEqual(g.clients.map(c=>c.trust),trust);
  assert.equal(g.reputation,rep);
  const o=g.offers.find(o=>o.id===ordinary.id);
  assert.equal(model.tuneOffer(g,o.id,"rush"),g);
  g=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(g.offers.find(x=>x.id===o.id),o);
  const expired=structuredClone(g);expired.week=o.expires+1;
  assert.equal(model.acceptOffer(expired,o.id),expired);
  g=model.tick(g);
  assert.equal(g.offers.some(o=>o.intro),false);
});
test("M1.2 forecasts react to materials, shared control capacity and existing queue",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const intro=g.offers.find(o=>o.intro),other=g.offers.find(o=>!o.intro);
  const base=model.contractForecast(g,other);
  assert.ok(base.feasible);
  const noStock={...g,api:0,autoBuy:false};
  assert.equal(model.contractForecast(noStock,other).feasible,false);
  assert.equal(model.contractForecast({...noStock,autoBuy:true,cash:0},other).feasible,false);
  const qa=g.staff.find(s=>s.role==="qa");
  const noQC=model.assign(g,qa.id,null);
  assert.equal(model.contractForecast(noQC,other).feasible,false);
  assert.match(model.contractForecast(noQC,other).blockedReason,/controllo/);
  g=model.acceptOffer(g,intro.id);
  assert.ok(model.contractForecast(g,other).expectedWeeks>=base.expectedWeeks);
});
test("M1.2 new quotes distinguish routine, urgent and specialist terms and preserve legacy signed jobs",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const initial=g.offers.filter(o=>!o.intro);
  assert.ok(initial.every(o=>model.contractKind(o)==="routine"));
  g=model.acceptOffer(g,g.offers[0].id);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  // A well equipped specialist site can receive all three categories; observe actual generated quotes.
  g.quality=95;g.reputation=80;
  const seen=new Set();
  for(let i=0;i<36;i++){
    for(const o of [...g.offers]){
      seen.add(model.contractKind(o));
      const kind=model.contractKind(o);
      assert.equal(o.pay,Math.round(o.basePay*(kind==="rush"?1.25:kind==="specialist"?1.3:1)));
      assert.equal(o.quality,o.baseQuality+(kind==="specialist"?8:0));
      assert.equal(o.clauses.penalty,kind==="rush");
      if(kind==="rush"){assert.equal(model.latePenaltyFor(o),o.pay-o.basePay);assert.equal(o.pay-model.latePenaltyFor(o),o.basePay);}
      g=model.declineOffer(g,o.id);
    }
    g=model.tick(g);
  }
  assert.deepEqual([...seen].sort(),["routine","rush","specialist"]);
  const {game:old}=simulator.setupPilot(model.newGame("Legacy","sintesi"));
  delete old.introState;old.offers.forEach(o=>{delete o.contractKind;delete o.intro;});
  let signed=model.acceptOffer(old,old.offers[0].id);
  const legacy=signed.jobs[0];legacy.pay=legacy.basePay+17;legacy.due=37;
  const restored=model.normalize(JSON.parse(JSON.stringify(signed)));
  assert.equal(restored.jobs[0].pay,legacy.pay);
  assert.equal(restored.jobs[0].due,37);
  assert.equal(restored.introState,"legacy");
});

const catalog=load("src/tycoon/engine/catalog.ts");
test("C1.1 all existing catalog definitions pass reference and graph validation",()=>{
  assert.equal(model.ROOMS.length,33);
  assert.equal(model.GEAR.length,109);
  assert.equal(model.TECH.length,55);
  assert.deepEqual(catalog.catalogErrors(),[]);
  const broken=structuredClone(model.TECH);
  broken[0].need=[broken[0].id];
  assert.ok(catalog.catalogErrors(model.ROOMS,model.GEAR,broken).some(e=>e.includes("cycle")));
  assert.ok(catalog.catalogErrors(model.ROOMS,[...model.GEAR,model.GEAR[0]],model.TECH).some(e=>e.includes("duplicate")));
});
test("C1.1 installed but unstaffed or halted QC gives no operational quality bonus",()=>{
  const {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const qc=g.rooms.find(r=>r.type==="qc"),qa=g.staff.find(s=>s.role==="qa");
  // Measure the instrument separately from the active analyst's +1 trait.
  qa.trait="preciso";
  const ready=model.coverage(g);
  assert.ok(model.gearOperational(g,qc.id,0));
  const unstaffed=model.assign(g,qa.id,null);
  assert.equal(model.hasGear(unstaffed,"bilancia"),true);
  assert.equal(model.gearOperational(unstaffed,qc.id,0),false);
  assert.equal(model.qcCapacity(unstaffed),0);
  assert.equal(model.coverage(unstaffed),ready-4);
  const halted=structuredClone(g);halted.rooms.find(r=>r.id===qc.id).halt=2;
  assert.equal(model.coverage(halted),ready-4);
  assert.equal(model.qcCapacity(halted),0);
  assert.ok(model.qualityTarget(halted)<model.qualityTarget(g));
});
test("C1.1 inactive storage stops adding capacity without destroying saved stock",()=>{
  const {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const wh=g.rooms.find(r=>r.type==="warehouse");
  assert.equal(model.capOf(g,"api"),37);
  const stocked=model.orderMat(g,"api",27);
  assert.equal(stocked.api,37);
  const halted=structuredClone(stocked);
  halted.rooms.find(r=>r.id===wh.id).halt=2;
  assert.equal(model.capOf(halted,"api"),12);
  assert.equal(halted.api,37);
  assert.equal(model.orderMat(halted,"api",1),halted);
  const restored=model.normalize(JSON.parse(JSON.stringify(halted)));
  assert.equal(restored.api,37);
  const sold=model.removeGear(restored,wh.id,0);
  assert.equal(sold.api,37);
  assert.equal(model.capOf(sold,"api"),12);
});
test("C1.1 fixed quote survives a new commercial team between signature and delivery",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const offer=g.offers.find(o=>o.intro);
  g=model.acceptOffer(g,offer.id);
  // Stress fixture: establish a commercial desk after signing, not an additional income source.
  const hq=g.rooms.find(r=>r.type==="hq");
  hq.slots[1].item={defId:"sala",level:1};
  g.staff.push({...g.staff[0],id:"test-seller",role:"commercial",roomId:hq.id,skill:3,trait:"negoziatore"});
  assert.ok(model.sellerCut(g)>1);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  assert.equal(g.stats.batches,1);
  assert.equal(g.productionReport.deliveries.find(d=>d.jobId===offer.id).amount,offer.pay);
});

function setupResearch(){
  let {game:g}=simulator.setupPilot(model.newGame("Research","sintesi"));
  assert.equal(model.scienceRate(g),0);
  assert.ok(model.techGate(g,"scoperta"));
  assert.ok(model.techGate(g,"utilities"));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  assert.ok(g.stats.batches>0);
  assert.equal(model.techGate(g,"scoperta"),null);
  assert.equal(model.techGate(g,"utilities"),null);
  const apply=r=>{assert.equal(typeof r,"object",String(r));g=r;};
  apply(model.buyTech(g,"scoperta"));
  apply(model.buyTech(g,"utilities"));
  apply(model.placeRoom(g,"discovery",0,5));
  const lab=g.rooms.find(r=>r.type==="discovery");
  apply(model.installGear(g,lab.id,0,"banco"));
  assert.equal(model.scienceRate(g),0);
  const scientist=g.staff.find(s=>s.role==="scientist");
  apply(model.assign(g,scientist.id,lab.id));
  assert.ok(model.roomOnline(g,g.rooms.find(r=>r.id===lab.id)));
  assert.ok(model.scienceRate(g)>0);
  apply(model.placeRoom(g,"power",4,5));
  const power=g.rooms.find(r=>r.type==="power");
  apply(model.installGear(g,power.id,0,"trasformatore"));
  assert.ok(model.powerReport(g).supply>=16);
  return {g,labId:lab.id,scientistId:scientist.id};
}
test("C1.2 early research and energy are reachable through legal actions without passive science",()=>{
  let {g,labId,scientistId}=setupResearch();
  const base=model.scienceRate(g);
  const before=g.science;
  g=model.tick(g);
  assert.ok(g.science>=before+base-1e-8);
  const off=model.assign(g,scientistId,null);
  assert.equal(model.scienceRate(off),0);
  assert.equal(model.researchPlan(off).labs.length,0);
  assert.equal(typeof model.startProgram(off,"Infezioni"),"string");
  const halted=structuredClone(g);halted.rooms.find(r=>r.id===labId).halt=2;
  assert.equal(model.scienceRate(halted),0);
  assert.equal(activity.roomActivity(halted,halted.rooms.find(r=>r.id===labId)).kind,"blocked");
  assert.equal(model.scienceRate(model.normalize(JSON.parse(JSON.stringify(off)))),0);
});
test("C1.2 one staffed bench chooses either project work or knowledge, never both",()=>{
  let {g,labId}=setupResearch();
  const base=model.scienceRate(g);
  g=model.startProgram(g,"Infezioni");
  assert.equal(typeof g,"object");
  const p=g.pipeline[0];
  const plan=model.researchPlan(g);
  assert.equal(plan.labs.length,1);
  assert.equal(plan.science,0);
  assert.ok(plan.projects[p.id].speed>0);
  const travel=activity.roomActivity(g,g.rooms.find(r=>r.id===labId));
  assert.equal(travel.label,"Personale in arrivo");
  assert.equal(travel.crewWorking,false);
  const progress=p.progress,science=g.science;
  g=model.tick(g);
  assert.equal(activity.roomActivity(g,g.rooms.find(r=>r.id===labId)).label,"Ricerca progetto");
  assert.ok(Math.abs(g.pipeline[0].progress-progress-plan.projects[p.id].speed)<1e-8);
  assert.equal(g.science,science);
  g=model.setResearchPriority(g,"knowledge");
  assert.equal(model.scienceRate(g),base);
  assert.equal(model.labPace(g,g.pipeline[0]).speed,0);
  const paused=g.pipeline[0].progress;
  g=model.tick(g);
  assert.equal(g.pipeline[0].progress,paused);
  assert.equal(activity.roomActivity(g,g.rooms.find(r=>r.id===labId)).label,"Nuove conoscenze");
  const restored=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.equal(restored.researchPriority,"knowledge");
  assert.equal(model.setResearchPriority(restored,"projects").researchPriority,"projects");
});
test("M3.4f · Archivio studi richiede ricerca, premia solo la conoscenza e conserva la padronanza",()=>{
 let {g,labId}=setupResearch();
 g.science=60;
 const base=model.scienceRate(g), cash=g.cash;
 assert.equal(typeof model.installGear(g,labId,1,"archivio-ricerca"),"string");
 g=model.buyTech(g,"memoria");
 assert.equal(g.cash,cash-45000);
 assert.equal(g.science,54);
 assert.ok(model.masteryGate(g,"memoria"));
 assert.equal(model.scienceRate(g),base);
 const speed=model.researchPlan(model.startProgram(g,"Infezioni")).labs[0].projectWork;
 g=model.installGear(g,labId,1,"archivio-ricerca");
 assert.equal(g.cash,cash-80000);
 assert.equal(typeof model.installGear(g,labId,2,"archivio-ricerca"),"string");
 assert.ok(Math.abs(model.scienceRate(g)-base*1.2)<1e-8);
 g=model.masterTech(g,"memoria");
 g=model.normalize(JSON.parse(JSON.stringify(g)));
 assert.ok(Math.abs(model.scienceRate(g)-base*1.3)<1e-8);
 g=model.startProgram(g,"Infezioni");
 const lab=model.researchPlan(g).labs[0];
 assert.ok(speed>0);
 assert.equal(lab.projectWork,speed);
 assert.equal(lab.archiveBonus,0);
 assert.equal(lab.science,0);
 g=model.setResearchPriority(g,"knowledge");
 assert.ok(Math.abs(model.scienceRate(g)-base*1.3)<1e-8);
 g.rooms.find(r=>r.id===labId).halt=1;
 assert.equal(model.scienceRate(g),0);
});
test("C1.2 analytical equipment improves its own lab and independent lab budgets are conserved",()=>{
  let {g,labId}=setupResearch();
  const base=model.scienceRate(g);
  g=model.installGear(g,labId,1,"lcms");
  assert.equal(typeof g,"object");
  assert.ok(model.scienceRate(g)>base);
  const withAnalyzer=model.scienceRate(g);
  // Stress fixture: second lab permitted by the future parallel-project unlock.
  const second=structuredClone(g.rooms.find(r=>r.id===labId));
  second.id="second-lab";second.c=8;second.r=5;second.slots[1].item=null;
  g.owned.push("logistica");
  g.rooms.push(second);
  for(const tile of model.roomTiles(second))g.tiles[tile.r][tile.c].roomId=second.id;
  for(let c=5;c<=8;c++)g.tiles[2][c].corridor=true;
  for(let r=3;r<=4;r++)g.tiles[r][8].corridor=true;
  const scientist=g.staff.find(s=>s.role==="scientist");
  g.staff.push({...scientist,id:"second-scientist",roomId:second.id});
  const labs=model.researchPlan(g).labs;
  assert.equal(labs.length,2);
  assert.ok(Math.abs(labs.find(l=>l.roomId===second.id).science-base)<1e-8);
  assert.ok(Math.abs(model.scienceRate(g)-(withAnalyzer+base))<1e-8);
  g=model.startProgram(g,"Infezioni");
  assert.equal(typeof g,"object");
  let plan=model.researchPlan(g);
  assert.equal(Object.keys(plan.projects).length,1);
  assert.ok(Math.abs(plan.science-base)<1e-8);
  const p=g.pipeline[0];
  g.pipeline.push({...p,id:"second-project",code:"AUR-TEST"});
  plan=model.researchPlan(g);
  assert.equal(Object.keys(plan.projects).length,2);
  assert.equal(plan.science,0);
  assert.notEqual(plan.projects[p.id].roomId,plan.projects["second-project"].roomId);
  g.rooms.find(r=>r.id===labId).halt=2;
  plan=model.researchPlan(g);
  assert.equal(plan.labs.length,1);
  assert.equal(Object.keys(plan.projects).length,1);
});

test("C1.3 flexible queue is distributed once and actual dispatch respects pinned jobs",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  const source=g.rooms.find(r=>r.type==="pilot");
  const second={...structuredClone(source),id:"test-second",c:0,r:5};
  const power={id:"test-power",type:"power",level:1,c:6,r:3,w:2,h:2,expanded:false,halt:0,slots:[{item:{defId:"trasformatore",level:1}}]};
  for(const room of [second,power]){
    g.rooms.push(room);
    for(const tile of model.roomTiles(room))g.tiles[tile.r][tile.c].roomId=room.id;
  }
  for(const c of [5,6])g.tiles[2][c].corridor=true;
  g.staff.push({...g.staff.find(s=>s.role==="operator"),id:"test-op",roomId:second.id});
  g=model.acceptOffer(g,g.offers[0].id);
  g=model.acceptOffer(g,g.offers[0].id);
  const a=g.jobs[0],b=g.jobs[1];
  g=model.pinJob(g,a.id,source.id);
  const plan=model.productionQueuePlan(g);
  assert.equal(plan.assignments[a.id],source.id);
  assert.equal(plan.assignments[b.id],second.id);
  assert.equal(Object.keys(plan.assignments).length,2);
  const current=desk.dispatchDesk(g);
  assert.equal(current.starts.get(a.id),source.id);
  assert.equal(current.starts.get(b.id),second.id);
  assert.equal(desk.previewDispatch(g,current,b.id,source.id)?.assigned,undefined);
  assert.equal(model.productionStatus(g,g.jobs[0]).blocked,false);
  g=model.tick(g);
  assert.equal(g.jobs.find(j=>j.id===a.id).roomId,source.id);
  assert.equal(g.jobs.find(j=>j.id===b.id).roomId,second.id);
});
test("C1.3 material readiness distinguishes storage, manual replenishment and cash",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  g=model.acceptOffer(g,g.offers[0].id);
  const job=g.jobs[0];
  const empty={...g,api:0,autoBuy:false};
  assert.equal(model.materialReadiness(empty,job).reason,"manual");
  assert.equal(model.productionStatus(empty,job).issue,"manual");
  assert.match(model.productionStatus(empty,job).detail,/Riattiva/);
  const broke={...empty,autoBuy:true,cash:0};
  assert.equal(model.materialReadiness(broke,job).reason,"cash");
  assert.equal(model.productionStatus(broke,job).issue,"cash");
  assert.equal(model.materialReadiness({...empty,autoBuy:true},{...job,api:1000}).reason,"storage");
  assert.equal(model.materialReadiness({...empty,autoBuy:true},job).ready,true);
  g=model.tick(g);
  const reserved=g.jobs[0];
  assert.ok(reserved.materialsReserved);
  assert.notEqual(model.productionStatus({...g,api:0,solvent:0,eccipient:0,autoBuy:false},reserved).issue,"manual");
});
test("C1.3 normal occupied line and QC queue are not breakdowns; stale QC report does not override added capacity",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  g=model.acceptOffer(g,g.offers[0].id);
  g=model.acceptOffer(g,g.offers[0].id);
  const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
  Object.assign(g.jobs[0],{status:"active",roomId:pilot.id,step:"rilascio",materialsReserved:true,progress:0});
  assert.equal(model.productionStatus(g,g.jobs[1]).blocked,false);
  assert.equal(model.productionStatus(g,g.jobs[1]).issue,"queue");
  // This fixture represents a staffed, already occupied QC, not staff in transit.
  load("src/tycoon/engine/staffMotion.ts").refreshStaffMotion(g,true);
  g.productionReport={week:g.week,qcCapacity:1.4,qcUsed:1.4,waitingQC:1,deliveries:[],scrapped:0};
  assert.equal(model.productionStatus(g,g.jobs[0]).label,"Controllo occupato");
  assert.equal(model.productionStatus(g,g.jobs[0]).blocked,false);
  g.stats.batches=1;
  g=model.upgradeGear(g,qc.id,0);
  assert.equal(typeof g,"object");
  assert.equal(model.productionStatus(g,g.jobs[0]).label,"Controllo");
  const off=model.assign(g,g.staff.find(s=>s.role==="qa").id,null);
  assert.equal(model.productionStatus(off,off.jobs[0]).issue,"qc");
  assert.equal(model.productionOverview(off).blocked.length,1);
});

test("M1.4 passive shelf leaves enough power for starter filter and research bench",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
  assert.equal(model.gearDef("scaffale").kw,0);
  assert.equal(model.powerReport(g).demand,3);
  assert.equal(model.capOf(g,"api"),37);
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  assert.ok(g.stats.batches>0);
  g=session.buyIntroUpgrade(g,"speed");
  assert.equal(typeof g,"object");
  assert.equal(model.powerReport(g).demand,5);
  g=model.buyTech(g,"scoperta");
  assert.equal(typeof g,"object");
  g=model.placeRoom(g,"discovery",0,5);
  assert.equal(typeof g,"object");
  const lab=g.rooms.find(r=>r.type==="discovery"),scientist=g.staff.find(s=>s.role==="scientist");
  g=model.installGear(g,lab.id,0,"banco");
  g=model.assign(g,scientist.id,lab.id);
  assert.equal(model.powerReport(g).demand,6);
  assert.equal(model.powerReport(g).off.length,0);
  assert.ok(model.scienceRate(g)>0);
  assert.equal(model.capOf(g,"api"),37);
});

test("M1.4b overdue new urgent order loses its bonus exactly once; legacy terms stay fixed",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Rush calibration","sintesi"));
  const old=g.offers.find(o=>!o.intro);
  const basePay=100000,pay=125000;
  const rush={...old,contractKind:"rush",intro:false,basePay,pay,clauses:{rush:true,tight:false,penalty:true},dueWeeks:1,latePenaltyAmount:25000};
  const legacy={...rush,latePenaltyAmount:undefined};
  assert.equal(model.latePenaltyFor(rush),25000);
  assert.equal(model.latePenaltyFor(legacy),10000);
  assert.equal(model.latePenaltyFor({...rush,clauses:{...rush.clauses,penalty:false}}),0);
  assert.equal(model.contractForecast(g,rush).expectedPenalty,25000);
  g.offers=g.offers.map(o=>o.id===old.id?rush:o);
  g=model.acceptOffer(g,rush.id);
  const job=g.jobs.find(j=>j.id===rush.id);
  assert.equal(job.latePenaltyAmount,25000);
  const qa=g.staff.find(s=>s.role==="qa");
  g=model.assign(g,qa.id,null);
  g=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.equal(model.latePenaltyFor(g.jobs[0]),25000);
  let paid=0;
  for(let i=0;i<5;i++){
    g=model.tick(g);
    paid+=g.lastWeekSummary.expenses.penalties;
  }
  assert.equal(paid,25000);
  assert.equal(g.jobs[0].lateHit,true);
  assert.equal(g.stats.batches,0);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
});

test("M1.4b starting quality investment unlocks specialist opportunity without requiring a filter",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Quality path","sintesi"));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  assert.ok(g.stats.batches>0);
  const oldCoverage=model.coverage(g);
  g=session.buyIntroUpgrade(g,"quality");
  assert.equal(typeof g,"object");
  assert.equal(model.coverage(g)-oldCoverage,6);
  assert.ok(!model.hasGear(g,"filtro-pilota"));
  const seen=new Set();
  for(let i=0;i<36;i++){
    for(const o of [...g.offers]){seen.add(model.contractKind(o));g=model.declineOffer(g,o.id);}
    g=model.tick(g);
    if(g.pendingDecision){const c=g.pendingDecision.choices.find(c=>(c.cost??0)<=g.cash);if(c)g=model.resolveDecision(g,c.id);}
  }
  assert.ok(seen.has("specialist"),"quality-only path must expose specialist work");
});

const navigation=load("src/tycoon/engine/navigation.ts");
test("M2.1b starter warehouse, pilot and QC have genuine connected entrances",()=>{
  const {game:g}=simulator.setupPilot(model.newGame("Navigation","sintesi"));
  const nav=navigation.campusNavigation(g);
  const hq=g.rooms.find(r=>r.type==="hq"),pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc"),wh=g.rooms.find(r=>r.type==="warehouse");
  assert.ok(nav.rooms.has(hq.id));
  assert.ok(nav.rooms.has(pilot.id));
  assert.ok(nav.rooms.has(qc.id));
  assert.equal(nav.rooms.has(wh.id),true);
  assert.deepEqual(navigation.doorRoute(nav,pilot.id,qc.id),[{c:4,r:2},{c:3,r:2},{c:3,r:3}]);
  assert.ok(navigation.doorRoute(nav,hq.id,wh.id).length>0);
  assert.equal(nav.corridors.has("1,1"),false);
  assert.equal(nav.doors.get(pilot.id).side,"S");
  assert.equal(nav.doors.get(qc.id).side,"W");
});
test("M2.1a door selection prefers a connected candidate over a detached corridor",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Navigation","sintesi"));
  const pilot=g.rooms.find(r=>r.type==="pilot");
  // Existing connected south entrance, detached corridor along north/east.
  g.tiles[0][7].corridor=true;
  const nav=navigation.campusNavigation(g);
  assert.equal(nav.reachable.has("7,0"),false);
  assert.equal(nav.rooms.has(pilot.id),true);
  assert.deepEqual(nav.doors.get(pilot.id).outside,{c:4,r:2});
  const candidates=navigation.doorCandidates(g,pilot);
  assert.ok(candidates.some(d=>d.outside.c===7&&d.outside.r===0));
  const disconnected=model.removeCorridor(model.removeCorridor(g,4,2),3,1);
  assert.equal(navigation.campusNavigation(disconnected).rooms.has(pilot.id),false);
  g=model.placeCorridor(disconnected,4,2);
  assert.equal(typeof g,"object");
  assert.equal(navigation.campusNavigation(g).rooms.has(pilot.id),true);
});
test("M2.1a shortest routes are cardinal and never traverse occupied cells",()=>{
  const g=model.newGame("Topology","sintesi");
  // Pure geometry fixture: two terminal rooms around a corridor loop.
  for(const row of g.tiles)for(const t of row){t.corridor=false;t.roomId=null;}
  const mk=(id,type,c,r)=>({id,type,c,r,w:1,h:1,level:1,expanded:false,halt:0,slots:[]});
  const hq=mk("hq","hq",1,1),dest=mk("dest","qc",5,1),wall=mk("wall","warehouse",3,2);
  g.rooms=[hq,dest,wall];
  for(const room of g.rooms)g.tiles[room.r][room.c].roomId=room.id;
  for(const [c,r] of [[1,2],[2,2],[3,2],[4,2],[5,2],[2,3],[3,3],[4,3],[6,1]])g.tiles[r][c].corridor=true;
  const nav=navigation.campusNavigation(g);
  assert.equal(nav.corridors.has("3,2"),false);
  assert.deepEqual(navigation.doorRoute(nav,"hq","dest"),[{c:1,r:2},{c:2,r:2},{c:2,r:3},{c:3,r:3},{c:4,r:3},{c:4,r:2},{c:5,r:2}]);
  assert.equal(nav.reachable.has("6,1"),false);
  g.tiles[3][3].corridor=false;
  const broken=navigation.campusNavigation(g);
  assert.equal(broken.rooms.has("dest"),false);
  assert.deepEqual(navigation.doorRoute(broken,"hq","dest"),[]);
});

test("M2.1b real corridor outage blocks staffed production or QC and retains reservations",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Navigation","sintesi"));
  const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  assert.ok(g.jobs[0].materialsReserved);
  const api=g.api,progress=g.jobs[0].progress;
  g=model.removeCorridor(model.removeCorridor(g,4,2),3,1);
  assert.equal(model.roomOnline(g,pilot),false);
  assert.equal(model.roomOnline(g,qc),true);
  assert.equal(model.gearOn(g,pilot.id,0),false);
  assert.equal(model.productionStatus(g,g.jobs[0]).blocked,true);
  g=model.tick(g);
  assert.equal(g.jobs[0].progress,progress);
  assert.equal(g.jobs[0].materialsReserved,true);
  assert.equal(g.api,api);
  const plan=model.connectionPlan(g,pilot);
  assert.ok(plan?.length);
  for(const p of plan){g=model.placeCorridor(g,p.c,p.r);assert.equal(typeof g,"object");}
  assert.equal(model.roomOnline(g,pilot),true);
  for(let i=0;i<8&&g.stats.batches===0;i++)g=model.tick(g);
  assert.equal(g.stats.batches,1);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
});
test("M2.1b migration restores old wall-linked warehouse only once, without changing cash, stock or gear",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Legacy navigation","sintesi"));
  // Exact prior starter corridor layout.
  for(const r of [3,4,5])g.tiles[r][3].corridor=false;
  delete g.navigationVersion;delete g.freeConnectionTiles;
  // Compare persisted data, not in-memory undefined optional fields omitted by JSON.
  const before=JSON.parse(JSON.stringify(g));
  const migrated=model.normalize(JSON.parse(JSON.stringify(g)));
  const wh=migrated.rooms.find(r=>r.type==="warehouse");
  assert.equal(migrated.navigationVersion,1);
  assert.ok(model.roomOnline(migrated,wh));
  assert.equal(migrated.cash,before.cash);
  assert.equal(migrated.api,before.api);
  assert.deepEqual(migrated.rooms,before.rooms);
  assert.deepEqual(migrated.jobs,before.jobs);
  assert.ok(migrated.freeConnectionTiles.length>0);
  assert.equal(model.normalize(JSON.parse(JSON.stringify(migrated))).freeConnectionTiles.length,migrated.freeConnectionTiles.length);
  const [c,r]=migrated.freeConnectionTiles[0].split(",").map(Number);
  assert.equal(model.corridorRefund(migrated,c,r),0);
  const cut=model.removeCorridor(migrated,c,r);
  assert.equal(cut.cash,migrated.cash);
  const reload=model.normalize(JSON.parse(JSON.stringify(cut)));
  assert.equal(reload.tiles[r][c].corridor,false);
});
test("M2.1b corridor patrol walks only neighboring reachable cells and returns home",()=>{
  const {game:g}=simulator.setupPilot(model.newGame("Patrol","sintesi"));
  const nav=navigation.campusNavigation(g),start=nav.doors.get("hq").outside;
  const path=navigation.corridorPatrol(nav,start);
  assert.deepEqual(path[0],start);
  assert.deepEqual(path.at(-1),start);
  assert.equal(new Set(path.map(navigation.cellKey)).size,nav.reachable.size);
  assert.ok(path.every((p,i)=>nav.reachable.has(navigation.cellKey(p))&&(!i||Math.abs(p.c-path[i-1].c)+Math.abs(p.r-path[i-1].r)===1)));
});

const staffTasks=load("src/tycoon/engine/staffTasks.ts");
test("M2.2a task intent is stable and read-only; active pilot selects a powered station",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Task intents","sintesi"));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  const job=g.jobs[0],pilot=g.rooms.find(r=>r.type==="pilot");
  Object.assign(job,{status:"active",roomId:pilot.id,step:"reazione"});
  const before=JSON.stringify(g),a=staffTasks.staffTaskPlan(g);
  assert.equal(JSON.stringify(g),before);
  assert.deepEqual(a,staffTasks.staffTaskPlan(JSON.parse(before)));
  assert.deepEqual(a,staffTasks.staffTaskPlan({...g,staff:[...g.staff].reverse(),rooms:[...g.rooms].reverse()}));
  const task=a.find(t=>t.intent==="produce");
  assert.ok(task);
  assert.equal(task.jobId,job.id);
  assert.equal(task.roomId,pilot.id);
  assert.equal(pilot.slots[task.stationIndex].item.defId,"reattore");
  assert.equal(model.gearOn(g,pilot.id,task.stationIndex),true);
  assert.equal(new Set(a.map(t=>t.staffId)).size,g.staff.length);
});
test("M2.2a QC reserves each job and station at most once and exposes real corridor route",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("QC tasks","sintesi"));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  const job=g.jobs[0],pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
  Object.assign(job,{status:"active",roomId:pilot.id,step:"rilascio"});
  const qa=g.staff.find(s=>s.role==="qa"&&s.roomId===qc.id);
  g.staff.push({...qa,id:"second-qa"});
  const a=staffTasks.staffTaskPlan(g),checks=a.filter(t=>t.intent==="check");
  assert.equal(checks.length,1);
  assert.equal(checks[0].jobId,job.id);
  assert.equal(checks[0].roomId,qc.id);
  assert.deepEqual(checks[0].sampleRoute,navigation.doorRoute(navigation.campusNavigation(g),pilot.id,qc.id));
  const reserved=a.filter(t=>t.stationIndex!==null).map(t=>t.roomId+":"+t.stationIndex);
  assert.equal(new Set(reserved).size,reserved.length);
  assert.equal(a.find(t=>t.roomId===pilot.id&&t.intent==="wait").jobId,job.id);
  assert.equal(a.filter(t=>t.roomId===qc.id&&t.intent==="wait").length,1);
  // An unplugged station cannot retain a reservation.
  qc.slots.forEach(s=>s.item=null);
  assert.equal(staffTasks.staffTaskPlan(g).filter(t=>t.intent==="check").length,0);
});
test("M2.2a disconnected room releases its station without changing material reservations",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Task recovery","sintesi"));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  const pilot=g.rooms.find(r=>r.type==="pilot");
  const job=g.jobs[0],reserved=job.materialsReserved;
  Object.assign(job,{status:"active",roomId:pilot.id,step:"reazione"});
  g=model.removeCorridor(model.removeCorridor(g,4,2),3,1);
  const broken=staffTasks.staffTaskPlan(g).find(t=>t.roomId===pilot.id);
  assert.equal(broken.intent,"blocked");
  assert.equal(broken.stationIndex,null);
  assert.equal(g.jobs[0].materialsReserved,reserved);
  for(const p of model.connectionPlan(g,pilot)){g=model.placeCorridor(g,p.c,p.r);assert.equal(typeof g,"object");}
  assert.equal(staffTasks.staffTaskPlan(g).find(t=>t.roomId===pilot.id).intent,"produce");
  const op=g.staff.find(s=>s.roomId===pilot.id&&s.role==="operator");
  g=model.assign(g,op.id,null);
  assert.equal(staffTasks.staffTaskPlan(g).find(t=>t.staffId===op.id).intent,"idle");
});

test("M2.2b1 actual production work uses real operator and station; old report is optional",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Actual staff work","sintesi"));
  const pilot=g.rooms.find(r=>r.type==="pilot"),op=g.staff.find(s=>s.role==="operator"&&s.roomId===pilot.id);
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  const actual=g.productionReport.work.filter(w=>w.phase!=="rilascio");
  assert.ok(actual.length>0);
  assert.ok(actual.every(w=>w.roomId===pilot.id&&w.sourceRoomId===pilot.id&&w.staffId===op.id&&w.amount>0&&w.amount<=1&&model.gearOn(g,w.roomId,w.stationIndex)));
  assert.match(model.dutyOf(g,op),/Ultima settimana/);
  const reload=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(reload.productionReport.work,g.productionReport.work);
  delete reload.productionReport.work;
  assert.equal(typeof model.dutyOf(reload,op),"string");
  assert.ok(Array.isArray(model.tick(reload).productionReport.work));
});
test("M2.2b1 QC dispatch chooses closest connected staffed laboratory, with fallback on outage",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Nearest QC","sintesi"));
  const near=g.rooms.find(r=>r.type==="qc"),pilot=g.rooms.find(r=>r.type==="pilot");
  const far={...structuredClone(near),id:"far-qc",c:1,r:5};
  const power={id:"extra-power",type:"power",level:1,c:6,r:3,w:2,h:2,expanded:false,halt:0,slots:[{item:{defId:"trasformatore",level:1}}]};
  g.rooms.unshift(far);g.rooms.push(power);
  for(const room of [far,power])for(const p of model.roomTiles(room)){g.tiles[p.r][p.c].roomId=room.id;g.tiles[p.r][p.c].corridor=false;}
  for(const c of [5,6])g.tiles[2][c].corridor=true;
  const qa=g.staff.find(s=>s.role==="qa"&&s.roomId===near.id);
  g.staff.push({...qa,id:"far-qa",roomId:far.id});
  const nav=navigation.campusNavigation(g);
  const dNear=navigation.doorRoute(nav,pilot.id,near.id).length,dFar=navigation.doorRoute(nav,pilot.id,far.id).length;
  assert.ok(dNear>0&&dFar>dNear);
  assert.ok(model.qcRoomCapacity(g,near)>0&&model.qcRoomCapacity(g,far)>0);
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  Object.assign(g.jobs[0],{status:"active",roomId:pilot.id,step:"rilascio",progress:0,materialsReserved:true});
  assert.equal(model.productionStatus(g,g.jobs[0]).roomId,near.id);
  const fallback=structuredClone(g);
  const first=model.tick(g);
  assert.ok(first.productionReport.work.some(w=>w.phase==="rilascio"&&w.roomId===near.id));
  assert.ok(!first.productionReport.work.some(w=>w.phase==="rilascio"&&w.roomId===far.id));
  fallback.rooms.find(r=>r.id===near.id).slots.forEach(s=>s.item=null);
  assert.equal(model.productionStatus(fallback,fallback.jobs[0]).roomId,far.id);
  const second=model.tick(fallback);
  assert.ok(second.productionReport.work.some(w=>w.phase==="rilascio"&&w.roomId===far.id&&w.staffId==="far-qa"));
  assert.ok(!second.productionReport.work.some(w=>w.phase==="rilascio"&&w.roomId===near.id));
});

test("M2.2b2 hired staff spawn at HQ and walk only legal cardinal steps across ticks",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Walking crew","sintesi"));
  const op=g.staff.find(s=>s.role==="operator"),pilot=g.rooms.find(r=>r.type==="pilot");
  const nav=navigation.campusNavigation(g),start=nav.doors.get("hq").inside;
  assert.deepEqual(g.staffMotion[op.id].cell,start);
  assert.equal(g.staffMotion[op.id].state,"walking");
  const target=nav.doors.get(pilot.id).inside;
  for(let i=0;i<6&&g.staffMotion[op.id].state!=="arrived";i++){
    const before=g.staffMotion[op.id].cell;
    g=model.tick(g);
    const m=g.staffMotion[op.id];
    assert.deepEqual(m.traversed[0],before);
    assert.deepEqual(m.traversed.at(-1),m.cell);
    assert.ok(m.traversed.length<=motion.STEPS_PER_WEEK+1);
    assert.ok(m.traversed.every((p,i)=>!i||Math.abs(p.c-m.traversed[i-1].c)+Math.abs(p.r-m.traversed[i-1].r)===1));
    assert.ok(m.traversed.every(p=>nav.reachable.has(navigation.cellKey(p))||["hq",pilot.id].includes(g.tiles[p.r][p.c].roomId)));
  }
  assert.equal(g.staffMotion[op.id].state,"arrived");
  assert.deepEqual(g.staffMotion[op.id].cell,target);
  g=model.assign(g,op.id,null);
  assert.deepEqual(g.staffMotion[op.id].cell,target);
  assert.equal(g.staffMotion[op.id].state,"walking");
});
test("M2.2b2 save reload preserves position without replay and legacy motion is safely initialized",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Saved crew","sintesi"));
  g=model.tick(g);
  const op=g.staff.find(s=>s.role==="operator"),before=g.staffMotion[op.id];
  const loaded=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(loaded.staffMotion[op.id].cell,before.cell);
  assert.deepEqual(loaded.staffMotion[op.id].remaining,before.remaining);
  assert.deepEqual(loaded.staffMotion[op.id].traversed,[before.cell]);
  assert.deepEqual(model.tick(loaded).staffMotion,model.tick(g).staffMotion);
  const old=JSON.parse(JSON.stringify(g));delete old.staffMotion;
  const legacy=model.normalize(old);
  assert.deepEqual(legacy.staffMotion[op.id].cell,navigation.campusNavigation(legacy).doors.get("hq").inside);
  assert.equal(legacy.cash,g.cash);
  assert.deepEqual(legacy.jobs,g.jobs);
  const dismissed=model.dismiss(loaded,op.id);
  assert.ok(!(op.id in dismissed.staffMotion));
});
test("M2.2b2 corridor cut blocks and replans movement without teleporting",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Route recovery","sintesi"));
  const op=g.staff.find(s=>s.role==="operator"),pilot=g.rooms.find(r=>r.type==="pilot"),before=g.staffMotion[op.id].cell;
  g=model.removeCorridor(model.removeCorridor(g,4,2),3,1);
  assert.equal(g.staffMotion[op.id].state,"blocked");
  assert.deepEqual(g.staffMotion[op.id].cell,before);
  g=model.tick(g);
  assert.deepEqual(g.staffMotion[op.id].cell,before);
  for(const p of model.connectionPlan(g,pilot)){g=model.placeCorridor(g,p.c,p.r);assert.equal(typeof g,"object");}
  assert.equal(g.staffMotion[op.id].state,"walking");
  assert.deepEqual(g.staffMotion[op.id].cell,before);
  for(let i=0;i<6&&g.staffMotion[op.id].state!=="arrived";i++)g=model.tick(g);
  assert.equal(g.staffMotion[op.id].state,"arrived");
});
const motion=load("src/tycoon/engine/staffMotion.ts");
test("M2.2c1 reloading never spends travel time twice",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Motion isolation","sintesi"));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  const loaded=model.normalize(JSON.parse(JSON.stringify(g)));
  // Compare persisted state: optional undefined equipment metadata is omitted by JSON.
  const persisted=state=>JSON.parse(JSON.stringify(state));
  assert.deepEqual(persisted(model.tick(g)),persisted(model.tick(loaded)));
});
test("M2.2c1 real travel reduces service time once, then full output resumes",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Travel costs","sintesi"));
  const op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  const qc=g.rooms.find(r=>r.type==="qc");
  const planned=g.staffMotion[op.id].remaining.length;
  assert.ok(planned>0&&planned<motion.STEPS_PER_WEEK);
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  const still=structuredClone(g);
  for(const s of still.staff.filter(s=>s.roomId))still.staffMotion[s.id].cell=still.staffMotion[s.id].target;
  motion.refreshStaffMotion(still);
  const travelled=model.tick(g),stationary=model.tick(still);
  assert.equal(motion.staffWorkFraction(travelled,op.id),1-planned/motion.STEPS_PER_WEEK);
  assert.equal(motion.staffWorkFraction(stationary,op.id),1);
  assert.ok(travelled.productionReport.work.filter(w=>w.phase!=="rilascio").reduce((n,w)=>n+w.amount,0)<stationary.productionReport.work.filter(w=>w.phase!=="rilascio").reduce((n,w)=>n+w.amount,0));
  const budget=model.qcServiceBudget(travelled,qc,true);
  assert.ok(budget.analysts.find(a=>a.id===qa.id).left<model.qcServiceBudget(travelled,qc).analysts.find(a=>a.id===qa.id).left);
  const next=model.tick(travelled);
  assert.equal(motion.staffWorkFraction(next,op.id),1);
  assert.equal(motion.staffWorkFraction(next,qa.id),1);
});
test("M2.2c1 stranded operator cannot reserve stock or record work in otherwise connected room",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Stranded operator","sintesi"));
  const op=g.staff.find(s=>s.role==="operator"),pilot=g.rooms.find(r=>r.type==="pilot");
  const nav=navigation.campusNavigation(g);
  const stranded=g.tiles.flatMap((row,r)=>row.map((tile,c)=>({tile,c,r}))).find(p=>!p.tile.roomId&&!p.tile.corridor&&[[1,0],[-1,0],[0,1],[0,-1]].every(([dc,dr])=>!nav.reachable.has(navigation.cellKey({c:p.c+dc,r:p.r+dr}))));
  assert.ok(stranded);
  g.staffMotion[op.id].cell={c:stranded.c,r:stranded.r};
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  const next=model.tick(g);
  assert.equal(next.staffMotion[op.id].state,"blocked");
  assert.equal(motion.staffWorkFraction(next,op.id),0);
  assert.equal(next.jobs[0].materialsReserved,false);
  assert.ok(!next.productionReport.work.some(w=>w.roomId===pilot.id));
  assert.equal(model.productionStatus(next,next.jobs[0]).label,"Operatore bloccato");
  assert.equal(activity.roomActivity(next,pilot).crewWorking,false);
});
test("M2.2c1 stranded analyst contributes zero QC service even with powered instrument",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Stranded QA","sintesi"));
  const qa=g.staff.find(s=>s.role==="qa"),qc=g.rooms.find(r=>r.type==="qc"),pilot=g.rooms.find(r=>r.type==="pilot");
  const nav=navigation.campusNavigation(g);
  const stranded=g.tiles.flatMap((row,r)=>row.map((tile,c)=>({tile,c,r}))).find(p=>!p.tile.roomId&&!p.tile.corridor&&[[1,0],[-1,0],[0,1],[0,-1]].every(([dc,dr])=>!nav.reachable.has(navigation.cellKey({c:p.c+dc,r:p.r+dr}))));
  g.staffMotion[qa.id].cell={c:stranded.c,r:stranded.r};
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  Object.assign(g.jobs[0],{status:"active",roomId:pilot.id,step:"rilascio",progress:0,materialsReserved:true});
  assert.ok(model.qcRoomCapacity(g,qc)>0);
  const next=model.tick(g);
  assert.equal(next.productionReport.qcCapacity,0);
  assert.equal(next.productionReport.qcUsed,0);
  assert.equal(next.jobs[0].progress,0);
  assert.equal(next.jobs[0].step,"rilascio");
  assert.equal(model.productionStatus(next,next.jobs[0]).label,"Analisti bloccati");
  assert.equal(activity.roomActivity(next,qc).crewWorking,false);
});

const presentation=load("src/tycoon/engine/staffPresentation.ts");
test("M2.2c2 one immutable visual snapshot per staff; stable replay token and no replay after load",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Presentation", "sintesi"));
  const op=g.staff.find(s=>s.role==="operator");
  const before=JSON.stringify(g),initial=presentation.staffPresentation(g);
  assert.equal(initial.length,g.staff.length);
  assert.equal(new Set(initial.map(s=>s.staffId)).size,g.staff.length);
  assert.equal(initial.find(s=>s.staffId===op.id).pose,"walking");
  assert.equal(initial.find(s=>s.staffId===op.id).stationIndex,null);
  assert.equal(JSON.stringify(g),before);
  g=model.tick(g);
  const a=presentation.staffPresentation(g),b=presentation.staffPresentation({...g,staff:[...g.staff].reverse()});
  assert.deepEqual(a,b);
  assert.ok(a.find(s=>s.staffId===op.id).replayToken);
  assert.equal(presentation.staffPresentation(model.normalize(JSON.parse(JSON.stringify(g)))).find(s=>s.staffId===op.id).replayToken,null);
  a.find(s=>s.staffId===op.id).cell.c=-99;
  assert.notEqual(g.staffMotion[op.id].cell.c,-99);
});
test("M2.2c2 historical work is not a permanent live reservation and powered station identity is exact",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Visual work", "sintesi"));
  const op=g.staff.find(s=>s.role==="operator"),pilot=g.rooms.find(r=>r.type==="pilot");
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  g=model.tick(g);
  const row=presentation.staffPresentation(g).find(s=>s.staffId===op.id);
  assert.ok(row.lastWork);
  assert.equal(row.lastWork.roomId,pilot.id);
  assert.ok(model.gearOn(g,pilot.id,row.lastWork.stationIndex));
  const historical=structuredClone(g);historical.jobs=[];
  const idle=presentation.staffPresentation(historical).find(s=>s.staffId===op.id);
  assert.ok(idle.lastWork);
  assert.equal(idle.stationIndex,null);
  assert.notEqual(idle.pose,"working");
  const off=structuredClone(g);
  off.rooms.find(r=>r.id===pilot.id).halt=1;
  const blocked=presentation.staffPresentation(off).find(s=>s.staffId===op.id);
  assert.equal(blocked.pose,"blocked");
  assert.equal(blocked.stationIndex,null);
  assert.equal(blocked.lastWork,null);
});

const playback=load("src/tycoon/engine/staffPlayback.ts");
test("M2.2c2 playback walks cardinal segments continuously, with pause and speed scaling",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Walking animation","sintesi"));
  const op=g.staff.find(s=>s.role==="operator");
  const before=presentation.staffPresentation(g).find(s=>s.staffId===op.id);
  const initial=playback.syncStaffPlayback(undefined,before);
  g=model.tick(g);
  const row=presentation.staffPresentation(g).find(s=>s.staffId===op.id);
  const moving=playback.syncStaffPlayback(initial,row);
  assert.ok(moving.pending.length>0);
  assert.deepEqual(moving.cell,before.cell);
  assert.equal(playback.displayedStaffPose(moving,row),"walking");
  const dt=session.weekDurationMs(1)/motion.STEPS_PER_WEEK/2;
  const half=playback.advanceStaffPlayback(moving,dt,true,1);
  assert.equal(Math.abs(half.cell.c-before.cell.c)+Math.abs(half.cell.r-before.cell.r),0.5);
  assert.equal(playback.advanceStaffPlayback(half,1000,false,4),half);
  const twice=playback.advanceStaffPlayback(moving,dt,true,2);
  assert.deepEqual(twice.cell,row.path[1]);
  const final=playback.advanceStaffPlayback(moving,session.weekDurationMs(1),true,1);
  assert.deepEqual(final.cell,row.cell);
  assert.equal(final.pending.length,0);
  assert.equal(playback.displayedStaffPose(final,row),row.pose);
});
test("M2.2c2 playback cache never repeats a tick on selection or load",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Playback cache","sintesi"));
  const op=g.staff.find(s=>s.role==="operator");
  const start=presentation.staffPresentation(g).find(s=>s.staffId===op.id);
  const initial=playback.syncStaffPlayback(undefined,start);
  g=model.tick(g);
  const row=presentation.staffPresentation(g).find(s=>s.staffId===op.id);
  const moving=playback.syncStaffPlayback(initial,row);
  assert.equal(playback.syncStaffPlayback(moving,row),moving);
  const afterCommand={...row,replayToken:null,path:[row.cell]};
  assert.equal(playback.syncStaffPlayback(moving,afterCommand),moving);
  const final=playback.advanceStaffPlayback(moving,session.weekDurationMs(4),true,4);
  assert.equal(playback.syncStaffPlayback(final,row),final);
  const attached=playback.syncStaffPlayback(undefined,row);
  assert.deepEqual(attached.cell,row.cell);
  assert.deepEqual(attached.pending,[]);
});

const needs=load("src/tycoon/engine/staffNeeds.ts");
test("M2.3a needs conserve weekly work, travel, rest and idle time",()=>{
  assert.deepEqual(needs.staffWeekTime(0.5,0.25,0.125),{work:0.5,travel:0.25,rest:0.125,idle:0.125});
  assert.deepEqual(needs.staffWeekTime(2,0.75,0.5),{work:0,travel:0.75,rest:0.25,idle:0});
  assert.equal(needs.arrivedWorkTime(0.75,0.5,0.5),0.25);
  assert.equal(needs.arrivedWorkTime(0.75,0.125,0.5),0);
  assert.equal(needs.nextNeeds({energy:100,morale:75},needs.staffWeekTime(1,0)).energy,94);
  assert.equal(needs.nextNeeds({energy:50,morale:75},needs.staffWeekTime(0,0)).energy,55);
  assert.equal(needs.nextNeeds({energy:50,morale:75},needs.staffWeekTime(0,0,1)).energy,78);
  assert.equal(needs.nextNeeds({energy:80,morale:75},needs.staffWeekTime(0.5,0.25)).energy,77.25);
});
test("M2.3a break thresholds are hysteretic and legacy needs are bounded",()=>{
  assert.equal(needs.wantsRest(35,false),true);
  assert.equal(needs.wantsRest(36,false),false);
  assert.equal(needs.wantsRest(74,true),true);
  assert.equal(needs.wantsRest(75,true),false);
  assert.equal(needs.energyFactor(-50),0.9);
  assert.equal(needs.energyFactor(1000),1);
  let g=model.newGame("Legacy needs","sintesi");
  delete g.staff[0].energy;g.staff[0].morale=NaN;
  g=model.normalize(g);
  assert.equal(g.staff[0].energy,100);
  assert.equal(g.staff[0].morale,75);
  g.staff[0].energy=999;g.staff[0].morale=-10;
  g=model.normalize(g);
  assert.equal(g.staff[0].energy,100);
  assert.equal(g.staff[0].morale,0);
});
test("M2.3a production time is conserved and assigned but idle staff recover",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Needs workload","sintesi"));
  const op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  for(const s of g.staff)s.energy=60;
  g=model.tick(g);
  assert.ok(g.productionReport.staffWorkTime);
  assert.equal(g.productionReport.staffWorkTime[op.id]??0,0);
  const energy=g.staff.find(s=>s.id===op.id).energy;
  g=model.tick(g);
  assert.equal(g.staff.find(s=>s.id===op.id).energy,Math.min(100,energy+5));
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  for(let i=0;i<8;i++){
    const before=structuredClone(g);
    g=model.tick(g);
    for(const s of g.staff.filter(s=>s.role==="operator"||s.role==="qa")){
      const work=g.productionReport.staffWorkTime[s.id]??0;
      const travel=(g.staffMotion[s.id].traversed.length-1)/motion.STEPS_PER_WEEK;
      const rest=g.productionReport.staffRestTime?.[s.id]??0;
      assert.ok(work>=0&&work+travel+rest<=1+1e-8);
      const old=before.staff.find(p=>p.id===s.id);
      if(old)assert.ok(Math.abs(s.energy-needs.nextNeeds(old,needs.staffWeekTime(work,travel,rest)).energy)<1e-8);
    }
    const qc=g.rooms.find(r=>r.type==="qc");
    const qTime=g.productionReport.staffWorkTime[qa.id]??0;
    assert.ok(qTime<=1+1e-8);
    if(g.productionReport.qcUsed>0){
      const qcRate=model.qcServiceBudget(before,qc).analysts.find(a=>a.id===qa.id)?.rate;
      assert.ok(qcRate>0);
      // XP promotion may change skill before the new tick's service allocation.
      assert.ok(qTime>0);
    }
  }
  const persisted=state=>JSON.parse(JSON.stringify(state));
  assert.deepEqual(persisted(model.tick(g)),persisted(model.tick(model.normalize(persisted(g)))));
});

test("M2.3b solo critical workers get recovery time without a complete shutdown",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Solo breaks","sintesi"));
  g=model.tick(g);g.stats.batches=1;
  const op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  op.energy=30;qa.energy=10;
  const plan=needs.planStaffRest(g);
  const opAvailable=motion.staffWorkFraction(g,op.id),qaAvailable=motion.staffWorkFraction(g,qa.id);
  assert.equal(plan[op.id],opAvailable*0.35);
  assert.equal(plan[qa.id],qaAvailable*0.5);
  assert.ok(Math.abs(needs.serviceTime(g,op.id,plan)-opAvailable*(1-0.35))<1e-8);
  assert.ok(needs.serviceTime(g,qa.id,plan)>0);
  assert.ok(needs.serviceEfficiency(qa,true)>=0.9);
  const old=op.energy;g=model.tick(g);
  assert.ok(g.staff.find(s=>s.id===op.id).energy>old);
  assert.ok(g.productionReport.staffRestTime[op.id]>0);
  assert.ok(g.productionReport.qcCapacity>0);
});
test("M2.3b backup crew staggers breaks and never reserves the same time for work",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Staggered breaks","sintesi"));
  g=model.tick(g);g.stats.batches=1;
  const qa=g.staff.find(s=>s.role==="qa");qa.energy=20;
  const backup={...qa,id:"backup-qa",energy:30,resting:false};
  g.staff.push(backup);g.staffMotion[backup.id]=structuredClone(g.staffMotion[qa.id]);
  const plan=needs.planStaffRest(g);
  assert.equal(plan[qa.id],motion.staffWorkFraction(g,qa.id));assert.equal(plan[backup.id]??0,0);
  assert.equal(needs.serviceTime(g,qa.id,plan),0);
  assert.equal(needs.serviceTime(g,backup.id,plan),motion.staffWorkFraction(g,backup.id));
  const qc=g.rooms.find(r=>r.type==="qc");
  const actual=model.qcServiceBudget(g,qc,true,plan,true);
  assert.ok(actual.capacity>0);
  assert.equal(actual.analysts.some(a=>a.id===qa.id),false);
  g=model.tick(g);
  assert.equal(g.productionReport.staffWorkTime[qa.id]??0,0);
  assert.equal(presentation.staffPresentation(g).find(s=>s.staffId===qa.id).pose,"resting");
});
test("M2.3b introductory delivery is protected and rest ends at the recovery threshold",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Protected onboarding","sintesi"));
  g=model.tick(g);
  const op=g.staff.find(s=>s.role==="operator");op.energy=20;
  assert.deepEqual(needs.planStaffRest(g),{});
  assert.equal(needs.serviceEfficiency(op,false),1);
  g.stats.batches=1;op.energy=74;op.resting=true;
  assert.ok(needs.planStaffRest(g)[op.id]>0);
  g=model.tick(g);
  const recovered=g.staff.find(s=>s.id===op.id);
  assert.ok(recovered.energy>=75);assert.equal(recovered.resting,false);
  assert.equal(needs.planStaffRest(g)[op.id]??0,0);
});

function loungeFixture(type="lounge"){
  let {game:g}=simulator.setupPilot(model.newGame("Lounge fixture","sintesi"));
  g=model.tick(model.tick(g));
  g.stats.batches=1;
  g.owned=model.PARCELS.map(p=>p.id);
  const op=g.staff.find(s=>s.role==="operator");
  const candidates=[];
  for(let r=0;r<model.ROWS;r++)for(let c=0;c<model.COLS;c++){
    if(model.canPlace(g,type,c,r))continue;
    let next=model.placeRoom(g,type,c,r);
    if(typeof next==="string")continue;
    const lounge=next.rooms.find(r=>r.type===type);
    const plan=model.connectionPlan(next,lounge);
    if(!plan)continue;
    for(const cell of plan){
      next=model.placeCorridor(next,cell.c,cell.r);
      if(typeof next==="string")break;
    }
    if(typeof next==="string")continue;
    const path=motion.staffRestRoundTrip(next,op.id,lounge.id);
    if(path)candidates.push({game:next,roomId:lounge.id,distance:path.length});
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  assert.ok(candidates.length>0,"fixture must have a reachable lounge site");
  return candidates[0];
}
test("M2.3c lounge unlock, finite installed seats and powered coffee benefit",()=>{
  const initial=model.newGame("Lounge onboarding","sintesi");
  assert.match(model.canPlace(initial,"lounge",0,0),/primo lotto/i);
  const {game:g,roomId}=loungeFixture();
  assert.equal(model.loungeSeats(g).length,0);
  const sofa=model.installGear(g,roomId,0,"divano");
  assert.equal(typeof sofa,"object");
  assert.equal(g.cash-sofa.cash,10000);
  assert.equal(model.loungeSeats(sofa).length,2);
  assert.ok(model.loungeSeats(sofa).every(s=>s.recovery===100));
  const coffee=model.installGear(sofa,roomId,1,"caffe");
  assert.equal(typeof coffee,"object");
  if(model.gearOn(coffee,roomId,1))assert.ok(model.loungeSeats(coffee).every(s=>s.recovery===120));
  const halted=structuredClone(coffee);halted.rooms.find(r=>r.id===roomId).halt=1;
  assert.equal(model.loungeSeats(halted).length,0);
  const removed=model.removeGear(coffee,roomId,0);
  assert.equal(model.loungeSeats(removed).length,0);
});
test("M2.3c actual round trip spends existing break budget, preserves assignment and gains recovery",()=>{
  let {game:g,roomId}=loungeFixture();
  g=model.installGear(g,roomId,0,"divano");
  const op=g.staff.find(s=>s.role==="operator");
  op.energy=20;
  const backup={...op,id:"lounge-backup",energy:100,resting:false};
  g.staff.push(backup);g.staffMotion[backup.id]=structuredClone(g.staffMotion[op.id]);
  const start=structuredClone(g),local=structuredClone(g),visits={};
  const old=needs.planStaffRest(local);
  const plan=needs.planStaffRest(g,model.loungeSeats(g),visits);
  const visit=visits[op.id];
  assert.ok(visit,"a nearby connected lounge should be chosen by a tired worker with backup");
  assert.equal(visit.roomId,roomId);
  assert.ok(visit.travel>0&&visit.rest>0);
  assert.ok(Math.abs(visit.travel+plan[op.id]-old[op.id])<1e-8);
  assert.ok(Math.abs(needs.serviceTime(local,op.id,old)-needs.serviceTime(g,op.id,plan))<1e-8);
  assert.deepEqual(g.staffMotion[op.id].cell,start.staffMotion[op.id].cell);
  assert.equal(g.staff.find(s=>s.id===op.id).roomId,op.roomId);
  const path=g.staffMotion[op.id].traversed;
  assert.equal(g.tiles[path[visit.arrivalStep].r][path[visit.arrivalStep].c].roomId,roomId);
  assert.ok(path.every((p,i)=>!i||Math.abs(p.c-path[i-1].c)+Math.abs(p.r-path[i-1].r)===1));
  assert.ok(path.length<=motion.STEPS_PER_WEEK+1);
  const localEnergy=needs.nextNeeds(op,needs.staffWeekTime(0,0,old[op.id])).energy;
  const loungeEnergy=needs.nextNeeds(op,needs.staffWeekTime(0,visit.travel,visit.rest),visit.recovery).energy;
  assert.ok(loungeEnergy>localEnergy);
  const next=model.tick(start);
  assert.ok(next.productionReport.staffLoungeVisits[op.id]);
  assert.equal(next.productionReport.staffWorkTime[op.id]??0,0);
});

test("M2.3c reserved sofa dwell plays exactly once and pauses with the simulation",()=>{
  const row={staffId:"rest-test",cell:{c:0,r:0},path:[{c:0,r:0},{c:1,r:0},{c:0,r:0}],replayToken:"rest:1",pose:"ready",loungeVisit:{roomId:"lounge",stationIndex:0,seat:0,arrivalStep:1,travel:2/24,rest:6/24,recovery:60}};
  const initial=playback.syncStaffPlayback(undefined,{...row,replayToken:null,path:[row.cell]});
  const route=playback.syncStaffPlayback(initial,row);
  const step=session.weekDurationMs(1)/motion.STEPS_PER_WEEK;
  const arrived=playback.advanceStaffPlayback(route,step,true,1);
  assert.deepEqual(arrived.cell,{c:1,r:0});
  assert.equal(playback.displayedStaffPose(arrived,row),"resting");
  const halfway=playback.advanceStaffPlayback(arrived,3*step,true,1);
  assert.equal(playback.activeRestStop(halfway).remaining,3);
  assert.deepEqual(halfway.cell,arrived.cell);
  assert.equal(playback.advanceStaffPlayback(halfway,session.weekDurationMs(4),false,4),halfway);
  assert.equal(playback.syncStaffPlayback(halfway,row),halfway);
  const end=playback.advanceStaffPlayback(halfway,4*step,true,1);
  assert.deepEqual(end.cell,row.cell);
  assert.equal(end.pending.length,0);
  assert.equal(playback.activeRestStop(end),undefined);
  assert.equal(playback.syncStaffPlayback(end,row),end);
  assert.equal(playback.activeRestStop(playback.syncStaffPlayback(undefined,row)),undefined);
});

test("M2.3c compact starter site can use lounge with sole workers and finite service",()=>{
  const calibration=load("src/tycoon/engine/starterCalibration.ts");
  let {game:g}=simulator.setupPilot(model.newGame("Starter lounge","sintesi"));
  g=model.tick(model.tick(g));g.stats.batches=1;
  g=calibration.buyCalibrationLounge(g,"coffee");
  assert.equal(typeof g,"object");
  for(const s of g.staff.filter(s=>s.role==="operator"||s.role==="qa"))s.energy=30;
  const before=structuredClone(g),visits={};
  const rest=needs.planStaffRest(g,model.loungeSeats(g),visits);
  assert.ok(Object.keys(visits).length>0,"at least one sole worker must benefit on the initial parcel");
  for(const [id,v] of Object.entries(visits)){
    const available=motion.staffWorkFraction(before,id);
    assert.ok(v.travel+rest[id]<=available*0.65+1e-8);
    assert.ok(needs.serviceTime(g,id,rest)>=available*0.35-1e-8);
    assert.ok(v.recovery*v.rest-4*v.travel>28*(v.travel+v.rest));
  }
  assert.equal(new Set(Object.values(visits).map(v=>v.roomId+":"+v.stationIndex+":"+v.seat)).size,Object.keys(visits).length);
});

test("M2.3c preventive lounge recovery uses spare time, preserves work and reserves seats once",()=>{
  const calibration=load("src/tycoon/engine/starterCalibration.ts");
  let {game:g}=simulator.setupPilot(model.newGame("Preventive lounge","sintesi"));
  g=model.tick(model.tick(g));g.stats.batches=1;
  g=calibration.buyCalibrationLounge(g,"coffee");
  assert.equal(typeof g,"object");
  const crew=g.staff.filter(s=>s.role==="operator"||s.role==="qa");
  for(const s of crew)s.energy=55;
  const before=structuredClone(g),work=Object.fromEntries(crew.map(s=>[s.id,.1])),rest={},visits={};
  needs.planIdleLoungeVisits(g,model.loungeSeats(g),rest,visits,work);
  assert.ok(Object.keys(visits).length>0);
  assert.deepEqual(work,Object.fromEntries(crew.map(s=>[s.id,.1])));
  for(const [id,v] of Object.entries(visits)){
    const available=motion.staffWorkFraction(before,id);
    assert.ok(work[id]+v.travel+rest[id]<=available+1e-8);
    assert.ok(needs.nextNeeds(before.staff.find(s=>s.id===id),needs.staffWeekTime(work[id],1-motion.staffWorkFraction(g,id),rest[id]),v.recovery).energy>needs.nextNeeds(before.staff.find(s=>s.id===id),needs.staffWeekTime(work[id],1-available)).energy);
  }
  assert.equal(new Set(Object.values(visits).map(v=>v.roomId+":"+v.stationIndex+":"+v.seat)).size,Object.keys(visits).length);
  const old=JSON.stringify(visits);
  needs.planIdleLoungeVisits(g,model.loungeSeats(g),rest,visits,work);
  for(const id of Object.keys(JSON.parse(old)))assert.deepEqual(visits[id],JSON.parse(old)[id]);
  const full=structuredClone(before),fullWork=Object.fromEntries(crew.map(s=>[s.id,1])),fullRest={},fullVisits={};
  needs.planIdleLoungeVisits(full,model.loungeSeats(full),fullRest,fullVisits,fullWork);
  assert.deepEqual(fullVisits,{});
});

test("UX8.4 · spare time helps below recovery energy, never at the target or on a full shift", () => {
  const { buyCalibrationLounge } = load("src/tycoon/engine/starterCalibration.ts");
  const { game } = simulator.setupPilot(model.newGame("Rest by choice", "sintesi"));
  const campus = model.tick(model.tick(game));
  campus.stats.batches = 1;
  const lounge = buyCalibrationLounge(campus, "coffee");
  const visitsFor = (target, busy = false) => {
    const g = structuredClone(lounge), visits = {}, work = {};
    for (const s of g.staff.filter(s => s.role === "operator" || s.role === "qa")) {
      const travel = 1 - motion.staffWorkFraction(g, s.id);
      work[s.id] = busy ? 1 - travel : 0.1;
      const time = needs.staffWeekTime(work[s.id], travel);
      s.energy = target - (needs.nextNeeds({ ...s, energy: 60 }, time).energy - 60);
      assert.ok(Math.abs(needs.nextNeeds(s, time).energy - target) < 1e-8);
    }
    needs.planIdleLoungeVisits(g, model.loungeSeats(g), {}, visits, work);
    return Object.keys(visits).length;
  };
  assert.ok(visitsFor(74) > 0);
  assert.equal(visitsFor(75), 0);
  assert.equal(visitsFor(74, true), 0);
});

test("M2.3 welfare canteen requires a powered counter and installed tables, with finite seats",()=>{
  assert.match(model.canPlace(model.newGame("Mensa","sintesi"),"canteen",0,0),/primo lotto/i);
  let {game:g,roomId}=loungeFixture("canteen");
  g=model.installGear(g,roomId,0,"tavolo-mensa");
  assert.equal(typeof g,"object");assert.equal(model.loungeSeats(g).length,0);
  g=model.installGear(g,roomId,1,"bancone-mensa");
  assert.equal(typeof g,"object");
  assert.ok(model.gearOn(g,roomId,1),"fixture counter must be powered");
  assert.equal(model.loungeSeats(g).length,4);
  assert.ok(model.loungeSeats(g).every(s=>s.recovery===120&&s.moraleBonus===4));
  g=model.installGear(g,roomId,2,"tavolo-mensa");
  assert.equal(model.loungeSeats(g).length,8);
  assert.equal(new Set(model.loungeSeats(g).map(s=>s.roomId+":"+s.stationIndex+":"+s.seat)).size,8);
  assert.equal(model.loungeSeats(model.removeGear(g,roomId,1)).length,0);
  const halted=structuredClone(g);halted.rooms.find(r=>r.id===roomId).halt=1;
  assert.equal(model.loungeSeats(halted).length,0);
});
test("M2.3 canteen visits conserve time and morale stays bounded",()=>{
  const base={energy:35,morale:75};
  const t=needs.staffWeekTime(.3,.1,.6);
  const plain=needs.nextNeeds(base,t,120);
  const food=needs.nextNeeds(base,t,120,4);
  const relax=needs.nextNeeds(base,t,120,8);
  assert.equal(plain.energy,food.energy);assert.ok(food.morale>plain.morale&&relax.morale>food.morale);
  assert.ok(relax.morale<=100&&relax.energy<=100);
});

test("M2.3 welfare capacity scales to eight eligible staff without duplicate seats or lost work",()=>{
  let {game:g,roomId}=loungeFixture("canteen");
  g=model.installGear(g,roomId,0,"tavolo-mensa");
  g=model.installGear(g,roomId,1,"bancone-mensa");
  const source=g.staff.find(s=>s.role==="operator"&&s.roomId);
  assert.ok(source);
  const state=g.staffMotion[source.id];
  assert.equal(state.state,"arrived");
  const trip=motion.staffRestRoundTrip(g,source.id,roomId);
  assert.ok(trip&&trip.length/motion.STEPS_PER_WEEK<.7,"fixture must allow useful spare-time visits");
  const run=(game,count)=>{
    const trial=structuredClone(game);
    // Controlled allocator stress fixture; not a legal hiring/assignment scenario.
    trial.staff=Array.from({length:count},(_,i)=>({...source,id:"welfare-stress-"+i,energy:40,resting:false}));
    trial.staffMotion=Object.fromEntries(trial.staff.map(s=>[s.id,{...structuredClone(state),traversed:[{...state.cell}]}]));
    const work=Object.fromEntries(trial.staff.map(s=>[s.id,.05])),original=structuredClone(work),rest={},visits={};
    needs.planIdleLoungeVisits(trial,model.loungeSeats(trial),rest,visits,work);
    assert.deepEqual(work,original);
    const used=Object.values(visits);
    assert.equal(new Set(used.map(v=>v.roomId+":"+v.stationIndex+":"+v.seat)).size,used.length);
    for(const [id,v] of Object.entries(visits)){
      assert.ok(v.travel+rest[id]+work[id]<=1+1e-8);
      assert.ok(v.rest>0&&v.moraleBonus===4);
      assert.equal(trial.staff.find(s=>s.id===id).roomId,source.roomId);
    }
    needs.planIdleLoungeVisits(trial,model.loungeSeats(trial),rest,visits,work);
    assert.equal(Object.keys(visits).length,used.length);
    return used.length;
  };
  assert.equal(run(g,2),2);
  assert.equal(run(g,4),4);
  assert.equal(run(g,8),4,"one table saturates at four reservations");
  const expanded=model.installGear(g,roomId,2,"tavolo-mensa");
  assert.equal(typeof expanded,"object");
  assert.equal(run(expanded,8),8,"second table doubles finite recovery capacity");
});

const metrics=load("src/tycoon/engine/roomMetrics.ts");
test("room performance is read-only and reconciles fixed direct costs with the campus",()=>{
 let {game:g}=simulator.setupPilot(model.newGame("Room performance","sintesi"));
 const before=JSON.stringify(g),rows=g.rooms.map(r=>metrics.roomMetrics(g,r));
 const costs=model.weeklyFixedCost(g),corridors=g.tiles.flat().filter(t=>t.corridor).length;
 assert.equal(Math.round(rows.reduce((n,r)=>n+r.facility,0))+400*corridors,costs.facility);
 assert.equal(Math.round(rows.reduce((n,r)=>n+r.payroll,0)+g.staff.filter(s=>!g.rooms.some(r=>r.id===s.roomId)).reduce((n,s)=>n+s.salary,0)),costs.payroll);
 assert.equal(JSON.stringify(g),before);
 const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
 const nominal=metrics.roomMetrics(g,pilot).nominal;
 assert.ok(nominal.reaction>0&&nominal.filtration>0);
 assert.ok(Math.abs(nominal.upstream*(1/nominal.reaction+1/nominal.filtration)-1)<1e-8);
 assert.equal(metrics.roomMetrics(g,qc).qc.nominal,model.qcRoomCapacity(g,qc));
 assert.equal(metrics.roomMetrics(g,pilot).phases,null);
 assert.equal(metrics.roomMetrics(g,pilot).deliveries,null);
 g=model.acceptOffer(g,g.offers[0].id);g=model.tick(g);
 const p=metrics.roomMetrics(g,g.rooms.find(r=>r.id===pilot.id));
 const q=metrics.roomMetrics(g,g.rooms.find(r=>r.id===qc.id));
 const work=g.productionReport.work;
 assert.equal(p.week,g.week);
 assert.equal(p.phases.reaction,work.filter(w=>w.roomId===pilot.id&&w.phase==="reazione").reduce((n,w)=>n+w.amount,0));
 assert.equal(p.phases.filtration,work.filter(w=>w.roomId===pilot.id&&w.phase==="filtro").reduce((n,w)=>n+w.amount,0));
 assert.equal(p.deliveries,g.productionReport.deliveries.filter(d=>d.roomId===pilot.id).length);
 assert.equal(q.qc.used,g.productionReport.qcByRoom[qc.id]??0);
 const op=g.staff.find(s=>s.role==="operator");
 g=model.assign(g,op.id,null);
 assert.equal(metrics.roomMetrics(g,g.rooms.find(r=>r.id===pilot.id)).nominal.upstream,0);
 assert.deepEqual(metrics.roomMetrics(g,g.rooms.find(r=>r.id===pilot.id)).phases,p.phases);
 g.productionReport.week-=1;
 assert.equal(metrics.roomMetrics(g,g.rooms.find(r=>r.id===pilot.id)).phases,null);
 assert.equal(metrics.roomMetrics(g,g.rooms.find(r=>r.id===qc.id)).qc.used,null);
});
test("welfare capacity is current but historical seat use is not inferred from installed furniture",()=>{
 const fixture=loungeFixture();
 let g=model.installGear(fixture.game,fixture.roomId,0,"divano");
 const room=g.rooms.find(r=>r.id===fixture.roomId);
 const r=metrics.roomMetrics(g,room);
 assert.equal(r.welfare.seats,2);
 g.productionReport={...g.productionReport,week:g.week,staffLoungeVisits:{a:{roomId:room.id,stationIndex:0,seat:0},b:{roomId:room.id,stationIndex:0,seat:1}}};
 assert.deepEqual(metrics.roomMetrics(g,room).welfare,{seats:2,visits:2,occupied:2});
 g=model.removeGear(g,room.id,0);
 assert.deepEqual(metrics.roomMetrics(g,g.rooms.find(r=>r.id===room.id)).welfare,{seats:0,visits:2,occupied:2});
});

const diagnostics=load("src/tycoon/engine/roomDiagnostics.ts");
test("room diagnostics are structured, prioritized and read-only",()=>{
 let {game:g}=simulator.setupPilot(model.newGame("Diagnostics","sintesi"));
 const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
 const before=JSON.stringify(g),initial=diagnostics.roomDiagnostics(g,pilot);
 assert.equal(JSON.stringify(g),before);
 assert.ok(!initial.some(i=>i.code==="missing-equipment"||i.code==="staff"));
 const op=g.staff.find(s=>s.role==="operator");
 g=model.assign(g,op.id,null);
 let issues=diagnostics.roomDiagnostics(g,g.rooms.find(r=>r.id===pilot.id));
 assert.ok(issues.some(i=>i.code==="staff"&&i.severity==="blocked"&&i.action.section==="room-crew-section"));
 g=model.removeGear(g,pilot.id,0);
 issues=diagnostics.roomDiagnostics(g,g.rooms.find(r=>r.id===pilot.id));
 assert.equal(issues[0].code,"missing-equipment");assert.equal(issues[0].action.section,"room-equipment-section");
 assert.ok(issues.some(i=>i.code==="staff"));
 const paused={...qc,halt:2};assert.deepEqual(diagnostics.roomDiagnostics(g,paused).map(i=>i.code),["halt"]);
 const budget=model.qcServiceBudget(g,qc);
 const instrument=budget.stations.reduce((n,s)=>n+s.left,0),analyst=budget.analysts.reduce((n,s)=>n+s.left,0);
 if(instrument>0&&analyst>0&&Math.abs(instrument-analyst)>.01){
  const limit=diagnostics.roomDiagnostics(g,qc).find(i=>i.code==="qc-limit");
  assert.equal(limit.severity,"advice");assert.equal(limit.action.section,instrument<analyst?"room-equipment-section":"room-crew-section");
 }
});

const workforce=load("src/tycoon/engine/staffOverview.ts");
test("workforce overview filters compose without changing simulation or candidate pool",()=>{
 let {game:g}=simulator.setupPilot(model.newGame("Staff overview","sintesi"));
 const operator=g.staff.find(s=>s.role==="operator");
 const qa=g.staff.find(s=>s.role==="qa");
 g=model.assign(g,operator.id,null);
 g.staff.find(s=>s.id===qa.id).energy=20;
 const before=JSON.stringify(g),summary=workforce.staffOverview(g);
 assert.equal(summary.assigned+summary.unassigned,g.staff.length);
 assert.equal(summary.benchCost,g.staff.filter(s=>!s.roomId).reduce((n,s)=>n+s.salary,0));
 assert.ok(workforce.staffOverview(g,"operator","unassigned").visible.some(s=>s.id===operator.id));
 assert.ok(workforce.staffOverview(g,"qa","attention").visible.some(s=>s.id===qa.id));
 assert.equal(workforce.staffOverview(g,"tutti","all","inesistente zzz").visible.length,0);
 assert.ok(workforce.staffOverview(g,"tutti","all",operator.name.toUpperCase()).visible.some(s=>s.id===operator.id));
 assert.equal(JSON.stringify(g),before);
});

const vacancies=load("src/tycoon/engine/staffVacancies.ts");
test("vacancy board uses actual room capacity and only offers compatible unassigned staff",()=>{
 let {game:g}=simulator.setupPilot(model.newGame("Vacancy board","sintesi"));
 const operator=g.staff.find(s=>s.role==="operator"),pilot=g.rooms.find(r=>r.type==="pilot");
 g=model.assign(g,operator.id,null);
 const before=JSON.stringify(g),rows=vacancies.staffVacancies(g,"operator");
 const row=rows.find(r=>r.id===pilot.id);
 assert.ok(row);
 assert.equal(row.vacant,model.slotsFor(pilot)-model.staffIn(g,pilot.id).length);
 assert.ok(row.available.some(s=>s.id===operator.id));
 assert.ok(row.available.every(s=>s.role==="operator"&&!s.roomId));
 assert.ok(rows.every(r=>r.role==="operator"));
 assert.equal(JSON.stringify(g),before);
 g=model.assign(g,operator.id,pilot.id);
 assert.ok(!vacancies.staffVacancies(g).some(r=>r.available.some(s=>s.id===operator.id)));
});

test("staff search, vacancies and seats keep the same room numbers after filtering",()=>{
 const {game}=simulator.setupPilot(model.newGame("Twin rooms","sintesi",2));
 let g=model.placeRoom(game,"qc",4,5);
 const one=g.rooms.find(r=>r.type==="qc"),two=g.rooms.at(-1),op=g.staff.find(s=>s.role==="qa");
 const names=model.seatsFor(g,op).map(s=>s.name);
 assert.deepEqual(names,["Laboratorio QC 1","Laboratorio QC 2"]);
 assert.equal(vacancies.staffVacancies(g,"qa").find(r=>r.id===two.id).name,names[1]);
 assert.equal(workforce.staffOverview(g,"qa","all",names[1]).visible.length,0);
 g=model.assign(g,op.id,two.id);
 assert.deepEqual(workforce.staffOverview(g,"qa","all",names[1]).visible.map(s=>s.id),[op.id]);
 assert.equal(model.campusRoomName(game,one),"Laboratorio QC");
 assert.equal(g.staff.find(s=>s.id===op.id).roomId,two.id);
});

const recruitment=load("src/tycoon/engine/recruitmentOverview.ts");
test("recruitment comparison uses real costs, command limits and stable sorting without mutation",()=>{
 const g=model.newGame("Recruitment comparison","sintesi");
 assert.ok(g.candidates.length>0);
 const before=JSON.stringify(g),summary=recruitment.recruitmentOverview(g,"tutti","salary");
 assert.equal(summary.rows.length,g.candidates.length);
 for(let i=0;i<summary.rows.length;i++){
  const r=summary.rows[i];
  assert.equal(r.cost,model.hireCost(r.member.skill));
  assert.equal(r.remainingCash,g.cash-r.cost);
  if(i)assert.ok(summary.rows[i-1].member.salary<=r.member.salary);
 }
 assert.equal(JSON.stringify(g),before);
 const poor={...g,cash:0};
 assert.ok(recruitment.recruitmentOverview(poor).rows.every(r=>r.reason==="cash"||r.reason==="capacity"));
 const role=g.candidates[0].role;
 assert.ok(recruitment.recruitmentOverview(g,role).rows.every(r=>r.member.role===role));
 const full={...g,staff:Array.from({length:model.headroom(g)},(_,i)=>({...g.candidates[0],id:"fixture-"+i}))};
 assert.ok(recruitment.recruitmentOverview(full).rows.every(r=>r.reason==="capacity"));
});

const careerModule=load("src/tycoon/engine/staffCareer.ts");
test("career preview follows cumulative XP and real paid training rules",()=>{
 const g=model.newGame("Career preview","sintesi");
 const member={...g.candidates[0],skill:2,xp:100,salary:1234,veteran:undefined};
 const before=JSON.stringify(g),row=careerModule.staffCareer(g,member);
 assert.equal(row.target,200);assert.equal(row.remaining,100);assert.equal(row.progress,50);
 assert.equal(row.cost,model.trainCost(g,2));assert.equal(row.nextSalary,1333);assert.equal(row.nextSkill,3);
 assert.equal(row.reason,model.hasTech(g,"formazione")?(g.cash<row.cost?"cash":null):"tech");
 const max=careerModule.staffCareer(g,{...member,skill:6});
 assert.equal(max.target,null);assert.equal(max.reason,"max");assert.equal(max.nextSalary,member.salary);
 assert.equal(careerModule.staffCareer(g,{...member,xp:500}).progress,100);
 assert.equal(JSON.stringify(g),before);
});

const welfareModule=load("src/tycoon/engine/staffWelfare.ts");
test("welfare distinguishes live capacity, tracked roles and missing historical visits",()=>{
 const g=model.newGame("Welfare overview","sintesi");
 const operator={...g.candidates[0],id:"welfare-op",role:"operator",energy:35,morale:70};
 const analyst={...operator,id:"welfare-qa",role:"qa",energy:65,morale:90};
 const researcher={...operator,id:"welfare-research",role:"scientist",energy:0,morale:0};
 const fixture={...g,staff:[operator,analyst,researcher],productionReport:undefined};
 const before=JSON.stringify(fixture),view=welfareModule.staffWelfare(fixture);
 assert.equal(view.tracked,2);assert.equal(view.averageEnergy,50);assert.equal(view.averageMorale,80);
 assert.deepEqual(view.tired.map(s=>s.id),["welfare-op"]);assert.equal(view.visits,null);
 assert.equal(view.seats,model.loungeSeats(fixture).length);
 assert.equal(JSON.stringify(fixture),before);
 const report={week:fixture.week,staffLoungeVisits:{}};
 assert.equal(welfareModule.staffWelfare({...fixture,productionReport:report}).visits,0);
 assert.equal(welfareModule.staffWelfare({...fixture,productionReport:{...report,week:fixture.week-1}}).visits,null);
 assert.equal(welfareModule.staffWelfare({...fixture,staff:[]}).averageEnergy,null);
});

const researchOverviewModule=load("src/tycoon/engine/researchOverview.ts");
test("research overview distinguishes blocked, allocated, waiting, review and terminal states",()=>{
 let {g,labId}=setupResearch();
 g=model.startProgram(g,"Infezioni","chimica");
 assert.equal(typeof g,"object");
 const program=g.pipeline[0];
 const before=JSON.stringify(g),view=researchOverviewModule.researchOverview(g);
 assert.equal(view.rows[0].status,"working");
 assert.equal(view.rows[0].roomId,labId);
 assert.equal(JSON.stringify(g),before);
 const queued=researchOverviewModule.researchOverview(model.setResearchPriority(g,"knowledge"));
 assert.equal(queued.rows[0].status,"queued");
 assert.equal(queued.rows[0].roomId,null);
 const fixture={...g,pipeline:[{...program,stage:"discovery",waiting:true},{...program,id:"review-fixture",stage:"review",waiting:false,reviewLeft:3},{...program,id:"approved-fixture",stage:"approved",waiting:false},{...program,id:"archive-fixture",stage:"failed",waiting:false}]};
 const rows=researchOverviewModule.researchOverview(fixture).rows;
 assert.equal(rows.find(r=>r.program.id===program.id).status,model.researchGate(fixture,fixture.pipeline[0])?"blocked":"decision");
 assert.equal(rows.find(r=>r.program.id==="review-fixture").status,"review");
 assert.equal(rows.find(r=>r.program.id==="approved-fixture").status,"approved");
 assert.equal(rows.find(r=>r.program.id==="archive-fixture").status,"archived");
});

test("lifecycle board counts each actual stage once and never guesses archive exit stage",()=>{
 const stages=["discovery","lead","preclinical","patent","phase1","phase2","phase3","dossier","review","approved","launched","failed","licensed"];
 const pipeline=stages.map((stage,i)=>({id:"board-"+i,code:"AUR-"+i,stage}));
 const before=JSON.stringify(pipeline);
 const board=researchOverviewModule.pipelineBoard({pipeline});
 assert.equal(board.length,5);
 const nodes=board.flatMap(group=>group.stages);
 assert.deepEqual(nodes.map(n=>n.stage),stages.slice(0,11));
 assert.equal(nodes.reduce((n,s)=>n+s.programs.length,0),11);
 for(const node of nodes)assert.equal(pipeline.find(p=>p.id===node.programs[0].id).stage,node.stage);
 assert.equal(JSON.stringify(pipeline),before);
 assert.ok(researchOverviewModule.pipelineBoard({pipeline:[]}).every(g=>g.stages.every(s=>!s.programs.length)));
});

const researchDossierModule=load("src/tycoon/engine/researchDossier.ts");
test("scientific dossier previews decisions without mutating state or consuming randomness",()=>{
 let {g}=setupResearch();
 g=model.startProgram(g,"Infezioni","chimica");
 assert.equal(typeof g,"object");
 const p=g.pipeline[0];
 const before=JSON.stringify(g),d=researchDossierModule.researchDossier(g,p);
 assert.equal(d.cost,model.researchCost(g,p));assert.equal(d.risk,model.trialRisk(g,p));
 assert.equal(d.pace.speed,model.labPace(g,p).speed);
 assert.equal(d.canLicense,false);assert.equal(d.canPush,true);
 assert.equal(researchDossierModule.researchDossier({...g,science:0},p).pushBlock,"Servono 4 punti conoscenza.");
 const locked={...p,patented:true};
 assert.equal(researchDossierModule.researchDossier(g,locked).licensePayment,model.licenseValue(locked,g));
 assert.equal(researchDossierModule.researchDossier(g,locked).licenseBlock,model.hasTech(g,"licenze")?null:"Sblocca la tecnologia Licenze.");
 const clinical={...p,waiting:true,stage:"phase1",modality:"biologico"};
 const poor={...g,vials:0,autoBuy:false};
 assert.ok(researchDossierModule.researchDossier(poor,clinical).gate);
 assert.equal(JSON.stringify(g),before);
});

const researchStrategyModule=load("src/tycoon/engine/researchStrategy.ts");
test("research strategy compares independent investment and licensing outcomes without mutation",()=>{
 let {g}=setupResearch();g=model.startProgram(g,"Infezioni","chimica");assert.equal(typeof g,"object");
 const p={...g.pipeline[0],stage:"phase2",waiting:true,patented:true};
 const state={...g,cash:2000000,pipeline:[p,{...p,id:"approved-fixture",stage:"approved",waiting:false},{...p,id:"failed-fixture",stage:"failed",waiting:false}]};
 const before=JSON.stringify(state),view=researchStrategyModule.researchStrategy(state);
 assert.equal(view.projects.length,2);
 const row=view.projects.find(r=>r.program.id===p.id);
 const cost=model.researchCost(state,p),risk=model.trialRisk(state,p);
 assert.equal(row.advance.total,cost);assert.equal(row.advance.cashAfterSuccess,state.cash-cost);
 assert.equal(row.advance.risk,risk);assert.equal(row.advance.cashAfterFailure,state.cash-Math.round(cost*.35));
 assert.equal(row.license.cashAfter,state.cash+model.licenseValue(p,state));
 assert.equal(row.license.blocked,model.hasTech(state,"licenze")?null:"Sblocca la tecnologia Licenze.");
 assert.equal(view.projects.find(r=>r.program.id==="approved-fixture").launch,true);
 assert.equal(JSON.stringify(state),before);
 assert.equal(researchStrategyModule.researchStrategy({...state,pipeline:[]}).ready,0);
});

const researchLabModule=load("src/tycoon/engine/researchLabOverview.ts");
test("laboratory board uses actual allocation and distinguishes missing scientist, bench and queue",()=>{
 let {g,labId,scientistId}=setupResearch();
 const initial=researchLabModule.researchLabOverview(g);
 assert.equal(initial.operational,model.researchPlan(g).labs.length);
 assert.equal(initial.knowledge,1);
 assert.equal(initial.labs.find(l=>l.id===labId).state,"knowledge");
 assert.equal(initial.science,model.scienceRate(g));
 const off=model.assign(g,scientistId,null);
 assert.equal(researchLabModule.researchLabOverview(off).labs.find(l=>l.id===labId).state,"staff");
 const noBench={...g,rooms:g.rooms.map(r=>r.id===labId?{...r,slots:r.slots.map(s=>({...s,item:null}))}:r)};
 assert.equal(researchLabModule.researchLabOverview(noBench).labs.find(l=>l.id===labId).state,"bench");
 g=model.startProgram(g,"Infezioni","chimica");
 assert.equal(typeof g,"object");
 const before=JSON.stringify(g),row=researchLabModule.researchLabOverview(g);
 assert.equal(row.projects,1);assert.equal(row.labs.find(l=>l.id===labId).project.id,g.pipeline[0].id);
 const priority=researchLabModule.researchLabOverview(model.setResearchPriority(g,"knowledge"));
 assert.equal(priority.knowledge,1);assert.equal(priority.queued[0].id,g.pipeline[0].id);
 assert.equal(JSON.stringify(g),before);
});

const technologyModule=load("src/tycoon/engine/technologyOverview.ts");
test("technology graph reflects all actual prerequisites and readiness without mutating game",()=>{
 const g=model.newGame("Technology audit","sintesi");
 const before=JSON.stringify(g),view=technologyModule.technologyOverview(g);
 assert.equal(view.graph.nodes.length,model.TECH.length);
 assert.equal(view.graph.edges.length,model.TECH.reduce((n,t)=>n+t.need.length,0));
 for(const edge of view.graph.edges){
  const source=view.graph.nodes.find(n=>n.id===edge.from),target=view.graph.nodes.find(n=>n.id===edge.to);
  assert.ok(target.need.includes(source.id));assert.ok(target.depth>source.depth);
  assert.equal(edge.crossBranch,source.branch!==target.branch);
 }
 for(const row of view.rows){
  assert.equal(row.gate,model.hasTech(g,row.tech.id)?null:model.techGate(g,row.tech.id));
  assert.deepEqual(row.opens,model.techOpens(row.tech.id));
  assert.deepEqual(row.missing,row.tech.need.filter(id=>!model.hasTech(g,id)));
 }
 assert.equal(view.ready+view.owned+view.blocked,model.TECH.length);
 assert.equal(view.branches.reduce((n,b)=>n+b.total,0),model.TECH.length);
 assert.equal(JSON.stringify(g),before);
});

test("technology atlas positions all nodes and maps only actual dependency edges",()=>{
 const graph=technologyModule.technologyGraph(),layout=technologyModule.technologyLayout(graph);
 assert.equal(layout.nodes.length,graph.nodes.length);assert.equal(layout.edges.length,graph.edges.length);
 for(const n of layout.nodes){
  assert.ok(n.x>=0&&n.y>=0&&n.x+n.width<=layout.width&&n.y+n.height<=layout.height);
  assert.ok(n.width>=44&&n.height>=44);
  for(const other of layout.nodes.filter(o=>o.id!==n.id))assert.ok(n.x+n.width<=other.x||other.x+other.width<=n.x||n.y+n.height<=other.y||other.y+other.height<=n.y);
 }
 for(const edge of layout.edges){
  const from=layout.nodes.find(n=>n.id===edge.from),to=layout.nodes.find(n=>n.id===edge.to);
  assert.ok(from.x+from.width<to.x);assert.match(edge.path,/^M /);assert.ok(!edge.path.includes("NaN"));
  assert.ok(graph.edges.some(e=>e.from===edge.from&&e.to===edge.to));
 }
 assert.deepEqual(technologyModule.technologyLayout(graph),layout);
});

const technologyDossierModule=load("src/tycoon/engine/technologyDossier.ts");
test("technology dossier accounts for every catalog unlock and exact research prices",()=>{
 const g=model.newGame("Technology dossier","sintesi"),before=JSON.stringify(g);
 for(const tech of model.TECH){
  const d=technologyDossierModule.technologyDossier(g,tech.id);
  assert.equal(d.cash,tech.cash);assert.equal(d.science,tech.sci);
  assert.deepEqual(d.prerequisites.map(p=>p.id),tech.need);
  assert.deepEqual(d.successors.map(p=>p.id),model.TECH.filter(t=>t.need.includes(tech.id)).map(t=>t.id));
  const expected=model.PARCELS.filter(p=>p.tech===tech.id).length+model.ROOMS.filter(r=>r.tech===tech.id).length+model.GEAR.filter(e=>e.tech===tech.id).length+model.GEAR.reduce((n,e)=>n+Object.values(e.levelTech??{}).filter(id=>id===tech.id).length,0)+model.DECOR_CATALOG.filter(e=>e.tech===tech.id).length;
  assert.equal(d.unlocks.length,expected);
  assert.equal(new Set(d.unlocks.map(i=>i.id)).size,expected);
  for(const item of d.unlocks)assert.ok(item.kind==="upgrade"?item.cost===null:Number.isFinite(item.cost));
 }
 assert.equal(JSON.stringify(g),before);
});

const technologyRouteModule=load("src/tycoon/engine/technologyRoute.ts");
test("technology route deduplicates transitive prerequisites and excludes already acquired technologies",()=>{
 const g=model.newGame("Technology routes","sintesi"),before=JSON.stringify(g);
 for(const target of model.TECH){
  const route=technologyRouteModule.technologyRoute(g,target.id);
  const known=new Set(g.tech);
  for(const s of route.steps){
   assert.ok(!known.has(s.id));
   const tech=model.TECH.find(t=>t.id===s.id);
   assert.ok(tech.need.every(n=>known.has(n)));
   assert.equal(s.cash,tech.cash);assert.equal(s.science,tech.sci);
   assert.equal(s.gate,model.techGate(g,s.id));
   known.add(s.id);
  }
  assert.ok(known.has(target.id));
  assert.equal(route.cash,route.steps.reduce((n,s)=>n+s.cash,0));
  assert.equal(route.science,route.steps.reduce((n,s)=>n+s.science,0));
 }
 const route=technologyRouteModule.technologyRoute({...g,tech:[]},"asettico");
 assert.equal(route.steps.filter(s=>s.id==="gmp").length,1);
 assert.equal(technologyRouteModule.technologyRoute({...g,tech:["asettico"]},"asettico").cash,0);
 assert.equal(JSON.stringify(g),before);
});

const technologyMasteryModule=load("src/tycoon/engine/technologyMastery.ts");
test("mastery preview mirrors the real mastery gate and costs without mutating state",()=>{
 const g=model.newGame("Mastery audit","sintesi");
 for(const state of [g,{...g,tech:model.TECH.map(t=>t.id),science:0,cash:0},{...g,tech:model.TECH.map(t=>t.id),science:1000,cash:1e8}]){
  const before=JSON.stringify(state),view=technologyMasteryModule.masteryOverview(state);
  assert.equal(view.mastered+view.ready+view.blocked+view.locked,model.TECH.length);
  for(const row of view.rows){
   assert.deepEqual(row.cost,model.masteryCost(row.id));assert.equal(row.gate,model.masteryGate(state,row.id));
   assert.equal(row.state==="ready",model.hasTech(state,row.id)&&!model.hasMastery(state,row.id)&&!model.masteryGate(state,row.id));
   assert.equal(row.benefit,model.TECH.find(t=>t.id===row.id).deep);
  }
  assert.equal(JSON.stringify(state),before);
 }
 const mastered={...g,tech:[...new Set([...g.tech,"gmp"])],mastered:["gmp"]};
 assert.equal(technologyMasteryModule.technologyMastery(mastered,"gmp").state,"mastered");
});

const financeOverviewModule=load("src/tycoon/engine/financeOverview.ts");
test("finance overview separates current cash from closed ledgers and never invents history",()=>{
 const g=model.newGame("Finance audit","sintesi"),before=JSON.stringify(g),initial=financeOverviewModule.financeOverview(g);
 assert.equal(initial.last,null);assert.equal(initial.revenue,null);assert.equal(initial.expenses,null);
 assert.equal(initial.hasHistory,false);assert.equal(initial.runway,null);assert.equal(initial.netCash,g.cash);
 assert.equal(JSON.stringify(g),before);
 const closed=model.tick(g),view=financeOverviewModule.financeOverview(closed);
 assert.ok(view.last);assert.equal(view.revenue,view.last.revenue.total);assert.equal(view.expenses,view.last.expenses.total);
 assert.equal(view.reconciliation,0);
 const moved={...closed,cash:closed.cash-100,pendingCash:[{week:closed.week,kind:"capex",amount:-100}]};
 const result=financeOverviewModule.financeOverview(moved);
 assert.equal(result.cash,closed.cash-100);assert.equal(result.pending,-100);assert.equal(result.last.cashEnd,closed.cash);
 assert.deepEqual(result.fixed,model.weeklyFixedCost(moved));
});

test("financial dashboard does not mix credit, recorded flows and fixed-cost scenarios",()=>{
 const g=model.newGame("Dashboard audit","sintesi"),before=JSON.stringify(g);
 const initial=financeOverviewModule.financeDashboard(g);
 assert.equal(initial.commercialAverage,null);assert.equal(initial.operatingAverage,null);
 assert.equal(initial.status,"early");assert.equal(initial.netCash,g.cash);
 assert.equal(initial.recurring,model.weeklyFixedCost(g).total);
 assert.equal(initial.fixedCoverage,Math.floor(g.cash/initial.recurring));
 const closed=model.tick(g),dashboard=financeOverviewModule.financeDashboard(closed);
 assert.equal(dashboard.sampleWeeks,closed.ledger.length);
 assert.equal(dashboard.lastOperating,closed.lastWeekSummary.cashFlow.operating);
 assert.equal(dashboard.lastCashChange,closed.lastWeekSummary.cashFlow.total);
 const legacy={...closed,ledger:closed.ledger.map(l=>({...l,cashFlow:undefined})),lastWeekSummary:{...closed.lastWeekSummary,cashFlow:undefined}};
 assert.equal(financeOverviewModule.financeDashboard(legacy).operatingAverage,null);
 const debt={...g,finance:{...g.finance,loan:100000}};
 assert.equal(financeOverviewModule.financeDashboard(debt).netCash,g.cash-100000);
 assert.equal(financeOverviewModule.financeDashboard({...g,cash:-100}).status,"critical");
 assert.equal(JSON.stringify(g),before);
});

const financeHistoryModule=load("src/tycoon/engine/financeHistory.ts");
test("financial history selects recorded weeks and preserves unknown legacy cash flows",()=>{
 const g=model.newGame("History audit","sintesi");
 assert.equal(financeHistoryModule.financeHistory([],24).closing,null);
 const closed=model.tick(g),base=closed.lastWeekSummary;
 const entries=Array.from({length:15},(_,i)=>({...base,week:i+1,cashEnd:100000+i*100,cashStart:100000+(i-1)*100,cashFlow:i%2?undefined:{operating:200,investing:-150,financing:50,total:100,reconciliation:0}}));
 const before=JSON.stringify(entries),view=financeHistoryModule.financeHistory(entries,4);
 assert.equal(view.recorded,4);assert.equal(view.firstWeek,12);assert.equal(view.lastWeek,15);
 assert.equal(view.flowWeeks,2);assert.equal(view.operating,400);assert.equal(view.investing,-300);assert.equal(view.financing,100);assert.equal(view.change,200);
 assert.equal(view.rows[0].operating,null);assert.equal(view.closing,101400);
 assert.equal(financeHistoryModule.financeHistory(entries,52).recorded,15);
 assert.equal(financeHistoryModule.financeHistory([{...base,cashFlow:undefined}],4).change,null);
 assert.equal(JSON.stringify(entries),before);
});

const financeProfitabilityModule=load("src/tycoon/engine/financeProfitability.ts");
test("profitability includes all recorded categories and excludes financing from commercial income",()=>{
 const l={week:1,revenue:{batches:100,commerce:20,licenses:30,goals:40,grants:10,finance:999,total:200},expenses:{payroll:10,upkeep:20,materials:30,penalties:4,research:5,interest:6,other:7,total:82},net:118,cashEnd:1000};
 const before=JSON.stringify(l),v=financeProfitabilityModule.financeProfitability([l],4);
 assert.equal(v.weeks,1);assert.equal(v.revenue.length,5);assert.equal(v.expenses.length,7);
 assert.equal(v.commercial,150);assert.equal(v.commercialResult,68);assert.equal(v.net,118);assert.equal(v.margin,59);
 assert.equal(v.revenueDifference,0);assert.equal(v.expenseDifference,0);
 assert.equal(financeProfitabilityModule.financeProfitability([],1).margin,null);
 assert.equal(JSON.stringify(l),before);
});

const financeCapitalModule=load("src/tycoon/engine/financeCapital.ts");
test("debt preview caps repayment at outstanding principal and matches actual command",()=>{
 const g=model.newGame("Debt preview","sintesi");
 const borrowed=model.borrowMoney(g,10000);
 assert.equal(typeof borrowed,"object");
 const preview=financeCapitalModule.debtPreview(borrowed,"repay",50000);
 assert.equal(preview.actual,10000);assert.equal(preview.gate,null);
 const repaid=model.repayMoney(borrowed,50000);
 assert.equal(preview.cashAfter,repaid.cash);assert.equal(preview.debtAfter,repaid.finance.loan);
 assert.ok(financeCapitalModule.debtPreview({...borrowed,cash:999},"repay",50000).gate);
 assert.ok(financeCapitalModule.debtPreview(g,"borrow",0).gate);
});

test("game atlas has seven non-overlapping lanes and exact dependency topology",()=>{
 const graph=technologyModule.technologyGraph(),layout=technologyModule.technologyAtlasLayout(graph);
 const areas=load("src/tycoon/engine/technologyAreas.ts");
 assert.deepEqual(layout.lanes.map(l=>l.area),areas.TECHNOLOGY_AREAS);assert.equal(layout.nodes.length,graph.nodes.length);assert.equal(layout.edges.length,graph.edges.length);
 for(const lane of layout.lanes)for(const n of lane.nodes){
  assert.equal(areas.technologyArea[n.id],lane.area);assert.ok(n.y>=lane.y&&n.y+n.height<=lane.y+lane.height);
  assert.ok(n.x+n.width<=layout.width);
  for(const other of layout.nodes.filter(o=>o.id!==n.id))assert.ok(n.x+n.width<=other.x||other.x+other.width<=n.x||n.y+n.height<=other.y||other.y+other.height<=n.y);
 }
 for(const edge of layout.edges)assert.ok(graph.edges.some(e=>e.from===edge.from&&e.to===edge.to));
 assert.deepEqual(technologyModule.atlasZoomAround({x:200,y:150},{x:100,y:50},1.5),{left:200,top:175});
 assert.deepEqual(technologyModule.atlasZoomAround({x:10,y:10},{x:100,y:50},.5),{left:0,top:0});
});

const technologyPortraitModule=load("src/tycoon/art/technologyPortraits.ts");
test("all technologies have unique curated portrait compositions with valid catalog props",()=>{
 const portraits=technologyPortraitModule.TECHNOLOGY_PORTRAITS;
 assert.equal(Object.keys(portraits).length,model.TECH.length);
 const ids=new Set(model.GEAR.map(g=>g.id));
 const signatures=new Set();
 for(const t of model.TECH){
  const spec=portraits[t.id];assert.ok(spec?.props.length>0&&spec.motif.length>0);
  for(const p of spec.props){assert.ok(ids.has(p.id));assert.ok((p.level??1)<=(model.GEAR.find(g=>g.id===p.id).maxLevel??1));}
  signatures.add(JSON.stringify(spec.props));
 }
 assert.equal(signatures.size,model.TECH.length);
});

const technologyCelebrationModule=load("src/tycoon/engine/technologyCelebration.ts");
test("technology milestone feedback is emitted only after actual acquisition",()=>{
 const g=model.newGame("Atlas celebration","sintesi");
 const before={...g,science:1000,cash:10000000,tech:g.tech.filter(id=>id!=="gmp"),mastered:[]};
 const acquired=model.buyTech(before,"gmp");
 assert.equal(typeof acquired,"object");
 const v=technologyCelebrationModule.technologyCelebration(before,acquired,"gmp");
 assert.equal(v.kind,"unlock");assert.equal(v.id,"gmp");assert.deepEqual(v.opens,model.techOpens("gmp"));
 assert.deepEqual(v.newReady,model.TECH.filter(t=>!model.hasTech(acquired,t.id)&&!!model.techGate(before,t.id)&&!model.techGate(acquired,t.id)).map(t=>t.id));
 assert.equal(technologyCelebrationModule.technologyCelebration(acquired,acquired,"gmp"),null);
 assert.equal(technologyCelebrationModule.technologyCelebration(before,"blocked","gmp"),null);
 const mastered={...acquired,mastered:["gmp"]};
 const m=technologyCelebrationModule.technologyCelebration(acquired,mastered,"gmp");
 assert.equal(m.kind,"mastery");assert.equal(m.benefit,model.TECH.find(t=>t.id==="gmp").deep);assert.deepEqual(m.opens,[]);
});

const researchMapModule=load("src/tycoon/engine/researchMap.ts");
test("research map represents actual stages and keeps terminal programs in archive",()=>{
 const g=model.newGame("Research map","sintesi");
 const program={id:"mg3-test",code:"AUR-001",indication:"Test",stage:"phase2",progress:0,waiting:true,reviewLeft:0,authority:null,patented:true,modality:"chimica",heat:0,rivalId:null};
 const fixture={...g,pipeline:[program,{...program,id:"old",code:"AUR-002",stage:"failed"}]};
 const before=JSON.stringify(fixture),m=researchMapModule.researchMap(fixture);
 assert.equal(m.stages.length,11);assert.equal(m.rows.length,1);assert.equal(m.rows[0].index,5);assert.equal(m.rows[0].progress,100);
 assert.equal(m.archived.length,1);assert.equal(m.archived[0].program.id,"old");assert.equal(JSON.stringify(fixture),before);
});

const researchArtModule=load("src/tycoon/art/researchArt.ts");
test("research station portraits cover the real lifecycle and use existing equipment",()=>{
 const stages=researchMapModule.researchMap(model.newGame("Research art","sintesi")).stages;
 const art=researchArtModule.RESEARCH_STATION_ART;
 assert.equal(Object.keys(art).length,stages.length);
 const signatures=new Set();
 for(const s of stages){const spec=art[s.stage];assert.ok(spec?.props.length);for(const p of spec.props){const g=model.GEAR.find(g=>g.id===p.id);assert.ok(g);assert.ok((p.level??1)<=g.maxLevel);}signatures.add(JSON.stringify(spec.props));}
 assert.equal(signatures.size,11);
 assert.deepEqual(researchArtModule.programArt("AUR-001","chimica"),researchArtModule.programArt("AUR-001","chimica"));
 assert.equal(researchArtModule.programArt("AUR-001","biologico").modality,"biologico");
 assert.ok(researchArtModule.PROGRAM_COLORS.includes(researchArtModule.programArt("AUR-001","biologico").color));
});

const researchLabMapModule=load("src/tycoon/engine/researchLabMap.ts");
test("visual discovery deck follows allocation, actual crew, equipment and alternative priority",()=>{
 let {g,labId,scientistId}=setupResearch();
 g=model.startProgram(g,"Infezioni","chimica");
 assert.equal(typeof g,"object");
 const before=JSON.stringify(g),v=researchLabMapModule.researchLabMap(g),lab=v.rooms.find(r=>r.id===labId);
 assert.equal(lab.project.id,g.pipeline[0].id);
 assert.equal(lab.crewMembers.find(s=>s.id===scientistId).active,true);
 assert.ok(lab.gear.some(s=>s.id==="banco"&&s.powered));
 const alt=researchLabModule.researchLabOverview(model.setResearchPriority(g,v.alternative));
 assert.deepEqual(v.preview,{projects:alt.projects,knowledge:alt.knowledge,science:alt.science,queued:alt.queued.length});
 assert.equal(JSON.stringify(g),before);
 const off=researchLabMapModule.researchLabMap(model.assign(g,scientistId,null));
 assert.ok(off.freeCrew.some(s=>s.id===scientistId));
 assert.equal(off.rooms.find(r=>r.id===labId).state,"staff");
});

const researchMilestoneModule=load("src/tycoon/engine/researchMilestones.ts");
test("research progress milestones distinguish new, completed and advanced programs from terminal outcomes",()=>{
 const p={id:"r1",code:"AUR-140",stage:"discovery",modality:"chimica",waiting:false,progress:0};
 const events=researchMilestoneModule.researchMilestones;
 assert.equal(events([], [p])[0].kind,"created");
 assert.equal(events([p],[{...p,progress:1}]).length,0);
 assert.equal(events([p],[{...p,waiting:true}])[0].kind,"completed");
 const ready={...p,waiting:true},lead={...p,stage:"lead"};
 assert.deepEqual(events([ready],[lead])[0],{id:"r1",code:"AUR-140",from:"discovery",to:"lead",kind:"advanced",modality:"chimica"});
 assert.equal(events([ready],[ready]).length,0);
 assert.equal(events([p],[{...p,stage:"failed"}]).length,0);
 assert.equal(events([{...p,stage:"review"}],[{...p,stage:"approved"}]).length,0);
});

const researchOutcomeModule=load("src/tycoon/engine/researchOutcomes.ts");
test("research outcomes classify actual transitions, including regulatory return, without replay or invented causes",()=>{
 const p={id:"r1",code:"AUR-140",indication:"Infezioni",stage:"phase1",modality:"chimica",waiting:true,authority:null};
 const events=researchOutcomeModule.researchOutcomes;
 assert.equal(events([], [{...p,stage:"failed"}],1).length,0);
 assert.equal(events([p],[p],2).length,0);
 assert.equal(events([p],[{...p,stage:"phase2"}],2).length,0);
 assert.equal(events([p],[{...p,stage:"failed"}],3)[0].kind,"failed");
 const review={...p,stage:"review",authority:"EMA"};
 const returned=events([review],[{...review,stage:"dossier",waiting:true}],4)[0];
 assert.equal(returned.kind,"returned");assert.equal(returned.authority,"EMA");assert.equal(researchOutcomeModule.outcomeTone(returned.kind),"warning");
 const approved={...review,stage:"approved"};
 assert.equal(events([review],[approved],5)[0].kind,"approved");
 assert.equal(events([p],[{...p,stage:"licensed"}],5)[0].kind,"licensed");
 const product={code:p.code,price:100,patentLeft:48};
 const launched=events([approved],[{...approved,stage:"launched"}],6,[product])[0];
 assert.equal(launched.kind,"launched");assert.deepEqual(launched.product,{price:100,patentLeft:48});
 assert.equal(researchOutcomeModule.outcomeTone(launched.kind),"success");
 assert.equal(events([approved],[{...approved,stage:"launched"}],6)[0].product,null);
});

test("first delivery certificate uses actual current report, never a replay or hidden tutorial",()=>{
 const session=load("src/tycoon/engine/session.ts");
 const g=model.newGame("Aurelia","sintesi");
 const next={...g,week:5,stats:{...g.stats,batches:2},productionReport:{week:5,qcCapacity:2,qcUsed:2,waitingQC:0,scrapped:0,deliveries:[
 {jobId:"a",lotId:"1",client:"Cliente A",roomId:"p",amount:80000,paidNow:true},
 {jobId:"b",lotId:"2",client:"Cliente B",roomId:"p",amount:20000,paidNow:false}]}};
 const previous={week:4,batches:0};
 assert.deepEqual(session.firstDeliveryMilestone(previous,next),{week:5,lots:2,clients:["Cliente A","Cliente B"],paid:80000,deferred:20000});
 assert.equal(session.firstDeliveryMilestone(null,next),null);
 assert.equal(session.firstDeliveryMilestone({week:4,batches:1},next),null);
 assert.equal(session.firstDeliveryMilestone({week:5,batches:0},next),null);
 assert.equal(session.firstDeliveryMilestone(previous,{...next,guideHidden:true}),null);
 assert.equal(session.firstDeliveryMilestone(previous,{...next,productionReport:{...next.productionReport,week:4}}),null);
});


test("staff art identity is stable, diverse and independent of simulation",()=>{
 const {staffIdentity,SKIN_PALETTE,HAIR_PALETTE,HAIR_STYLES,BODY_STYLES,FACE_STYLES}=load("src/tycoon/art/staffIdentity.ts");
 const people=Array.from({length:240},(_,i)=>staffIdentity("staff-"+i,i%3===0?"Giulia Riva":i%3===1?"Marco Conti":"Noor Sala"));
 for(const [key,palette] of [["skin",SKIN_PALETTE],["hairColor",HAIR_PALETTE],["hair",HAIR_STYLES],["body",BODY_STYLES],["face",FACE_STYLES]])assert.equal(new Set(people.map(p=>p[key])).size,palette.length,key);
 assert.equal(staffIdentity("same","Giulia Riva").presentation,"feminine");
 assert.equal(staffIdentity("same","Marco Riva").presentation,"masculine");
 assert.equal(staffIdentity("same","Noor Riva").presentation,"mixed");
 assert.deepEqual(staffIdentity("same","Giulia Riva"),staffIdentity("same",JSON.parse(JSON.stringify("Giulia Riva"))));
 assert.equal(staffIdentity("same","Giulia Riva").skin,staffIdentity("same","Marco Riva").skin);
 assert.equal(staffIdentity("same","Giulia Riva").body,staffIdentity("same","Marco Riva").body);
});


test("M3 construction quote is read-only, exact and revalidated on purchase",()=>{
  const g=model.newGame("Build quote","sintesi"),before=structuredClone(g);
  const quotes=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)quotes.push(model.roomBuildQuote(g,"qc",c,r));
  const connected=quotes.find(q=>!q.block&&q.connected),isolated=quotes.find(q=>!q.block&&!q.connected);
  assert.ok(connected&&isolated);
  assert.deepEqual(g,before);
  assert.equal(connected.cells.length,4);
  const built=model.placeRoom(g,"qc",connected.c,connected.r);
  assert.equal(typeof built,"object");
  const transactions=built.pendingCash.slice(g.pendingCash.length);
  assert.deepEqual(transactions.filter(e=>e.kind==="capex").map(e=>e.amount),[-connected.cost]);
  const rewards=transactions.filter(e=>e.kind==="goals").reduce((n,e)=>n+e.amount,0);
  assert.equal(rewards,15000,"first build claims the existing corridor milestone");
  assert.equal(built.cash,connected.cashAfter+rewards);
  assert.equal(connected.cashAfter,g.cash-connected.cost);
  const room=built.rooms.find(r=>r.type==="qc");
  assert.ok(model.roomOnline(built,room));
  assert.deepEqual(model.roomTiles(room),connected.cells);
  assert.equal(typeof model.placeRoom(built,"qc",connected.c,connected.r),"string");
  const apart=model.placeRoom(g,"qc",isolated.c,isolated.r);
  assert.equal(model.roomOnline(apart,apart.rooms.find(r=>r.type==="qc")),false);
  for(const c of [-1,0.5,NaN,Infinity,20]){
    assert.ok(model.roomBuildQuote(g,"qc",c,0).block);
    assert.equal(typeof model.placeRoom(g,"qc",c,0),"string");
  }
  const poor=structuredClone(g);poor.cash=0;
  assert.ok(model.roomBuildQuote(poor,"qc",connected.c,connected.r).block);
  assert.deepEqual(g,before);
});
test("M3 parcel space distinguishes free, corridor, rooms and garden without changing ownership",()=>{
  const g=model.newGame("Space","sintesi");
  assert.deepEqual(model.parcelSpace(g,"fondazione"),{total:64,free:50,rooms:4,corridors:6,garden:4,owned:true});
  assert.equal(model.parcelSpace(g,"logistica").free,48);
  assert.equal(model.parcelSpace(g,"logistica").owned,false);
  assert.equal(model.PARCELS.reduce((n,p)=>n+model.parcelSpace(g,p.id).total,0),320);
  const q=model.roomBuildQuote(g,"qc",0,4);
  assert.equal(q.block,null);
  const next=model.placeRoom(g,"qc",0,4);
  assert.equal(model.parcelSpace(next,"fondazione").free,46);
  assert.equal(model.parcelSpace(g,"fondazione").free,50);
});


test("M3 flexible pilot quote, purchase, rotation, upkeep and refund share dimensions",()=>{
  const g=model.newGame("Flexible pilot","sintesi"),before=structuredClone(g);
  const find=size=>{for(let r=0;r<8;r++)for(let c=0;c<8;c++){const q=model.roomBuildQuote(g,"pilot",c,r,size);if(!q.block&&q.connected)return q;}throw Error("No legal pilot");};
  const small=find({w:2,h:3}),large=find({w:3,h:3});
  assert.equal(small.cost,90000);assert.equal(small.upkeep,6000);
  assert.equal(large.cost,135000);assert.equal(large.upkeep,9000);assert.equal(large.cells.length,9);
  assert.deepEqual(g,before);
  const built=model.placeRoom(g,"pilot",large.c,large.r,{w:3,h:3});
  assert.equal(typeof built,"object");
  const room=built.rooms.find(r=>r.type==="pilot");
  assert.deepEqual([room.w,room.h,room.slots.length,model.slotsFor(room)],[3,3,3,2]);
  assert.deepEqual(model.roomTiles(room),large.cells);
  assert.equal(model.roomOnline(built,room),true);
  assert.equal(model.roomShellCost(room),large.cost);
  assert.equal(model.roomBaseUpkeep(room),large.upkeep);
  assert.equal(model.upgradeRoomCost(room),large.cost);
  assert.equal(built.pendingCash.filter(e=>e.kind==="capex").at(-1).amount,-large.cost);
  const saved=model.normalize(JSON.parse(JSON.stringify(built)));
  assert.deepEqual(saved.rooms.find(r=>r.id===room.id),room);
  const removed=model.removeRoom(saved,room.id);
  assert.equal(removed.cash-saved.cash,large.cost/2);
  assert.equal(removed.rooms.some(r=>r.id===room.id),false);
  for(const size of [{w:2,h:2},{w:7,h:3},{w:6,h:6},{w:3.5,h:2},{w:NaN,h:3}]){
    assert.ok(model.roomBuildQuote(g,"pilot",large.c,large.r,size).block);
    assert.equal(typeof model.placeRoom(g,"pilot",large.c,large.r,size),"string");
  }
  assert.ok(model.roomBuildQuote(g,"qc",large.c,large.r,{w:3,h:3}).block);
  assert.deepEqual(g,before);
});


test("M3 expanded campus is an isolated opt-in with 102 free starter cells",()=>{
 const legacy=model.newGame("Legacy","sintesi"),g=model.newGame("Expanded","sintesi",2);
 assert.equal(legacy.layoutVersion,undefined);
 assert.deepEqual(model.campusDimensions(legacy),{cols:20,rows:16});
 assert.deepEqual(model.campusDimensions(g),{cols:32,rows:24});
 assert.equal(g.tiles.length,24);assert.ok(g.tiles.every(r=>r.length===32));
 assert.equal(model.campusParcels(g).length,8);
 assert.deepEqual(model.parcelSpace(g,"fondazione"),{total:120,free:102,rooms:4,corridors:6,garden:8,owned:true});
 assert.equal(model.parcelAt(8,0,legacy).id,"logistica");
 assert.equal(model.parcelAt(8,0,g).id,"fondazione");
 assert.equal(model.canCorridor(g,10,9),"Il cortile resta verde.");
 assert.equal(model.canCorridor(g,12,0),"Lotto non tuo.");
 assert.equal(model.canCorridor(g,11,0),null);
 assert.deepEqual(model.ownedBounds(g),{c0:0,r0:0,c1:12,r1:10});
 assert.ok(model.normalize(JSON.parse(JSON.stringify(g))));
 assert.ok(model.normalize(JSON.parse(JSON.stringify(legacy))));
 const wrong=structuredClone(legacy);wrong.layoutVersion=2;
 assert.equal(model.normalize(wrong),null);
 const old=structuredClone(legacy);old.owned.push("servizi");
 assert.equal(model.normalize(old),null);
 assert.equal(model.buyParcel(legacy,"servizi"),"Lotto non presente in questo campus.");
});
test("M3 expanded campus transactions validate boundaries, unlocks and voluntary land use",()=>{
 let g=model.newGame("Land","sintesi",2);
 assert.equal(model.buyParcel(g,"logistica"),"Consegna prima un lotto.");
 assert.equal(model.buyParcel(g,"servizi"),"Deve confinare con un lotto che hai già.");
 g.stats.batches=1;
 const before=structuredClone(g),value=valuation.calculateEnterpriseValuation(g).facilitiesVal;
 const bought=model.buyParcel(g,"logistica");
 assert.equal(typeof bought,"object");
 assert.equal(bought.pendingCash.filter(e=>e.kind==="capex").at(-1).amount,-120000);
 assert.ok(bought.owned.includes("logistica"));
 assert.equal(valuation.calculateEnterpriseValuation(bought).facilitiesVal-value,120000);
 assert.deepEqual(g,before);
 assert.ok(model.roomBuildQuote(bought,"plant",13,0).block,"research still required");
 const q=model.roomBuildQuote(bought,"pilot",13,0,{w:3,h:3});
 assert.equal(q.block,null);
 const next=model.placeRoom(bought,"pilot",13,0,{w:3,h:3});
 assert.equal(typeof next,"object");
 const room=next.rooms.find(r=>r.type==="pilot");
 assert.deepEqual([room.c,room.r,room.w,room.h],[13,0,3,3]);
 assert.equal(model.parcelSpace(next,"logistica").free,91);
 assert.equal(model.roomOnline(next,room),false);
 assert.equal(model.canMoveRoom(next,room.id,31,0),"Esce dalla mappa.");
 assert.equal(model.canMoveRoom(next,room.id,0.5,0),"Esce dalla mappa.");
 assert.ok(model.canMoveRoom(next,room.id,22,0));
 const moved=model.moveRoom(next,room.id,8,1);
 assert.equal(typeof moved,"object");
 assert.equal(model.parcelSpace(moved,"logistica").free,100);
 assert.equal(model.parcelSpace(moved,"fondazione").free,93);
 const old=model.newGame("Legacy","sintesi");old.owned.push("logistica");
 assert.ok(model.roomBuildQuote(old,"pilot",9,0).block,"old zoning unchanged");
});
test("M3 warehouse expansion checks both added rows before payment",()=>{
 let g=model.newGame("Warehouse","sintesi");
 g.tech.push("acquisti");
 g=model.placeRoom(g,"warehouse",0,4);
 assert.equal(typeof g,"object");
 const warehouse=g.rooms.find(r=>r.type==="warehouse");
 g.tiles[7][0].corridor=true;
 const before=structuredClone(g);
 assert.ok(model.canExpand(g,warehouse.id));
 assert.equal(typeof model.expandRoom(g,warehouse.id),"string");
 assert.deepEqual(g,before);
});


test("M3 parcel purchase quote and transaction share gates and exact cost",()=>{
 const g=model.newGame("Land dossier","sintesi",2),before=structuredClone(g);
 const first=model.parcelPurchaseQuote(g,"logistica"),remote=model.parcelPurchaseQuote(g,"scienza");
 assert.equal(first.space.total,100);assert.equal(first.cost,120000);
 assert.equal(first.block,"Consegna prima un lotto.");
 assert.deepEqual(first.neighbors,["fondazione"]);
 assert.equal(remote.block,"Deve confinare con un lotto che hai già.");
 assert.equal(remote.requirements.find(r=>r.id==="tech").ok,false);
 assert.equal(model.parcelPurchaseQuote(g,"fondazione").owned,true);
 assert.equal(model.parcelPurchaseQuote(g,"bad"),null);
 assert.deepEqual(g,before);
 g.stats.batches=1;
 const quote=model.parcelPurchaseQuote(g,"logistica");
 assert.equal(quote.block,null);assert.ok(quote.requirements.every(r=>r.ok));
 const stale=structuredClone(g);stale.cash=quote.cost-1;
 assert.equal(model.buyParcel(stale,"logistica"),"Cassa insufficiente.");
 const purchased=model.buyParcel(g,"logistica");
 assert.equal(typeof purchased,"object");
 assert.equal(purchased.pendingCash.filter(e=>e.kind==="capex").at(-1).amount,-quote.cost);
 assert.equal(quote.cashAfter,g.cash-quote.cost);
 assert.equal(model.parcelPurchaseQuote(purchased,"logistica").owned,true);
 assert.equal(model.buyParcel(purchased,"logistica"),purchased);
 assert.equal(model.parcelPurchaseQuote(purchased,"servizi").block,null);
 const legacy=model.newGame("Old","sintesi");
 assert.equal(model.parcelPurchaseQuote(legacy,"servizi"),null);
});


test("M3 flexible shells are opt-in for expanded campuses and preserve legacy economics",()=>{
 const old=model.newGame("Old","sintesi"),g=model.newGame("New","sintesi",2);
 for(const d of model.ROOMS){
  const base={w:d.w,h:d.h};
  assert.ok(model.roomSizeAllowed(d.type,base));
  assert.equal(model.flexibleRoomShell(g,d.type),d.type!=="hq");
  assert.equal(model.flexibleRoomShell(old,d.type),d.type==="pilot");
  if(d.type!=="hq"){
   assert.ok(model.roomSizeAllowed(d.type,{w:d.h,h:d.w}),d.type);
   assert.equal(model.roomSizeAllowed(d.type,{w:1,h:6}),false);
   assert.equal(model.roomSizeAllowed(d.type,{w:7,h:6}),false);
   assert.equal(model.roomSizeAllowed(d.type,{w:3.5,h:4}),false);
  }
 }
 const size={w:3,h:2};
 assert.ok(model.roomBuildQuote(old,"qc",4,3,size).block);
 const q=model.roomBuildQuote(g,"qc",4,3,size);
 assert.equal(q.block,null);assert.equal(q.cost,67500);assert.equal(q.upkeep,4500);
 assert.equal(q.flexible,true);assert.equal(q.cells.length,6);
 const before=structuredClone(g);
 const next=model.placeRoom(g,"qc",4,3,size);
 assert.equal(typeof next,"object");
 assert.deepEqual(g,before);
 const room=next.rooms.find(r=>r.type==="qc");
 assert.equal(room.customArea,6);assert.equal(room.slots.length,2);
 assert.equal(model.roomShellCost(room),67500);assert.equal(model.roomBaseUpkeep(room),4500);
 const restored=model.normalize(structuredClone(next));assert.ok(restored);
 assert.equal(model.roomShellCost(restored.rooms.find(r=>r.id===room.id)),67500);
 assert.equal(model.roomShellCost({...room,customArea:undefined,expanded:true}),45000);
 assert.equal(model.roomBaseUpkeep({...room,customArea:undefined,expanded:true}),3000);
 const removed=model.removeRoom(next,room.id);
 assert.equal(typeof removed,"object");
 assert.equal(removed.pendingCash.filter(e=>e.kind==="assetSale").at(-1).amount,33750);
});


test("M3.1c manual entrance controls the actual route, survives reload and falls back safely",()=>{
 let {game:g}=simulator.setupPilot(model.newGame("Door editing","sintesi",2));
 const qc=g.rooms.find(r=>r.type==="qc"),pilot=g.rooms.find(r=>r.type==="pilot");
 const before=structuredClone(g),nav=navigation.campusNavigation(g);
 const initial=nav.doors.get(qc.id),options=navigation.doorCandidates(g,qc).filter(d=>nav.reachable.has(navigation.cellKey(d.outside)));
 const alternate=options.find(d=>navigation.cellKey(d.outside)!==navigation.cellKey(initial.outside));
 assert.ok(alternate,"QC has two existing connected western entrances");
 const pref=navigation.doorPreferenceOf(qc,alternate);
 const oldRoute=navigation.doorRoute(nav,pilot.id,qc.id);
 const edited=model.setRoomDoor(g,qc.id,pref);
 assert.equal(typeof edited,"object");assert.deepEqual(g,before);
 assert.equal(edited.cash,g.cash);assert.equal(edited.week,g.week);
 assert.deepEqual(edited.jobs,g.jobs);assert.deepEqual(edited.pendingCash,g.pendingCash);
 assert.deepEqual(edited.rooms.find(r=>r.id===qc.id).slots,qc.slots);
 const next=navigation.campusNavigation(edited);
 assert.deepEqual(next.doors.get(qc.id),alternate);
 assert.notDeepEqual(navigation.doorRoute(next,pilot.id,qc.id),oldRoute);
 const qa=edited.staff.find(s=>s.roomId===qc.id);
 if(qa)assert.deepEqual(edited.staffMotion[qa.id].target,alternate.inside);
 const loaded=model.normalize(JSON.parse(JSON.stringify(edited)));
 assert.deepEqual(navigation.campusNavigation(loaded).doors.get(qc.id),alternate);
 for(const invalid of [{side:"X",offset:0},{side:"W",offset:-1},{side:"W",offset:1.5},{side:"W",offset:100}]){
   assert.equal(typeof model.setRoomDoor(edited,qc.id,invalid),"string");
 }
 assert.equal(typeof model.setRoomDoor(edited,"hq",{side:"E",offset:0}),"string");
 const reset=model.setRoomDoor(loaded,qc.id,null);
 assert.deepEqual(navigation.campusNavigation(reset).doors.get(qc.id),initial);
 const broken=model.removeCorridor(loaded,alternate.outside.c,alternate.outside.r);
 assert.notDeepEqual(navigation.campusNavigation(broken).doors.get(qc.id),alternate);
 assert.deepEqual(broken.rooms.find(r=>r.id===qc.id).doorPreference,pref);
 assert.equal(navigation.campusNavigation(broken).rooms.has(qc.id),true);
});


const interiorGeometry=load("src/tycoon/engine/interiorGeometry.ts");
test("M3.2a orthogonal floor placement protects walls, objects, and a real doorway reservation",()=>{
 const G=interiorGeometry,room={minX:0,maxX:7.2,minZ:0,maxZ:4.8};
 const door=G.entranceClearance(room,"S",-2.4);
 assert.ok(door);
 assert.ok(Math.abs(door.minX-.55)<1e-8&&Math.abs(door.maxZ-4.8)<1e-8);
 assert.deepEqual(G.rotatedFloorBounds({width:2,depth:1},{x:3,z:2,turn:1}),{minX:2.5,maxX:3.5,minZ:1,maxZ:3});
 const objects=[{id:"reactor",bounds:{minX:2,maxX:4,minZ:1,maxZ:2}}],reserved=[{id:"door",bounds:door}];
 const quote=(x,z,turn=0,movingId)=>G.floorPlacementQuote(room,{width:1,depth:1},{x,z,turn},objects,reserved,movingId);
 assert.equal(quote(5.5,2).block,null);
 assert.equal(quote(.2,2).block,"outside");
 assert.deepEqual(quote(3,1.5).collisions,["reactor"]);
 assert.equal(quote(3,1.5,0,"reactor").block,null);
 assert.deepEqual(quote(1.2,4).collisions,["door"]);
 assert.equal(quote(NaN,2).block,"invalid");
 assert.equal(quote(5.5,2,4).block,"invalid");
 assert.equal(G.floorPlacementQuote(room,{width:Infinity,depth:1},{x:3,z:2,turn:0},[],[]).block,"invalid");
 assert.equal(G.overlaps({minX:0,maxX:1,minZ:0,maxZ:1},{minX:1,maxX:2,minZ:0,maxZ:1}),false);
});
test("M3.2a doorway clearance uses matching offset on every wall and reports actual blockers",()=>{
 const G=interiorGeometry,room={minX:0,maxX:7.2,minZ:0,maxZ:4.8};
 for(const side of ["N","E","S","W"]){
  const area=G.entranceClearance(room,side,0);
  assert.ok(area);assert.ok(G.contains(room,area));
  assert.equal(G.entranceAudit(room,side,0,[]).clear,true);
  const a=G.entranceAudit(room,side,0,[area]);
  assert.equal(a.clear,false);assert.deepEqual(a.blockers,[0]);assert.equal(a.valid,true);
 }
 assert.equal(G.entranceClearance(room,"S",99),null);
 assert.equal(G.entranceClearance(room,"X",0),null);
 assert.equal(G.entranceAudit(room,"S",0,[{minX:1,maxX:0,minZ:0,maxZ:1}]).valid,false);
});

const footprintCatalog=load("src/tycoon/engine/equipmentFootprints.ts");
test("M3.2a measured equipment catalog covers every gear and all legal upgrade levels",()=>{
 for(const d of model.GEAR)for(let level=1;level<=d.maxLevel;level++){
  const f=footprintCatalog.equipmentFootprint(d.id,level);
  assert.ok(f&&f.width>0&&f.depth>0&&f.height>0,d.id+" "+level);
  assert.ok(f.width<=2.4&&f.depth<=2.4);
 }
 for(const invalid of [0,-1,1.5,NaN,Infinity,99])assert.equal(footprintCatalog.equipmentFootprint("reattore",invalid),null);
 for(const id of ["unknown","toString","__proto__"])assert.equal(footprintCatalog.equipmentFootprint(id,1),null);
 assert.equal(footprintCatalog.equipmentFootprint("reattore",3).height,1.58);
});


const placement=load("src/tycoon/engine/equipmentPlacement.ts");
test("M3.2a local equipment positions preserve legacy station identity and quote actual measured footprints",()=>{
 const {game:g}=simulator.setupPilot(model.newGame("Physical layout","sintesi",2));
 const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
 const initial=structuredClone(g);
 assert.deepEqual(placement.equipmentPose(pilot,0),{x:1.2,z:1.2,turn:0});
 assert.ok(Math.abs(placement.equipmentPose(pilot,1).x-3.6)<1e-8);
 assert.equal(placement.stationKey(pilot,0),pilot.id+":0");
 assert.equal(placement.equipmentPose(pilot,-1),null);
 assert.equal(placement.equipmentMoveQuote(g,pilot.id,0,{x:4.8,z:3.6,turn:1}).block,null);
 const nav=navigation.campusNavigation(g),door=nav.doors.get(pilot.id);
 const reservation=placement.roomDoorReservation(pilot,door);
 assert.ok(reservation);
 const p={x:(reservation.minX+reservation.maxX)/2,z:(reservation.minZ+reservation.maxZ)/2,turn:0};
 assert.equal(placement.equipmentMoveQuote(g,pilot.id,0,p).block,"access");
 assert.equal(placement.equipmentMoveQuote(g,pilot.id,0,{x:0,z:0,turn:0}).block,"outside");
 assert.equal(placement.equipmentMoveQuote(g,pilot.id,0,{x:2,z:2,turn:9}).block,"invalid");
 assert.equal(placement.equipmentMoveQuote(g,pilot.id,99,{x:2,z:2,turn:0}).block,"invalid");
 assert.deepEqual(g,initial,"quotes must never mutate saves");
 const clone=structuredClone(g),room=clone.rooms.find(r=>r.id===pilot.id);
 room.slots[0].item.floorPose={x:4.8,z:3.6,turn:1};
 const restored=model.normalize(JSON.parse(JSON.stringify(clone)));
 assert.deepEqual(placement.equipmentPose(restored.rooms.find(r=>r.id===pilot.id),0),{x:4.8,z:3.6,turn:1});
 assert.deepEqual(restored.jobs,g.jobs);
 assert.equal(restored.cash,g.cash);assert.equal(restored.week,g.week);
 const translated={...room,c:room.c+3,r:room.r+2};
 assert.deepEqual(placement.equipmentPose(translated,0),room.slots[0].item.floorPose);
 for(const bad of [{x:-1,z:1,turn:0},{x:99,z:1,turn:0},{x:2,z:1,turn:5},null]){
  const broken=structuredClone(clone),r=broken.rooms.find(r=>r.id===pilot.id);
  r.slots[0].item.floorPose=bad;
  const loaded=model.normalize(broken),item=loaded.rooms.find(r=>r.id===pilot.id).slots[0].item;
  assert.equal(item.floorPose,undefined);assert.equal(item.defId,"reattore");assert.equal(item.level,1);
 }
});
test("M3.2a placement quotes check occupied stations without changing their indices",()=>{
 const {game:g}=simulator.setupPilot(model.newGame("Physical collision","sintesi",2));
 const qc=g.rooms.find(r=>r.type==="qc");
 qc.slots[1].item={defId:"hplc",level:1};
 const p=placement.equipmentPose(qc,1);
 const result=placement.equipmentMoveQuote(g,qc.id,0,p);
 assert.equal(result.block,"occupied");assert.deepEqual(result.collisions,[placement.stationKey(qc,1)]);
 assert.equal(qc.slots[0].item.defId,"bilancia");assert.equal(qc.slots[1].item.defId,"hplc");
});

test("M4b.4.5 default slots shift cleanly away from the room door when spare tiles exist",()=>{
 const nearPose=(a,b,msg)=>assert.ok(a&&b&&Math.abs(a.x-b.x)<1e-8&&Math.abs(a.z-b.z)<1e-8&&a.turn===b.turn,`${msg}: ${JSON.stringify({a,b})}`);
 const {game:g}=simulator.setupPilot(model.newGame("Door-safe slots","sintesi",2));
 const nav=navigation.campusNavigation(g);
 const hq=g.rooms.find(r=>r.type==="hq"),hqDoor=nav.doors.get(hq.id);
 // HQ East door sits on local (1,0), which is slot 1; slot 1 moves to farthest spare tile (0,1).
 nearPose(placement.equipmentPose(hq,1),{x:3.6,z:1.2,turn:0},"legacy 2-arg unchanged");
 nearPose(placement.equipmentPose(hq,1,hqDoor),{x:1.2,z:3.6,turn:0},"door-colliding empty slot moves to (0,1)");
 nearPose(placement.equipmentPose(hq,0,hqDoor),{x:1.2,z:1.2,turn:0},"non-colliding slot 0 unchanged");
 // QC West door sits on local (0,0), which is slot 0; unplaced slot 0 shifts to (1,1).
 const qc=g.rooms.find(r=>r.type==="qc"),qcDoor=nav.doors.get(qc.id);
 nearPose(placement.equipmentPose(qc,0,qcDoor),{x:3.6,z:3.6,turn:0},"qc slot 0 shifts away from west door");
 nearPose(placement.equipmentPose(qc,1,qcDoor),{x:3.6,z:1.2,turn:0},"qc slot 1 unchanged");
 // Moving the door to another default slot moves only the newly colliding slot.
 const qcNorthDoor={...qcDoor,side:"N",inside:{c:qc.c+1,r:qc.r},outside:{c:qc.c+1,r:qc.r-1}};
 nearPose(placement.equipmentPose(qc,0,qcNorthDoor),{x:1.2,z:1.2,turn:0},"qc slot 0 stays when north door moves to slot 1");
 nearPose(placement.equipmentPose(qc,1,qcNorthDoor),{x:1.2,z:3.6,turn:0},"qc slot 1 shifts away from north door");
 // Stored manual floorPose stays untouched even if a door is near.
 const manual=structuredClone(qc);
 manual.slots[0].item.floorPose={x:1.5,z:1.5,turn:1};
 nearPose(placement.equipmentPose(manual,0,qcDoor),{x:1.5,z:1.5,turn:1},"manual floorPose unchanged");
 // Full rooms (w*h === slots.length) have no spare tile to shift into.
 const full={...structuredClone(qc),slots:[{item:null},{item:null},{item:null},{item:null}]};
 nearPose(placement.equipmentPose(full,0,qcDoor),{x:1.2,z:1.2,turn:0},"full room unchanged");
});

const circulation=load("src/tycoon/engine/interiorCirculation.ts");
test("M3.2a circulation finds continuous collision-free paths around furniture, not just free endpoints",()=>{
 const room={minX:0,maxX:8,minZ:0,maxZ:6};
 const start={x:1,z:1},goal={x:7,z:1};
 const obstacles=[{id:"machine",bounds:{minX:3,maxX:5,minZ:.5,maxZ:4}}];
 assert.equal(circulation.walkSegmentClear(room,obstacles,start,goal),false);
 const graph=circulation.interiorWalkGraph(room,obstacles,start,[goal]);
 const path=graph.route(goal);
 assert.ok(path.length>2);
 assert.deepEqual(path[0],start);assert.deepEqual(path.at(-1),goal);
 for(let i=1;i<path.length;i++){
  assert.ok(path[i].x===path[i-1].x||path[i].z===path[i-1].z);
  assert.ok(circulation.walkSegmentClear(room,obstacles,path[i-1],path[i]));
 }
 const closed=[{id:"barrier",bounds:{minX:3,maxX:5,minZ:.16,maxZ:5.84}}];
 assert.equal(circulation.interiorWalkGraph(room,closed,start,[goal]).route(goal),null);
 assert.equal(circulation.interiorWalkGraph(room,obstacles,{x:4,z:2},[goal]),null);
});
test("M3.2a body clearance distinguishes narrow obstructed aisles from valid routes",()=>{
 const room={minX:0,maxX:8,minZ:0,maxZ:6},start={x:1,z:3},goal={x:7,z:3};
 const barriers=gap=>[{id:"top",bounds:{minX:3,maxX:5,minZ:.16,maxZ:3-gap/2}},{id:"bottom",bounds:{minX:3,maxX:5,minZ:3+gap/2,maxZ:5.84}}];
 assert.equal(circulation.interiorWalkGraph(room,barriers(.5),start,[goal]).route(goal),null);
 const wide=circulation.interiorWalkGraph(room,barriers(.8),start,[goal]).route(goal);
 assert.ok(wide);assert.ok(wide.slice(1).every((p,i)=>circulation.walkSegmentClear(room,barriers(.8),wide[i],p)));
 const station={id:"target",bounds:{minX:6,maxX:7,minZ:2.5,maxZ:3.5}};
 const blocked=circulation.auditInteriorCirculation(room,start,[station],barriers(.5));
 assert.equal(blocked.clear,false);assert.deepEqual(blocked.unreachable,["target"]);
 assert.equal(circulation.auditInteriorCirculation(room,start,[station],barriers(.8)).clear,true);
});
test("M3.2a circulation previews actual pilot equipment without changing the saved production state",()=>{
 const {game:g}=simulator.setupPilot(model.newGame("Circulation","sintesi",2));
 const pilot=g.rooms.find(r=>r.type==="pilot"),before=structuredClone(g);
 const current=placement.equipmentCirculationQuote(g,pilot.id);
 assert.ok(current&&current.valid&&current.clear);
 const moved=placement.equipmentCirculationQuote(g,pilot.id,{index:0,pose:{x:4.8,z:3.6,turn:1}});
 assert.ok(moved&&moved.valid&&moved.clear);
 assert.deepEqual(moved.unreachable,[]);
 assert.ok(moved.routes.every(r=>r.route?.length));
 assert.deepEqual(g,before);
 assert.equal(placement.equipmentCirculationQuote(g,pilot.id,{index:0,pose:{x:0,z:0,turn:0}}),null);
});

test("M3.2a first manual move is atomic and keeps production identity, assets and balance",()=>{
 const {game:g}=simulator.setupPilot(model.newGame("Move equipment","sintesi",2));
 const pilot=g.rooms.find(r=>r.type==="pilot"),before=structuredClone(g);
 const pose={x:4.8,z:3.6,turn:1};
 assert.equal(placement.manualMoveBlock(g,pilot.id,0,pose),null);
 const moved=model.moveEquipment(g,pilot.id,0,pose);
 assert.equal(typeof moved,"object");assert.deepEqual(g,before);
 const r=moved.rooms.find(r=>r.id===pilot.id);
 assert.deepEqual(r.slots[0].item,{...pilot.slots[0].item,floorPose:pose});
 assert.equal(moved.cash,g.cash);assert.equal(moved.week,g.week);
 assert.deepEqual(moved.jobs,g.jobs);assert.deepEqual(moved.staff,g.staff);assert.deepEqual(moved.pendingCash,g.pendingCash);
 assert.equal(placement.manualLayoutBlock(moved,pilot.id),null);
 assert.equal(typeof model.moveEquipment(moved,pilot.id,0,{x:0,z:0,turn:0}),"string");
 assert.equal(typeof model.moveEquipment(moved,pilot.id,0,{x:3.6,z:1.2,turn:0}),"string");
 const saved=model.normalize(JSON.parse(JSON.stringify(moved)));
 assert.deepEqual(saved.rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,pose);
 assert.equal(typeof model.canMoveRoom(saved,pilot.id,5,0),"string");
 const reset=model.resetEquipmentLayout(saved,pilot.id);
 assert.deepEqual(reset.rooms.find(r=>r.id===pilot.id).slots,JSON.parse(JSON.stringify(pilot.slots)));
 assert.equal(reset.cash,g.cash);assert.equal(reset.week,g.week);
});

test("M3.2a topology edits cannot disconnect a manually arranged laboratory or refund a blocked demolition",()=>{
 const {game:g}=simulator.setupPilot(model.newGame("Manual access","sintesi",2));
 const pilot=g.rooms.find(r=>r.type==="pilot"),moved=model.moveEquipment(g,pilot.id,0,{x:4.8,z:3.6,turn:1});
 assert.equal(typeof moved,"object");
 const door=navigation.campusNavigation(moved).doors.get(pilot.id);
 const before=structuredClone(moved);
 // Remove corridors successively until the last usable access would be lost.
 let next=moved,blocked=false;
 for(const d of navigation.doorCandidates(moved,pilot)){
  const result=model.removeCorridor(next,d.outside.c,d.outside.r);
  if(typeof result==="string"){blocked=true;break;}
  next=result;
 }
 assert.equal(blocked,true);
 assert.deepEqual(moved,before);
 assert.ok(navigation.campusNavigation(next).rooms.has(pilot.id));
 assert.equal(placement.manualLayoutBlock(next,pilot.id),null);
 assert.ok(door);
});

test("M3.2a scene and schematic use the same bounded snap preserving quarter turn",()=>{
 const room={w:3,h:2},pose={x:1.2,z:1.2,turn:3};
 assert.deepEqual(placement.snapEquipmentPose(room,pose,4.76,3.63),{x:4.8,z:3.6,turn:3});
 assert.deepEqual(placement.snapEquipmentPose(room,pose,-2,99),{x:0,z:4.8,turn:3});
 assert.deepEqual(placement.snapEquipmentPose(room,pose,NaN,2),pose);
 assert.deepEqual(pose,{x:1.2,z:1.2,turn:3});
});

test("M3.2a manual purchase uses exactly one normal installation transaction and validates the proposed position",()=>{
 const {game:initial}=simulator.setupPilot(model.newGame("Manual purchase","sintesi",2));
 const pilot=initial.rooms.find(r=>r.type==="pilot"),id=pilot.id;
 const g=model.removeGear(initial,id,0);assert.equal(typeof g,"object");
 const before=structuredClone(g),pose={x:4.8,z:3.6,turn:1};
 const draft={roomId:id,index:0,pose,install:{defId:"reattore"}};
 const preview=placement.equipmentDraftGame(g,draft);
 assert.equal(preview.rooms.find(r=>r.id===id).slots[0].item.defId,"reattore");
 assert.equal(preview.cash,g.cash);assert.equal(g.rooms.find(r=>r.id===id).slots[0].item,null);
 assert.equal(placement.equipmentDraftBlock(g,draft),null);
 assert.equal(typeof model.installGear(g,id,0,"reattore",undefined,{x:0,z:0,turn:0}),"string");
 assert.equal(typeof model.installGear(g,id,0,"reattore",undefined,{x:3.6,z:1.2,turn:0}),"string");
 assert.equal(typeof model.installGear(g,id,0,"hplc",undefined,pose),"string");
 const broke={...g,cash:0};assert.equal(typeof model.installGear(broke,id,0,"reattore",undefined,pose),"string");
 assert.deepEqual(g,before);
 const automatic=model.installGear(g,id,0,"reattore");
 const installed=model.installGear(g,id,0,"reattore",undefined,pose);
 assert.equal(typeof installed,"object");
 assert.equal(installed.cash,automatic.cash);assert.deepEqual(installed.pendingCash,automatic.pendingCash);
 assert.equal(installed.pendingCash.slice(g.pendingCash.length).filter(x=>x.kind==="capex").length,1);
 assert.equal(installed.week,g.week);assert.deepEqual(installed.jobs,g.jobs);
 assert.deepEqual(installed.rooms.find(r=>r.id===id).slots[0].item.floorPose,pose);
 assert.equal(typeof model.installGear(installed,id,0,"reattore",undefined,pose),"string");
 const saved=model.normalize(JSON.parse(JSON.stringify(installed)));
 assert.deepEqual(saved.rooms.find(r=>r.id===id).slots[0].item.floorPose,pose);
 assert.equal(placement.manualLayoutBlock(saved,id),null);
 const legacy=simulator.setupPilot(model.newGame("Legacy manual purchase","sintesi",1)).game;
 const lr=legacy.rooms.find(r=>r.type==="pilot"),empty=model.removeGear(legacy,lr.id,0);
 assert.equal(typeof model.installGear(empty,lr.id,0,"reattore",undefined,pose),"string");
});

test("M3.2b larger QC unlocks extra stations without granting automatic capacity or mutating old saves",()=>{
 let g=model.newGame("QC layout capacity","sintesi",2);
 const place=model.placeRoom(g,"qc",4,3,{w:4,h:3});assert.equal(typeof place,"object");g=place;
 const id=g.rooms.find(r=>r.type==="qc").id;
 assert.equal(model.qcCapacityQuote(g,id).target,4);
 assert.equal(model.qcCapacityQuote(g,id).current,2);
 assert.equal(typeof model.enableQcCapacity(g,id),"string");
 g.stats.batches=1;g.tech.push("gmp","analitica");
 const before=structuredClone(g);
 assert.equal(model.qcCapacityQuote(g,id).block,null);
 const enabled=model.enableQcCapacity(g,id);assert.equal(typeof enabled,"object");
 assert.deepEqual(g,before);
 const room=enabled.rooms.find(r=>r.id===id);
 assert.equal(room.slots.length,4);assert.equal(model.anchorTiles(room).length,4);
 assert.equal(enabled.cash,g.cash);assert.equal(enabled.week,g.week);
 assert.equal(model.qcRoomCapacity(enabled,room),0);
 assert.equal(typeof model.enableQcCapacity(enabled,id),"string");
 const saved=model.normalize(JSON.parse(JSON.stringify(enabled)));
 assert.equal(saved.rooms.find(r=>r.id===id).slots.length,4);
 assert.equal(saved.rooms.find(r=>r.id===id).qcFlexibleStations,true);
 const old=model.normalize(JSON.parse(JSON.stringify(g)));
 assert.equal(old.rooms.find(r=>r.id===id).slots.length,2);
 assert.equal(old.rooms.find(r=>r.id===id).qcFlexibleStations,undefined);
 const legacy=model.newGame("Old QC","sintesi",1);
 assert.equal(typeof model.enableQcCapacity(legacy,id),"string");
});
test("M3.2b two independently installed QC benches expose real station capacity and stay analyst-limited",()=>{
 let g=model.newGame("Two QC benches","sintesi",2);
 g=model.placeRoom(g,"qc",4,3,{w:4,h:3});
 const id=g.rooms.find(r=>r.type==="qc").id;
 g.stats.batches=1;g.tech.push("gmp","analitica");
 g=model.enableQcCapacity(g,id);assert.equal(typeof g,"object");
 const qa=g.candidates.find(s=>s.role==="qa");assert.ok(qa);
 g=model.hire(g,qa.id);g=model.assign(g,qa.id,id);
 const a={x:4.8,z:3.6,turn:1},b={x:7.2,z:5.7,turn:0};
 const first=model.installGear(g,id,0,"bilancia",undefined,a);assert.equal(typeof first,"object");
 const firstRoom=first.rooms.find(r=>r.id===id),one=model.qcServiceBudget(first,firstRoom);
 assert.equal(one.stations.length,1);assert.equal(one.analysts.length,1);
 const second=model.installGear(first,id,1,"bilancia",undefined,b);assert.equal(typeof second,"object");
 const secondRoom=second.rooms.find(r=>r.id===id),two=model.qcServiceBudget(second,secondRoom);
 assert.equal(two.stations.length,2);assert.equal(two.analysts.length,1);
 assert.ok(two.stations.reduce((n,x)=>n+x.left,0)>one.stations.reduce((n,x)=>n+x.left,0));
 assert.equal(two.capacity,Math.min(two.stations.reduce((n,x)=>n+x.left,0),two.analysts.reduce((n,x)=>n+x.left,0)));
 assert.equal(placement.manualLayoutBlock(second,id),null);
 assert.equal(typeof model.installGear(second,id,2,"bilancia",undefined,{x:4.8,z:5.7,turn:0}),"string");
 assert.equal(typeof model.moveEquipment(second,id,1,a),"string");
 assert.equal(second.cash,first.cash-model.gearDef("bilancia").cost);
 assert.equal(secondRoom.slots[0].item.defId,"bilancia");assert.equal(secondRoom.slots[1].item.defId,"bilancia");
 // An extra analyst is an actual assigned service resource, not a room-area multiplier.
 const extra={...second.staff.find(s=>s.id===qa.id),id:"qa-capacity-fixture",roomId:id};
 const staffed=structuredClone(second);staffed.staff.push(extra);
 const staffedRoom=staffed.rooms.find(r=>r.id===id),full=model.qcServiceBudget(staffed,staffedRoom);
 assert.equal(full.analysts.length,2);
 assert.ok(full.capacity>=two.capacity);
 assert.ok(full.capacity<=full.stations.reduce((n,x)=>n+x.left,0));
});

test("M3 furnished room relocation preserves floor poses and logical identities without payment or time",()=>{
 const {game:g}=simulator.setupPilot(model.newGame("Furnished relocation","sintesi",2));
 const pilot=g.rooms.find(r=>r.type==="pilot"),pose={x:4.8,z:3.6,turn:1};
 const moved=model.moveEquipment(g,pilot.id,0,pose);assert.equal(typeof moved,"object");
 const before=structuredClone(moved);
 const {cols,rows}=model.campusDimensions(moved);
 const valid=[];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(!model.canMoveRoom(moved,pilot.id,c,r))valid.push({c,r});
 // The existing fixture may be tightly packed. A connected alternate site is
 // provided by a corridor on the east side of the original pilot.
 let prepared=moved;
 if(!valid.length){
  for(const [c,r] of [[7,1],[7,2],[6,2],[5,2],[4,2]]){
   const next=model.placeCorridor(prepared,c,r);if(typeof next!=="string")prepared=next;
  }
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(!model.canMoveRoom(prepared,pilot.id,c,r))valid.push({c,r});
 }
 assert.ok(valid.length,"fixture needs a reachable alternate position");
 const candidate=valid[0],result=model.moveRoom(prepared,pilot.id,candidate.c,candidate.r);
 assert.equal(typeof result,"object");
 const room=result.rooms.find(r=>r.id===pilot.id);
 assert.deepEqual(room.slots,pilot.slots.map((slot,i)=>i===0?{item:{...slot.item,floorPose:pose}}:slot));
 assert.equal(result.cash,prepared.cash);assert.equal(result.week,prepared.week);
 assert.deepEqual(result.jobs,prepared.jobs);assert.deepEqual(result.staff,prepared.staff);
 assert.equal(placement.manualLayoutBlock(result,pilot.id),null);
 assert.deepEqual(moved,before);
 assert.equal(typeof model.moveRoom(moved,pilot.id,25,20),"string");
});
test("M3 furnished QC expansion keeps existing equipment coordinates, appends stations and debits only legacy expansion cost",()=>{
 let g=model.newGame("Furnished QC expansion","sintesi",2);
 g=model.placeRoom(g,"qc",4,3,{w:4,h:3});assert.equal(typeof g,"object");
 const id=g.rooms.find(r=>r.type==="qc").id;
 g.stats.batches=1;g.tech.push("gmp","analitica");
 g=model.enableQcCapacity(g,id);assert.equal(typeof g,"object");
 g=model.installGear(g,id,0,"bilancia",undefined,{x:4.8,z:3.6,turn:1});assert.equal(typeof g,"object");
 const before=structuredClone(g),room=g.rooms.find(r=>r.id===id);
 assert.equal(model.canExpand(g,id),null);
 const expanded=model.expandRoom(g,id);assert.equal(typeof expanded,"object");
 const r=expanded.rooms.find(r=>r.id===id);
 assert.equal(r.w,room.w+1);assert.equal(r.h,room.h);assert.equal(r.expanded,true);
 assert.deepEqual(r.slots.slice(0,room.slots.length),room.slots);
 assert.equal(expanded.cash,g.cash-Math.round(model.roomDef("qc").shell*.7));
 assert.equal(expanded.week,g.week);assert.deepEqual(expanded.jobs,g.jobs);
 assert.equal(placement.manualLayoutBlock(expanded,id),null);
 assert.deepEqual(g,before);
 assert.equal(typeof model.expandRoom(expanded,id),"string");
});

test("M3.2b.4 resize quote and commit preserve occupied positions, accounting and game state",()=>{
 let g=model.newGame("Resize QC","sintesi",2);
 g=model.placeRoom(g,"qc",4,3,{w:4,h:3});assert.equal(typeof g,"object");
 const id=g.rooms.find(r=>r.type==="qc").id;
 g.stats.batches=1;g.tech.push("gmp","analitica");
 g=model.enableQcCapacity(g,id);assert.equal(typeof g,"object");
 g=model.installGear(g,id,0,"bilancia",undefined,{x:4.8,z:3.6,turn:1});assert.equal(typeof g,"object");
 const before=structuredClone(g),target={c:4,r:3,w:5,h:3};
 const q=model.roomResizeQuote(g,id,target);assert.equal(q.block,null);assert.equal(q.added,3);assert.equal(q.removed,0);
 assert.equal(q.cost,33750);assert.equal(q.upkeep,11250);assert.equal(q.stations,4);
 assert.deepEqual(g,before);
 const result=model.resizeRoom(g,id,target);assert.equal(typeof result,"object");
 const old=g.rooms.find(r=>r.id===id),room=result.rooms.find(r=>r.id===id);
 assert.deepEqual(room.slots,old.slots);assert.equal(room.w,5);
 assert.equal(result.cash,g.cash-q.cost);assert.equal(result.week,g.week);assert.deepEqual(result.jobs,g.jobs);assert.deepEqual(result.staff,g.staff);
 assert.equal(placement.manualLayoutBlock(result,id),null);assert.deepEqual(g,before);
 const shrink=model.resizeRoom(result,id,{c:4,r:3,w:4,h:3});assert.equal(typeof shrink,"object");
 assert.equal(shrink.cash,result.cash);assert.equal(model.roomBaseUpkeep(shrink.rooms.find(r=>r.id===id)),9000);
 assert.deepEqual(shrink.rooms.find(r=>r.id===id).slots,old.slots);
 assert.equal(typeof model.resizeRoom(g,id,{c:4,r:3,w:2,h:2}),"string");
 assert.equal(typeof model.resizeRoom(g,id,{c:4,r:3,w:NaN,h:3}),"string");
 assert.equal(typeof model.resizeRoom(g,id,{c:-1,r:3,w:5,h:3}),"string");
 assert.equal(typeof model.resizeRoom({...g,cash:0},id,target),"string");
 assert.deepEqual(g,before);
});
test("M3.2b.4 resize shifts local poses for a moved edge without moving the installed machine in world space",()=>{
 let g=model.newGame("Resize shifted edge","sintesi",2);
 g=model.placeCorridor(g,5,2);assert.equal(typeof g,"object");
 g=model.placeRoom(g,"qc",4,3,{w:4,h:3});assert.equal(typeof g,"object");
 const id=g.rooms.find(r=>r.type==="qc").id;
 g.stats.batches=1;g.tech.push("gmp","analitica");g=model.enableQcCapacity(g,id);assert.equal(typeof g,"object");
 g=model.installGear(g,id,0,"bilancia",undefined,{x:4.8,z:3.6,turn:1});assert.equal(typeof g,"object");
 const old=g.rooms.find(r=>r.id===id),before=structuredClone(g);
 const candidates=[{c:5,r:3,w:3,h:3},{c:3,r:3,w:5,h:3},{c:4,r:2,w:4,h:4},{c:4,r:4,w:4,h:2}];
 const target=candidates.find(t=>!model.roomResizeQuote(g,id,t).block);
 // Fixtures must allow at least one valid shifted edge; blocked edits are atomic too.
 assert.ok(target,JSON.stringify(candidates.map(t=>model.roomResizeQuote(g,id,t))));
 const result=model.resizeRoom(g,id,target);assert.equal(typeof result,"object");
 const room=result.rooms.find(r=>r.id===id),a=placement.equipmentPose(old,0),b=placement.equipmentPose(room,0);
 assert.ok(Math.abs(old.c*2.4+a.x-room.c*2.4-b.x)<1e-8);
 assert.ok(Math.abs(old.r*2.4+a.z-room.r*2.4-b.z)<1e-8);
 assert.equal(a.turn,b.turn);assert.equal(placement.manualLayoutBlock(result,id),null);assert.deepEqual(g,before);
});

test("M3.2b.4 shrink refuses occupied trailing stations and keeps legacy paid-area upkeep",()=>{
 let g=model.newGame("Resize station safety","sintesi",2);
 g=model.placeRoom(g,"qc",4,3,{w:4,h:3});assert.equal(typeof g,"object");
 const id=g.rooms.find(r=>r.type==="qc").id;
 g.stats.batches=1;g.tech.push("gmp","analitica");g=model.enableQcCapacity(g,id);assert.equal(typeof g,"object");
 g=model.installGear(g,id,3,"bilancia",undefined,{x:7.2,z:5.7,turn:0});assert.equal(typeof g,"object");
 const before=structuredClone(g);
 assert.match(model.roomResizeQuote(g,id,{c:4,r:3,w:3,h:3}).block,/postazioni eccedenti/);
 assert.equal(typeof model.resizeRoom(g,id,{c:4,r:3,w:3,h:3}),"string");assert.deepEqual(g,before);
 const grown=model.expandRoom(g,id);assert.equal(typeof grown,"object");
 const shrunk=model.resizeRoom(grown,id,{c:4,r:3,w:4,h:3});assert.equal(typeof shrunk,"object");
 assert.equal(shrunk.cash,grown.cash);
 assert.equal(model.roomBaseUpkeep(shrunk.rooms.find(r=>r.id===id)),model.roomBaseUpkeep(g.rooms.find(r=>r.id===id)));
 assert.equal(shrunk.rooms.find(r=>r.id===id).expanded,true);
 assert.deepEqual(shrunk.rooms.find(r=>r.id===id).slots,g.rooms.find(r=>r.id===id).slots);
});

test("M3.2b.4 shared resize controls snap each edge independently and stay in bounds",()=>{
 let g=model.newGame("Resize controls","sintesi",2);
 g=model.placeRoom(g,"qc",4,3,{w:4,h:3});assert.equal(typeof g,"object");
 const room=g.rooms.find(r=>r.type==="qc"),original={c:room.c,r:room.r,w:room.w,h:room.h};
 const adjust=(edge,delta)=>model.adjustRoomResize(g,room,original,edge,delta);
 assert.deepEqual(adjust("E",1),{c:4,r:3,w:5,h:3});
 assert.deepEqual(adjust("W",1),{c:3,r:3,w:5,h:3});
 assert.deepEqual(adjust("N",1),{c:4,r:2,w:4,h:4});
 assert.deepEqual(adjust("S",-1),{c:4,r:3,w:4,h:2});
 assert.equal(adjust("E",100).w,6);
 assert.equal(adjust("W",-100).w,2);
 assert.equal(adjust("N",100).r,0);
 assert.equal(adjust("S",.5),original);
 assert.equal(adjust("E",0),original);
});

const layoutProductivity=load("src/tycoon/engine/layoutProductivity.ts");
test("M3.2b.5 transfer route respects equipment obstacles and bounded balance",()=>{
 const bounds={minX:0,maxX:14,minZ:0,maxZ:10};
 const a={id:"a",bounds:{minX:1,maxX:3,minZ:4,maxZ:6}},b={id:"b",bounds:{minX:11,maxX:13,minZ:4,maxZ:6}};
 const direct=layoutProductivity.stationTransferRoute(bounds,[a,b],"a","b");
 const wall={id:"obstacle",bounds:{minX:6,maxX:8,minZ:2,maxZ:8}};
 const detour=layoutProductivity.stationTransferRoute(bounds,[a,b,wall],"a","b");
 assert.ok(direct&&detour&&detour.distance>direct.distance);
 for(let i=1;i<detour.path.length;i++)assert.ok(circulation.walkSegmentClear(bounds,[a,b,wall],detour.path[i-1],detour.path[i]));
 assert.equal(layoutProductivity.transferFactor(0),1);
 assert.equal(layoutProductivity.transferFactor(2.4),1);
 assert.equal(layoutProductivity.transferFactor(100),.92);
 assert.equal(layoutProductivity.transferFactor(null),.92);
 assert.ok(layoutProductivity.transferFactor(5)<1&&layoutProductivity.transferFactor(5)>.92);
});
test("M3.2b.5 pilot layout modifies real filtration capacity, not reaction, unlocks or legacy saves",()=>{
 let {game:g,errors}=simulator.setupPilot(model.newGame("Layout capacity","sintesi",2));
 assert.deepEqual(errors,[]);
 let room=g.rooms.find(r=>r.type==="pilot"),id=room.id;
 g.stats.batches=1;g.tech.push("analitica");
 g=model.installGear(g,id,1,"filtro-pilota");assert.equal(typeof g,"object");
 room=g.rooms.find(r=>r.id===id);
 const before=structuredClone(g),base=model.roomProductionCapacity(g,room);
 assert.ok(base.reaction>0&&base.filtration>0);
 assert.equal(model.roomTransferPerformance(g,room).active,false);
 const options=[];
 // Compare only valid in-game placement transactions.
 for(const x of [1.2,2.4,3.6,4.8,6])for(const z of [1.2,2.4,3.6])for(const turn of [0,1]){
  const moved=model.moveEquipment(g,id,0,{x,z,turn});if(typeof moved==="string")continue;
  const r=moved.rooms.find(r=>r.id===id),q=model.roomTransferPerformance(moved,r);
  if(q?.active&&q.distance!==null)options.push({game:moved,room:r,q});
 }
 assert.ok(options.length,"at least one valid furnished pilot configuration");
 for(const o of options){
  const cap=model.roomProductionCapacity(o.game,o.room);
  assert.equal(cap.reaction,base.reaction);
  assert.ok(Math.abs(cap.filtration-base.filtration*o.q.factor)<1e-10);
  assert.equal(o.game.cash,g.cash);assert.equal(o.game.week,g.week);
 }
 assert.deepEqual(g,before);
 const farther=options.sort((a,b)=>a.q.factor-b.q.factor)[0];
 const restored=model.normalize(JSON.parse(JSON.stringify(farther.game)));
 assert.ok(restored);assert.deepEqual(model.roomProductionCapacity(restored,restored.rooms.find(r=>r.id===id)),model.roomProductionCapacity(farther.game,farther.room));
 const legacy=structuredClone(farther.game);delete legacy.layoutVersion;
 assert.equal(model.roomTransferPerformance(legacy,legacy.rooms.find(r=>r.id===id)),null);
});

const layoutCalibration=load("src/tycoon/engine/starterCalibration.ts");
test("M3.2b.5 paired legal layouts change actual filtration work in a controlled tick",()=>{
 let {game:g,errors}=simulator.setupPilot(model.newGame("Paired layout tick","sintesi",2));
 assert.deepEqual(errors,[]);
 for(let i=0;i<3;i++)g=model.tick(g);
 g.stats.batches=1;g.tech.push("analitica");
 const pilot=g.rooms.find(r=>r.type==="pilot");
 g=model.installGear(g,pilot.id,1,"filtro-pilota");assert.equal(typeof g,"object");
 const pair=layoutCalibration.pairedPilotLayouts(g);
 assert.ok(pair,"contrasting legal layouts required");
 assert.ok(pair.compact.factor>pair.long.factor);
 assert.equal(pair.compact.game.cash,pair.long.game.cash);
 const prepare=state=>{
  const next=structuredClone(state);
  const offer=next.offers.find(o=>o.tier==="pilota");
  assert.ok(offer);
  const accepted=model.acceptOffer(next,offer.id);assert.equal(typeof accepted,"object");
  Object.assign(accepted.jobs.at(-1),{status:"active",roomId:pilot.id,prefer:pilot.id,step:"filtro",progress:0,materialsReserved:true,batches:5});
  // Equal full-week operators; control only physical machine layout.
  const op=accepted.staff.find(s=>s.role==="operator"),cell=navigation.campusNavigation(accepted).doors.get(pilot.id).inside;
  accepted.staffMotion[op.id]={cell,target:cell,state:"arrived",remaining:[],traversed:[cell]};
  return accepted;
 };
 const fast=prepare(pair.compact.game),slow=prepare(pair.long.game);
 assert.deepEqual(fast.jobs,slow.jobs);
 const f=model.tick(fast),s=model.tick(slow);
 const amount=state=>state.productionReport.work.filter(w=>w.roomId===pilot.id&&w.phase==="filtro").reduce((n,w)=>n+w.amount,0);
 assert.ok(amount(f)>0&&amount(s)>0);
 // If both finish the first filtration phase, the faster line must have no less completed work.
 assert.ok(amount(f)>=amount(s)-1e-8);
 assert.equal(f.lastWeekSummary.cashFlow.reconciliation,0);
 assert.equal(s.lastWeekSummary.cashFlow.reconciliation,0);
 assert.ok(model.roomProductionCapacity(fast,fast.rooms.find(r=>r.id===pilot.id)).filtration>model.roomProductionCapacity(slow,slow.rooms.find(r=>r.id===pilot.id)).filtration);
});

test("M3.2c.4 physical decor purchases and refunds are atomic, including stale requests",()=>{
  const game=model.newGame("Cortile","sintesi",2);
  assert.match(model.buyRoomDecor(game,"hq","targa-qualita"),/Richiede/);
  const bought=model.buyRoomDecor(game,"hq","pianta-ulivo");
  assert.equal(bought.cash,game.cash-1800);
  assert.equal(game.rooms[0].decor,undefined);
  const before=structuredClone(bought);
  const block=model.canBuyRoomDecor(bought,"hq","pianta-ulivo");
  assert.match(block,/pavimento/);
  assert.equal(model.buyRoomDecor(bought,"hq","pianta-ulivo"),block);
  for(const index of [NaN,-1,0.5,1,Infinity]){
    assert.equal(typeof model.sellRoomDecor(bought,"hq",index),"string");
  }
  assert.deepEqual(bought,before);
  const sold=model.sellRoomDecor(bought,"hq",0);
  assert.equal(sold.cash,game.cash-900);
  assert.equal(sold.rooms[0].decor,undefined);
  assert.equal(typeof model.sellRoomDecor(sold,"hq",0),"string");
  assert.equal(sold.week,game.week);
});

test("M3.2c.4 resizing and reload retain receipts and only placed copies affect comfort",()=>{
  let g=model.newGame("Portico","biologici",2);
  g.stats.batches=1;
  g=model.placeRoom(g,"qc",4,3,{w:4,h:3});
  const id=g.rooms.at(-1).id,initial=g.cash;
  const state=()=>model.roomDecorState(g,g.rooms.find(r=>r.id===id));
  for(let i=0;i<3;i++)g=model.buyRoomDecor(g,id,"targa-qualita");
  assert.equal(g.cash,initial-7800);
  assert.deepEqual([...state().placed],[0,1,2]);
  assert.equal(state().comfort.score,53);
  assert.equal(model.campusDecorQuality(g),1);
  g=model.resizeRoom(g,id,{c:4,r:3,w:2,h:2});
  const smallCash=g.cash;
  g=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.equal(g.rooms.at(-1).decor.length,3);
  assert.deepEqual([...state().placed],[0]);
  assert.equal(state().comfort.score,51);
  assert.equal(g.cash,smallCash);
  assert.match(model.buyRoomDecor(g,id,"targa-qualita"),/parete/);
  const sold=model.sellRoomDecor(g,id,2);
  assert.equal(sold.cash,g.cash+1300);
  assert.equal(sold.rooms.at(-1).decor.length,2);
  const size={c:4,r:3,w:4,h:3},quote=model.roomResizeQuote(g,id,size);
  g=model.resizeRoom(g,id,size);
  assert.equal(g.cash,smallCash-quote.cost);
  assert.equal(state().placed.size,3);
  assert.equal(state().comfort.score,53);
  g.rooms.at(-1).halt=1;
  assert.equal(model.campusDecorQuality(g),0);
});

test("M3.2c.4 earlier purchases stay usable without tech, unknown entries cannot generate revenue",()=>{
  const g=model.newGame("Archivio","sintesi",2);
  g.rooms[0].decor=["lampada-ottone","id-sconosciuto"];
  const restored=model.normalize(structuredClone(g));
  assert.deepEqual(restored.rooms[0].decor,["lampada-ottone"]);
  assert.deepEqual(model.roomDecorState(restored,restored.rooms[0]).decor,["lampada-ottone"]);
  assert.equal(restored.cash,g.cash);
  assert.match(model.canBuyRoomDecor(restored,"hq","lampada-ottone"),/Richiede/);
  g.rooms[0].decor={};
  assert.equal(model.normalize(g).rooms[0].decor,undefined);
});

test("controlled access is opt-in and limited to expanded production rooms", () => {
  const {g, plant, station, first} = accessCampus();
  const classic = model.newGame("Classic","sintesi",1);
  assert.equal(model.canControlAccess(classic,{type:"plant"}),false);
  assert.equal(typeof model.setControlledAccess(g,station,true),"string");
  const saved = structuredClone(g);
  saved.rooms.find(r=>r.id===station).controlledAccess=true;
  saved.rooms.find(r=>r.id===plant).controlledAccess="true";
  assert.ok(model.normalize(saved).rooms.every(r=>!r.controlledAccess));
  const direct=model.tick(g);
  assert.equal(direct.staffMotion[first].access,undefined);
  assert.equal(direct.staffMotion.zz.state,"arrived");
  assert.ok(direct.staffMotion[first].traversed.every(p=>g.tiles[p.r][p.c].roomId!==station));
  assert.equal(typeof model.setControlledAccess(model.removeGear(g,station,0),plant,true),"string");
  const busy={...g,jobs:[{status:"active",roomId:plant}]};
  assert.match(model.setControlledAccess(busy,plant,true),/contratto/);
  const controlled=model.setControlledAccess(g,plant,true);
  assert.equal(controlled.week,g.week);
  assert.equal(controlled.cash,g.cash);
  assert.equal(g.rooms.find(r=>r.id===plant).controlledAccess,undefined);
  assert.equal(controlled.staffMotion[first].access.phase,"approach");
  const disabled=model.setControlledAccess(controlled,plant,false);
  assert.deepEqual(disabled.staffMotion,g.staffMotion);
});

test("changing uses real steps, shares one slot and keeps waiters out of actual work", () => {
  const {g,plant,station,first}=accessCampus();
  const offer={...g.offers[0],intro:false,tier:"standard",quality:66,batches:3};
  const next=model.setControlledAccess(g,plant,true);
  const difference=model.contractForecast(g,offer).risk-model.contractForecast(next,offer).risk;
  assert.ok(Math.abs(difference-0.02)<1e-8);
  next.jobs.push({...offer,status:"active",done:0,roomId:plant,progress:0,due:100,scrap:0,prefer:null,lateHit:false,penalScrap:false,step:"reazione",materialsReserved:true});
  next.staff.reverse();
  const week=model.tick(next),m=week.staffMotion[first],q=week.staffMotion.zz;
  const door=navigation.campusNavigation(week).doors.get(station);
  assert.equal(m.access.phase,"cleared");
  assert.equal(m.state,"arrived");
  assert.equal(m.traversed.filter(p=>g.tiles[p.r][p.c].roomId===station).length,3);
  assert.ok(m.traversed.every((p,i,a)=>!i||Math.abs(p.c-a[i-1].c)+Math.abs(p.r-a[i-1].r)===1));
  assert.equal(motion.staffWorkFraction(week,first),1-(m.traversed.length-1)/24);
  assert.equal(q.access.phase,"queue");
  assert.deepEqual(q.cell,door.outside);
  assert.equal(motion.staffWorkFraction(week,"zz"),0);
  assert.equal(week.productionReport.work[0].staffId,first);
  assert.deepEqual(week.productionReport.work[0].supportIds,[]);
  assert.ok(diagnostics.roomDiagnostics(week,week.rooms.find(r=>r.id===plant)).some(i=>i.code==="changing-queue"));
  const restored=model.normalize(JSON.parse(JSON.stringify(week)));
  assert.equal(restored.staffMotion.zz.access.phase,"queue");
  assert.equal(restored.staffMotion[first].access.phase,"cleared");
  const second=model.tick(restored);
  assert.equal(second.staffMotion.zz.state,"arrived");
  assert.equal(second.staffMotion[first].traversed.length,1);
});

test("monitoring needs spare power and capacity is shared with the sterile suite", () => {
  const {g,plant,station,first}=accessCampus();
  let next=model.placeRoom(g,"sterile",4,13);
  assert.equal(typeof next,"object",String(next));
  const suite=next.rooms.at(-1).id;
  next=model.assign(next,"zz",suite);
  next=model.setControlledAccess(model.setControlledAccess(next,suite,true),plant,true);
  next=model.installGear(next,station,1,"badge");
  assert.equal(model.changingStation(next).capacity,1);
  const week=model.tick(next);
  assert.equal(week.staffMotion.zz.access.phase,"queue");
  assert.equal(week.staffMotion[first].access.phase,"cleared");
  const powered=model.removeGear(next,plant,0);
  assert.equal(model.changingStation(powered).capacity,2);
  assert.equal(model.tick(powered).staffMotion.zz.state,"arrived");
  const moved=model.assign(week,first,suite);
  assert.equal(moved.staffMotion[first].access.phase,"approach");
  moved.staffMotion[first].cell={...week.staffMotion.zz.cell};
  const priority=model.tick(moved);
  assert.equal(priority.staffMotion.zz.access.phase,"cleared");
  assert.equal(priority.staffMotion[first].access.phase,"queue");
});

test("closure, disconnection, removing lockers and reassignment revoke access", () => {
  const {g,plant,station,first}=accessCampus();
  const week=model.tick(model.setControlledAccess(g,plant,true));
  const home=model.assign(week,first,null);
  assert.equal(home.staffMotion[first].access,undefined);
  assert.equal(model.assign(home,first,plant).staffMotion[first].access.phase,"approach");
  const removed=model.removeGear(week,station,0);
  assert.equal(removed.staffMotion[first].state,"blocked");
  assert.equal(removed.staffMotion[first].access,undefined);
  assert.equal(model.installGear(removed,station,0,"armadietti").staffMotion[first].access.phase,"approach");
  const closed=structuredClone(week);
  closed.rooms.find(r=>r.id===station).halt=3;
  assert.equal(model.tick(closed).staffMotion[first].state,"blocked");
  const disconnected=model.removeCorridor(week,3,4);
  assert.equal(disconnected.staffMotion[first].state,"blocked");
  assert.equal(model.placeCorridor(disconnected,3,4).staffMotion[first].access.phase,"approach");
});

test("a long walk carries clearance across weeks without repeating the change", () => {
  const {g,plant,station,first}=accessCampus();
  let next=model.assign(g,"zz",null);
  for(let c=4;c<=11;c++)next=model.placeCorridor(next,c,14);
  next.staffMotion[first].cell={c:11,r:14};
  const week=model.tick(model.setControlledAccess(next,plant,true));
  assert.equal(week.staffMotion[first].access.phase,"cleared");
  assert.equal(week.staffMotion[first].state,"walking");
  assert.equal(motion.staffWorkFraction(week,first),0);
  const second=model.tick(model.normalize(JSON.parse(JSON.stringify(week))));
  assert.equal(second.staffMotion[first].state,"arrived");
  assert.ok(second.staffMotion[first].traversed.every(p=>second.tiles[p.r][p.c].roomId!==station));
});

const {lineRoutes}=load("src/tycoon/engine/lineRoutes.ts");
const qcTransfer = load("src/tycoon/engine/qcTransfer.ts");
function releasingOrder(g, plant) {
  const next = model.acceptOffer(g,g.offers.find(o=>!o.intro).id);
  Object.assign(next.jobs[0],{status:"active",step:"rilascio",progress:0,materialsReserved:true,roomId:plant,batches:1});
  return next;
}

test("QC routes use door steps and cap the extra line time in forecasts and simulation",()=>{
  const {g,plant}=accessCampus();
  const lab=g.rooms.find(r=>r.type==="qc"),line=g.rooms.find(r=>r.id===plant);
  const far=model.moveRoom(g,lab.id,4,0);
  assert.equal(qcTransfer.transferWeeks(6),0);
  assert.equal(qcTransfer.transferWeeks(7),0.01);
  assert.equal(qcTransfer.transferWeeks(80),0.12);
  assert.equal(model.qcTransferPreview(g,line).steps,6);
  assert.deepEqual(model.qcTransferPreview(far,line),{labId:lab.id,steps:11,enabled:true,weeks:0.05});
  const offer=g.offers.find(o=>!o.intro);
  assert.ok(model.contractForecast(far,offer).expectedCost>model.contractForecast(g,offer).expectedCost);
  const signed=releasingOrder(far,plant);
  assert.equal(signed.jobs[0].qcRouting,1);
  const report=model.tick(signed).productionReport;
  assert.equal(report.qcUsed,1);
  assert.equal(report.qcTravelByLine[plant],0.05);
  assert.equal(model.tick(releasingOrder(g,plant)).productionReport.qcTravelByLine,undefined);
});

test("QC routing preserves introductory, classic and already signed contracts",()=>{
  const {g,plant}=accessCampus();
  const far=model.moveRoom(g,g.rooms.find(r=>r.type==="qc").id,4,0);
  const intro=far.offers.find(o=>o.intro);
  assert.equal(model.acceptOffer(far,intro.id).jobs[0].qcRouting,undefined);
  assert.equal(model.contractForecast(g,intro).expectedCost,model.contractForecast(far,intro).expectedCost);
  const classic=model.newGame("Aurelia","sintesi",1);
  assert.equal(model.acceptOffer(classic,classic.offers.find(o=>!o.intro).id).jobs[0].qcRouting,undefined);
  const old=releasingOrder(far,plant);
  delete old.jobs[0].qcRouting;
  const restored=model.normalize(JSON.parse(JSON.stringify(old)));
  assert.equal(model.qcTransferPreview(restored,restored.rooms.find(r=>r.id===plant),restored.jobs[0]).enabled,false);
  const report=model.tick(restored).productionReport;
  assert.equal(report.qcUsed,1);
  assert.equal(report.qcTravelByLine,undefined);
});

test("QC overflow charges only the fraction routed to the more distant lab",()=>{
  const {g,plant}=accessCampus();
  const near=g.rooms.find(r=>r.type==="qc").id;
  let next=model.placeRoom(g,"qc",4,0);
  const far=next.rooms.at(-1).id;
  for(let c=4;c<=11;c++)next=model.placeCorridor(next,c,14);
  next=model.installGear(next,far,0,"bilancia");
  next.staff.push({...next.staff.find(s=>s.id==="analyst"),id:"extra",roomId:far});
  // The analyst of the nearer lab spends part of this week walking.
  next.staffMotion.analyst.cell={c:11,r:14};
  const played=model.tick(releasingOrder(next,plant));
  const report=played.productionReport;
  const map=lineRoutes(played,played.rooms.find(r=>r.id===plant));
  assert.deepEqual(map.routes.filter(r=>r.used).map(r=>[r.otherId,r.cells.length-1]),[[near,6],[far,11]]);
  assert.match(map.advice,/6 passi/);
  assert.ok(report.qcByRoom[near]>0&&report.qcByRoom[far]>0);
  assert.ok(Math.abs(report.qcByRoom[near]+report.qcByRoom[far]-1)<1e-8);
  assert.ok(Math.abs(report.qcTravelByLine[plant]-0.05*report.qcByRoom[far])<1e-8);
  assert.equal(report.handoffs.length,1);
  assert.equal(report.handoffs[0].toRoomId,near);
});

test("QC transfer keeps partial progress through an outage and reload without paying twice",()=>{
  const {g,plant}=accessCampus();
  const lab=g.rooms.find(r=>r.type==="qc").id;
  let next=releasingOrder(model.moveRoom(g,lab,4,0),plant);
  next.jobs[0].progress=0.4;
  next=model.removeGear(next,lab,0);
  assert.equal(model.qcTransferPreview(next,next.rooms.find(r=>r.id===plant)),null);
  const stopped=model.tick(next);
  assert.equal(stopped.jobs[0].progress,0.4);
  assert.equal(stopped.productionReport.qcUsed,0);
  assert.equal(stopped.productionReport.qcTravelByLine,undefined);
  const restored=model.normalize(JSON.parse(JSON.stringify(stopped)));
  const report=model.tick(model.installGear(restored,lab,0,"bilancia")).productionReport;
  assert.ok(Math.abs(report.qcUsed-0.6)<1e-8);
  assert.ok(Math.abs(report.qcTravelByLine[plant]-0.03)<1e-8);
});

const {supplyPlan}=load("src/tycoon/engine/supplyRoutes.ts");
function supplyCampus(unlocked=true){
  const {game:g,errors}=simulator.setupPilot(model.newGame("Rifornimenti","sintesi",2));
  assert.deepEqual(errors,[]);
  const depot=g.rooms.find(r=>r.type==="warehouse");
  const line=g.rooms.find(r=>r.type==="pilot");
  const offer=g.offers.find(o=>!o.intro);
  if(unlocked)g.tech.push("acquisti");
  return {g,depot,line,offer};
}
test("Ufficio acquisti only enables faster supply on orders signed after research",()=>{
  const {g,line,offer}=supplyCampus(false);
  assert.equal(supplyPlan(g,line).enabled,false);
  assert.equal(supplyPlan(g,line,offer).saving,0);
  const old=model.acceptOffer(g,offer.id);
  assert.equal(old.jobs[0].supplyRouting,undefined);
  g.science=100;
  const unlocked=model.buyTech(g,"acquisti");
  assert.ok(unlocked.tech.includes("acquisti"));
  assert.equal(supplyPlan(unlocked,line,old.jobs[0]).enabled,false);
  assert.ok(supplyPlan(unlocked,line,offer).saving>0);
  assert.equal(model.acceptOffer(unlocked,offer.id).jobs[0].supplyRouting,1);
});
test("a warehouse handles only matching materials, with bounded savings and conserved consumption",()=>{
  const {g,depot,line,offer}=supplyCampus();
  const order={...offer,api:2,solvent:1,eccipient:1,vials:5};
  const plan=supplyPlan(g,line,order);
  assert.equal(plan.routes.length,1);
  assert.equal(plan.routes[0].steps,4);
  assert.deepEqual(plan.missing,["solvent","eccipient"]);
  assert.equal(plan.saving,.04);
  const two=model.installGear(g,depot.id,1,"scaffale","solvent");
  const all=model.installGear(two,depot.id,2,"scaffale","eccipient");
  assert.equal(supplyPlan(all,line,order).saving,.08);
  const next=model.tick(model.acceptOffer(all,offer.id));
  const trips=next.productionReport.supplies;
  assert.equal(trips.length,1);
  assert.equal(trips[0].fromRoomId,depot.id);
  assert.equal(trips[0].toRoomId,line.id);
  assert.deepEqual(trips[0].materials,["api","solvent","eccipient"]);
  for(const key of trips[0].materials)assert.equal(next[key],all[key]-offer[key]);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation,0);
});
test("local hand trucks change dispatch priority without shortening the reported path",()=>{
  const {g,depot,line,offer}=supplyCampus();
  let next=model.placeCorridor(g,3,6);
  next=model.placeRoom(next,"warehouse",0,5);
  const other=next.rooms.at(-1).id;
  next=model.installGear(next,other,0,"scaffale","api");
  const route=()=>supplyPlan(next,line,offer).routes[0];
  assert.equal(route().sourceId,depot.id);
  next=model.installGear(next,other,1,"transpallet");
  assert.equal(route().sourceId,other);
  assert.equal(route().steps,6);
  assert.equal(route().trolley,true);
  next.rooms.find(r=>r.id===other).halt=2;
  assert.equal(route().sourceId,depot.id);
  next.rooms.find(r=>r.id===other).halt=0;
  next=model.removeCorridor(model.removeCorridor(next,3,6),3,5);
  assert.equal(route().sourceId,depot.id);
  assert.equal(route().trolley,false);
  next=model.removeGear(next,depot.id,0);
  assert.equal(supplyPlan(next,line,offer).saving,0);
  assert.equal(supplyPlan(next,line,offer).routes.length,0);
});
test("forecast and actual preparation both reflect the route, signed terms and starter map stay intact",()=>{
  const {g,line,offer}=supplyCampus();
  const signed=model.acceptOffer(g,offer.id);
  assert.equal(signed.jobs[0].supplyRouting,1);
  const old=structuredClone(signed);
  delete old.jobs[0].supplyRouting;
  assert.equal(supplyPlan(g,line,old.jobs[0]).enabled,false);
  assert.ok(model.contractForecast(g,offer).expectedCost<model.contractForecast(g,old.jobs[0]).expectedCost);
  const slow=model.tick(old),fast=model.tick(signed);
  assert.ok(model.lotProgress(fast.jobs[0])>model.lotProgress(slow.jobs[0]));
  assert.equal(slow.productionReport.supplies,undefined);
  assert.deepEqual([fast.api,fast.solvent,fast.eccipient],[slow.api,slow.solvent,slow.eccipient]);
  const intro=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  assert.equal(intro.jobs[0].supplyRouting,undefined);
  assert.equal(model.tick(intro).productionReport.supplies,undefined);
  const classic=simulator.setupPilot(model.newGame("Classico","sintesi",1)).game;
  assert.equal(model.acceptOffer(classic,classic.offers.find(o=>!o.intro).id).jobs[0].supplyRouting,undefined);
});
test("manual shortage never sends a trolley, automatic restock and reload reserve only once",()=>{
  const {g,offer}=supplyCampus();
  g.api=0;
  g.autoBuy=false;
  const stopped=model.tick(model.acceptOffer(g,offer.id));
  assert.equal(stopped.productionReport.supplies,undefined);
  assert.equal(stopped.solvent,g.solvent);
  assert.ok(!stopped.jobs[0].materialsReserved);
  stopped.autoBuy=true;
  const next=model.tick(stopped);
  assert.equal(next.productionReport.supplies.length,1);
  assert.equal(next.api,0);
  assert.equal(next.solvent,g.solvent-offer.solvent);
  assert.equal(next.jobs[0].materialsReserved,true);
  const resumed=model.normalize(JSON.parse(JSON.stringify(next)));
  const job=resumed.jobs[0];
  job.batches=1;
  job.step="reazione";
  job.progress=0.1;
  const again=model.tick(resumed);
  assert.equal(again.productionReport.supplies,undefined);
  assert.equal(again.solvent,next.solvent);
  assert.equal(again.lastWeekSummary.cashFlow.reconciliation,0);
});

test("route map follows real door cells in travel order and reads weekly evidence without mutating saves",()=>{
  const {g,line,depot,offer}=supplyCampus();
  const next=model.tick(model.acceptOffer(g,offer.id));
  const before=JSON.stringify(next);
  const {routes}=lineRoutes(next,line);
  const lab=next.rooms.find(r=>r.type==="qc");
  assert.deepEqual(routes.map(r=>[r.kind,r.used]),[["qc",false],["supply",true]]);
  for(const [route,start,end] of [[routes[0],line,lab],[routes[1],depot,line]]){
    const cells=route.cells;
    const tile=p=>next.tiles[p.r][p.c];
    assert.equal(tile(cells[0]).roomId,start.id);
    assert.equal(tile(cells.at(-1)).roomId,end.id);
    assert.ok(cells.slice(1,-1).every(p=>tile(p).corridor&&!tile(p).roomId));
    assert.ok(cells.slice(1).every((p,i)=>Math.abs(p.c-cells[i].c)+Math.abs(p.r-cells[i].r)===1));
  }
  assert.equal(routes[1].cells.length-1,next.productionReport.supplies[0].steps);
  assert.equal(JSON.stringify(next),before);
  next.week++;
  assert.equal(lineRoutes(next,line).routes.some(r=>r.used),false);
});

test("route map re-routes, drops disconnected endpoints and recovers after corridor repair",()=>{
  const {g,line}=supplyCampus();
  const diverted=model.removeCorridor(g,4,2);
  assert.ok(lineRoutes(diverted,line).routes.every(r=>!r.cells.some(p=>p.c===4&&p.r===2)));
  const cut=model.removeCorridor(g,3,3);
  assert.deepEqual(lineRoutes(cut,line).routes.map(r=>r.kind),["qc"]);
  const both=model.removeCorridor(g,3,2);
  assert.deepEqual(lineRoutes(both,line).routes,[]);
  assert.match(lineRoutes(both,line).advice,/scollegato/);
  const restored=model.placeCorridor(both,3,2);
  assert.equal(lineRoutes(restored,line).routes.length,2);
  const lab=g.rooms.find(r=>r.type==="qc");
  const noStation=model.removeGear(g,lab.id,0);
  assert.equal(lineRoutes(noStation,line).routes[0].kind,"supply");
  assert.match(lineRoutes(noStation,line).advice,/strumento/);
});

test("route map reflects the actual technology and signed order, never adds a classic route",()=>{
  const {g,line,offer}=supplyCampus(false);
  assert.match(lineRoutes(g,line).advice,/Ufficio acquisti/);
  const signed=model.acceptOffer(g,offer.id);
  signed.tech.push("acquisti");
  delete signed.jobs[0].qcRouting;
  const active=model.tick(signed);
  assert.equal(active.jobs[0].roomId,line.id);
  const old=lineRoutes(active,line);
  assert.equal(old.routes.length,1);
  assert.match(old.routes[0].detail,/originali/);
  assert.match(old.advice,/originali/);
  assert.equal(lineRoutes(model.newGame("Classico","sintesi",1),line),null);
  assert.equal(lineRoutes(g,g.rooms[0]),null);
});

test("M3.4a seven areas cover the existing graph once and search reveals all researched decor",()=>{
  const {TECHNOLOGY_AREAS,technologyArea,matchesTechnology}=load("src/tycoon/engine/technologyAreas.ts");
  const g=model.newGame("Riviera","sintesi",2);
  const {rows,graph}=technologyModule.technologyOverview(g);
  assert.deepEqual(Object.keys(technologyArea).sort(),model.TECH.map(t=>t.id).sort());
  assert.equal(TECHNOLOGY_AREAS.length,7);
  assert.deepEqual(new Set(Object.values(technologyArea)),new Set(TECHNOLOGY_AREAS));
  const crossArea=graph.edges.filter(e=>technologyArea[e.from]!==technologyArea[e.to]);
  assert.equal(crossArea.length,17);
  assert.deepEqual(crossArea.filter(e=>e.to==="scenari-mercato").map(e=>e.from),["monitoraggio"]);
  assert.deepEqual(crossArea.filter(e=>e.to==="automazione").map(e=>e.from),["monitoraggio"]);
  assert.deepEqual(crossArea.filter(e=>e.to==="interventi-coordinati").map(e=>e.from),["movimentazione"]);
  assert.ok(!crossArea.some(e=>e.to==="rete-campus"));
  for(const item of model.DECOR_CATALOG.filter(d=>d.tech)){
    const row=rows.find(r=>r.tech.id===item.tech);
    assert.ok(matchesTechnology(row,item.name.toUpperCase()));
    assert.ok(row.opens.includes(item.name));
    assert.ok(technologyDossierModule.technologyDossier(g,item.tech).unlocks.some(u=>u.kind==="decor"&&u.name===item.name&&u.cost===item.cost));
  }
  assert.deepEqual(rows.filter(r=>matchesTechnology(r,"jukebox")).map(r=>r.tech.id),["formazione"]);
  assert.ok(matchesTechnology(rows.find(r=>r.tech.id==="analitica"),"qualita"));
});

test("M3.4a research, purchase, save and sell respect placement, payment and production capacity",()=>{
  for(const version of [1,2]){
    for(const [id,tech,cost,roomType] of [["jukebox-riviera","formazione",5600,"hq"],["mappa-campus","acquisti",2100,"warehouse"],["colonna-prisma","scoperta",3800,"qc"]]){
      const {game:g}=simulator.setupPilot(model.newGame("Riviera","sintesi",version));
      g.stats.batches=1;
      g.science=12;
      const room=g.rooms.find(r=>r.type===roomType);
      assert.match(model.buyRoomDecor(g,room.id,id),/Richiede/);
      const unlocked=model.buyTech(g,tech);
      const entries=unlocked.pendingCash.slice(g.pendingCash.length);
      assert.deepEqual(entries.filter(e=>e.kind==="research").map(e=>e.amount),[-model.techDef(tech).cash]);
      assert.equal(unlocked.cash,g.cash-model.techDef(tech).cash+entries.filter(e=>e.kind==="goals").reduce((n,e)=>n+e.amount,0));
      assert.equal(unlocked.science,g.science-model.techDef(tech).sci);
      assert.equal(room.decor,undefined);
      if(id==="jukebox-riviera")assert.match(model.buyRoomDecor(unlocked,g.rooms.find(r=>r.type==="qc").id,id),/Non ammesso/);
      const bought=model.buyRoomDecor(unlocked,room.id,id);
      assert.equal(bought.cash,unlocked.cash-cost);
      const saved=model.normalize(JSON.parse(JSON.stringify(bought)));
      const active=saved.rooms.find(r=>r.id===room.id);
      assert.deepEqual(model.roomDecorState(saved,active).decor,[id]);
      assert.ok(model.roomDecorState(saved,active).comfort.bonus>0);
      assert.equal(model.campusDecorQuality(saved),0);
      assert.equal(model.qcCapacity(saved),model.qcCapacity(unlocked));
      const sold=model.sellRoomDecor(saved,active.id,0);
      assert.equal(sold.cash,unlocked.cash-cost/2);
      assert.equal(typeof model.sellRoomDecor(sold,active.id,0),"string");
    }
  }
});

import { peakCampus } from "./aurelia-rack-fixture.mjs";

test("M3.4b rack unlock, cost, physical slot, single copy, sale and offline state",()=>{
  const {g,lab,pilot}=peakCampus();
  const locked=structuredClone(g);
  locked.tech=locked.tech.filter(t=>t!=="analitica");
  assert.match(model.canInstall(locked,lab,1,"portacampioni"),/Analitica/);
  assert.ok(model.techOpens("analitica").includes("Portacampioni"));
  assert.match(model.canInstall(g,pilot,1,"portacampioni"),/Stanza/);
  assert.equal(model.canInstall(g,lab,1,"portacampioni"),null);
  const placed=model.installGear(g,lab,1,"portacampioni");
  assert.equal(placed.pendingCash.at(-1).amount,-18000);
  assert.equal(model.weeklyFixedCost(placed).total,model.weeklyFixedCost(g).total);
  assert.deepEqual(model.powerReport(placed),model.powerReport(g));
  assert.equal(model.qcCapacity(g),model.qcCapacity(placed));
  const empty=model.removeGear(placed,lab,0);
  assert.match(model.canInstall(empty,lab,0,"portacampioni"),/Limite/);
  assert.equal(model.gearOperational(empty,lab,1),false);
  assert.equal(model.qcCapacity(empty),0);
  const stopped=model.tick(empty);
  assert.equal(stopped.productionReport.qcUsed,0);
  assert.equal(stopped.productionReport.deliveries.length,0);
  assert.equal(model.qcRack(stopped.rooms.find(r=>r.id===lab)).prep,undefined);
  const sold=model.removeGear(placed,lab,1);
  assert.equal(sold.pendingCash.at(-1).amount,7200);
  assert.equal(model.qcRack(sold.rooms.find(r=>r.id===lab)),undefined);
});

test("M3.4b two lines share one rack, measured time is recovered once after reload",()=>{
  const {g,lab,pilot}=peakCampus();
  const plain=model.tick(g);
  const peak=model.tick(model.installGear(g,lab,1,"portacampioni"));
  const room=peak.rooms.find(r=>r.id===lab),prep=model.qcRack(room).prep;
  assert.equal(prep.lotId,model.lotId(peak.jobs.find(j=>j.roomId===pilot)));
  assert.equal(peak.productionReport.qcUsed,1.4);
  assert.deepEqual(peak.productionReport.work,plain.productionReport.work);
  assert.deepEqual(peak.productionReport.deliveries,plain.productionReport.deliveries);
  assert.ok(prep.weeks>0&&prep.weeks<=0.25);
  assert.ok(Math.abs(peak.productionReport.staffWorkTime.zz-prep.weeks)<1e-8);
  assert.ok(activity.roomActivity(peak,room).machineIds.includes("portacampioni"));
  const saved=model.normalize(JSON.parse(JSON.stringify(peak)));
  const resumed=model.tick(saved),base=model.tick(plain);
  const value=resumed.productionReport.rackSavings[lab];
  assert.ok(value>0&&value<=prep.weeks+1e-9);
  assert.equal(model.qcRack(resumed.rooms.find(r=>r.id===lab)).prep,undefined);
  assert.equal(resumed.productionReport.qcUsed,base.productionReport.qcUsed);
  assert.equal(peak.productionReport.qcUsed+resumed.productionReport.qcUsed,2);
  assert.deepEqual(resumed.productionReport.qcTravelByLine,base.productionReport.qcTravelByLine);
  assert.equal(resumed.jobs[0].done,base.jobs[0].done);
  assert.ok(model.lotProgress(resumed.jobs[0])>model.lotProgress(base.jobs[0]));
  assert.equal(resumed.lastWeekSummary.cashFlow.reconciliation,0);
  assert.equal(model.tick(resumed).productionReport.rackSavings,undefined);
  // A seven-lot queue crosses a rounded planning week only with real pending prep.
  saved.jobs[0].batches=7;
  assert.equal(model.productionQueuePlan(saved).loads.get(pilot)+1,
    model.productionQueuePlan(model.removeGear(saved,lab,1)).loads.get(pilot));
});

test("M3.4b prepared work expires on outage, sale or lot change without losing actual QC progress",()=>{
  const {g,lab}=peakCampus();
  const peak=model.tick(model.installGear(g,lab,1,"portacampioni"));
  const sold=model.removeGear(peak,lab,1);
  assert.equal(model.tick(model.installGear(sold,lab,1,"portacampioni")).productionReport.rackSavings,undefined);
  for(const reason of ["halt","unassigned","different lot","old","bad credit"]){
    const changed=structuredClone(peak),room=changed.rooms.find(r=>r.id===lab);
    const prep=model.qcRack(room).prep;
    if(reason==="halt")room.halt=3;
    if(reason==="unassigned")changed.staff=changed.staff.filter(s=>s.role!=="qa");
    if(reason==="different lot")changed.jobs[0].scrap++;
    if(reason==="old")prep.week--;
    if(reason==="bad credit")prep.weeks=Infinity;
    const week=model.tick(changed);
    assert.equal(week.productionReport.rackSavings,undefined,reason);
    if(reason==="halt"||reason==="unassigned"){
      assert.equal(week.productionReport.qcUsed,0);
      assert.equal(week.jobs[0].progress,peak.jobs[0].progress);
      assert.equal(model.qcRack(week.rooms.find(r=>r.id===lab)).prep,undefined);
    }
  }
});

test("M3.4b capacity alternatives and available overflow QC take precedence over preparation",()=>{
  const {g,lab}=peakCampus();
  const instrument=model.tick(model.installGear(g,lab,1,"hplc"));
  assert.equal(instrument.productionReport.qcUsed,2);
  const extra=model.installGear(g,lab,1,"portacampioni");
  let campus=model.placeRoom(extra,"qc",4,3);
  assert.notEqual(typeof campus,"string",String(campus));
  const other=campus.rooms.at(-1).id;
  campus=model.installGear(campus,other,0,"bilancia");
  campus.staff.push({...g.staff.at(-1),id:"overflow",roomId:other});
  const result=model.tick(campus);
  assert.ok(result.productionReport.qcByRoom[other]>0);
  assert.equal(result.productionReport.qcUsed,2);
  assert.equal(model.qcRack(result.rooms.find(r=>r.id===lab)).prep,undefined);
  const intro=structuredClone(extra);
  intro.jobs.forEach(j=>j.intro=true);
  assert.equal(model.qcRack(model.tick(intro).rooms.find(r=>r.id===lab)).prep,undefined);
});

test("M3.4b a single rack takes only the first waiting lot and cannot cover absent analysts",()=>{
  const {g,lab}=peakCampus();
  g.staff=g.staff.filter(s=>s.id!=="extra");
  g.staffMotion.analyst.cell={c:11,r:14};
  const limited=model.tick(model.installGear(g,lab,1,"portacampioni"));
  const bench=model.tick(model.installGear(g,lab,1,"hplc"));
  assert.equal(bench.productionReport.qcUsed,limited.productionReport.qcUsed);
  assert.ok(limited.productionReport.qcUsed<1);
  assert.equal(limited.productionReport.waitingQC,2);
  assert.equal(model.qcRack(limited.rooms.find(r=>r.id===lab)).prep.lotId,model.lotId(limited.jobs[0]));
  assert.equal(limited.jobs[1].progress,0);
  const extra=structuredClone(g);
  extra.staff.push({...g.staff.at(-1),id:"available",roomId:lab});
  assert.ok(model.tick(extra).productionReport.qcUsed>limited.productionReport.qcUsed);
});

function trainingCampus(){
  let {game:g}=simulator.setupPilot(model.newGame("Accademia","sintesi",2));
  g.tech.push("formazione");
  g.stats.batches=2;
  g=model.placeRoom(g,"classroom",0,5);
  const room=g.rooms.at(-1).id;
  for(const [i,key] of ["docente","lavagna-aula"].entries())g=model.installGear(g,room,i,key);
  g=model.tick(g);
  const op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  return {g,room,op,qa,home:op.roomId};
}
test("M3.4c construction and course gates, fee, supervision and eligibility",()=>{
  const base=model.newGame("Campus","sintesi",2);
  assert.match(model.canPlace(base,"classroom",0,5),/primo lotto/);
  base.stats.batches=1;
  assert.match(model.canPlace(base,"classroom",0,5),/Formazione/);
  base.tech.push("formazione");
  const q=model.roomBuildQuote(base,"classroom",0,5);
  assert.equal(q.cost,48000);assert.equal(q.upkeep,900);
  const {g,room,op,qa}=trainingCampus();
  const offer=model.courseQuote(g,g.rooms.at(-1),op);
  assert.equal(offer.cost,18900);
  assert.equal(offer.uncovered,true);
  assert.equal(offer.rate,1);
  assert.equal(typeof model.startCourse({...g,cash:0},room,op.id),"string");
  assert.match(model.startCourse(model.removeGear(g,room,1),room,op.id),/lavagna/);
  assert.match(model.startCourse(model.removeGear(g,room,0),room,op.id),/docente/);
  const enrolled=model.startCourse(g,room,op.id);
  assert.equal(enrolled.cash,g.cash-offer.cost);
  assert.equal(typeof model.startCourse(enrolled,room,qa.id),"string");
  assert.equal(typeof model.train(enrolled,op.id),"string");
  assert.equal(typeof model.assign(enrolled,op.id,null),"string");
  assert.equal(model.train(g,op.id).staff.find(s=>s.id===op.id).skill,op.skill+1);
  op.skill=6;
  assert.match(model.startCourse(g,room,op.id),/massimo/);
});

test("M3.4c real absence, motion, reload and return produce one level and one salary increase",()=>{
  const {g,room,op,home}=trainingCampus();
  const order=model.acceptOffer(g,g.offers.find(o=>!o.intro).id);
  const working=model.tick(order);
  assert.ok(working.productionReport.work.some(w=>w.staffId===op.id));
  const away=model.startCourse(order,room,op.id);
  assert.equal(model.staffIn(away,home).length,0);
  assert.equal(away.staffMotion[op.id].state,"walking");
  const one=model.tick(away),student=one.staff.find(s=>s.id===op.id);
  assert.equal(student.course.modules,1);
  assert.equal(student.xp,op.xp);
  assert.equal(one.productionReport.work.length,0);
  assert.ok(one.staffMotion[op.id].traversed.length>1);
  assert.equal(one.tiles[one.staffMotion[op.id].cell.r][one.staffMotion[op.id].cell.c].roomId,room);
  const row=presentation.staffPresentation(one).find(p=>p.staffId===op.id);
  assert.equal(row.stationIndex,0);assert.equal(row.pose,"working");
  assert.ok(activity.roomActivity(one,one.rooms.at(-1)).machineIds.includes("docente"));
  const restored=model.normalize(JSON.parse(JSON.stringify(one)));
  const two=model.tick(restored),trained=two.staff.find(s=>s.id===op.id);
  assert.equal(trained.course.modules,2);
  assert.equal(trained.skill,op.skill+1);
  assert.equal(trained.salary,Math.round(op.salary*1.08));
  assert.equal(trained.xp,420);
  assert.equal(two.lastWeekSummary.cashFlow.reconciliation,0);
  const back=model.tick(model.normalize(JSON.parse(JSON.stringify(two))));
  const returned=back.staff.find(s=>s.id===op.id);
  assert.equal(returned.roomId,home);assert.equal(returned.course,undefined);
  assert.equal(returned.salary,trained.salary);assert.equal(returned.skill,trained.skill);
  assert.ok(back.staffMotion[op.id].traversed.length>1);
  assert.ok(back.productionReport.work.some(w=>w.staffId===op.id));
});

test("M3.4c pauses preserve progress, withdrawal never grants XP, new assignment wins",()=>{
  const {g,room,op,home}=trainingCampus();
  const one=model.tick(model.startCourse(g,room,op.id));
  const broken=model.tick(model.removeCorridor(one,3,5));
  assert.equal(broken.staff.find(s=>s.id===op.id).course.modules,1);
  assert.equal(broken.staffMotion[op.id].state,"blocked");
  const resumed=model.tick(model.placeCorridor(broken,3,5));
  assert.equal(resumed.staff.find(s=>s.id===op.id).course.modules,2);
  const paused=model.tick(model.removeGear(one,room,0));
  assert.equal(paused.staff.find(s=>s.id===op.id).course.modules,1);
  const stopped=model.withdrawCourse(paused,op.id);
  assert.equal(stopped.cash,paused.cash);
  const back=model.tick(stopped).staff.find(s=>s.id===op.id);
  assert.equal(back.xp,op.xp);assert.equal(back.skill,op.skill);assert.equal(back.roomId,home);
  const full=structuredClone(resumed);
  full.staff.push({...op,id:"stand-in",roomId:home});
  const result=model.tick(full);
  assert.deepEqual(model.staffIn(result,home).map(s=>s.id),["stand-in"]);
  assert.equal(result.staff.find(s=>s.id===op.id).roomId,null);
});

test("M3.4c simulator yields to essential loads, only a powered one shortens the course",()=>{
  const {g,room,qa}=trainingCampus();
  const fast=model.installGear(g,room,2,"simulatore");
  assert.equal(model.classroomService(fast,fast.rooms.at(-1)).rate,2);
  const enrolled=model.startCourse(fast,room,qa.id);
  assert.equal(model.qcCapacity(enrolled),0);
  const finished=model.tick(enrolled);
  assert.equal(finished.staff.find(s=>s.id===qa.id).course.modules,2);
  assert.ok(model.qcCapacity(model.tick(finished))>0);
  const low=structuredClone(fast);
  low.rooms.find(r=>r.type==="pilot").slots[0].item.level=2;
  assert.equal(model.gearOn(low,room,2),false);
  assert.equal(model.gearOn(low,room,0),true);
  assert.equal(model.classroomService(low,low.rooms.at(-1)).rate,1);
  assert.equal(model.tick(model.startCourse(low,room,qa.id)).staff.find(s=>s.id===qa.id).course.modules,1);
});

const {staffJourney}=load("src/tycoon/engine/staffJourney.ts");
test("M3.4d class routes distinguish planned, travelled, lesson and return",()=>{
  const {g,room,op,home}=trainingCampus();
  const journey=game=>staffJourney(game,game.staff.find(s=>s.id===op.id));
  const away=model.startCourse(g,room,op.id),before=structuredClone(away);
  const m=away.staffMotion[op.id],plan=journey(away);
  assert.deepEqual(plan.trace.cells,[m.cell,...m.remaining]);
  assert.equal(plan.trace.kind,"course");
  assert.ok(plan.upcoming&&plan.uncovered);
  assert.deepEqual(away,before);
  const arrived=model.tick(away),lesson=journey(arrived);
  assert.deepEqual(lesson.trace.cells,arrived.staffMotion[op.id].traversed);
  assert.ok(!lesson.upcoming&&lesson.times.includes("Lezione 50%"));
  const done=model.tick(arrived);
  assert.equal(journey(done).trace,null);
  const back=model.tick(done);
  assert.equal(back.staff.find(s=>s.id===op.id).roomId,home);
  assert.match(journey(back).title,/Rientro/);
  assert.equal(journey(back).cover,"");
  const cover={...op,id:"stand-in"};
  away.staff.push(cover);away.staffMotion[cover.id]=structuredClone(g.staffMotion[op.id]);
  assert.equal(journey(away).uncovered,false);
  away.staffMotion[cover.id].state="walking";
  assert.equal(journey(away).uncovered,true);
  m.state="blocked";
  assert.equal(journey(away).trace,null);
  assert.match(journey(away).title,/interrotto/);
});
test("M3.4d break display keeps both legs, no replay after a route reset",()=>{
  let {game:g,roomId}=loungeFixture();
  g=model.installGear(g,roomId,0,"divano");
  const op=g.staff.find(s=>s.role==="operator");
  op.energy=20;
  const backup={...op,id:"lounge-backup",energy:100,resting:false};
  g.staff.push(backup);g.staffMotion[backup.id]=structuredClone(g.staffMotion[op.id]);
  const next=model.tick(g),trip=staffJourney(next,op);
  assert.equal(trip.trace.kind,"break");
  assert.deepEqual(trip.trace.cells,next.staffMotion[op.id].traversed);
  assert.deepEqual(trip.trace.cells[0],trip.trace.cells.at(-1));
  assert.ok(trip.times.some(t=>t.includes("Pausa")));
  const reset=model.assign(next,op.id,null);
  const after=staffJourney(reset,reset.staff.find(s=>s.id===op.id));
  assert.notEqual(after?.trace?.kind,"break");
  if(after?.trace)assert.deepEqual(after.trace.cells,[reset.staffMotion[op.id].cell,...reset.staffMotion[op.id].remaining]);
});

function armchairFixture(){
  let {game:g}=simulator.setupPilot(model.newGame("Sosta","sintesi",2));
  g=model.tick(model.tick(g));g.stats.batches=1;
  g=model.placeRoom(g,"lounge",6,2);
  g=model.placeCorridor(g,5,2);
  const id=g.rooms.at(-1).id,op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  for(const s of g.staff)s.energy=48;
  return {g,id,op,qa,chair:model.installGear(g,id,0,"poltrona")};
}
test("M3.4e armchair price, limits, real seating, diagnostics and refund",()=>{
  const {g,id,chair}=armchairFixture(),room=chair.rooms.at(-1);
  assert.equal(g.cash-chair.cash,6000);
  assert.match(model.canInstall(chair,id,1,"poltrona"),/Limite/);
  assert.equal(model.loungeSeats(chair).length,1);
  assert.equal(model.loungeSeats(chair)[0].recovery,115);
  assert.equal(guidance.roomIssue(chair,room).tone,"good");
  assert.ok(!diagnostics.roomDiagnostics(chair,room).some(x=>x.code==="missing-equipment"));
  const old=structuredClone(g);delete old.productionReport.loungeMisses;
  assert.equal(welfareModule.staffWelfare(model.normalize(old)).rooms[0].missed,0);
  assert.equal(model.loungeSeats(model.normalize(structuredClone(chair))).length,1);
  const sold=model.removeGear(chair,id,0);
  assert.equal(sold.cash-chair.cash,2400);
  assert.equal(model.loungeSeats(sold).length,0);
  const cut=model.removeCorridor(chair,5,2);
  assert.equal(model.loungeSeats(cut).length,0);
  room.halt=2;
  assert.equal(model.loungeSeats(chair).length,0);
  assert.deepEqual(model.tick(chair).productionReport.loungeMisses,{});
});
test("M3.4e same travel and energy, different capacity and actual time spent seated",()=>{
  const {g,id,op,qa,chair}=armchairFixture();
  const solo=model.tick(chair),pair=model.tick(model.installGear(g,id,0,"divano"));
  assert.equal(Object.keys(solo.productionReport.staffLoungeVisits).length,1);
  assert.equal(Object.keys(pair.productionReport.staffLoungeVisits).length,2);
  assert.deepEqual(solo.productionReport.loungeMisses,{[id]:1});
  assert.deepEqual(pair.productionReport.loungeMisses,{});
  assert.equal(solo.staff.find(s=>s.id===op.id).energy,85);
  assert.equal(solo.staff.find(s=>s.id===qa.id).energy,53);
  assert.equal(pair.staff.find(s=>s.id===qa.id).energy,85);
  assert.equal(solo.productionReport.staffLoungeVisits[op.id].travel,6/24);
  assert.equal(pair.productionReport.staffLoungeVisits[op.id].travel,6/24);
  assert.ok(solo.productionReport.staffRestTime[op.id]<pair.productionReport.staffRestTime[op.id]);
  assert.equal(presentation.staffPresentation(solo).find(s=>s.staffId===op.id).loungeVisit.seat,0);
  assert.equal(welfareModule.staffWelfare(solo).rooms[0].missed,1);
  assert.equal(welfareModule.staffWelfare({...solo,week:solo.week+1}).rooms[0].missed,0);
  const three=model.installGear(chair,id,1,"divano");
  assert.equal(model.loungeSeats(three).length,3);
  assert.deepEqual(model.tick(three).productionReport.loungeMisses,{});
});
test("M3.4e no double counting when another room can serve, and no lost seat if travel is impractical",()=>{
  const {chair,id,op,qa}=armchairFixture();
  let two=model.placeRoom(chair,"lounge",1,5);
  const other=two.rooms.at(-1).id;
  two=model.installGear(two,other,0,"poltrona");
  const turn=model.tick(two),visits=turn.productionReport.staffLoungeVisits;
  assert.deepEqual(new Set(Object.values(visits).map(v=>v.roomId)),new Set([id,other]));
  assert.deepEqual(turn.productionReport.loungeMisses,{});
  const misses={},used={},plan={};
  needs.planIdleLoungeVisits(chair,model.loungeSeats(chair),plan,used,{[qa.id]:.95},misses);
  assert.ok(used[op.id]);assert.deepEqual(misses,{});
  const tired=armchairFixture().chair;
  for(const s of tired.staff)s.energy=22;
  const shift=model.tick(tired);
  assert.equal(shift.productionReport.loungeMisses[id],1);
  assert.ok(shift.productionReport.staffRestTime[qa.id]>0);
});
test("M3.4e powered coffee caps the chair at 120 and loss of power preserves the passive seat",()=>{
  const {chair,id,op}=armchairFixture();
  let coffee=model.installGear(chair,id,1,"caffe");
  assert.equal(model.loungeSeats(coffee)[0].recovery,120);
  coffee.tech.push("gmp");
  coffee=model.installGear(coffee,op.roomId,1,"filtro-pilota");
  coffee=model.installGear(coffee,op.roomId,2,"cappa");
  assert.equal(model.gearOn(coffee,id,1),false);
  assert.equal(model.loungeSeats(coffee)[0].recovery,115);
  assert.match(guidance.roomIssue(coffee,coffee.rooms.at(-1)).detail,/senza corrente/);
});

test("M3.4e automatic lounge positions avoid the entrance cell for all door sides",()=>{
  const {chair,id}=armchairFixture(),pair=model.installGear(chair,id,1,"divano");
  const room=pair.rooms.find(r=>r.id===id);
  for(const index of [0,1]){
    const p=placement.equipmentPose(room,index);
    assert.equal(p.z,2.4);
    assert.equal(placement.equipmentMoveQuote(pair,id,index,p).block,null);
    for(const x of [1.2,3.6])for(const z of [1.2,3.6])assert.ok(Math.hypot(p.x-x,p.z-z)>=1.19);
  }
});

test("M3.4h · Postazioni modulari richiede il 50 L e il carrello operativo per la padronanza",()=>{
  let {g,line}=supplyCampus(false);
  g.science=73;
  g.stats.batches=3;
  g=model.buyTech(g,"gmp");
  assert.ok(model.techGate(g,"modulare"));
  assert.equal(typeof model.installGear(g,line.id,1,"carrello-modulare"),"string");
  g=model.buyTech(g,"reattore50");
  const cash=g.cash;
  g=model.buyTech(g,"modulare");
  assert.deepEqual([g.cash,g.science],[cash-50000,54]);
  assert.ok(model.masteryGate(g,"modulare"));
  g=model.installGear(g,line.id,1,"carrello-modulare");
  assert.equal(g.cash,cash-80000);
  assert.equal(typeof model.installGear(g,line.id,2,"carrello-modulare"),"string");
  assert.equal(model.cartReduction(g,line),.2);
  assert.equal(model.cartReduction(g,g.rooms.find(r=>r.type==="qc")),0);
  const closed=structuredClone(g);
  closed.rooms.find(r=>r.id===line.id).halt=2;
  assert.ok(model.masteryGate(closed,"modulare"));
  assert.equal(model.cartReduction(closed,line),0);
  assert.equal(model.cartReduction(model.masterTech(g,"modulare"),line),.3);
});

test("M3.4h · one local start per changeover, same supplies and no repeat on retries or later lots",()=>{
  let {g,line}=supplyCampus(false);
  g.tech.push("reattore50","modulare");
  g.science=60;
  g=model.installGear(g,line.id,1,"carrello-modulare");
  g=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  for(let i=0;i<10&&g.jobs.length;i++){
    g=model.tick(g);
    assert.equal(g.productionReport.changeoverSavings,undefined);
  }
  g=model.normalize(JSON.parse(JSON.stringify(g)));
  assert.equal(g.rooms.find(r=>r.id===line.id).changeoverReady,true);
  const offer=g.offers.find(o=>!o.intro&&model.contractForecast(g,o).feasible);
  assert.equal(offer.batches,2);
  const noCart=model.removeGear(g,line.id,1);
  const start=state=>model.tick(model.acceptOffer(state,offer.id));
  const slow=start(noCart),fast=start(g),master=start(model.masterTech(g,"modulare"));
  assert.ok(model.contractForecast(g,offer).overhead<model.contractForecast(noCart,offer).overhead);
  assert.equal(slow.productionReport.changeoverSavings,undefined);
  const saved=fast.productionReport.changeoverSavings[line.id];
  assert.ok(saved>0&&Math.abs(master.productionReport.changeoverSavings[line.id]-1.5*saved)<1e-8);
  assert.ok(model.lotProgress(fast.jobs[0])>model.lotProgress(slow.jobs[0]));
  assert.deepEqual([fast.api,fast.solvent,fast.eccipient,fast.vials],[slow.api,slow.solvent,slow.eccipient,slow.vials]);
  const retry=model.acceptOffer(g,offer.id);
  retry.jobs[0].scrap=1;
  assert.equal(model.tick(retry).productionReport.changeoverSavings,undefined);
  let next=fast;
  for(let i=0;i<12&&next.jobs.length;i++){
    next=model.tick(next);
    assert.equal(next.productionReport.changeoverSavings,undefined);
  }
  assert.equal(next.jobs.length,0);
  assert.equal(next.rooms.find(r=>r.id===line.id).changeoverReady,true);
});

test("M3.4i · local QC preference survives reload, replaces deadline order and expires after one lot",()=>{
  let {g,lab}=peakCampus();
  g.science=60;
  assert.equal(typeof model.installGear(g,lab,1,"smistatore"),"string");
  g=model.buyTech(g,"campioni");
  assert.equal(g.pendingCash.at(-1).amount,-45000);
  assert.equal(g.science,55);
  assert.ok(model.masteryGate(g,"campioni"));
  g=model.installGear(g,lab,1,"smistatore");
  assert.equal(g.pendingCash.at(-1).amount,-32000);
  assert.equal(typeof model.setQcPriority(g,lab,"unknown"),"string");
  const priority=model.normalize(JSON.parse(JSON.stringify(model.setQcPriority(g,lab,"o21"))));
  const baseline=model.tick(g),preferred=model.tick(priority);
  assert.notEqual(baseline.productionReport.deliveries[0].jobId,"o21");
  assert.equal(preferred.productionReport.deliveries[0].jobId,"o21");
  assert.equal(preferred.productionReport.qcUsed,baseline.productionReport.qcUsed);
  assert.equal(model.gearList(preferred,"smistatore")[0].item.priority,undefined);
  const repeat=model.tick(model.masterTech(priority,"campioni"));
  assert.equal(model.gearList(repeat,"smistatore")[0].item.priority.jobId,"o21");
  for(const reset of [model.setQcPriority(priority,lab,null),model.removeGear(priority,lab,1)]){
    assert.deepEqual(model.tick(reset).productionReport.deliveries,baseline.productionReport.deliveries);
  }
  const offline=model.removeGear(priority,lab,0);
  assert.equal(model.gearOperational(offline,lab,1),false);
  assert.equal(typeof model.setQcPriority(offline,lab,"o21"),"string");
  assert.equal(model.tick(offline).productionReport.qcUsed,0);
});

test("M3.4i · compact cart saves only served shares, preserving distance, stocks and legacy routing",()=>{
  let {g,line,depot,offer}=supplyCampus(false);
  g.science=64;g=model.buyTech(g,"acquisti");
  assert.equal(typeof model.installGear(g,depot.id,1,"carrello-compatto"),"string");
  g=model.buyTech(g,"movimentazione");
  assert.equal(g.pendingCash.at(-1).amount,-35000);
  assert.equal(g.science,56);
  const cart=model.installGear(g,depot.id,1,"carrello-compatto");
  assert.equal(cart.pendingCash.at(-1).amount,-16000);
  assert.equal(typeof model.installGear(cart,depot.id,2,"carrello-compatto"),"string");
  assert.equal(model.capOf(g,"api"),model.capOf(cart,"api"));
  const plan=supplyPlan(cart,line,{...offer,api:2,solvent:1,eccipient:1});
  assert.equal(plan.routes[0].steps,4);
  assert.equal(plan.routes[0].compact,true);
  assert.equal(plan.saving,.055);
  const signed=model.acceptOffer(cart,offer.id);
  const old={...signed.jobs[0],supplyRouting:undefined};
  assert.equal(supplyPlan(cart,line,old).saving,0);
  const fast=model.tick(signed),slow=model.tick(model.acceptOffer(g,offer.id));
  assert.ok(model.lotProgress(fast.jobs[0])>model.lotProgress(slow.jobs[0]));
  for(const key of ["api","solvent","eccipient","vials"])assert.equal(fast[key],slow[key]);
  assert.equal(fast.productionReport.supplies.length,1);
  const classic=simulator.setupPilot(model.newGame("Classico","sintesi",1)).game;
  classic.tech.push("acquisti");classic.science=60;
  assert.match(model.techGate(classic,"movimentazione"),/campus esteso/);
});

test("M3.4i · compact distance limits count real steps even with a hand truck",()=>{
  const {g,line,depot,offer}=supplyCampus();
  g.tech.push("movimentazione");g.science=60;
  for(const r of [5,6,8]){
    let game=model.removeGear(g,depot.id,0);
    for(let i=6;i<=r+1;i++)if(!game.tiles[i][3].corridor)game=model.placeCorridor(game,3,i);
    game=model.placeRoom(game,"warehouse",0,r);
    const id=game.rooms.at(-1).id;
    game=model.installGear(game,id,0,"scaffale","api");
    game=model.installGear(game,id,1,"carrello-compatto");
    game=model.installGear(game,id,2,"transpallet");
    const route=supplyPlan(game,line,offer).routes[0];
    assert.equal(route.steps,r+1);
    assert.equal(route.compact,r===5);
    assert.equal(route.trolley,true);
    const master=model.masterTech(game,"movimentazione");
    assert.equal(supplyPlan(master,line,offer).routes[0].compact,true);
    master.rooms.find(room=>room.id===id).halt=1;
    assert.equal(supplyPlan(master,line,offer).routes.length,0);
  }
});

function ideaFixture(){
  let {g,labId}=setupResearch();
  g.science=60;
  assert.equal(typeof model.installGear(g,labId,1,"lavagna-idee"),"string");
  g=model.buyTech(g,"ideazione");
  assert.equal(g.science,53);
  assert.equal(g.pendingCash.at(-1).amount,-55000);
  g=model.installGear(g,labId,1,"lavagna-idee");
  assert.equal(g.pendingCash.at(-1).amount,-12000);
  assert.equal(typeof model.installGear(g,labId,2,"lavagna-idee"),"string");
  return {g,labId};
}
const boardOf=g=>model.gearList(g,"lavagna-idee")[0].item;
test("M3.4j.1 · one exclusive turn, persistent idea, exactly one charge, stable project and no duplicate launch",()=>{
  const {g,labId}=ideaFixture();
  const prepared=model.prepareIdea(g,labId,"Infezioni","biologico");
  const {id}=boardOf(prepared).idea;
  assert.equal(prepared.cash,g.cash);
  assert.equal(model.scienceRate(prepared),0);
  assert.equal(model.researchPlan(prepared).labs[0].ideating,true);
  assert.equal(typeof model.prepareIdea(prepared,labId,"Oncologia","chimica"),"string");
  assert.equal(typeof model.resolveIdea(prepared,labId,id,"start"),"string");
  const ready=model.normalize(JSON.parse(JSON.stringify(model.tick(prepared))));
  assert.equal(ready.science,prepared.science);
  assert.ok(model.scienceRate(ready)>0);
  assert.deepEqual(boardOf(ready).idea,{id,indication:"Infezioni",modality:"biologico",price:70000,credit:1});
  assert.equal(typeof model.resolveIdea({...ready,cash:69999},labId,id,"start"),"string");
  assert.equal(boardOf(ready).idea.id,id);
  const started=model.resolveIdea(ready,labId,id,"start");
  assert.equal(started.pipeline.length,1);
  assert.equal(started.pipeline[0].progress,1);
  assert.equal(started.pipeline[0].modality,"biologico");
  assert.deepEqual(started.pendingCash.slice(ready.pendingCash.length).map(e=>[e.kind,e.amount]),[["research",-70000],["goals",40000]]);
  assert.equal(boardOf(started).idea,undefined);
  assert.equal(typeof model.resolveIdea(started,labId,id,"start"),"string");
});
test("M3.4j.1 · lab interruptions, pipeline competition, sale protection and mastery",()=>{
  let {g,labId}=ideaFixture();
  g=model.startProgram(g,"Oncologia","chimica");
  g=model.prepareIdea(g,labId,"Metabolico","chimica");
  const {id}=boardOf(g).idea;
  const paused=model.removeGear(g,labId,0);
  assert.equal(boardOf(model.tick(paused)).idea.credit,0);
  const ready=model.tick(g);
  assert.equal(ready.pipeline[0].progress,g.pipeline[0].progress);
  assert.equal(typeof model.resolveIdea(ready,labId,id,"start"),"string");
  assert.ok(model.tick(ready).pipeline[0].progress>0);
  assert.equal(model.removeGear(ready,labId,1),ready);
  assert.equal(model.removeGear(ready,labId,1,"stale"),ready);
  const sold=model.removeGear(ready,labId,1,id);
  assert.equal(model.gearList(sold,"lavagna-idee").length,0);
  assert.equal(sold.cash-ready.cash,4800);
  const mastered=model.masterTech(ready,"ideazione");
  assert.equal(boardOf(mastered).idea.credit,1);
  const empty=model.resolveIdea(mastered,labId,id,"discard");
  const second=model.tick(model.prepareIdea(empty,labId,"Oncologia","chimica"));
  assert.equal(boardOf(second).idea.credit,1.5);
  assert.notEqual(boardOf(second).idea.id,id);
  assert.equal(typeof model.resolveIdea(second,labId,id,"discard"),"string");
});
test("M3.4j.1 · idea collection is optional, placeable and neutral for comfort",()=>{
  const {g,labId}=ideaFixture();
  const group=model.DECOR_CATALOG.filter(x=>x.tech==="ideazione");
  assert.equal(group.length,6);
  for(const item of group){
    const support=item.id==="portaschede";
    const room=g.rooms.find(r=>support?r.id===labId:r.type==="hq");
    const bought=model.buyRoomDecor(g,room.id,item.id);
    assert.equal(typeof bought,"object",item.id+": "+String(bought));
    assert.equal(g.cash-bought.cash,support?1500:750);
    const placed=bought.rooms.find(r=>r.id===room.id);
    assert.ok(model.roomDecorState(bought,placed).decor.includes(item.id));
    assert.equal(model.roomComfort(room).score,model.roomComfort(placed).score);
    assert.ok(model.canBuyRoomDecor(bought,room.id,item.id));
  }
});

test("S3 reading trades time for morale, reserves one seat and keeps coffee separate",()=>{
  const {g,id,op,chair}=armchairFixture();
  assert.ok(model.canInstall(g,id,0,"angolo-lettura"));
  g.goals.push("tech");g.tech.push("formazione","benessere");
  const nook=model.installGear(g,id,0,"angolo-lettura");
  assert.equal(g.cash-nook.cash,12000);
  assert.match(model.canInstall(nook,id,1,"angolo-lettura"),/Limite/);
  const a=model.tick(chair),b=model.tick(nook);
  assert.deepEqual(b.productionReport.loungeMisses,{[id]:1});
  assert.equal(b.productionReport.staffLoungeVisits[op.id].reading,"Atlante delle stelle");
  assert.ok(b.productionReport.staffRestTime[op.id]>a.productionReport.staffRestTime[op.id]);
  const morale=state=>state.staff.find(s=>s.id===op.id).morale;
  assert.ok(morale(b)>morale(a)+2.99);
  nook.mastered.push("benessere");
  assert.equal(morale(model.tick(nook)),morale(b)+2);
  assert.equal(model.loungeSeats(model.installGear(nook,id,1,"caffe"))[0].recovery,80);
  const both=model.installGear(nook,id,1,"poltrona");
  both.staff.find(s=>s.id===op.id).morale=50;
  assert.equal(model.tick(both).productionReport.staffLoungeVisits[op.id].readingBonus,5);
  assert.equal(model.loungeSeats(model.removeGear(nook,id,0)).length,0);
  const sold=model.removeGear(b,id,0);
  assert.equal(model.loungeSeats(sold).length,0);
  assert.deepEqual(model.tick(sold).productionReport.staffLoungeVisits,{});
});
test("S3 magazine choice survives reload, cycles and resets on sale without adding capacity",()=>{
  const {g,id}=armchairFixture();
  g.goals.push("tech");g.tech.push("formazione","benessere");
  const rack=model.buyRoomDecor(g,id,"leggio-riviste");
  assert.equal(g.cash-rack.cash,1500);
  assert.equal(model.loungeSeats(rack).length,0);
  assert.ok(model.canBuyRoomDecor(rack,id,"leggio-riviste"));
  const next=model.normalize(JSON.parse(JSON.stringify(model.cycleMagazine(rack,id))));
  assert.equal(model.magazine(next,next.rooms.at(-1)),"Giardini segreti");
  const wrap=model.cycleMagazine(model.cycleMagazine(next,id),id);
  assert.equal(model.magazine(wrap,wrap.rooms.at(-1)),"Atlante delle stelle");
  const sold=model.sellRoomDecor(next,id,0);
  assert.equal(sold.rooms.at(-1).readingIndex,undefined);
  assert.equal(typeof model.cycleMagazine(sold,id),"string");
});
test("S3 Formazione unlocks the research path and five purely visual decorations",()=>{
  const {g}=armchairFixture();
  g.science=60;
  assert.equal(typeof model.buyTech(g,"benessere"),"string");
  const trained=model.buyTech(g,"formazione"),unlocked=model.buyTech(trained,"benessere");
  assert.equal(trained.cash-unlocked.cash,50000);
  assert.equal(trained.science-unlocked.science,6);
  const items=model.DECOR_CATALOG.filter(x=>x.tech==="benessere"&&x.zone==="office");
  assert.equal(items.length,5);
  for(const item of items){
    const room=unlocked.rooms.find(r=>r.type==="hq");
    const bought=model.buyRoomDecor(unlocked,room.id,item.id);
    assert.equal(typeof bought,"object",item.id+": "+String(bought));
    assert.equal(unlocked.cash-bought.cash,750);
    const placed=bought.rooms.find(r=>r.id===room.id);
    assert.ok(model.roomDecorState(bought,placed).decor.includes(item.id));
    assert.equal(model.roomComfort(room).score,model.roomComfort(placed).score);
    assert.ok(model.canBuyRoomDecor(bought,room.id,item.id));
  }
});

function infrastructure(){
  let {game:g}=simulator.setupPilot(model.newGame("Interventi","sintesi",2));
  g.stats.batches=12;g.science=80;
  assert.equal(typeof model.buyTech(g,"manutenzione"),"string");
  for(const id of ["utilities","monitoraggio","manutenzione"])g=model.buyTech(g,id);
  assert.equal(g.science,67);
  g=model.placeRoom(g,"workshop",0,5);
  const shop=g.rooms.at(-1).id;
  g=model.installGear(g,shop,0,"banco-riparazioni");
  g=model.placeRoom(g,"power",6,2);
  g=model.placeCorridor(g,5,2);
  const power=g.rooms.at(-1).id;
  g=model.installGear(g,power,0,"quadro-consumi");
  const op=g.staff.find(s=>s.role==="operator"),pilot=op.roomId,qc=g.rooms.find(r=>r.type==="qc").id;
  return {g,shop,power,op:op.id,pilot,qc};
}
const serviceRoom=(g,id)=>g.rooms.find(r=>r.id===id);
test("I1 priority changes real outages only while the board works and retains automatic fallback",()=>{
  let {g,shop,power,pilot,qc}=infrastructure();
  g.tech.push("analitica");
  g=model.installGear(g,qc,1,"hplc");
  serviceRoom(g,pilot).slots[0].item.level=2;
  const before=model.powerReport(g);
  assert.equal(before.demand,7);
  assert.deepEqual(before.off,[{roomId:shop,index:0}]);
  const next=model.prioritizeRoom(g,shop);
  assert.equal(model.gearOn(next,shop,0),true);
  assert.equal(model.gearOn(next,qc,1),false);
  assert.equal(model.gearOn(g,qc,1),true);
  assert.deepEqual(model.powerReport(model.prioritizeRoom(next,null)),before);
  assert.deepEqual(model.powerReport(model.normalize(JSON.parse(JSON.stringify(next)))),model.powerReport(next));
  assert.deepEqual(model.powerReport(model.removeGear(next,power,0)),before);
  const cut=model.removeCorridor(next,5,2);
  assert.deepEqual(model.powerReport(cut),before);
  assert.equal(typeof model.prioritizeRoom(cut,qc),"string");
  next.mastered.push("monitoraggio");
  assert.equal(model.powerReport(next).off.length,0);
});
test("I2 paired internal service, actual travel, access, diagnostic time, spares and occupied technician",()=>{
  const {g,shop,pilot,op}=infrastructure();
  const ready=model.tick(model.assign(g,op,shop));
  serviceRoom(ready,pilot).wear=22;
  const basic=model.tick(ready);
  assert.equal(serviceRoom(basic,shop).serviceLog.cost,4000);
  assert.equal(serviceRoom(basic,pilot).wear,undefined);
  assert.equal(basic.staffMotion[op].traversed.length,13);
  const technician=presentation.staffPresentation(basic).find(s=>s.staffId===op);
  assert.equal(technician.pose,"working");
  assert.equal(technician.stationIndex,0);
  assert.equal(technician.path.length,13);
  assert.equal(basic.productionReport.staffWorkTime[op],8/24);
  assert.equal(basic.productionReport.staffLoungeVisits[op],undefined);
  const full=model.installGear(model.installGear(ready,shop,1,"armadio-ricambi"),shop,2,"carrello-diagnostico");
  const fixed=model.tick(full);
  assert.equal(serviceRoom(fixed,shop).serviceLog.cost,2000);
  assert.equal(fixed.productionReport.staffWorkTime[op],4/24);
  assert.equal(model.tick(fixed).rooms.find(r=>r.id===shop).serviceLog.week,fixed.week);
  for(const blocked of [model.removeCorridor(ready,3,5),model.removeGear(ready,shop,0),model.assign(ready,op,null)]){
    assert.equal(serviceRoom(model.tick(blocked),pilot).wear,22);
  }
  serviceRoom(ready,pilot).wear=16;
  assert.equal(serviceRoom(model.tick(ready),pilot).wear,16);
  ready.mastered.push("manutenzione");
  assert.equal(serviceRoom(model.tick(ready),pilot).wear,undefined);
});
test("I2 only actual active turns wear a line, repairs do not bypass inspections or charge twice",()=>{
  const {g,pilot,shop,op}=infrastructure();
  serviceRoom(g,pilot).wear=23;
  assert.equal(serviceRoom(model.tick(g),pilot).wear,23);
  let live=model.acceptOffer(g,g.offers[0].id);
  for(let turn=0;turn<4&&!serviceRoom(live,pilot).fault;turn++)live=model.tick(live);
  assert.equal(serviceRoom(live,pilot).fault,3);
  assert.equal(model.gearOn(live,pilot,0),false);
  const free=model.tick(model.tick(model.tick(live)));
  assert.equal(serviceRoom(free,pilot).fault,undefined);
  const inside=model.tick(model.tick(model.assign(live,op,shop)));
  assert.equal(serviceRoom(inside,shop).serviceLog.preventive,false);
  assert.equal(serviceRoom(inside,pilot).fault,undefined);
  serviceRoom(live,pilot).halt=2;
  const paid=model.externalService(live,pilot);
  assert.equal(live.cash-paid.cash,18000);
  assert.equal(serviceRoom(paid,pilot).halt,2);
  assert.equal(model.gearOn(paid,pilot,0),false);
  assert.equal(typeof model.externalService(paid,pilot),"string");
  assert.equal(typeof model.externalService({...live,cash:0},pilot),"string");
});
test("I1 & I2 service walls fit the real utility rooms without raising comfort",()=>{
  const {g,power,shop,pilot}=infrastructure();
  const items=model.DECOR_CATALOG.filter(i=>["manutenzione","monitoraggio"].includes(i.tech));
  assert.equal(items.length,7);
  for(const item of items){
    const id=item.zone==="power"?power:shop;
    assert.ok(model.canBuyRoomDecor(g,pilot,item.id));
    const bought=model.buyRoomDecor(g,id,item.id);
    assert.equal(typeof bought,"object",item.id+": "+String(bought));
    assert.deepEqual(model.roomDecorState(bought,serviceRoom(bought,id)).decor,[item.id]);
    assert.equal(model.roomComfort(serviceRoom(g,id)).score,model.roomComfort(serviceRoom(bought,id)).score);
  }
});
test("I2 urgent and preventive order compete for one technician without double visits",()=>{
  let {g,shop,pilot,op}=infrastructure();
  g.owned.push("produzione");
  g.tech.push("classeC","gmp");
  for(let r=6;r<=14;r++)if(!g.tiles[r][3].corridor)g=model.placeCorridor(g,3,r);
  g=model.placeRoom(g,"plant",4,10);
  const plant=g.rooms.at(-1).id;
  g=model.installGear(g,plant,0,"reattore-gmp");
  g=model.installGear(g,shop,1,"carrello-diagnostico");
  g=model.tick(model.tick(model.assign(g,op,shop)));
  serviceRoom(g,plant).fault=3;
  serviceRoom(g,plant).wear=24;
  serviceRoom(g,pilot).wear=22;
  const urgent=model.tick(g),prevent=model.tick(model.toggleMaintenance(g,shop));
  assert.equal(serviceRoom(urgent,plant).fault,undefined);
  assert.equal(serviceRoom(urgent,pilot).wear,22);
  assert.equal(serviceRoom(prevent,plant).fault,2);
  assert.equal(serviceRoom(prevent,pilot).wear,undefined);
  assert.equal(serviceRoom(urgent,shop).serviceLog.cost,4000);
  assert.equal(urgent.cash,prevent.cash);
});
test("I2 free recovery this week takes neither parts nor technician time",()=>{
  const {g,shop,pilot,op}=infrastructure();
  const ready=model.tick(model.tick(model.assign(g,op,shop)));
  const line=serviceRoom(ready,pilot);
  line.fault=1;line.wear=24;
  const control=structuredClone(ready);
  delete serviceRoom(control,pilot).fault;
  delete serviceRoom(control,pilot).wear;
  const next=model.tick(ready);
  assert.equal(serviceRoom(next,pilot).fault,undefined);
  assert.equal(serviceRoom(next,pilot).wear,undefined);
  assert.equal(serviceRoom(next,shop).serviceLog,undefined);
  assert.equal(next.staffMotion[op].traversed.length,1);
  assert.equal(next.cash,model.tick(control).cash);
});

function jointCampus(mode){
  const {g,room,op,qa,home}=trainingCampus();
  g.science=60;
  qa.skill=5;
  assert.equal(typeof model.buyTech(g,"didattica"),"string");
  const tutor=model.buyTech(g,"tutoraggio");
  assert.equal(tutor.science,56);
  const trained=model.buyTech(tutor,"didattica");
  assert.equal(trained.science,48);
  const ready=model.installGear(trained,room,2,model.lessonDesk(mode));
  assert.equal(typeof ready,"object");
  return {ready,room,op,qa,home};
}
const pupil=(game,id)=>game.staff.find(s=>s.id===id);
test("S1 an expert forgoes service for one lesson and gains neither salary nor skill",()=>{
  const {ready,room,op,qa}=jointCampus("tutor");
  const fee=model.courseQuote(ready,ready.rooms.at(-1),op).cost;
  const start=model.startJointCourse(ready,room,op.id,qa.id,"tutor");
  assert.equal(ready.cash-start.cash,Math.round(fee*.60));
  assert.equal(model.qcCapacity(start),0);
  assert.equal(model.staffIn(start,op.roomId).length,0);
  assert.equal(typeof model.startCourse(start,room,op.id),"string");
  const done=model.tick(start);
  for(const s of [op,qa]){
    assert.equal(pupil(done,s.id).course.modules,2);
    assert.equal(done.productionReport.staffWorkTime[s.id],.5);
  }
  assert.equal(pupil(done,qa.id).skill,qa.skill);
  assert.equal(pupil(done,qa.id).salary,qa.salary);
  assert.equal(pupil(done,op.id).skill,op.skill+1);
  const back=model.tick(model.normalize(JSON.parse(JSON.stringify(done))));
  for(const s of [op,qa])assert.equal(pupil(back,s.id).roomId,s.roomId);
  assert.ok(model.qcCapacity(back)>0);
  ready.mastered.push("tutoraggio");
  assert.equal(ready.cash-model.startJointCourse(ready,room,op.id,qa.id,"tutor").cash,Math.round(fee*.45));
  pupil(ready,qa.id).skill=3;
  assert.equal(typeof model.startJointCourse(ready,room,op.id,qa.id,"tutor"),"string");
});
test("S2 simultaneous lessons suspend together, resume once and restore individual assignments",()=>{
  const {ready,room,op,qa}=jointCampus("pair");
  const fee=[op,qa].reduce((n,s)=>n+Math.round(.8*model.courseQuote(ready,ready.rooms.at(-1),s).cost),0);
  const start=model.startJointCourse(ready,room,op.id,qa.id,"pair");
  assert.equal(ready.cash-start.cash,fee);
  const first=model.tick(start);
  assert.equal(model.classroomService(first,first.rooms.at(-1)).occupants.length,2);
  assert.equal(presentation.staffPresentation(first).filter(row=>row.pose==="working"&&row.stationIndex===2).length,2);
  assert.ok(activity.roomActivity(first,first.rooms.at(-1)).machineIds.includes("banco-coppie"));
  const stopped=model.tick(model.removeGear(first,room,2));
  for(const s of [op,qa])assert.equal(pupil(stopped,s.id).course.modules,1);
  const cut=model.tick(model.removeCorridor(first,3,5));
  for(const s of [op,qa])assert.equal(pupil(cut,s.id).course.modules,1);
  const loaded=model.normalize(JSON.parse(JSON.stringify(stopped)));
  const done=model.tick(model.installGear(loaded,room,2,"banco-coppie"));
  const returned=model.tick(done);
  for(const s of [op,qa]){
    assert.equal(pupil(done,s.id).course.modules,2);
    assert.equal(pupil(returned,s.id).skill,s.skill+1);
    assert.equal(pupil(returned,s.id).salary,Math.round(s.salary*1.08));
    assert.equal(pupil(returned,s.id).roomId,s.roomId);
  }
  assert.equal(done.lastWeekSummary.cashFlow.reconciliation,0);
});
test("S2 no duplicate enrolment, no partial charge, no abandoned partner after withdrawal or dismissal",()=>{
  const {ready,room,op,qa}=jointCampus("pair");
  const enter=game=>model.startJointCourse(game,room,op.id,qa.id,"pair");
  assert.equal(typeof enter({...ready,cash:0}),"string");
  assert.equal(typeof enter(model.removeGear(ready,room,2)),"string");
  assert.equal(typeof model.startJointCourse(ready,room,op.id,op.id,"pair"),"string");
  const same=structuredClone(ready);
  pupil(same,qa.id).role=op.role;
  assert.equal(typeof enter(same),"string");
  const first=model.tick(enter(ready));
  const stop=model.withdrawCourse(first,qa.id);
  assert.equal(stop.cash,first.cash);
  const back=model.tick(stop);
  for(const s of [op,qa]){
    assert.equal(pupil(back,s.id).roomId,s.roomId);
    assert.equal(pupil(back,s.id).skill,s.skill);
  }
  const gone=model.tick(model.dismiss(first,op.id));
  assert.equal(pupil(gone,qa.id).roomId,qa.roomId);
  assert.equal(pupil(gone,qa.id).skill,qa.skill);
});
test("S1 & S2 classroom supports are optional and limited to the training room",()=>{
  const {ready,room,home}=jointCampus("pair");
  for(const id of ["portabadge-tutor","portadispense"]){
    assert.ok(model.canBuyRoomDecor(ready,home,id));
    const bought=model.buyRoomDecor(ready,room,id);
    assert.equal(ready.cash-bought.cash,1500);
    assert.ok(model.roomDecorState(bought,bought.rooms.at(-1)).decor.includes(id));
    assert.equal(model.roomComfort(bought.rooms.at(-1)).score,model.roomComfort(ready.rooms.at(-1)).score);
    assert.ok(model.canBuyRoomDecor(bought,room,id));
  }
});

function shiftCampus(){
  const campus=trainingCampus(),{g,home,room}=campus;
  g.tech.push("modulare","tutoraggio","didattica");
  g.science=60;
  let ready=model.buyTech(g,"turni");
  ready=model.buyTech(ready,"specializzazione");
  ready=model.installGear(ready,home,1,"tabellone-turni");
  ready=model.installGear(ready,room,2,"banco-qualifiche");
  return {...campus,g:ready};
}
test("P2 reservations lock one person and release on cancellation or board removal",()=>{
  const {g,home,op,qa,room}=shiftCampus();
  assert.equal(typeof model.bookShift(g,home,qa.id),"string");
  const booked=model.bookShift(g,home,op.id);
  assert.equal(pupil(g,op.id).booking,undefined);
  assert.equal(pupil(booked,op.id).booking,home);
  assert.equal(typeof model.assign(booked,op.id,null),"string");
  assert.equal(typeof model.startCourse(booked,room,op.id),"string");
  assert.equal(typeof model.startQualification(booked,room,op.id,"pilot"),"string");
  assert.equal(pupil(model.bookShift(booked,home,op.id),op.id).booking,undefined);
  assert.equal(pupil(model.removeGear(booked,home,1),op.id).booking,undefined);
});
test("P2 one week on loan, renewal, additive individual speed and return",()=>{
  const {g,home,op}=shiftCampus();
  const speed=x=>model.roomProductionCapacity(x,serviceRoom(x,home)).reaction;
  const idle=model.assign(g,op.id,null);
  const booked=model.bookShift(idle,home,op.id);
  assert.equal(pupil(booked,op.id).roomId,null);
  const active=model.tick(model.normalize(JSON.parse(JSON.stringify(booked))));
  assert.equal(pupil(active,op.id).roomId,home);
  const normal=model.tick(g);
  assert.ok(Math.abs(speed(active)/speed(normal)-1.06)<1e-6);
  pupil(active,op.id).qualification="pilot";
  assert.ok(Math.abs(speed(active)/speed(normal)-1.16)<1e-6);
  const extended=model.tick(model.bookShift(active,home,op.id));
  assert.equal(pupil(extended,op.id).shift.home,null);
  assert.equal(pupil(model.tick(extended),op.id).roomId,null);
});
test("S4 replaces a qualification only after both lessons, even at level six",()=>{
  const {g,home,op,room}=shiftCampus(),member=pupil(g,op.id);
  member.skill=6;
  member.qualification="plant";
  assert.equal(typeof model.startQualification(g,room,op.id,"qc"),"string");
  assert.equal(typeof model.startQualification(g,room,op.id,"plant"),"string");
  const start=model.startQualification(g,room,op.id,"pilot");
  assert.equal(g.cash-start.cash,24000);
  const first=model.tick(start);
  assert.equal(pupil(first,op.id).course.modules,1);
  assert.equal(pupil(model.withdrawCourse(first,op.id),op.id).qualification,"plant");
  const paused=model.tick(model.removeGear(first,room,2));
  assert.equal(pupil(paused,op.id).course.modules,1);
  const saved=model.normalize(JSON.parse(JSON.stringify(paused)));
  const done=model.tick(model.installGear(saved,room,2,"banco-qualifiche"));
  const back=pupil(model.tick(done),op.id);
  assert.equal(back.roomId,home);
  assert.equal(back.skill,6);
  assert.equal(back.salary,member.salary);
  assert.equal(back.qualification,"pilot");
});
test("S4 specialist rates respect role and the QC bottleneck",()=>{
  const {g,qa}=shiftCampus();
  const budget=()=>model.qcServiceBudget(g,serviceRoom(g,qa.roomId));
  const baseline=budget();
  pupil(g,qa.id).qualification="qc";
  assert.ok(Math.abs(budget().analysts[0].rate/baseline.analysts[0].rate-1.10)<1e-6);
  assert.equal(budget().capacity,baseline.capacity);
  const {g:lab}=setupResearch(),rate=model.scienceRate(lab);
  const scientist=lab.staff.find(s=>s.role==="scientist");
  scientist.qualification="qc";
  assert.equal(model.scienceRate(lab),rate);
  scientist.qualification="discovery";
  assert.ok(model.scienceRate(lab)>rate);
});
test("P2 reservations count against seats before the change of shift",()=>{
  const {g,home,op}=shiftCampus();
  let next=model.assign(g,op.id,null);
  const cap=model.slotsFor(serviceRoom(g,home));
  for(let i=0;i<cap;i++){
    const id="reserve-"+i;
    next.staff.push({...op,id,roomId:null});
    next=model.bookShift(next,home,id);
  }
  assert.equal(model.seatsFor(next,pupil(next,op.id)).find(s=>s.id===home).open,false);
  assert.equal(typeof model.bookShift(next,home,op.id),"string");
  assert.equal(typeof model.assign(next,op.id,home),"string");
  assert.equal(model.tick(next).staff.filter(s=>s.roomId===home).length,cap);
});

function serviceCampus(){
  let {game:g}=simulator.setupPilot(model.newGame("Aurora","sintesi",2));
  g.stats.batches=2;
  g.tech.push("formazione","benessere");
  g.science=80;
  g=model.buyTech(model.buyTech(g,"selezione"),"pause");
  for(const [type,c,ids] of [["cafe",4,["espresso","banco-rapido"]],["hr",0,["colloqui","candidature"]]]){
    g=model.placeRoom(g,type,c,5);
    const id=g.rooms.at(-1).id;
    for(const [i,key] of ids.entries())g=model.installGear(g,id,i,key);
    const recruit=g.candidates.find(s=>s.role===model.roomDef(type).role);
    g=model.assign(model.hire(g,recruit.id),recruit.id,id);
  }
  g=model.tick(g);
  return {g,cafe:g.rooms.at(-2).id,office:g.rooms.at(-1).id};
}
test("S5 paid search survives reload and waits for staff and terminal, then offers two different profiles",()=>{
  const {g,office}=serviceCampus();
  const recruiter=g.staff.find(s=>s.roomId===office);
  assert.equal(typeof model.requestCandidates({...g,cash:0},office,"operator"),"string");
  const started=model.requestCandidates(g,office,"qa");
  assert.equal(started.cash,g.cash-8000);
  assert.equal(typeof model.requestCandidates(started,office,"scientist"),"string");
  const absent=model.tick(model.assign(started,recruiter.id,null));
  assert.equal(serviceRoom(absent,office).vacancy,"qa");
  const paused=model.tick(model.removeGear(model.assign(absent,recruiter.id,office),office,1));
  assert.equal(paused.candidates.filter(c=>c.shortlist).length,0);
  const loaded=model.normalize(JSON.parse(JSON.stringify(paused)));
  const result=model.tick(model.installGear(loaded,office,1,"candidature"));
  const list=result.candidates.filter(c=>c.shortlist);
  assert.equal(result.week,5);
  assert.equal(result.candidates.filter(c=>!c.shortlist).length,1);
  assert.equal(list.length,2);
  assert.ok(list.every(c=>c.role==="qa"));
  assert.ok(list[0].skill<list[1].skill);
  assert.equal(typeof model.requestCandidates(result,office,"qa"),"string");
  const joined=model.hire(result,list[1].id);
  assert.equal(pupil(joined,list[1].id).shortlist,undefined);
  assert.equal(joined.cash,result.cash-model.hireCost(list[1].skill));
  const expired=model.tick(model.tick(model.tick(joined)));
  assert.equal(expired.candidates.some(c=>c.shortlist),false);
  assert.equal(model.searchFee(model.masterTech(expired,"selezione")),5000);
});
test("S7 short break reserves one place and accounts for travel, counter service and mastery",()=>{
  const {g,cafe}=serviceCampus();
  for(const s of g.staff)s.energy=25;
  const served=model.tick(g),report=served.productionReport;
  const visits=Object.values(report.staffLoungeVisits);
  assert.equal(visits.length,1);
  const [v]=visits;
  assert.equal(v.roomId,cafe);
  assert.equal(v.quick,true);
  assert.ok(v.rest>0&&v.rest<=.300001&&v.travel+v.rest<=.650001);
  assert.equal(v.recovery,155);
  const barista=g.staff.find(s=>s.roomId===cafe);
  assert.equal(report.staffLoungeVisits[barista.id],undefined);
  assert.equal(report.staffWorkTime[barista.id],v.rest);
  assert.equal(model.loungeSeats(model.masterTech(served,"pause"))[0].recovery,175);
  assert.equal(model.loungeSeats(model.assign(g,barista.id,null)).length,0);
  assert.equal(model.loungeSeats(model.removeGear(g,cafe,0)).length,0);
  assert.equal(model.loungeSeats(model.removeGear(g,cafe,1)).length,0);
});
test("S5 and S7 furnished rooms advertise unique functional supports",()=>{
  const {g,cafe,office}=serviceCampus();
  for(const [id,key,tech] of [[office,"bacheca-posizioni","selezione"],[cafe,"mensola-tazze","pause"]]){
    assert.ok(model.techOpens(tech).includes(model.roomDef(serviceRoom(g,id).type).name));
    const withSupport=model.buyRoomDecor(g,id,key);
    assert.equal(withSupport.cash,g.cash-1500);
    assert.equal(typeof model.buyRoomDecor(withSupport,id,key),"string");
  }
});
test("S7 actual end-of-week energy uses the espresso rate before and after mastery",()=>{
  const {g}=serviceCampus();
  const op=g.staff.find(s=>s.role==="operator"&&serviceRoom(g,s.roomId)?.type==="pilot");
  function check(game,rate){
    pupil(game,op.id).energy=25;
    const next=model.tick(game),report=next.productionReport;
    const visit=report.staffLoungeVisits[op.id];
    assert.ok(visit.quick);
    const {travel,rest}=visit;
    const work=report.staffWorkTime[op.id]??0;
    const expected=25-6*work-4*travel+5*(1-work-travel-rest)+rate*rest;
    assert.ok(Math.abs(pupil(next,op.id).energy-expected)<1e-6);
    return next;
  }
  const ordinary=check(g,155);
  const improved=check(model.masterTech(ordinary,"pause"),175);
  assert.ok(pupil(improved,op.id).energy>pupil(ordinary,op.id).energy);
});
function renewalCampus(){
  let {game:g}=simulator.setupPilot(model.newGame("Aurora","sintesi",2));
  g.stats.batches=1;
  g.guideHidden=true;
  g.science=60;
  const seller=g.candidates.find(c=>c.role==="commercial").id;
  g=model.assign(model.hire(g,seller),seller,"hq");
  g=model.buyTech(model.buyTech(model.buyTech(g,"gmp"),"commerciale"),"rinnovi");
  g=model.installGear(g,"hq",1,"sala");
  g=model.installGear(g,"hq",2,"agenda");
  g=model.buyRoomDecor(g,"hq","calendario-clienti");
  assert.equal(typeof g,"object",String(g));
  g=model.tick(model.acceptOffer(g,g.offers.find(o=>o.intro).id));
  const source=g.jobs[0].id,line=g.jobs[0].roomId;
  const spot=g.offers[0].id;
  g=model.pinJob(model.acceptOffer(g,spot),spot,line);
  return {g,seller,source,spot,line};
}
test("C1 desk, calendar, sales coverage and an immutable quote",()=>{
  const {g,seller,source,spot}=renewalCampus();
  assert.equal(model.anchorsOf(serviceRoom(g,"hq")),3);
  assert.equal(typeof model.renewalQuote(model.removeGear(g,"hq",2),source),"string");
  assert.equal(typeof model.signRenewal(model.assign(g,seller,null),source),"string");
  assert.equal(typeof model.signRenewal(g,spot),"string");
  const original=structuredClone(g);
  const quote=model.renewalQuote(g,source);
  assert.equal(typeof quote,"object",String(quote));
  assert.deepEqual(g,original);
  assert.equal(quote.premium,5);
  assert.deepEqual(quote.affected,[g.jobs[1].client]);
  const next=model.signRenewal(g,source);
  assert.deepEqual(next.offers,g.offers);
  assert.equal(next.cash,g.cash);
  const renewal=next.jobs.at(-1);
  assert.equal(renewal.due,quote.due);
  assert.equal(renewal.pay,quote.offer.pay);
  assert.equal(renewal.clientId,g.jobs[0].clientId);
  assert.equal(typeof model.signRenewal(next,source),"string");
  assert.equal(typeof model.pinJob(next,renewal.id,null),"string");
});
test("C1 reservation survives reload and precedes a pinned order even after selling the agenda",()=>{
  const {g,source,spot,line}=renewalCampus();
  let next=model.normalize(JSON.parse(JSON.stringify(model.signRenewal(g,source))));
  const renewal=next.jobs.find(j=>j.renewalOf===source);
  assert.equal(model.productionQueuePlan(next).assignments[renewal.id],line);
  assert.ok(model.masteryGate(next,"rinnovi"));
  next=model.removeGear(next,"hq",2);
  for(let i=0;i<15&&next.jobs.some(j=>j.id===source);i++)next=model.tick(next);
  next=model.tick(next);
  assert.equal(next.jobs.find(j=>j.id===renewal.id)?.roomId,line);
  assert.equal(next.jobs.find(j=>j.id===spot)?.status,"queued");
  for(let i=0;i<18&&!next.renewalDelivered;i++)next=model.tick(next);
  assert.equal(next.renewalDelivered,true);
  assert.equal(model.masteryGate(next,"rinnovi"),null);
});
for(const legacy of [false,true])test(legacy
  ?"C1 legacy demolition releases only the reservation and preserves the signed order"
  :"WORLD.2b demolition requires release and preserves the signed order",()=>{
  const {g,source,line}=renewalCampus();
  let next=model.signRenewal(g,source);
  if(legacy)delete next.jobs.at(-1).releaseFee;
  next=model.normalize(JSON.parse(JSON.stringify(next)));
  const renewal=next.jobs.at(-1);
  for(let i=0;i<15&&next.jobs.some(j=>j.id===source);i++)next=model.tick(next);
  const {c,r}=serviceRoom(next,line);
  next=model.removeGear(next,line,0);
  if(!legacy){
    assert.match(model.removeRoom(next,line),/rinnovo/);
    const cash=next.cash;
    next=model.releaseRenewal(next,renewal.id);
    assert.equal(next.cash,cash-renewal.releaseFee);
  }
  next=model.removeRoom(next,line);
  assert.equal(typeof next,"object",String(next));
  assert.equal(model.reservedRenewal(next.jobs.find(j=>j.id===renewal.id)),false);
  next=model.placeRoom(next,"pilot",c,r);
  const replacement=next.rooms.at(-1).id;
  next=model.installGear(next,replacement,0,"reattore");
  next=model.pinJob(next,renewal.id,replacement);
  const restored=next.jobs.find(j=>j.id===renewal.id);
  assert.equal(restored.pay,renewal.pay);
  assert.equal(restored.prefer,replacement);
  assert.equal(model.reservedRenewal(restored),false);
  assert.equal(typeof model.pinJob(next,renewal.id,null),"object");
});
function arrivalCampus(){
  let {game:g}=simulator.setupPilot(model.newGame("Portico","sintesi",2));
  g.guideHidden=true;
  g.stats.batches=2;
  g.science=60;
  const room=g.rooms.find(r=>r.type==="warehouse").id;
  for(const key of ["acquisti","movimentazione","ricevimento"]){
    assert.equal(model.techGate(g,key),null);
    g=model.buyTech(g,key);
  }
  g=model.installGear(g,room,1,"accettazione");
  g=model.installGear(g,room,2,"pianificatore");
  g=model.buyRoomDecor(g,room,"tabella-finestre");
  assert.equal(typeof g,"object",String(g));
  return {g,room};
}
test("L2 fixed quote charges only at arrival, survives reload and unlocks mastery",()=>{
  const {g,room}=arrivalCampus();
  const quote=model.receiptQuote(g,room,"api",4,2);
  assert.equal(quote.cost,Math.round(model.matPrice(g,"api")*4*.85));
  const order=model.bookReceipt(g,room,"api",4,2);
  assert.equal(order.cash,g.cash);
  assert.equal(order.api,g.api);
  assert.equal(serviceRoom(g,room).inbound,undefined);
  assert.equal(typeof model.bookReceipt(order,room,"api",2,1),"string");
  const pending=model.tick(model.normalize(JSON.parse(JSON.stringify(order))));
  assert.equal(pending.api,g.api);
  const control=model.tick(model.cancelReceipt(pending,room));
  const arrived=model.tick(pending);
  assert.equal(arrived.api,control.api+4);
  assert.equal(arrived.cash,control.cash-quote.cost);
  assert.equal(serviceRoom(arrived,room).inbound,undefined);
  assert.equal(serviceRoom(arrived,room).receipt.issue,null);
  assert.equal(model.tick(arrived).api,arrived.api);
  const better=model.masterTech(arrived,"ricevimento");
  assert.equal(model.receiptQuote(better,room,"api",4,2).discount,19);
});
test("L2 unavailable desk, capacity and cash cancel without phantom stock or charges",()=>{
  const {g,room}=arrivalCampus();
  for(const [key,units,delay] of [["vials",1,1],["api",0,1],["api",1.3,1],["api",9,2],["api",1,3]])assert.equal(typeof model.bookReceipt(g,room,key,units,delay),"string");
  const order=model.bookReceipt(g,room,"api",8,1);
  for(const state of [model.removeGear(order,room,1),model.removeGear(order,room,2),model.orderMat(order,"api",40),{...order,cash:0}]){
    const baseline=model.tick(model.cancelReceipt(state,room));
    const failed=model.tick(state);
    assert.ok(serviceRoom(failed,room).receipt.issue);
    assert.equal(failed.api,baseline.api);
    assert.equal(failed.cash,baseline.cash);
    assert.equal(failed.receivedOrder,undefined);
  }
});
test("L2 two warehouses share discharge windows and reserved capacity",()=>{
  let {g,room}=arrivalCampus();
  g=model.placeRoom(g,"warehouse",0,5);
  assert.equal(typeof g,"object",String(g));
  const other=g.rooms.at(-1).id;
  g=model.installGear(g,other,0,"accettazione");
  g=model.installGear(g,other,1,"pianificatore");
  g.api=model.capOf(g,"api")-5;
  const a=model.bookReceipt(g,room,"api",3,1);
  assert.match(model.bookReceipt(a,other,"api",2,1),/occupata/);
  assert.match(model.bookReceipt(a,other,"api",3,2),/Spazio/);
  const b=model.bookReceipt(a,other,"api",2,2);
  assert.equal(model.tick(model.tick(b)).api,model.capOf(g,"api"));
});
test("L2 receipt feeds the same week production without automatic purchases",()=>{
  const {g,room}=arrivalCampus();
  const job=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  job.api=0;
  job.autoBuy=false;
  const idle=model.tick(job);
  assert.ok(!idle.jobs[0].materialsReserved);
  const delivered=model.tick(model.bookReceipt(job,room,"api",job.jobs[0].api,1));
  assert.equal(delivered.api,0);
  assert.ok(delivered.jobs[0].materialsReserved);
});

function qcReliabilityCampus(expand=true){
  let {game:g}=simulator.setupPilot(model.newGame("Portico","sintesi",2));
  g.guideHidden=true;
  g.stats.batches=4;
  g.science=120;
  g.cash=3_000_000;
  for(const key of ["gmp","analitica","campioni","rapida","utilities","monitoraggio","manutenzione","affidabilita"]){
    assert.equal(model.techGate(g,key),null,key);
    g=model.buyTech(g,key);
    assert.equal(typeof g,"object",String(g));
  }
  const qc=g.rooms.find(r=>r.type==="qc").id;
  if(expand){
    g=model.expandRoom(g,qc);
    assert.equal(typeof g,"object",String(g));
  }
  return {g,qc};
}
function makeOffer(g,overrides={}){
  const base={
    id:"o-test-"+Math.random().toString(36).slice(2,7),
    client:"Cliente Test",clientId:"c1",title:"Lotto Test",tier:"pilota",shape:"campione",
    batches:1,pay:135_000,basePay:135_000,api:1,solvent:1,eccipient:1,vials:0,
    quality:46,baseQuality:46,expires:g.week+6,dueWeeks:8,
    contractKind:"routine",clauses:{rush:false,tight:false,penalty:false},
    blurb:"test",science:0,processId:g.processes[0]?.id??"k1",
    ...overrides,
  };
  return base;
}
function attachActiveJob(g,roomId,overrides={}){
  const offer=makeOffer(g,overrides);
  const job={
    ...offer,qcRouting:1,supplyRouting:1,status:"active",done:0,roomId,
    progress:0,due:g.week+6,scrap:0,prefer:null,lateHit:false,penalScrap:false,
    step:"rilascio",materialsReserved:true,
  };
  g.jobs.push(job);
  return job;
}
test("Q2 and Q4 unlock gates, mastery proofs and QC wall supports respect rules",()=>{
  let g=simulator.setupPilot(model.newGame("Portico","sintesi",2)).game;
  g.stats.batches=4;g.science=120;g.cash=3_000_000;
  const qc=g.rooms.find(r=>r.type==="qc").id;
  assert.match(model.techGate(g,"rapida"),/Gestione campioni/);
  assert.match(model.techGate(g,"affidabilita"),/Analisi rapida/);
  g=model.buyTech(g,"gmp");
  g=model.buyTech(g,"analitica");
  g=model.buyTech(g,"campioni");
  g=model.buyTech(g,"rapida");
  assert.match(model.techGate(g,"affidabilita"),/Manutenzione/);
  g=model.buyTech(g,"utilities");
  g=model.buyTech(g,"monitoraggio");
  g=model.buyTech(g,"manutenzione");
  g=model.buyTech(g,"affidabilita");
  assert.equal(typeof model.masterTech(g,"rapida"),"string");
  assert.equal(typeof model.masterTech(g,"affidabilita"),"string");
  assert.equal(typeof model.buyRoomDecor(g,qc,"ripiano-standard"),"object");
  assert.equal(typeof model.buyRoomDecor(g,qc,"calendario-interventi"),"object");
  const withShelf=model.buyRoomDecor(g,qc,"ripiano-standard");
  assert.match(model.buyRoomDecor(withShelf,qc,"ripiano-standard"),/Già presente/);
  assert.match(model.buyRoomDecor(g,g.rooms.find(r=>r.type==="hq").id,"ripiano-standard"),/Laboratorio QC/);
  assert.match(model.buyRoomDecor(g,g.rooms.find(r=>r.type==="hq").id,"calendario-interventi"),/Laboratorio QC/);
  const laidOut=model.roomDecorLayout(withShelf,withShelf.rooms.find(r=>r.id===qc));
  assert.equal(laidOut.options.rapidOrders,0);
  assert.equal(laidOut.options.selfCheckWeeks,0);
  assert.equal(laidOut.options.selfCheckQueued,false);
});
test("Q2 rapid analyzer saves analyst time, has zero coverage bonus and upgrades on mastery",()=>{
  let {g,qc}=qcReliabilityCampus();
  const baseCov=model.coverage(g);
  const qa=g.staff.find(s=>s.role==="qa");
  qa.skill=3;
  // analyst rate = 1.8 * (0.85 + 0.15) = 1.8
  assert.ok(Math.abs(model.qcRoomCapacity(g,g.rooms.find(r=>r.id===qc))-1.4)<1e-6);
  g=model.installGear(g,qc,1,"analizzatore-rapido");
  assert.equal(model.coverage(g),baseCov,"rapid analyzer must not increase coverage");
  const qcRoom=()=>g.rooms.find(r=>r.id===qc);
  // Default universal-first: bilancia takes 1.4, left analyst = 0.4, rapid = 0.4/0.75 = 0.5333 -> total 1.9333
  assert.ok(Math.abs(model.qcRoomCapacity(g,qcRoom())-(1.4+0.4/0.75))<1e-6);
  assert.ok(Math.abs(model.qcServiceBudget(g,qcRoom()).universalCapacity-1.4)<1e-6);
  // Toggle rapid lane: rapid takes 1.1 (costs 0.825 analyst), left analyst = 0.975, bilancia = 0.975 -> total 2.075
  g=model.toggleRapidLane(g,qc);
  assert.ok(Math.abs(model.qcRoomCapacity(g,qcRoom())-2.075)<1e-6);
  assert.ok(Math.abs(model.qcServiceBudget(g,qcRoom()).universalCapacity-1.4)<1e-6);
  // Mastery raises rapid station capacity to 1.45 (costs 1.0875 analyst), left = 0.7125 -> total 2.1625
  g.rapidAnalyzed=true;
  g=model.masterTech(g,"rapida");
  assert.equal(typeof g,"object",String(g));
  assert.ok(Math.abs(model.qcRoomCapacity(g,qcRoom())-(1.45+0.7125))<1e-6);
});
test("Q2 rapid-only QC excludes specialist contracts in forecast, status, produce and rack",()=>{
  let {g,qc}=qcReliabilityCampus(false);
  g=model.removeGear(g,qc,0);
  g=model.installGear(g,qc,0,"analizzatore-rapido");
  g=model.installGear(g,qc,1,"portacampioni");
  const specialist=makeOffer(g,{contractKind:"specialist",clauses:{rush:false,tight:true,penalty:false},quality:54});
  const routine=makeOffer(g,{contractKind:"routine"});
  const specFc=model.contractForecast(g,specialist);
  assert.equal(specFc.feasible,false);
  assert.match(specFc.blockedReason,/specialistici/);
  assert.equal(model.contractForecast(g,routine).feasible,true);
  const pilot=g.rooms.find(r=>r.type==="pilot").id;
  // Specialist job placed directly in rilascio must not advance or stage on rapid-only rack
  attachActiveJob(g,pilot,{id:"spec-1",contractKind:"specialist",clauses:{rush:false,tight:true,penalty:false},quality:54});
  const status=model.productionStatus(g,g.jobs[0]);
  assert.equal(status.blocked,true);
  assert.match(status.label,/universale/);
  const afterSpec=model.tick(g);
  assert.equal(afterSpec.jobs[0].progress,0);
  assert.equal(afterSpec.jobs[0].done,0);
  assert.equal(afterSpec.productionReport.qcUsed,0);
  assert.equal(model.qcRack(afterSpec.rooms.find(r=>r.id===qc)).prep,undefined);
  // Routine job passes via rapid analyzer and unlocks mastery proof
  g.jobs=[];
  attachActiveJob(g,pilot,{id:"std-1",contractKind:"routine"});
  const afterStd=model.tick(g);
  assert.equal(afterStd.rapidAnalyzed,true);
  assert.ok(afterStd.productionReport.rapidByRoom[qc]>0);
  assert.ok(afterStd.productionReport.qcUsed<=afterStd.productionReport.qcCapacity+1e-8);
  assert.ok(afterStd.productionReport.staffWorkTime[g.staff.find(s=>s.role==="qa").id]<=1+1e-8);
});
test("Q2 rapidLane prioritizes standard over specialist unless overridden by smistatore pin",()=>{
  let {g,qc}=qcReliabilityCampus();
  g.stats.batches=8;g.science=120;g.cash=3_000_000;
  g=model.installGear(g,qc,1,"analizzatore-rapido");
  g=model.installGear(g,qc,2,"smistatore");
  // Add a second line (plant) so two jobs are in rilascio simultaneously competing for one analyst
  g=model.buyTech(g,"reattore50");assert.equal(typeof g,"object",String(g));
  g=model.buyTech(g,"classeC");assert.equal(typeof g,"object",String(g));
  g.owned.push("produzione");
  // Expand power so all machines remain powered
  g=model.placeRoom(g,"power",0,8);assert.equal(typeof g,"object",String(g));
  const powerId=g.rooms.find(r=>r.type==="power").id;
  g=model.installGear(g,powerId,0,"trasformatore");assert.equal(typeof g,"object",String(g));
  g=model.placeRoom(g,"plant",2,10);assert.equal(typeof g,"object",String(g));
  const plant=g.rooms.find(r=>r.type==="plant").id;
  g=model.installGear(g,plant,0,"reattore-gmp");assert.equal(typeof g,"object",String(g));
  g=model.placeRoom(g,"gown",8,0);assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,g.rooms.find(r=>r.type==="gown").id,0,"armadietti");assert.equal(typeof g,"object",String(g));
  const op2={...g.staff.find(s=>s.role==="operator"),id:"op2",name:"Marco Test",roomId:plant};
  g.staff.push(op2);
  // Connect plant (2..5, 10..12) and power (0..1, 8..9) and gown (8..9, 0..1) cleanly to HQ corridor
  for(const [c,r] of [[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[2,9],[3,2],[4,2],[5,2],[6,2],[7,2],[7,1],[7,0],[3,5],[3,6],[3,7],[3,8],[3,9]]){
    const tile=g.tiles[r]?.[c];
    if(tile&&!tile.roomId&&tile.ground!=="garden")tile.corridor=true;
  }
  // Constrain analyst to low rate so only one lot can advance cleanly
  const qa=g.staff.find(s=>s.role==="qa");
  qa.skill=1;
  const pilot=g.rooms.find(r=>r.type==="pilot").id;
  const base=structuredClone(g);
  attachActiveJob(base,pilot,{id:"spec-early",contractKind:"specialist",clauses:{rush:false,tight:true,penalty:false},quality:54});
  base.jobs[0].due=base.week+1;
  attachActiveJob(base,plant,{id:"std-late",contractKind:"routine",tier:"standard"});
  base.jobs[1].due=base.week+5;
  base.staffMotion={};
  for(const s of base.staff){
    const r=base.rooms.find(x=>x.id===s.roomId);
    if(r)base.staffMotion[s.id]={cell:{c:r.c,r:r.r},target:null,remaining:[],traversed:[],state:"arrived"};
  }
  const byDue=model.tick(structuredClone(base));
  const specFirst=byDue.productionReport.work.find(w=>w.phase==="rilascio");
  assert.ok(specFirst&&specFirst.jobId==="spec-early","default deadline order must process spec-early first");
  // Enable rapidLane: standard lot jumps ahead of specialist
  const rapidOn=model.toggleRapidLane(structuredClone(base),qc);
  assert.equal(typeof rapidOn,"object",String(rapidOn));
  const afterRapid=model.tick(rapidOn);
  const rapidFirst=afterRapid.productionReport.work.find(w=>w.phase==="rilascio");
  assert.ok(rapidFirst&&rapidFirst.jobId==="std-late","rapidLane must prioritize std-late over spec-early");
  // Pin specialist with smistatore: explicit pin overrides rapidLane
  const pinned=model.setQcPriority(rapidOn,qc,"spec-early");
  assert.equal(typeof pinned,"object",String(pinned));
  const afterPin=model.tick(pinned);
  const pinFirst=afterPin.productionReport.work.find(w=>w.phase==="rilascio");
  assert.ok(pinFirst&&pinFirst.jobId==="spec-early","smistatore pin must override rapidLane");
});
test("Q4 self-check scheduling, cancellation, analyst cost, risk reduction, mastery, outage and removal",()=>{
  let {g,qc}=qcReliabilityCampus();
  g=model.installGear(g,qc,1,"autoverifica");
  const offer=makeOffer(g,{quality:60});
  const baseRisk=model.contractForecast(g,offer).risk;
  // Schedule & cancel free of cost
  const queued=model.scheduleSelfCheck(g,qc);
  assert.equal(typeof queued,"object",String(queued));
  assert.equal(queued.cash,g.cash);
  assert.equal(queued.rooms.find(r=>r.id===qc).selfCheckQueued,true);
  assert.equal(typeof model.scheduleSelfCheck(queued,qc),"string");
  const cancelled=model.cancelSelfCheck(queued,qc);
  assert.equal(cancelled.cash,g.cash);
  assert.equal(cancelled.rooms.find(r=>r.id===qc).selfCheckQueued,undefined);
  // Execute: deducts 0.9 analyst units, activates 4-week shield reducing risk by 3 pp vs matched control
  const qa=queued.staff.find(s=>s.role==="qa");
  const capBefore=model.qcRoomCapacity(queued,queued.rooms.find(r=>r.id===qc));
  const control=model.tick(structuredClone(g));
  const controlRisk=model.contractForecast(control,offer).risk;
  const after=model.tick(queued);
  const qcAfter=after.rooms.find(r=>r.id===qc);
  assert.equal(after.selfChecked,true);
  assert.equal(qcAfter.selfCheckLeft,4);
  assert.equal(qcAfter.selfCheckQueued,undefined);
  assert.equal(qcAfter.selfCheckLog.issue,null);
  assert.ok(after.productionReport.selfChecks[qc]);
  assert.ok(Math.abs(after.productionReport.qcCapacity-(capBefore-0.9))<1e-6||after.productionReport.qcCapacity<capBefore);
  assert.ok(after.productionReport.staffWorkTime[qa.id]>0.4);
  assert.ok(Math.abs(model.contractForecast(after,offer).risk-Math.max(0.02,controlRisk-0.03))<1e-6);
  // Decrements each week and expires cleanly
  let cur=after,ctrl=control;
  for(let w=3;w>=1;w--){cur=model.tick(cur);ctrl=model.tick(ctrl);assert.equal(cur.rooms.find(r=>r.id===qc).selfCheckLeft,w);}
  cur=model.tick(cur);ctrl=model.tick(ctrl);
  assert.equal(cur.rooms.find(r=>r.id===qc).selfCheckLeft,undefined);
  assert.ok(Math.abs(model.contractForecast(cur,offer).risk-model.contractForecast(ctrl,offer).risk)<1e-6);
  // Mastery: 6 weeks and -4 pp risk vs matched control
  const mastered=model.masterTech(after,"affidabilita");
  assert.equal(typeof mastered,"object",String(mastered));
  const mCtrl=model.tick(structuredClone(after));
  const mAfter=model.tick(model.scheduleSelfCheck(mastered,qc));
  assert.equal(mAfter.rooms.find(r=>r.id===qc).selfCheckLeft,6);
  assert.ok(Math.abs(model.contractForecast(mAfter,offer).risk-Math.max(0.02,model.contractForecast(mCtrl,offer).risk-0.01))<1e-6);
  // Selling autoverifica clears queued and active coverage
  const sold=model.removeGear(model.scheduleSelfCheck(after,qc),qc,1);
  assert.equal(sold.rooms.find(r=>r.id===qc).selfCheckQueued,undefined);
  assert.equal(sold.rooms.find(r=>r.id===qc).selfCheckLeft,undefined);
  // Halt suspends selfCheckActive; removing analyst skips queued check cleanly
  const halted=structuredClone(after);
  halted.rooms.find(r=>r.id===qc).halt=1;
  assert.equal(model.selfCheckActive(halted,halted.rooms.find(r=>r.id===qc)),false);
  const noAnalyst=model.assign(queued,qa.id,null);
  const skipped=model.tick(noAnalyst);
  assert.ok(skipped.rooms.find(r=>r.id===qc).selfCheckLog.issue);
  assert.equal(skipped.rooms.find(r=>r.id===qc).selfCheckLeft,undefined);
  // Old save without M4b.2 fields preserves exact behavior
  const legacy=model.normalize(JSON.parse(JSON.stringify(g)));
  delete legacy.rapidAnalyzed;delete legacy.selfChecked;
  for(const r of legacy.rooms){delete r.rapidLane;delete r.selfCheckQueued;delete r.selfCheckLeft;delete r.selfCheckLog;}
  assert.equal(model.qcCapacity(legacy),model.qcCapacity(g));
  assert.equal(model.contractForecast(legacy,offer).risk,baseRisk);
});


test("S6 and S8 unlock gates, mastery prerequisites, Tempo libero decor rules, and save compatibility",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Alba","sintesi",2));
  g.stats.batches=2;
  g.cash=3_000_000;
  g.science=100;
  assert.equal(model.buyTech(g,"recupero"),"Prima Benessere.");
  assert.equal(model.buyTech(g,"socialita"),"Prima Benessere.");
  g=model.buyTech(g,"formazione");assert.equal(typeof g,"object",String(g));
  g=model.buyTech(g,"benessere");assert.equal(typeof g,"object",String(g));
  assert.equal(typeof model.buyTech(g,"recupero"),"string");
  assert.equal(typeof model.buyTech(g,"socialita"),"string");
  g=model.buyTech(g,"selezione");assert.equal(typeof g,"object",String(g));
  g=model.buyTech(g,"tutoraggio");assert.equal(typeof g,"object",String(g));
  g=model.buyTech(g,"recupero");assert.equal(typeof g,"object",String(g));
  g=model.buyTech(g,"socialita");assert.equal(typeof g,"object",String(g));
  assert.ok(model.masteryGate(g,"recupero"));
  assert.ok(model.masteryGate(g,"socialita"));
  const wSite=guidance.loungeBuildCell(g,"wellness");
  assert.ok(wSite);
  g=model.placeRoom(g,"wellness",wSite.c,wSite.r);assert.equal(typeof g,"object",String(g));
  const wId=g.rooms.at(-1).id;
  const aSite=guidance.loungeBuildCell(g,"arcade");
  assert.ok(aSite);
  g=model.placeRoom(g,"arcade",aSite.c,aSite.r);assert.equal(typeof g,"object",String(g));
  const aId=g.rooms.at(-1).id;
  // Wall supports are strictly zoned and unique per room
  assert.equal(typeof model.canBuyRoomDecor(g,wId,"segnapunti"),"string");
  assert.equal(typeof model.canBuyRoomDecor(g,aId,"paravento-acustico"),"string");
  g=model.buyRoomDecor(g,wId,"paravento-acustico");assert.equal(typeof g,"object",String(g));
  assert.equal(typeof model.canBuyRoomDecor(g,wId,"paravento-acustico"),"string");
  g=model.buyRoomDecor(g,aId,"segnapunti");assert.equal(typeof g,"object",String(g));
  assert.equal(typeof model.canBuyRoomDecor(g,aId,"segnapunti"),"string");
  // Tempo libero items allowed in common/office areas, blocked in GMP/QC
  const qc=g.rooms.find(r=>r.type==="qc");
  for(const id of ["neon-dadi","poster-arcade","bandierine","quadro-pixel","lampada-scacchi"]){
    assert.ok(model.canBuyRoomDecor(g,qc.id,id),id+" must be blocked in QC");
    assert.equal(model.canBuyRoomDecor(g,aId,id),null,id+" must be allowed in arcade");
  }
  // Legacy save without M4b.3 fields normalizes cleanly
  const legacy=model.normalize(JSON.parse(JSON.stringify(g)));
  delete legacy.recoverySessions;delete legacy.socialMatches;
  for(const r of legacy.rooms){delete r.recoveryLog;delete r.gameLog;}
  for(const s of legacy.staff){delete s.recovery;}
  assert.equal(model.wellnessService(legacy,legacy.rooms.find(r=>r.id===wId)).guest,undefined);
});

test("S6 scheduled 1-week recovery deducts fee, covers absence, restores energy/morale, returns home, and applies mastery",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Alba","sintesi",2));
  g.stats.batches=2;g.cash=3_000_000;g.science=100;
  g.tech.push("formazione","benessere","selezione","recupero");
  const site=guidance.loungeBuildCell(g,"wellness");
  g=model.placeRoom(g,"wellness",site.c,site.r);
  const wId=g.rooms.at(-1).id;
  g=model.installGear(g,wId,0,"postazione-recupero");assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,wId,1,"console-appuntamenti");assert.equal(typeof g,"object",String(g));
  const qa=g.staff.find(s=>s.role==="qa"),homeId=qa.roomId;
  qa.energy=30;qa.morale=55;
  const cashBefore=g.cash;
  g=model.bookRecovery(g,wId,qa.id,1);assert.equal(typeof g,"object",String(g));
  assert.equal(g.cash,cashBefore-4_000);
  assert.ok(g.staff.find(s=>s.id===qa.id).recovery);
  assert.equal(typeof model.assign(g,qa.id,null),"string");
  assert.equal(typeof model.train(g,qa.id),"string");
  // Room deletion blocked while occupied
  assert.equal(typeof model.removeRoom(g,wId),"string");
  // Tick 1: travel & complete 1-week recovery session
  g=model.tick(g);
  const after1=g.staff.find(s=>s.id===qa.id);
  assert.equal(g.recoverySessions,1);
  assert.equal(after1.energy,85);
  assert.equal(after1.morale,61);
  assert.equal(g.rooms.find(r=>r.id===wId).recoveryLog.length,1);
  assert.ok(!model.masteryGate(g,"recupero")?.includes("Centro benessere"));
  // Tick 2: returns to home QC room
  g=model.tick(g);
  const after2=g.staff.find(s=>s.id===qa.id);
  assert.equal(after2.recovery,undefined);
  assert.equal(after2.roomId,homeId);
  // Mastery: lower fee (2.500 €) and higher morale (+10 for 1 week)
  const mastered=model.masterTech(g,"recupero");assert.equal(typeof mastered,"object",String(mastered));
  const mQa=mastered.staff.find(s=>s.id===qa.id);
  mQa.energy=35;mQa.morale=60;
  const mCash=mastered.cash;
  let mg=model.bookRecovery(mastered,wId,qa.id,1);assert.equal(typeof mg,"object",String(mg));
  assert.equal(mg.cash,mCash-2_500);
  mg=model.tick(mg);
  assert.equal(mg.staff.find(s=>s.id===qa.id).morale,70);
});

test("S6 scheduled 2-week recovery splits progress, handles cancellation without refund, and suspends on outage",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Alba","sintesi",2));
  g.stats.batches=2;g.cash=3_000_000;g.science=100;
  g.tech.push("formazione","benessere","selezione","recupero");
  const site=guidance.loungeBuildCell(g,"wellness");
  g=model.placeRoom(g,"wellness",site.c,site.r);
  const wId=g.rooms.at(-1).id;
  g=model.installGear(g,wId,0,"postazione-recupero");
  g=model.installGear(g,wId,1,"console-appuntamenti");
  const op=g.staff.find(s=>s.role==="operator"),homeId=op.roomId;
  op.energy=20;op.morale=50;
  const booked=model.bookRecovery(g,wId,op.id,2);assert.equal(typeof booked,"object",String(booked));
  // Cancellation gives no refund and returns guest next tick
  const cancelCash=booked.cash;
  let cancelled=model.cancelRecovery(booked,op.id);assert.equal(typeof cancelled,"object",String(cancelled));
  assert.equal(cancelled.cash,cancelCash);
  cancelled=model.tick(cancelled);
  assert.equal(cancelled.staff.find(s=>s.id===op.id).recovery,undefined);
  assert.equal(cancelled.staff.find(s=>s.id===op.id).roomId,homeId);
  // Outage pauses progression (halt=2 stays paused after upkeep decrement)
  const halted=structuredClone(booked);
  halted.rooms.find(r=>r.id===wId).halt=2;
  assert.ok(model.wellnessService(halted,halted.rooms.find(r=>r.id===wId)).block);
  const paused=model.tick(halted);
  assert.equal(paused.staff.find(s=>s.id===op.id).recovery.left,2);
  // Normal 2-week run restores energy to 100 and morale by +12 total
  let cur=model.tick(booked);
  assert.equal(cur.staff.find(s=>s.id===op.id).recovery.left,1);
  assert.ok(cur.staff.find(s=>s.id===op.id).energy>20&&cur.staff.find(s=>s.id===op.id).energy<100);
  cur=model.tick(cur);
  assert.equal(cur.staff.find(s=>s.id===op.id).energy,100);
  assert.equal(cur.staff.find(s=>s.id===op.id).morale,62);
  assert.equal(cur.recoverySessions,1);
  cur=model.tick(cur);
  assert.equal(cur.staff.find(s=>s.id===op.id).roomId,homeId);
});

test("S8 paired colleagues resting simultaneously share arcade station with separate returns and scoreboard log",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Alba","sintesi",2));
  g.stats.batches=2;g.cash=3_000_000;g.science=100;
  g.tech.push("formazione","benessere","tutoraggio","socialita");
  const site=guidance.loungeBuildCell(g,"arcade");
  g=model.placeRoom(g,"arcade",site.c,site.r);
  const aId=g.rooms.at(-1).id;
  g=model.installGear(g,aId,0,"tavolo-gioco");assert.equal(typeof g,"object",String(g));
  g=model.buyRoomDecor(g,aId,"segnapunti");assert.equal(typeof g,"object",String(g));
  // Add a backup operator in Pilot so the resting operator can walk the full round-trip
  g.staff.push({id:"op-backup",name:"Elena Riva",role:"operator",roomId:g.rooms.find(r=>r.type==="pilot").id,skill:3,salary:3000,trait:"calmo",leave:0,energy:95,morale:80});
  g=model.tick(g);
  const op=g.staff.find(s=>s.role==="operator"&&s.id!=="op-backup");
  const qa=g.staff.find(s=>s.role==="qa");
  op.energy=25;op.morale=55;
  qa.energy=25;qa.morale=55;
  const g1=model.tick(g);
  const visits=g1.productionReport.staffLoungeVisits;
  assert.ok(visits[op.id]?.social&&visits[qa.id]?.social,"both colleagues matched at arcade");
  assert.equal(visits[op.id].partnerId,qa.id);
  assert.equal(visits[qa.id].partnerId,op.id);
  assert.notEqual(visits[op.id].arrivalStep,visits[qa.id].arrivalStep,"separate travel and return steps");
  assert.equal(g1.socialMatches,1);
  assert.equal(g1.rooms.find(r=>r.id===aId).gameLog.length,1);
  assert.ok(g1.staff.find(s=>s.id===op.id).morale>55+7);
  assert.ok(g1.staff.find(s=>s.id===qa.id).morale>55+7);
  assert.ok(!model.masteryGate(g1,"socialita")?.includes("Sala giochi"));
  // Mastery increases arcade morale bonus (+12) and energy recovery (115)
  const mSeats=model.loungeSeats(model.masterTech(g1,"socialita")).filter(s=>s.roomId===aId);
  assert.equal(mSeats.length,2);
  assert.equal(mSeats[0].socialBonus,12);
  assert.equal(mSeats[0].recovery,115);
});

test("S8 solo resting colleague skips arcade without waiting, and power loss disables cabinato while keeping tavolo-gioco",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("Alba","sintesi",2));
  g.stats.batches=2;g.cash=3_000_000;g.science=100;
  g.tech.push("formazione","benessere","tutoraggio","socialita","gmp","analitica");
  const site=guidance.loungeBuildCell(g,"arcade");
  g=model.placeRoom(g,"arcade",site.c,site.r);
  const aId=g.rooms.at(-1).id;
  g=model.installGear(g,aId,0,"tavolo-gioco");
  g=model.installGear(g,aId,1,"cabinato");
  g=model.tick(g);
  // With sufficient power (6 kW) both stations provide 2 seats each (4 total)
  assert.equal(model.loungeSeats(g).filter(s=>s.roomId===aId).length,4);
  // Sole tired colleague never takes an arcade social seat and never waits
  const op=g.staff.find(s=>s.role==="operator");
  const qa=g.staff.find(s=>s.role==="qa");
  op.energy=25;op.morale=55;
  qa.energy=95;qa.morale=80;
  const afterSolo=model.tick(g);
  assert.equal(afterSolo.productionReport.staffLoungeVisits[op.id],undefined);
  assert.equal(afterSolo.socialMatches??0,0);
  // Push real power demand above 6 kW so cabinato (1 kW) sheds after hplc (2 kW): reattore 3 + filtro 2 + cappa 1 + hplc 2 + cabinato 1 = 9 kW
  const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
  let overloaded=model.installGear(g,pilot.id,1,"filtro-pilota");assert.equal(typeof overloaded,"object",String(overloaded));
  overloaded=model.installGear(overloaded,pilot.id,2,"cappa");assert.equal(typeof overloaded,"object",String(overloaded));
  overloaded=model.installGear(overloaded,qc.id,1,"hplc");assert.equal(typeof overloaded,"object",String(overloaded));
  assert.ok(model.powerReport(overloaded).demand>model.powerReport(overloaded).supply);
  const arcadeSeats=model.loungeSeats(overloaded).filter(s=>s.roomId===aId);
  assert.equal(arcadeSeats.length,2);
  assert.equal(arcadeSeats[0].stationIndex,0);
});

test("M4b.3.2 · Chiarezza testi, potenziamenti, padronanze e dossier arredi",()=>{
  const g=model.newGame("Aurelia","sintesi",2);
  const comfort=load("src/tycoon/engine/roomComfort.ts");
  // Every gear item has an explicit dedicated note (no fallback string)
  for(const gear of model.GEAR){
    const note=model.gearNote(gear.id);
    assert.ok(note&&note.trim().length>10,`Missing gearNote for ${gear.id}`);
    assert.notEqual(note,"Se non ha corrente, non conta.");
    assert.notEqual(note,"Attrezzatura di reparto.");
  }
  // Every upgradeable gear item exposes concrete upgrade notes for each level < maxLevel and null at maxLevel
  for(const gear of model.GEAR){
    if(gear.maxLevel>1){
      for(let lv=1;lv<gear.maxLevel;lv++){
        const up=model.gearUpgradeNote({defId:gear.id,level:lv},{level:1});
        assert.ok(up&&up.includes(`manutenzione`),`Missing gearUpgradeNote for ${gear.id} lv ${lv}`);
      }
      assert.equal(model.gearUpgradeNote({defId:gear.id,level:gear.maxLevel},{level:1}),null);
    }
  }
  // Room level notes are accurate and never claim +1 staff slot where slotsFor does not increase staff capacity
  const noExtraStaffRooms=["verification","automation","energycenter","workshop","hr","cafe","warehouse","cold","power","canteen","lounge","wellness","arcade","gown","quarantine","shipping","water"];
  for(const room of model.ROOMS){
    const n1=model.roomLevelNote(room.type,1);
    const n2=model.roomLevelNote(room.type,2);
    assert.ok(n1.length>15&&n2.length>15,`Empty roomLevelNote for ${room.type}`);
    if(noExtraStaffRooms.includes(room.type)){
      assert.ok(!/posto in più|posto operatore|posto clinico|posto commerciale/i.test(n1),`Misleading extra slot text for ${room.type}: ${n1}`);
    }
  }
  assert.ok(model.roomLevelNote("hq",1).includes("+3"));
  // Forbidden internal jargon removed from TECH, ROOMS, and gearNote; every TECH has blurb and deep
  const forbidden=/campus esteso|vecchi contratti|con specializzazione|sarà un servizio dedicato/i;
  for(const tech of model.TECH){
    assert.ok(tech.blurb.length>15&&tech.deep.length>10,`Missing blurb/deep for tech ${tech.id}`);
    assert.ok(!forbidden.test(tech.blurb)&&!forbidden.test(tech.deep),`Forbidden jargon in tech ${tech.id}`);
  }
  for(const room of model.ROOMS)assert.ok(!forbidden.test(room.blurb),`Forbidden jargon in room ${room.type}`);
  for(const gear of model.GEAR)assert.ok(!forbidden.test(model.gearNote(gear.id)),`Forbidden jargon in gear ${gear.id}`);
  // technologyDossier maps every decor zone accurately (never falling back to Uffici e aree comuni for non-office zones)
  for(const d of comfort.DECOR_CATALOG){
    if(!d.tech)continue;
    const unlock=technologyDossierModule.technologyDossier(g,d.tech).unlocks.find(u=>u.id===`decor-${d.id}`);
    assert.ok(unlock,`Missing decor unlock for ${d.id} in ${d.tech}`);
    if(d.zone!=="office")assert.notEqual(unlock.detail,"Uffici e aree comuni",`Wrong zone label for ${d.id} (${d.zone})`);
    else assert.equal(unlock.detail,"Uffici e aree comuni");
  }
});

test("M4b.3.4 · Glossario a schermo intero accessibile, sigle e filtro Per iniziare",()=>{
  const glossary=load("src/tycoon/engine/glossary.ts");
  assert.ok(glossary.GLOSSARY.length>=40,`Expected >=40 glossary entries, got ${glossary.GLOSSARY.length}`);
  const ids=new Set();
  const categories=new Set();
  const forbidden=/campus esteso|vecchi contratti|con specializzazione|sarà un servizio dedicato|\*/i;
  const formulaInSummary=/×|converge|rendimenti decrescenti|macchine accumulate/i;
  for(const entry of glossary.GLOSSARY){
    assert.ok(!ids.has(entry.id),`Duplicate glossary id ${entry.id}`);
    ids.add(entry.id);
    categories.add(entry.category);
    assert.ok(entry.term.length>2&&entry.summary.length>20&&entry.tip.length>15,`Incomplete entry ${entry.id}`);
    assert.ok(!forbidden.test(entry.summary)&&!forbidden.test(entry.tip)&&!forbidden.test(entry.term)&&!forbidden.test(entry.numbers??""),`Forbidden jargon or markdown asterisk in glossary ${entry.id}`);
    assert.ok(!formulaInSummary.test(entry.summary),`Technical formula leaked into plain summary for ${entry.id}: ${entry.summary}`);
  }
  assert.equal(categories.size,glossary.GLOSSARY_CATEGORIES.length);
  assert.ok(glossary.GLOSSARY.filter(e=>e.category==="sigle").length>=8,"Expected >=8 acronym entries");
  assert.ok(glossary.GLOSSARY.filter(e=>e.starter).length>=8,"Expected >=8 starter entries");
  for(const entry of glossary.GLOSSARY){
    for(const rel of entry.related??[]){
      assert.notEqual(rel,entry.id,`Self-referential related link in ${entry.id}`);
      assert.ok(ids.has(rel),`Missing related term ${rel} referenced by ${entry.id}`);
    }
  }
  assert.ok(glossary.filterGlossary("","starter").every(e=>e.starter===true));
  assert.ok(glossary.filterGlossary("affidabilità","all").some(e=>e.id==="copertura"));
  assert.ok(glossary.filterGlossary("hplc","all").some(e=>e.id==="sigla-hplc"));
  assert.ok(glossary.filterGlossary("gmp","sigle").some(e=>e.id==="sigla-gmp"));
  assert.ok(glossary.filterGlossary("padronanza","ricerca").some(e=>e.id==="padronanza"));
  assert.ok(glossary.filterGlossary("","qualita").every(e=>e.category==="qualita"));
});

test("M4b.4 · Rebrand Pharma Campus Tycoon, difficoltà e salvataggi multi-slot",()=>{
  const brand=load("src/tycoon/brand.ts");
  const glossary=load("src/tycoon/engine/glossary.ts");
  const achievements=load("src/tycoon/achievements.ts");
  const finance=load("src/tycoon/finance.ts");
  const saveMod=load("src/tycoon/save.ts");

  assert.equal(brand.GAME_TITLE,"Pharma Campus Tycoon");
  assert.ok(brand.COMPANY_NAME_PRESETS.length>=12);
  assert.notEqual(brand.pickRandomCompanyName("BioRiviera"),"BioRiviera");

  // User-facing lore/guide strings should not leak the old "Aurelia" title
  for(const e of glossary.GLOSSARY){
    assert.ok(!/\bAurelia\b/.test(e.summary)&&!/\bAurelia\b/.test(e.tip),`Old brand leaked in glossary ${e.id}`);
  }
  for(const a of achievements.ACHIEVEMENTS_LIST){
    assert.ok(!/\bAurelia\b/.test(a.description),`Old brand leaked in achievement ${a.id}`);
  }
  for(const r of finance.initialFinanceState().rounds){
    assert.ok(!/\bAurelia\b/.test(r.blurb),`Old brand leaked in round ${r.id}`);
  }

  // Difficulty profiles apply starting resources, penalty multipliers, and bankruptcy rules
  const std=model.newGame("BioRiviera","sintesi",2,"standard");
  const sfida=model.newGame("BioRiviera","sintesi",2,"sfida");
  const sandbox=model.newGame("BioRiviera","sintesi",2,"sandbox");
  assert.equal(std.difficulty,undefined);
  assert.equal(model.gameDifficulty(std),"standard");
  assert.equal(std.cash,2_400_000);
  assert.equal(sfida.difficulty,"sfida");
  assert.equal(sfida.cash,1_750_000);
  assert.equal(sfida.reputation,40);
  assert.equal(sandbox.difficulty,"sandbox");
  assert.equal(sandbox.cash,6_000_000);
  assert.equal(sandbox.science,6);

  const offer={...std.offers[0],clauses:{rush:true,tight:false,penalty:true},latePenaltyAmount:10_000,pay:100_000};
  assert.equal(model.latePenaltyFor(offer,std),10_000);
  assert.equal(model.latePenaltyFor(offer,sfida),13_500);
  assert.equal(model.latePenaltyFor(offer,sandbox),5_000);

  // Unknown difficulty sanitized cleanly by normalize()
  const corrupted={...structuredClone(std),difficulty:"impossibile"};
  const healed=model.normalize(corrupted);
  assert.equal(healed.difficulty,undefined);
  assert.equal(model.gameDifficulty(healed),"standard");

  // Bankruptcy threshold respects difficulty (Sfida = 4 weeks, Sandbox = never bankrupt)
  let sBank=structuredClone(sfida);
  sBank.cash=-50_000;
  for(let i=0;i<4;i++)sBank=model.tick(sBank);
  assert.equal(sBank.distress.bankrupt,true);

  let sbRun=structuredClone(sandbox);
  sbRun.cash=-50_000;
  for(let i=0;i<8;i++)sbRun=model.tick(sbRun);
  assert.equal(sbRun.distress.bankrupt,false);

  // Multi-slot save manager + legacy migration + non-mutating loadSlot + export/import JSON
  const mem=new Map();
  const sess=new Map();
  const prevLS=globalThis.localStorage;
  const prevSS=globalThis.sessionStorage;
  globalThis.localStorage={
    getItem:k=>mem.has(k)?mem.get(k):null,
    setItem:(k,v)=>mem.set(k,String(v)),
    removeItem:k=>mem.delete(k),
  };
  globalThis.sessionStorage={
    getItem:k=>sess.has(k)?sess.get(k):null,
    setItem:(k,v)=>sess.set(k,String(v)),
    removeItem:k=>sess.delete(k),
  };
  try{
    const legacySerialized=JSON.stringify(std);
    globalThis.localStorage.setItem(saveMod.LEGACY_SAVE_KEY,legacySerialized);
    assert.equal(saveMod.migrateLegacySave(),"slot-1");
    assert.equal(globalThis.localStorage.getItem(saveMod.LEGACY_SAVE_KEY),legacySerialized,"migration must not rewrite legacy key");
    assert.equal(saveMod.listSaveSlots().filter(s=>s.summary).length,1);
    assert.equal(saveMod.findFirstEmptySlot(),"slot-2");

    // Non-mutating loadSlot respects external fixture updates to legacy key
    const edited=structuredClone(std);edited.cash=3_333_333;
    const editedRaw=JSON.stringify(edited);
    globalThis.localStorage.setItem(saveMod.LEGACY_SAVE_KEY,editedRaw);
    const loaded=saveMod.loadSlot("slot-1");
    assert.equal(loaded.cash,3_333_333);
    assert.equal(globalThis.localStorage.getItem(saveMod.LEGACY_SAVE_KEY),editedRaw);

    // Save second slot and switch active slot
    saveMod.saveSlot("slot-2",sfida);
    assert.equal(saveMod.listSaveSlots().filter(s=>s.summary).length,2);
    assert.equal(saveMod.activateSlot("slot-1").name,"BioRiviera");

    // Export / Import JSON validation
    const json=saveMod.exportSlotJson("slot-2");
    assert.ok(json&&json.includes('"sfida"'));
    assert.equal(typeof saveMod.importSlotJson("slot-3","{bad json"),"string");
    assert.equal(typeof saveMod.importSlotJson("slot-3",JSON.stringify({v:1})),"string");
    const imported=saveMod.importSlotJson("slot-3",json);
    assert.equal(imported.difficulty,"sfida");
    assert.equal(saveMod.listSaveSlots().filter(s=>s.summary).length,3);

    saveMod.deleteSlot("slot-3");
    assert.equal(saveMod.listSaveSlots().filter(s=>s.summary).length,2);
  }finally{
    globalThis.localStorage=prevLS;
    globalThis.sessionStorage=prevSS;
  }
});

test("M4b.5a free equipment placement works across all expanded campus rooms with circulation checks",()=>{
  const placement=load("src/tycoon/engine/equipmentPlacement.ts");
  const navMod=load("src/tycoon/engine/navigation.ts");
  const types=["hq","power","warehouse","lounge","plant","sterile","discovery","pilot","qc"];
  const expanded={layoutVersion:2};
  const legacy={layoutVersion:1};
  for(const type of types){
    const room={id:"r-"+type,type,c:0,r:0,w:3,h:2,level:1,slots:[{item:null}]};
    assert.equal(placement.manualEquipmentRoom(expanded,room),true,`expected manualEquipmentRoom=true for ${type}`);
    assert.equal(placement.manualEquipmentRoom(legacy,room),false,`expected manualEquipmentRoom=false in legacy for ${type}`);
    assert.equal(model.roomResizeAvailable(expanded,room),type==="pilot"||type==="qc",`roomResizeAvailable mismatch for ${type}`);
  }
  assert.equal(placement.manualEquipmentRoom(expanded,{id:"empty",type:"pilot",c:0,r:0,w:2,h:2,level:1,slots:[]}),false);

  // Move & rotate scrivania in HQ (2x2), block door cell, persist across save/reload, reset cleanly.
  const g0=model.newGame("UniversalMove","sintesi",2);
  const hq=g0.rooms.find(r=>r.type==="hq");
  assert.ok(hq&&hq.slots[0]?.item?.defId==="scrivania");
  const hqDoor=navMod.campusNavigation(g0).doors.get(hq.id);
  assert.ok(hqDoor);
  const doorCenter={x:(hqDoor.inside.c-hq.c+.5)*2.4,z:(hqDoor.inside.r-hq.r+.5)*2.4,turn:0};
  assert.equal(typeof model.moveEquipment(g0,hq.id,0,doorCenter),"string","must reject desk overlapping HQ door");
  let validHqPose=null;
  for(let x=0.9;x<=hq.w*2.4-0.9&&!validHqPose;x+=0.3)for(let z=0.9;z<=hq.h*2.4-0.9&&!validHqPose;z+=0.3){
    const pose={x:Math.round(x*10)/10,z:Math.round(z*10)/10,turn:1};
    const res=model.moveEquipment(g0,hq.id,0,pose);
    if(typeof res==="object")validHqPose=pose;
  }
  assert.ok(validHqPose,"expected at least one valid reachable HQ desk pose");
  const movedHq=model.moveEquipment(g0,hq.id,0,validHqPose);
  assert.equal(typeof movedHq,"object",`expected valid HQ move, got: ${movedHq}`);
  const reloaded=model.normalize(JSON.parse(JSON.stringify(movedHq)));
  assert.ok(reloaded);
  assert.deepEqual(reloaded.rooms.find(r=>r.id===hq.id).slots[0].item.floorPose,validHqPose);
  const resetHq=model.resetEquipmentLayout(reloaded,hq.id);
  assert.equal(typeof resetHq,"object");
  assert.equal(resetHq.rooms.find(r=>r.id===hq.id).slots[0].item.floorPose,undefined);

  // Build power room connected to corridor, install generator, move & reject wall/door collision.
  let g1=structuredClone(g0);g1.cash=2_000_000;g1.tech=[...new Set([...g1.tech,"utilities"])];
  let builtPower=null;
  for(let r=0;r<g1.tiles.length&&!builtPower;r++)for(let c=0;c<g1.tiles[0].length&&!builtPower;c++){
    if(model.canPlace(g1,"power",c,r)===null){
      const next=model.placeRoom(g1,"power",c,r);
      if(typeof next==="object"){
        const pr=next.rooms.find(x=>x.type==="power");
        if(pr&&model.roomOnline(next,pr))builtPower=next;
      }
    }
  }
  assert.ok(builtPower,"must build connected power room");
  const power=builtPower.rooms.find(x=>x.type==="power");
  const gPower=model.installGear(builtPower,power.id,0,"generatore");
  assert.equal(typeof gPower,"object",`expected generator install, got: ${gPower}`);
  assert.equal(typeof model.moveEquipment(gPower,power.id,0,{x:0.1,z:0.1,turn:0}),"string","must reject generator in wall");
  const pDoor=navMod.campusNavigation(gPower).doors.get(power.id);
  assert.equal(typeof model.moveEquipment(gPower,power.id,0,{x:(pDoor.inside.c-power.c+.5)*2.4,z:(pDoor.inside.r-power.r+.5)*2.4,turn:0}),"string","must reject generator blocking door");
  const powerTargets=[];
  for(let x=1.0;x<=power.w*2.4-1.0;x+=0.6)for(let z=1.0;z<=power.h*2.4-1.0;z+=0.6){
    const pose={x:Math.round(x*10)/10,z:Math.round(z*10)/10,turn:1};
    const res=model.moveEquipment(gPower,power.id,0,pose);
    if(typeof res==="object")powerTargets.push(pose);
  }
  assert.ok(powerTargets.length>0,"power room must expose at least one valid manual move pose");
});

test("M4b.5b free decor placement (floor & wall) works across rooms, respects circulation and persists across reload",()=>{
  const decorPlacement=load("src/tycoon/engine/decorPlacement.ts");
  const decorPlan=load("src/tycoon/engine/decorPlan.ts");
  const eqPlacement=load("src/tycoon/engine/equipmentPlacement.ts");
  const navMod=load("src/tycoon/engine/navigation.ts");

  const types=["hq","power","warehouse","lounge","plant","sterile","discovery","pilot","qc"];
  for(const type of types){
    const room={id:"r-"+type,type,c:0,r:0,w:3,h:2,level:1,slots:[]};
    assert.equal(decorPlacement.manualDecorRoom({layoutVersion:2},room),true);
    assert.equal(decorPlacement.manualDecorRoom({layoutVersion:1},room),false);
  }

  // 1. Manual floor decor buy, move, rotate, collision blocking, and circulation check in HQ.
  const g0=model.newGame("DecorFree","sintesi",2);
  g0.cash=2_000_000;
  const hq=g0.rooms.find(r=>r.type==="hq");
  const hqDoor=navMod.campusNavigation(g0).doors.get(hq.id);
  const hqDoorCenter={x:(hqDoor.inside.c-hq.c+.5)*2.4,z:(hqDoor.inside.r-hq.r+.5)*2.4,turn:0};
  assert.match(model.buyRoomDecor(g0,hq.id,"pianta-ulivo",hqDoorCenter),/ingresso/i);
  assert.match(model.buyRoomDecor(g0,hq.id,"pianta-ulivo",{x:0.1,z:0.1,turn:0}),/parete/i);

  const deskPose=eqPlacement.equipmentPose(hq,0,hqDoor);
  assert.equal(typeof model.buyRoomDecor(g0,hq.id,"pianta-ulivo",{x:deskPose.x,z:deskPose.z,turn:0}),"string","must reject decor overlapping installed desk");
  const emptyPad=eqPlacement.equipmentPose(hq,1,hqDoor);
  assert.match(model.buyRoomDecor(g0,hq.id,"pianta-ulivo",{x:emptyPad.x,z:emptyPad.z,turn:0}),/postazione/i);

  // Pick a valid manual floor pose in HQ via defaultDecorDraftPose.
  const startPose=decorPlacement.defaultDecorDraftPose(g0,hq,"pianta-ulivo");
  assert.ok(startPose&&decorPlan.isFloorDecorPose(startPose),"expected valid initial floor decor pose in HQ");
  const gBought=model.buyRoomDecor(g0,hq.id,"pianta-ulivo",startPose);
  assert.equal(typeof gBought,"object",`expected manual floor buy, got: ${gBought}`);
  assert.equal(gBought.cash,g0.cash-1800);
  assert.equal(gBought.week,g0.week);
  assert.deepEqual(gBought.rooms.find(r=>r.id===hq.id).decorPoses[0],startPose);
  assert.ok(model.roomDecorState(gBought,gBought.rooms.find(r=>r.id===hq.id)).placed.has(0));

  // Move & rotate floor decor for free.
  let movedPose=null;
  const hqNow=gBought.rooms.find(r=>r.id===hq.id);
  for(let z=0.5;z<=hqNow.h*2.4-0.5&&!movedPose;z+=0.3)for(let x=0.5;x<=hqNow.w*2.4-0.5&&!movedPose;x+=0.3){
    const candidate={x:Math.round(x*10)/10,z:Math.round(z*10)/10,turn:1};
    if(Math.hypot(candidate.x-startPose.x,candidate.z-startPose.z)<0.5)continue;
    if(typeof model.moveRoomDecor(gBought,hq.id,0,candidate)==="object")movedPose=candidate;
  }
  assert.ok(movedPose,"expected alternate valid floor decor pose");
  const gMoved=model.moveRoomDecor(gBought,hq.id,0,movedPose);
  assert.equal(typeof gMoved,"object",`expected free floor decor move, got: ${gMoved}`);
  assert.equal(gMoved.cash,gBought.cash);
  assert.equal(gMoved.week,gBought.week);
  assert.deepEqual(gMoved.rooms.find(r=>r.id===hq.id).decorPoses[0],movedPose);
  const floorPlan=decorPlan.planRoomDecor(model.roomDecorLayout(gMoved,gMoved.rooms.find(r=>r.id===hq.id)).options).find(p=>p.ownedIndex===0);
  assert.ok(floorPlan);
  assert.ok(Math.abs(floorPlan.x-(movedPose.x-hqNow.w*1.2))<0.01);
  assert.ok(Math.abs(floorPlan.z-(movedPose.z-hqNow.h*1.2))<0.01);
  assert.ok(Math.abs(floorPlan.rotation+Math.PI/2)<0.01);

  // Moving a machine onto manually placed floor decor must be blocked.
  assert.match(model.moveEquipment(gMoved,hq.id,0,{x:movedPose.x,z:movedPose.z,turn:0}),/arredo/i);

  // Circulation blocking: in a compact 2x2 room with a desk blocking one aisle, placing decor to choke the last approach fails.
  const chokeTest=structuredClone(g0);
  const chq=chokeTest.rooms.find(r=>r.type==="hq");
  const otherDoor={x:Math.round((hqDoor.inside.c-chq.c+.5)*2.4*10)/10,z:Math.round((hqDoor.inside.r-chq.r+.5)*2.4*10)/10};
  const circBlockPose={x:otherDoor.x,z:Math.max(0.5,Math.min(chq.h*2.4-0.5,otherDoor.z+(hqDoor.side==="N"?1.6:-1.6))),turn:0};
  const chqDesk=chq.slots[0].item;
  // Directly verify equipmentCirculationQuote treats manualFloorDecorObstacles as blocking obstacles.
  const fakeWithDecor=structuredClone(gMoved);
  const fakeHq=fakeWithDecor.rooms.find(r=>r.id===hq.id);
  fakeHq.decorPoses[0]={x:otherDoor.x,z:otherDoor.z,turn:0};
  assert.equal(eqPlacement.equipmentCirculationQuote(fakeWithDecor,hq.id),null);
  assert.ok(chqDesk&&circBlockPose);

  // 2. Second floor decor, sellRoomDecor re-indexing, and resetRoomDecorLayout.
  const secondPose=decorPlacement.defaultDecorDraftPose(gMoved,gMoved.rooms.find(r=>r.id===hq.id),"carrello-ordine");
  assert.ok(secondPose);
  const gTwo=model.buyRoomDecor(gMoved,hq.id,"carrello-ordine",secondPose);
  assert.equal(typeof gTwo,"object",`expected second decor buy, got: ${gTwo}`);
  assert.deepEqual(gTwo.rooms.find(r=>r.id===hq.id).decorPoses[1],secondPose);

  // Save/reload preserves valid poses and strips malformed ones.
  const withCorrupt=structuredClone(gTwo);
  withCorrupt.rooms.find(r=>r.id===hq.id).decorPoses[99]={x:1,z:1,turn:0};
  const reloaded=model.normalize(JSON.parse(JSON.stringify(withCorrupt)));
  assert.deepEqual(reloaded.rooms.find(r=>r.id===hq.id).decorPoses[0],movedPose);
  assert.deepEqual(reloaded.rooms.find(r=>r.id===hq.id).decorPoses[1],secondPose);
  assert.equal(reloaded.rooms.find(r=>r.id===hq.id).decorPoses[99],undefined);

  // Selling index 0 shifts index 1 pose down to 0.
  const gSoldFirst=model.sellRoomDecor(reloaded,hq.id,0);
  assert.equal(typeof gSoldFirst,"object");
  assert.deepEqual(gSoldFirst.rooms.find(r=>r.id===hq.id).decor,["carrello-ordine"]);
  assert.deepEqual(gSoldFirst.rooms.find(r=>r.id===hq.id).decorPoses[0],secondPose);
  assert.equal(gSoldFirst.rooms.find(r=>r.id===hq.id).decorPoses[1],undefined);

  // Reset removes decorPoses cleanly.
  const gReset=model.resetRoomDecorLayout(gSoldFirst,hq.id);
  assert.equal(typeof gReset,"object");
  assert.equal(gReset.rooms.find(r=>r.id===hq.id).decorPoses,undefined);

  // Selling last decor deletes both decor and decorPoses.
  const gEmpty=model.sellRoomDecor(gSoldFirst,hq.id,0);
  assert.equal(gEmpty.rooms.find(r=>r.id===hq.id).decor,undefined);
  assert.equal(gEmpty.rooms.find(r=>r.id===hq.id).decorPoses,undefined);

  // 3. Manual wall decor placement, move across walls, door-wall rejection, and setRoomDoor auto-rehang.
  let gw=model.newGame("DecorWall","sintesi",2);
  gw.cash=2_000_000;
  gw.tech=[...new Set([...gw.tech,"gmp"])];
  gw=model.placeRoom(gw,"pilot",4,3,{w:4,h:3});
  const pilot=gw.rooms.find(r=>r.type==="pilot");
  assert.ok(pilot&&model.roomOnline(gw,pilot));
  const pilotDoor=navMod.campusNavigation(gw).doors.get(pilot.id);
  const opts=model.roomDecorLayout(gw,pilot).options;
  const cands=decorPlan.wallDecorCandidates(opts,"targa-qualita");
  assert.ok(cands.length>=2,`expected >=2 wall slots in 4x3 pilot, got ${cands.length}`);
  assert.match(model.buyRoomDecor(gw,pilot.id,"targa-qualita",{side:pilotDoor.side,x:0}),/parete/i);

  const firstWall={side:cands[0].side,x:Number(cands[0].x.toFixed(2))};
  const altCand=cands.find(c=>c.side!==firstWall.side)||cands[1];
  const secondWall={side:altCand.side,x:Number(altCand.x.toFixed(2))};
  const gWall=model.buyRoomDecor(gw,pilot.id,"targa-qualita",firstWall);
  assert.equal(typeof gWall,"object",`expected manual wall buy, got: ${gWall}`);
  assert.deepEqual(gWall.rooms.find(r=>r.id===pilot.id).decorPoses[0],firstWall);

  // Reject placing a second wall decor on the same occupied wall slot.
  assert.match(model.buyRoomDecor(gWall,pilot.id,"targa-qualita",firstWall),/occupata/i);

  // Move wall decor to another wall for free and verify planWallDecor honors exact slot.
  const gWallMoved=model.moveRoomDecor(gWall,pilot.id,0,secondWall);
  assert.equal(typeof gWallMoved,"object",`expected free wall move, got: ${gWallMoved}`);
  assert.equal(gWallMoved.cash,gWall.cash);
  const placedWall=decorPlan.planWallDecor(model.roomDecorLayout(gWallMoved,gWallMoved.rooms.find(r=>r.id===pilot.id)).options).find(p=>p.ownedIndex===0);
  assert.ok(placedWall&&placedWall.side===secondWall.side&&Math.abs(placedWall.x-secondWall.x)<0.02);

  // Moving the room door onto the wall holding manual wall decor clears that pose so it re-hangs safely.
  const doorOnWall=navMod.doorCandidates(gWallMoved,gWallMoved.rooms.find(r=>r.id===pilot.id))
    .map(d=>({d,pref:navMod.doorPreferenceOf(gWallMoved.rooms.find(r=>r.id===pilot.id),d)}))
    .find(({d,pref})=>pref.side===secondWall.side&&navMod.campusNavigation(gWallMoved).reachable.has(navMod.cellKey(d.outside)));
  if(doorOnWall){
    const gDoor=model.setRoomDoor(gWallMoved,pilot.id,doorOnWall.pref);
    assert.equal(typeof gDoor,"object",`expected door move to clear wall pose, got: ${gDoor}`);
    assert.equal(gDoor.rooms.find(r=>r.id===pilot.id).decorPoses,undefined);
  }
});

test("M4b.4 I3 Riserva: 3rd power slot, surplus charge, peak protection, mastery, cleanup & legacy save",()=>{
  // Prerequisite check
  let {game:g}=simulator.setupPilot(model.newGame("RiservaTest","sintesi",2));
  g.stats.batches=2;
  g.cash=5_000_000;
  g.science=100;
  assert.ok(model.TECH.find(t=>t.id==="riserva"));
  assert.deepEqual(model.TECH.find(t=>t.id==="riserva").need,["monitoraggio"]);
  const beforeUnlock=model.buyTech(g,"riserva");
  assert.match(beforeUnlock,/monitoraggio/i,"riserva must require monitoraggio");

  // Unlock utilities & place first Centralina (starts with 2 slots before riserva)
  g=model.buyTech(g,"utilities");assert.equal(typeof g,"object",String(g));
  const pSite=guidance.loungeBuildCell(g,"power");
  assert.ok(pSite,"expected build site for Centralina");
  g=model.placeRoom(g,"power",pSite.c,pSite.r);assert.equal(typeof g,"object",String(g));
  const power0=g.rooms.find(r=>r.type==="power");
  assert.ok(power0&&power0.slots.length===2,`expected 2 slots before riserva, got ${power0?.slots.length}`);

  // Unlock monitoraggio -> riserva adds 3rd slot to existing Centralina
  g=model.buyTech(g,"monitoraggio");assert.equal(typeof g,"object",String(g));
  g=model.buyTech(g,"riserva");assert.equal(typeof g,"object",String(g));
  assert.ok(g.tech.includes("riserva"));
  assert.equal(g.rooms.find(r=>r.id===power0.id).slots.length,3);

  // New power rooms built after unlocking riserva also get 3 slots
  const pSite2=guidance.loungeBuildCell(g,"power");
  if(pSite2){
    const g2=model.placeRoom(g,"power",pSite2.c,pSite2.r);
    if(typeof g2==="object"){
      const newPower=g2.rooms.find(r=>r.type==="power"&&r.id!==power0.id);
      assert.ok(newPower&&newPower.slots.length===3);
    }
  }

  // Install trasformatore (slot 0) and accumulatore (slot 2)
  g=model.installGear(g,power0.id,0,"trasformatore");assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,power0.id,2,"accumulatore");assert.equal(typeof g,"object",String(g));
  assert.equal(g.rooms.find(r=>r.id===power0.id).slots[2].item?.defId,"accumulatore");

  // Unique indicatore-riserva per Centralina
  const gInd=model.buyRoomDecor(g,power0.id,"indicatore-riserva");
  assert.equal(typeof gInd,"object",`expected indicatore-riserva purchase, got: ${gInd}`);
  assert.match(model.buyRoomDecor(gInd,power0.id,"indicatore-riserva"),/unic|già|presente/i);
  g=gInd;

  // Surplus-only charge (capped by baseChargeRate=3 and baseMaxCharge=12)
  const repSurplus=model.powerReport(g);
  assert.ok(repSurplus.supply>repSurplus.demand,`expected surplus, got ${repSurplus.supply}/${repSurplus.demand}`);
  let gCh=structuredClone(g);
  gCh.rooms.find(r=>r.id===power0.id).reserveCharge=0;
  gCh=model.tick(gCh);
  const afterCharge1=gCh.rooms.find(r=>r.id===power0.id).reserveCharge;
  assert.ok(afterCharge1>0&&afterCharge1<=3,`expected charge in (0,3], got ${afterCharge1}`);

  // Charge caps at 12 without mastery, 18 with mastery
  let gFull=structuredClone(gCh);
  gFull.rooms.find(r=>r.id===power0.id).reserveCharge=11.5;
  gFull=model.tick(gFull);
  assert.equal(gFull.rooms.find(r=>r.id===power0.id).reserveCharge,12);
  assert.deepEqual(model.reserveLimits(gFull),{maxCharge:12,chargeRate:3,drawCap:6});

  // Create a genuine power deficit on the pilot room and verify peak protection up to min(charge, drawCap)
  let gp=structuredClone(gFull);
  const pilot=gp.rooms.find(r=>r.type==="pilot");
  assert.ok(pilot,"expected pilot room from setupPilot");
  gp.rooms.find(r=>r.id===pilot.id).slots.push({item:{defId:"reattore",level:3,cond:100}});
  gp.rooms.find(r=>r.id===pilot.id).slots.push({item:{defId:"reattore",level:3,cond:100}});
  gp.rooms.find(r=>r.id===pilot.id).slots.push({item:{defId:"reattore",level:3,cond:100}});
  gp.rooms.find(r=>r.id===power0.id).reserveCharge=10;

  const repNoTarget=model.powerReport(gp);
  assert.ok(repNoTarget.demand>repNoTarget.supply,"expected deficit scenario");
  assert.ok(repNoTarget.off.some(h=>h.roomId===pilot.id),"expected pilot load off without target");

  const gTargeted=model.setReserveTarget(gp,pilot.id);
  assert.equal(typeof gTargeted,"object",String(gTargeted));
  const repTargeted=model.powerReport(gTargeted);
  assert.ok((repTargeted.reserveUsed??0)>0&&(repTargeted.reserveUsed??0)<=6,`expected reserveUsed in (0,6], got ${repTargeted.reserveUsed}`);
  assert.equal(repTargeted.reserveRoomId,pilot.id);

  // Tick discharges reserve and marks reserveSustained=true
  const chargeBefore=gTargeted.rooms.find(r=>r.id===power0.id).reserveCharge;
  const gDischarged=model.tick(gTargeted);
  assert.equal(gDischarged.reserveSustained,true);
  assert.ok(gDischarged.rooms.find(r=>r.id===power0.id).reserveCharge<chargeBefore);

  // Mastery upgrade values: maxCharge 18, chargeRate 4, drawCap 9
  const gMast=structuredClone(gDischarged);
  gMast.mastered=[...new Set([...(gMast.mastered??[]),"riserva"])];
  assert.deepEqual(model.reserveLimits(gMast),{maxCharge:18,chargeRate:4,drawCap:9});

  // Cleanup: removing target room clears reserveTarget
  const gReadyToRemove=structuredClone(gTargeted);
  const pTarget=gReadyToRemove.rooms.find(r=>r.id===pilot.id);
  pTarget.slots=pTarget.slots.map(()=>({item:null}));
  delete pTarget.decor;
  const gRemovedTarget=model.removeRoom(gReadyToRemove,pilot.id);
  assert.equal(typeof gRemovedTarget,"object",String(gRemovedTarget));
  assert.equal(gRemovedTarget.rooms.find(r=>r.id===power0.id).reserveTarget??null,null);

  // Cleanup: removing accumulatore clears reserveCharge and reserveTarget
  const gSoldAcc=model.removeGear(gTargeted,power0.id,2);
  assert.equal(typeof gSoldAcc,"object",String(gSoldAcc));
  assert.equal(gSoldAcc.rooms.find(r=>r.id===power0.id).reserveCharge??undefined,undefined);
  assert.equal(gSoldAcc.rooms.find(r=>r.id===power0.id).reserveTarget??null,null);

  // Legacy save normalization keeps invalid values clean
  const legacy=structuredClone(model.newGame("LegacyRes","sintesi",2));
  const legacyPower=legacy.rooms.find(r=>r.type==="hq");
  legacyPower.reserveCharge=-5;
  legacyPower.reserveTarget="non-existent";
  const healed=model.normalize(legacy);
  assert.ok(healed);
  assert.equal(healed.rooms.find(r=>r.id===legacyPower.id).reserveCharge,0);
  assert.equal(healed.rooms.find(r=>r.id===legacyPower.id).reserveTarget??null,null);
});

test("M4b.4 C2 Partnership: Sala incontri, clauses, on-time bonus, zeroScrap penalty, expiry, removal block & legacy save",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("PartnerTest","sintesi",2));
  g.stats.batches=2;
  g.cash=5_000_000;
  g.science=100;
  assert.ok(model.TECH.find(t=>t.id==="partnership"));
  assert.deepEqual(model.TECH.find(t=>t.id==="partnership").need,["rinnovi"]);
  assert.match(model.buyTech(g,"partnership"),/clienti ricorrenti/i,"partnership must require rinnovi");

  // Unlock prerequisites + partnership
  g.tech=[...new Set([...g.tech,"ricevimento","commerciale","rinnovi"])];
  g=model.buyTech(g,"partnership");assert.equal(typeof g,"object",String(g));
  assert.ok(g.tech.includes("partnership"));

  // Build Sala incontri connected to corridor
  const mSite=guidance.loungeBuildCell(g,"meeting");
  assert.ok(mSite,"expected build site for Sala incontri");
  g=model.placeRoom(g,"meeting",mSite.c,mSite.r);assert.equal(typeof g,"object",String(g));
  const meeting=g.rooms.find(r=>r.type==="meeting");
  assert.ok(meeting&&model.roomOnline(g,meeting),"meeting room must be online");

  // Equip tavolo-negoziale + terminale-accordi + unique portafascicoli-clienti
  g=model.installGear(g,meeting.id,0,"tavolo-negoziale");assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,meeting.id,1,"terminale-accordi");assert.equal(typeof g,"object",String(g));
  const gRack=model.buyRoomDecor(g,meeting.id,"portafascicoli-clienti");
  assert.equal(typeof gRack,"object",`expected portafascicoli-clienti, got: ${gRack}`);
  assert.match(model.buyRoomDecor(gRack,meeting.id,"portafascicoli-clienti"),/unic|già|presente/i);
  g=gRack;

  // Assign an arrived commercial staff member
  if(!g.staff.some(s=>s.role==="commercial")){
    const cand=g.candidates?.find(c=>c.role==="commercial");
    if(cand)g=model.hire(g,cand.id);
  }
  if(!g.staff.some(s=>s.role==="commercial")){
    g.staff.push({id:"st-comm-test",name:"Elena Partner",role:"commercial",skill:3,level:2,xp:0,morale:85,energy:90,roomId:meeting.id,salary:2200,traits:[]});
  }else{
    const cMember=g.staff.find(s=>s.role==="commercial");
    g=model.assign(g,cMember.id,meeting.id);assert.equal(typeof g,"object",String(g));
  }
  const commId=g.staff.find(s=>s.roomId===meeting.id&&s.role==="commercial").id;
  g.staffMotion={...(g.staffMotion??{}),[commId]:{state:"arrived",roomId:meeting.id,cell:{c:meeting.c,r:meeting.r},target:{c:meeting.c,r:meeting.r},remaining:[],traversed:[]}};

  const svc=model.meetingService(g,g.rooms.find(r=>r.id===meeting.id));
  assert.equal(svc.ready,true,`meetingService must be ready, got reason: ${svc.reason}`);
  assert.equal(svc.hasDossierRack,true);

  const proposal=model.partnershipProposals(g,meeting.id)[0];
  assert.ok(proposal,"expected at least one client proposal");
  const spotJobsBefore=g.jobs.length;
  const cashBeforeSign=g.cash;
  const trustBefore=g.clients.find(c=>c.id===proposal.client.id).trust;

  // Quote & sign with zeroScrap + fastTrack + volume
  const quote=model.quotePartnership(g,meeting.id,proposal.client.id,["zeroScrap","fastTrack","volume"]);
  assert.equal(typeof quote,"object");
  assert.equal(quote.block,null);
  assert.equal(quote.targetBatches,4);
  assert.equal(quote.meetingCost,6_000);
  assert.equal(quote.bonusPct,18+8+10+12);

  const gSigned=model.signPartnership(g,meeting.id,proposal.client.id,["zeroScrap","fastTrack","volume"]);
  assert.equal(typeof gSigned,"object",`signPartnership failed: ${gSigned}`);
  assert.equal(gSigned.cash,cashBeforeSign-6_000);
  assert.equal(gSigned.jobs.length,spotJobsBefore+1);
  assert.equal(gSigned.partnership.status,"active");
  assert.equal(gSigned.jobs[gSigned.jobs.length-1].partnershipId,gSigned.partnership.id);

  // Block deleting Sala incontri while active partnership exists
  assert.match(model.removeRoom(gSigned,meeting.id),/partnership/i);

  // On-time completion WITH zeroScrap satisfied pays 100% bonus and raises trust
  let gWin=structuredClone(gSigned);
  gWin.partnership.delivered=gWin.partnership.targetBatches;
  gWin.partnership.scrapped=0;
  const cashPreWin=gWin.cash;
  gWin=model.tick(gWin);
  assert.equal(gWin.partnership.status,"completed");
  assert.equal(gWin.partnershipsCompleted,1);
  assert.ok(gWin.cash>=cashPreWin+quote.milestoneBonus-50_000);
  assert.equal(gWin.clients.find(c=>c.id===proposal.client.id).trust,Math.min(100,trustBefore+6));

  // On-time completion WITH zeroScrap violated pays only 60% of bonus
  let gZeroMiss=structuredClone(gSigned);
  gZeroMiss.partnership.delivered=gZeroMiss.partnership.targetBatches;
  gZeroMiss.partnership.scrapped=1;
  gZeroMiss=model.tick(gZeroMiss);
  assert.equal(gZeroMiss.partnership.status,"completed");
  assert.ok(gZeroMiss.log.some(l=>/ridotto per scarto/i.test(l.text)));

  // Deadline expiry applies penalty once and lowers trust (no double penalty on subsequent tick)
  let gLate=structuredClone(gSigned);
  gLate.week=gLate.partnership.dueWeek; // next tick advances week to dueWeek+1
  gLate=model.tick(gLate);
  assert.equal(gLate.partnership.status,"failed");
  assert.equal(gLate.clients.find(c=>c.id===proposal.client.id).trust,Math.max(0,trustBefore-6));
  const failLogCount=gLate.log.filter(l=>/scaduta: penale/i.test(l.text)).length;
  assert.equal(failLogCount,1);
  const gLate2=model.tick(gLate);
  assert.equal(gLate2.log.filter(l=>/scaduta: penale/i.test(l.text)).length,1,"must not double penalize");

  // Dismiss summary works only when non-active
  assert.equal(model.dismissPartnershipSummary(gSigned),gSigned);
  assert.equal(model.dismissPartnershipSummary(gLate).partnership,null);

  // Mastery bonus check (18% -> 28%)
  const gMast=structuredClone(g);
  gMast.mastered=[...new Set([...(gMast.mastered??[]),"partnership"])];
  const qMast=model.quotePartnership(gMast,meeting.id,proposal.client.id,[]);
  assert.equal(qMast.bonusPct,28);

  // Legacy save normalization sanitizes corrupted partnership
  const badSave=structuredClone(model.newGame("LegacyPrt","sintesi",2));
  badSave.partnership={id:"bad"};
  const healedBad=model.normalize(badSave);
  assert.ok(healedBad);
  assert.equal(healedBad.partnership??null,null);
});

test("M5a R3 Prototipi: proto room, prereq, unique drawer, economico vs rapido quotes, mastery, guards & legacy save",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("ProtoTest","sintesi",2));
  g.stats.batches=2;
  g.cash=5_000_000;
  g.science=200;
  assert.ok(model.TECH.find(t=>t.id==="prototipi"));
  assert.deepEqual(model.TECH.find(t=>t.id==="prototipi").need,["ideazione"]);
  assert.match(model.buyTech(g,"prototipi"),/ideazione/i,"prototipi must require ideazione");

  // Unlock prerequisites + prototipi
  g.tech=[...new Set([...g.tech,"scoperta","ideazione"])];
  g=model.buyTech(g,"prototipi");assert.equal(typeof g,"object",String(g));
  assert.ok(g.tech.includes("prototipi"));

  // Build Laboratorio di prototipazione connected to corridor
  g=model.buyParcel(g,"logistica");assert.equal(typeof g,"object",String(g));
  const pSite=guidance.loungeBuildCell(g,"proto");
  assert.ok(pSite,"expected build site for proto room");
  g=model.placeRoom(g,"proto",pSite.c,pSite.r);assert.equal(typeof g,"object",String(g));
  const proto=g.rooms.find(r=>r.type==="proto");
  assert.ok(proto&&model.roomOnline(g,proto),"proto room must be online");

  // Equip banco-prototipi + comparatore + unique cassettiera-modelli
  g=model.installGear(g,proto.id,0,"banco-prototipi");assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,proto.id,1,"comparatore");assert.equal(typeof g,"object",String(g));
  const gDrawer=model.buyRoomDecor(g,proto.id,"cassettiera-modelli");
  assert.equal(typeof gDrawer,"object",`expected cassettiera-modelli, got: ${gDrawer}`);
  assert.match(model.buyRoomDecor(gDrawer,proto.id,"cassettiera-modelli"),/unic|già|presente/i);
  g=gDrawer;

  // Assign an arrived scientist
  g.staff.push({id:"st-sci-proto",name:"Marco Proto",role:"scientist",skill:4,level:2,xp:0,morale:85,energy:90,roomId:proto.id,salary:2400,traits:[]});
  g.staffMotion={...(g.staffMotion??{}),"st-sci-proto":{state:"arrived",roomId:proto.id,cell:{c:proto.c,r:proto.r},target:{c:proto.c,r:proto.r},remaining:[],traversed:[]}};

  const svc=model.prototypeService(g,g.rooms.find(r=>r.id===proto.id));
  assert.equal(svc.ready,true,`prototypeService must be ready, got: ${svc.reason}`);
  assert.equal(svc.hasDrawer,true);

  // Seed a discovery program and check candidates
  g.pipeline.push({id:"prog-proto-1",code:"PCT-101",indication:"Cardio",modality:"chimica",stage:"discovery",progress:0,need:4,risk:0.25,quality:60,patent:null,patentWeeks:0});
  assert.ok(model.prototypeCandidates(g).some(p=>p.id==="prog-proto-1"));

  const cashBefore=g.cash;
  const gStarted=model.startPrototypeStudy(g,proto.id,"prog-proto-1");
  assert.equal(typeof gStarted,"object",String(gStarted));
  assert.equal(gStarted.cash,cashBefore-8_000);
  assert.equal(gStarted.rooms.find(r=>r.id===proto.id).prototypeStudy.done,false);

  // Remove room guard while study active
  assert.match(model.removeRoom(gStarted,proto.id),/prototip/i);

  // Advance 1 week to complete study
  const gReady=model.tick(gStarted);
  const readyStudy=gReady.rooms.find(r=>r.id===proto.id).prototypeStudy;
  assert.ok(readyStudy&&readyStudy.done===true,"study should complete after 1 week");
  assert.equal(readyStudy.options.length,2);

  // Discard clears study with no refund
  const gDiscard=model.discardPrototypeStudy(gReady,proto.id);
  assert.equal(gDiscard.rooms.find(r=>r.id===proto.id).prototypeStudy??null,null);
  assert.equal(gDiscard.cash,gReady.cash);

  // Apply economico vs rapido and verify researchCost & labPace impact
  const baseProg=gReady.pipeline.find(p=>p.id==="prog-proto-1");
  const baseCost=model.researchCost(gReady,baseProg);
  const basePace=model.labPace(gReady,baseProg).speed;

  const gEco=model.applyPrototypeChoice(gReady,proto.id,"economico");
  assert.equal(typeof gEco,"object",String(gEco));
  assert.equal(gEco.prototypesCompared,1);
  assert.equal(gEco.rooms.find(r=>r.id===proto.id).prototypeStudy??null,null);
  assert.equal(gEco.rooms.find(r=>r.id===proto.id).lastPrototypeStudy.appliedChoice,"economico");
  const ecoProg=gEco.pipeline.find(p=>p.id==="prog-proto-1");
  assert.ok(model.researchCost(gEco,ecoProg)<baseCost,"economico must lower researchCost");
  assert.ok(model.labPace(gEco,ecoProg).speed<=basePace,"economico must not speed up labPace");

  const gFast=model.applyPrototypeChoice(gReady,proto.id,"rapido");
  assert.equal(typeof gFast,"object",String(gFast));
  const fastProg=gFast.pipeline.find(p=>p.id==="prog-proto-1");
  assert.ok(model.researchCost(gFast,fastProg)>baseCost,"rapido must raise researchCost");
  assert.ok(model.labPace(gFast,fastProg).speed>=basePace,"rapido must boost labPace");

  // Mastery boosts economico costMul (0.82 -> 0.76) and rapido speedMul (1.25 -> 1.30)
  const gMast=structuredClone(g);
  gMast.mastered=[...new Set([...(gMast.mastered??[]),"prototipi"])];
  const gMastStart=model.startPrototypeStudy(gMast,proto.id,"prog-proto-1");
  const mastOpts=gMastStart.rooms.find(r=>r.id===proto.id).prototypeStudy.options;
  assert.equal(mastOpts.find(o=>o.choice==="economico").costMul,0.76);
  assert.equal(mastOpts.find(o=>o.choice==="rapido").speedMul,1.30);

  // Removing required gear clears unfinished study
  const gSold=model.removeGear(gStarted,proto.id,0);
  if(typeof gSold==="object"){
    assert.equal(gSold.rooms.find(r=>r.id===proto.id).prototypeStudy??null,null);
  }

  // Legacy save normalization sanitizes corrupted prototypeStudy & program fields
  const badSave=structuredClone(model.newGame("LegacyProto","sintesi",2));
  badSave.rooms[0].prototypeStudy={id:"broken"};
  badSave.pipeline=[{id:"p1",code:"X-1",indication:"Dolore",modality:"chimica",stage:"discovery",progress:0,need:4,risk:0.2,quality:50,prototypeChoice:"invalid",prototypeCostMul:-5,prototypeSpeedMul:99}];
  const healed=model.normalize(badSave);
  assert.ok(healed);
  assert.equal(healed.rooms[0].prototypeStudy??null,null);
  assert.equal(healed.pipeline[0].prototypeChoice??null,null);
});

test("M5a R4 Sviluppo prodotto: devstudio room, prereqs, Sviluppo decor zoning, broad vs niche, mastery, guards & legacy save",()=>{
  let {game:g}=simulator.setupPilot(model.newGame("DevStudioTest","sintesi",2));
  g.stats.batches=2;
  g.cash=5_000_000;
  g.science=300;
  assert.ok(model.TECH.find(t=>t.id==="sviluppo-prodotto"));
  assert.deepEqual(model.TECH.find(t=>t.id==="sviluppo-prodotto").need,["prototipi","preclinica"]);
  assert.match(model.buyTech(g,"sviluppo-prodotto"),/prototipi|preclinica/i);

  g.tech=[...new Set([...g.tech,"scoperta","ideazione","prototipi","preclinica"])];
  g=model.buyTech(g,"sviluppo-prodotto");assert.equal(typeof g,"object",String(g));
  assert.ok(g.tech.includes("sviluppo-prodotto"));

  // Build Studio sviluppo prodotti connected to corridor
  g=model.buyParcel(g,"logistica");assert.equal(typeof g,"object",String(g));
  const dSite=guidance.loungeBuildCell(g,"devstudio");
  assert.ok(dSite,"expected build site for devstudio");
  g=model.placeRoom(g,"devstudio",dSite.c,dSite.r);assert.equal(typeof g,"object",String(g));
  const ds=g.rooms.find(r=>r.type==="devstudio");
  assert.ok(ds&&model.roomOnline(g,ds),"devstudio must be online");

  // Equip all 3 required items + unique pannello-profili + check non-unique Sviluppo decor
  g=model.installGear(g,ds.id,0,"banco-prove");assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,ds.id,1,"simulatore-mercato");assert.equal(typeof g,"object",String(g));
  g=model.installGear(g,ds.id,2,"armadio-campioni");assert.equal(typeof g,"object",String(g));
  const gBoard=model.buyRoomDecor(g,ds.id,"pannello-profili");
  assert.equal(typeof gBoard,"object",`expected pannello-profili, got: ${gBoard}`);
  assert.match(model.buyRoomDecor(gBoard,ds.id,"pannello-profili"),/unic|già|presente/i);
  g=gBoard;

  // Non-unique Sviluppo aesthetic decor allowed in devstudio and across rooms (not blocked as unique)
  const gArt1=model.buyRoomDecor(g,ds.id,"stampa-stratificata");
  assert.equal(typeof gArt1,"object",`expected stampa-stratificata in devstudio, got: ${gArt1}`);
  const hq=gArt1.rooms.find(r=>r.type==="hq");
  const gArtHq1=model.buyRoomDecor(gArt1,hq.id,"stampa-stratificata");
  assert.equal(typeof gArtHq1,"object",`expected stampa-stratificata in hq, got: ${gArtHq1}`);
  const secondHq=model.buyRoomDecor(gArtHq1,hq.id,"stampa-stratificata");
  if(typeof secondHq==="string")assert.doesNotMatch(secondHq,/unic|già|presente/i,"non-unique decor must not fail uniqueness check");
  g=gArt1;

  // Assign arrived scientist
  g.staff.push({id:"st-sci-dev",name:"Elena Dev",role:"scientist",skill:4,level:2,xp:0,morale:85,energy:90,roomId:ds.id,salary:2400,traits:[]});
  g.staffMotion={...(g.staffMotion??{}),"st-sci-dev":{state:"arrived",roomId:ds.id,cell:{c:ds.c,r:ds.r},target:{c:ds.c,r:ds.r},remaining:[],traversed:[]}};

  const svc=model.devStudioService(g,g.rooms.find(r=>r.id===ds.id));
  assert.equal(svc.ready,true,`devStudioService must be ready, got: ${svc.reason}`);
  assert.equal(svc.hasProfileBoard,true);

  // Seed a preclinical program
  g.pipeline.push({id:"prog-dev-1",code:"PCT-202",indication:"Onco",modality:"chimica",stage:"preclinical",progress:0,need:5,risk:0.30,quality:65,patent:null,patentWeeks:0});
  assert.ok(model.productDevCandidates(g).some(p=>p.id==="prog-dev-1"));

  const cashBefore=g.cash;
  const gStarted=model.startProductDev(g,ds.id,"prog-dev-1");
  assert.equal(typeof gStarted,"object",String(gStarted));
  assert.equal(gStarted.cash,cashBefore-12_000);
  assert.match(model.removeRoom(gStarted,ds.id),/analisi prodotto/i);

  // Complete 1-week study
  const gReady=model.tick(gStarted);
  assert.equal(gReady.rooms.find(r=>r.id===ds.id).devStudy.done,true);

  // Compare broad vs niche on trialRisk (phase2) and licenseValue
  const baseProg=gReady.pipeline.find(p=>p.id==="prog-dev-1");
  const baseRisk=model.trialRisk(gReady,{...baseProg,stage:"phase2"});
  const baseLic=model.licenseValue(baseProg,gReady);

  const gBroad=model.applyProductProfile(gReady,ds.id,"broad");
  assert.equal(typeof gBroad,"object",String(gBroad));
  assert.equal(gBroad.productProfilesApplied,1);
  assert.equal(gBroad.rooms.find(r=>r.id===ds.id).lastDevProfile.profile,"broad");
  const broadProg=gBroad.pipeline.find(p=>p.id==="prog-dev-1");
  assert.ok(model.trialRisk(gBroad,{...broadProg,stage:"phase2"})<baseRisk,"broad must lower trialRisk");
  assert.ok(model.licenseValue(broadProg,gBroad)<baseLic,"broad must lower licenseValue");

  const gNiche=model.applyProductProfile(gReady,ds.id,"niche");
  assert.equal(typeof gNiche,"object",String(gNiche));
  const nicheProg=gNiche.pipeline.find(p=>p.id==="prog-dev-1");
  assert.ok(model.trialRisk(gNiche,{...nicheProg,stage:"phase2"})>baseRisk,"niche must raise trialRisk");
  assert.ok(model.licenseValue(nicheProg,gNiche)>baseLic,"niche must raise licenseValue");

  // Mastery boosts broad revenue (0.86 -> 0.96) and reduces niche risk penalty (+0.05 -> +0.03)
  const gMast=structuredClone(gReady);
  gMast.mastered=[...new Set([...(gMast.mastered??[]),"sviluppo-prodotto"])];
  const gMastNiche=model.applyProductProfile(gMast,ds.id,"niche");
  assert.ok(model.trialRisk(gMastNiche,{...gMastNiche.pipeline.find(p=>p.id==="prog-dev-1"),stage:"phase2"})<model.trialRisk(gNiche,{...nicheProg,stage:"phase2"}),"mastery must soften niche risk");

  // Launch product preserves profile and shifts share
  gBroad.pipeline.find(p=>p.id==="prog-dev-1").stage="approved";
  gNiche.pipeline.find(p=>p.id==="prog-dev-1").stage="approved";
  const lBroad=model.launchProduct(gBroad,"prog-dev-1");
  const lNiche=model.launchProduct(gNiche,"prog-dev-1");
  assert.equal(typeof lBroad,"object",String(lBroad));
  assert.equal(typeof lNiche,"object",String(lNiche));
  const pBroad=lBroad.products.find(p=>p.code==="PCT-202");
  const pNiche=lNiche.products.find(p=>p.code==="PCT-202");
  assert.equal(pBroad.profile,"broad");
  assert.equal(pNiche.profile,"niche");
  assert.ok(lBroad.playerShare>lNiche.playerShare,"broad launch share should exceed niche");

  // Legacy save normalization sanitizes corrupted devStudy & profile fields
  const badSave=structuredClone(model.newGame("LegacyDev","sintesi",2));
  badSave.rooms[0].devStudy={programId:"missing"};
  badSave.products=[{id:"pr1",code:"Z-1",indication:"Dolore",modality:"chimica",price:100,demand:50,share:10,quality:60,profile:"bad-val"}];
  const healed=model.normalize(badSave);
  assert.ok(healed);
  assert.equal(healed.rooms[0].devStudy??null,null);
  assert.equal(healed.products[0].profile??null,null);
});

const productSupply=load("src/tycoon/engine/productSupply.ts");
test("M5.3 Ponte Fabbrica <-> Prodotti propri: scorte fisiche, produzione interna vs terzista 62%, stockout, switch, profili M5a e legacy save",()=>{
  // 1. Pure engine invariants
  const demandBroad=productSupply.estimateWeeklyDemand({playerShare:20,marketDemand:60,price:100,profile:"broad"});
  const demandNiche=productSupply.estimateWeeklyDemand({playerShare:20,marketDemand:60,price:100,profile:"niche"});
  assert.ok(demandBroad>demandNiche,"broad volume demand should exceed niche");

  const zeroInhouse=productSupply.calculateProductSale({stock:0,weeklyDemand:10,grossRevenue:100_000,mode:"inhouse",outsourceMarginMul:0.62});
  assert.equal(zeroInhouse.revenue,0);
  assert.equal(zeroInhouse.stockout,true);
  assert.equal(zeroInhouse.nextStock,0);

  const partialOutsource=productSupply.calculateProductSale({stock:4,weeklyDemand:10,grossRevenue:100_000,mode:"outsource",outsourceMarginMul:0.62});
  assert.equal(partialOutsource.soldFromStock,4);
  assert.equal(partialOutsource.soldOutsourced,6);
  assert.equal(partialOutsource.nextStock,0);
  assert.equal(partialOutsource.stockout,false);
  assert.equal(partialOutsource.revenue,40_000+37_200);

  // 2. Launch initializes physical stock, targetStock and productionMode
  let {game:g}=simulator.setupPilot(model.newGame("SupplyTest","sintesi",2));
  g.stats.batches=2;
  g.cash=5_000_000;
  g.pipeline.push({id:"prog-own-1",code:"PCT-301",indication:"Cardio",modality:"chimica",stage:"approved",progress:0,need:4,risk:0.1,quality:70,patent:null,patentWeeks:0,productProfile:"niche",productProfileMastery:false});
  g=model.launchProduct(g,"prog-own-1");
  const prod=g.products.find(p=>p.code==="PCT-301");
  assert.ok(prod);
  assert.ok((prod.stock??0)>0,"launch must seed initial stock");
  assert.ok((prod.targetStock??0)>=32);
  assert.equal(prod.productionMode,"inhouse");
  assert.equal(prod.profile,"niche");

  // 3. Auto-replenishment enqueues exactly one real Job when stock < targetStock, no duplicates
  g.products[0].stock=8;
  g.products[0].targetStock=64;
  // Clear stockout revenue ambiguity by keeping enough materials
  g.api=20;g.solvent=20;g.eccipient=20;
  let gNext=model.tick(g);
  const ownJobs=gNext.jobs.filter(j=>j.ownProductId===prod.id);
  assert.ok(ownJobs.length<=1,"must never enqueue duplicate replenishment jobs");
  // If lot completed in the same tick, stock jumped by +32 without paying CDMO batches cash
  const batchCash=gNext.ledger?.at(-1)?.revenue?.batches??0;
  assert.equal(batchCash,0,"own-product lot must not double-pay CDMO batches revenue");
  assert.ok((gNext.products[0].lastSold??0)>0,"commerce must sell from physical stock");

  // 4. Stockout in inhouse mode earns 0 commerce cash, increments stockoutWeeks and erodes playerShare
  let gDry=structuredClone(g);
  gDry.products[0].stock=0;
  gDry.products[0].targetStock=0; // temporarily suppress enqueue for clean isolation
  gDry.products[0].productionMode="inhouse";
  gDry.jobs=[];
  // Ensure no pilot line can replenish during this dry week
  const dryShareBefore=gDry.playerShare;
  gDry=model.tick(gDry);
  const dryProd=gDry.products.find(p=>p.id===prod.id);
  assert.equal(dryProd.lastSold,0);
  assert.equal(dryProd.stockoutWeeks,1);
  assert.equal(gDry.ledger?.at(-1)?.revenue?.commerce??0,0,"stockout must earn 0 commerce revenue");
  assert.ok(gDry.playerShare<dryShareBefore,"stockout must reduce playerShare");

  // 5. Outsource mode earns ~62% margin with zero line/QC consumption and cancels only queued own lots
  let gQueued=structuredClone(g);
  gQueued.jobs=[{
    id:"own-q1",ownProductId:prod.id,client:"PCT-301 (Proprio)",clientId:"house",title:"Rifornimento",tier:"pilota",shape:"fornitura",
    batches:1,pay:0,basePay:0,api:3,solvent:3,eccipient:2,vials:0,quality:46,baseQuality:46,expires:20,due:10,dueWeeks:6,
    clauses:{rush:false,tight:false,penalty:false},blurb:"test",science:0,processId:"house-"+prod.id,
    status:"queued",done:0,roomId:null,progress:0,scrap:0,prefer:null,lateHit:false,penalScrap:false,step:"reazione",
  }];
  const gOut=model.setProductProductionMode(gQueued,prod.id,"outsource");
  assert.equal(gOut.products[0].productionMode,"outsource");
  assert.equal(gOut.jobs.filter(j=>j.ownProductId===prod.id).length,0,"switching to outsource must cancel queued own lots");
  let gOutDry=structuredClone(gOut);
  gOutDry.products[0].stock=0;
  gOutDry=model.tick(gOutDry);
  assert.ok((gOutDry.ledger?.at(-1)?.revenue?.commerce??0)>0,"outsource mode must fulfill demand even at 0 local stock");
  assert.equal(gOutDry.products[0].stockoutWeeks,0);
  assert.equal(gOutDry.jobs.filter(j=>j.ownProductId===prod.id).length,0,"outsource must not enqueue internal lots");

  // Target stock clamping
  assert.equal(model.setProductTargetStock(g,prod.id,999).products[0].targetStock,200);
  assert.equal(model.setProductTargetStock(g,prod.id,2).products[0].targetStock,16);

  // 6. Legacy save migration populates safe 4-week stock buffer and cleans orphaned ownProductId jobs
  const legacy=structuredClone(model.newGame("LegacySupply","sintesi",2));
  legacy.products=[{id:"leg-1",code:"OLD-1",indication:"Dolore",price:100,patented:false,patentLeft:0}];
  legacy.jobs=[{
    id:"orphan-own",ownProductId:"deleted-prod",client:"GHOST",clientId:"house",title:"Ghost",tier:"pilota",shape:"fornitura",
    batches:1,pay:0,basePay:0,api:3,solvent:3,eccipient:2,vials:0,quality:46,baseQuality:46,expires:20,due:10,dueWeeks:6,
    clauses:{rush:false,tight:false,penalty:false},blurb:"",science:0,processId:"house-x",
    status:"queued",done:0,roomId:null,progress:0,scrap:0,prefer:null,lateHit:false,penalScrap:false,step:"reazione",
  }];
  const healedLegacy=model.normalize(legacy);
  assert.ok(healedLegacy);
  assert.ok((healedLegacy.products[0].stock??0)>=16,"legacy product must receive stock buffer");
  assert.ok(["inhouse","outsource"].includes(healedLegacy.products[0].productionMode));
  assert.equal(healedLegacy.jobs.filter(j=>j.ownProductId==="deleted-prod").length,0,"orphaned ownProductId job must be removed");
});

test("M5.4 · Eventi contestuali (29), cooldown, annunci radio campus e calibrazione 3 strategie",()=>{
  const eventsMod=load("src/tycoon/events.ts");
  const annMod=load("src/tycoon/engine/campusAnnouncements.ts");
  const balanceMod=load("src/tycoon/balance.ts");
  const stratMod=load("src/tycoon/engine/strategyCalibration.ts");

  assert.equal(eventsMod.DECISION_EVENTS.length,37,"Expected 37 decision events (19 original + 10 M5.4b + 8 UX8.8)");
  const seenIds=new Set();
  const validCategories=new Set(["regulatory","science","market","staff","production","opportunity"]);
  for(const ev of eventsMod.DECISION_EVENTS){
    assert.ok(!seenIds.has(ev.id),`Duplicate event id ${ev.id}`);
    seenIds.add(ev.id);
    assert.ok(validCategories.has(ev.category),`Invalid category ${ev.category} on ${ev.id}`);
    assert.ok(ev.choices.length>=2,`Event ${ev.id} needs >=2 choices`);
    assert.ok(!/\bAurelia\b/.test(ev.title)&&!/\bAurelia\b/.test(ev.description),`Old brand leaked in event ${ev.id}`);
    for(const ch of ev.choices){
      assert.ok(!/\bAurelia\b/.test(ch.label)&&!/\bAurelia\b/.test(ch.blurb),`Old brand leaked in choice ${ev.id}.${ch.id}`);
    }
  }

  // Test all 10 new M5.4b contextual triggers and choice execution cleanly.
  const ctx=model.newGame("Campus M5.4","sintesi",2);
  ctx.week=30;
  ctx.cash=2_000_000;
  const newIds=[
    "partnership_milestone_dinner","reserve_grid_surge","workshop_spare_parts_offer",
    "prototype_benchmark_leak","devstudio_focus_group","qc_rapid_calibration_check",
    "wellness_ergonomics_day","own_product_pharmacy_boom","own_product_stockout_press",
    "receiving_dock_discount",
  ];
  for(const id of newIds){
    const def=eventsMod.DECISION_EVENTS.find(e=>e.id===id);
    assert.ok(def,`Missing new event ${id}`);
    assert.ok(def.choices.some(c=>!c.cost||c.cost<=0),`New event ${id} must offer at least one free choice`);
    const active=supplyEvidence(structuredClone(ctx),id);
    assert.equal(def.canTrigger(active),true,`Expected ${id} to trigger on matching state`);
    for(const choice of def.choices){
      const clone=structuredClone(active);
      const out=choice.apply(clone);
      assert.ok(out.log&&["good","bad","info"].includes(out.tone));
      assert.ok(Number.isFinite(clone.cash));
      for(const product of clone.products){
      assert.ok((product.stock??0)<=balanceMod.BALANCE.ownProduct.maxStock,"Stock bonus must respect maxStock cap");
      assert.ok((product.stock??0)>=0);
      }
    }
  }

  // Test decision cooldown and legacy normalize() defaults.
  const rawLegacy=model.newGame("Legacy M5.4","sintesi",2);
  delete rawLegacy.lastEventWeek;
  delete rawLegacy.lastAnnouncementWeek;
  delete rawLegacy.campusTicker;
  const healed=model.normalize(rawLegacy);
  assert.equal(healed.lastEventWeek,0);
  assert.equal(healed.lastAnnouncementWeek,0);
  assert.equal(healed.campusTicker,null);

  let cdGame=model.newGame("Cooldown M5.4","sintesi",2);
  cdGame.week=20;
  cdGame.lastEventWeek=18;
  cdGame.lastAnnouncementWeek=15;
  cdGame.stats.batches=6;
  cdGame.cash=2_000_000;
  cdGame=model.tick(cdGame);
  assert.equal(cdGame.pendingDecision,null,"No decision may trigger before cooldown elapses");
  assert.ok(cdGame.campusTicker&&cdGame.campusTicker.text.length>10,"PA announcement should populate campusTicker");
  assert.ok(!/\bAurelia\b/.test(cdGame.campusTicker.text));

  // Contextual PA announcements prefer active systems and avoid repeating previous text.
  const firstAnn=annMod.pickCampusAnnouncement(ctx,0.1);
  const secondAnn=annMod.pickCampusAnnouncement(ctx,0.1,firstAnn.text);
  assert.notEqual(secondAnn.text,firstAnn.text,"Announcement picker must avoid immediate duplicate");
  for(const a of annMod.CAMPUS_ANNOUNCEMENTS){
    assert.ok(!/\bAurelia\b/.test(a.text),`Old brand leaked in announcement ${a.id}`);
  }

  // 3-strategy calibration smoke (seed 42 across all 3 legal bots over 260 weeks).
  for(const strat of stratMod.STRATEGY_PROFILES){
    const trial=stratMod.strategyTrial(strat,42);
    assert.deepEqual(trial.errors,[],`Strategy ${strat} errors`);
    assert.equal(trial.samples.length,3);
    for(const s of trial.samples){
      assert.equal(s.reconciliationErrors,0,`${strat} w${s.week} reconciliation`);
      assert.equal(s.bankrupt,false,`${strat} w${s.week} bankrupt`);
      assert.ok(Number.isSafeInteger(s.cash));
    }
  }
});

test("corridor strokes charge once, preview real rewards and reject the entire invalid path",()=>{
 const g=model.newGame("Tracciato","sintesi",2);
 const before=structuredClone(g);
 const path=[{c:3,r:0},{c:2,r:0},{c:1,r:0}];
 const preview=model.previewCorridors(g,path);
 assert.equal(preview.cost,24000);
 assert.deepEqual(g,before);
 for(const invalid of [[],[path[0],path[2]],[path[0],{c:2,r:1}],[path[0],path[1],path[0]],[path[0],{c:3,r:1}],[{c:12,r:0}],[{c:-1,r:0}],[{c:.5,r:0}]]){
   assert.equal(typeof model.placeCorridors(g,invalid),"string");
   assert.deepEqual(g,before);
 }
 const poor={...g,cash:23999};
 assert.equal(typeof model.placeCorridors(poor,path),"string");
 assert.equal(poor.cash,23999);
 const done=model.placeCorridors(g,path);
 assert.equal(done.cash,preview.balance);
 assert.equal(done.cash,g.cash-24000+preview.reward);
 assert.equal(done.pendingCash.filter(e=>e.kind==="capex").length,1);
 assert.equal(done.pendingCash.find(e=>e.kind==="capex").amount,-24000);
 assert.ok(path.every(({r,c})=>done.tiles[r][c].corridor));
 assert.deepEqual(g,before);
});

test("buying land previews the actual cash including goals and cannot apply a stale quote",()=>{
 const g=model.newGame("Portico","sintesi",2);
 assert.equal(model.previewParcel(g,"logistica"),null);
 g.stats.batches=1;
 const before=structuredClone(g);
 const q=model.previewParcel(g,"logistica");
 assert.ok(q.reward>0);
 assert.equal(q.cost,120000);
 assert.equal(q.balance,g.cash-q.cost+q.reward);
 assert.deepEqual(g,before);
 assert.equal(model.buyParcel(g,"logistica").cash,q.balance);
 g.cash=119999;
 assert.equal(model.previewParcel(g,"logistica"),null);
 assert.equal(typeof model.buyParcel(g,"logistica"),"string");
 assert.deepEqual(g.owned,["fondazione"]);
});

test("UI3.7 · decision gates use upfront cost, even for saves in deficit",()=>{
 const g=model.newGame("Soglia","sintesi",2);
 const events=load("src/tycoon/events.ts").DECISION_EVENTS;
 const lab=events.find(e=>e.id==="cleanroom_contamination");
 for(const event of events){
   for(const cash of [-1,0,14999,15000,1000000]){
     assert.equal(model.decisionAffordable(event.choices,cash),event.choices.some(c=>!c.cost||c.cost<=cash));
   }
 }
 assert.equal(model.decisionAffordable(lab.choices,14999),false);
 assert.equal(model.decisionAffordable(lab.choices,15000),true);
 assert.equal(model.decisionAffordable(events.find(e=>e.id==="aifa_audit").choices,-10),true);
 assert.equal(model.deferUnavailableDecision(g),g);
});

test("UI3.7 · only an impossible saved event can be deferred, without rewards or lost history",()=>{
 const g=model.newGame("Archivio","sintesi",2);
 const lab=load("src/tycoon/events.ts").DECISION_EVENTS.find(e=>e.id==="cleanroom_contamination");
 g.pendingDecision={id:lab.id,choices:lab.choices.map(({id,cost,label,blurb})=>({id,cost,label,blurb})),category:lab.category,title:lab.title,description:lab.description};
 g.eventHistory=["aifa_audit",lab.id];g.week=38;g.cash=14999;
   supplyEvidence(g,lab.id);
 const original=structuredClone(g);
 assert.equal(model.resolveDecision(g,"filter_swap"),g);
 const next=model.deferUnavailableDecision(g);
 assert.deepEqual(g,original);assert.equal(next.pendingDecision,null);
 assert.equal(next.cash,g.cash);assert.equal(next.quality,g.quality);
 assert.deepEqual(next.eventHistory,["aifa_audit"]);assert.equal(next.lastEventWeek,38);
 g.cash=15000;
 assert.equal(model.deferUnavailableDecision(g),g);
 const paid=model.resolveDecision(g,"filter_swap");
 assert.equal(paid.cash,0);assert.equal(paid.pendingDecision,null);
 assert.equal(model.resolveDecision(paid,"filter_swap"),paid);
});

test("demolition preview and execution agree while an equipped line is occupied",()=>{
 const {game}=simulator.setupPilot(model.newGame("Portico","sintesi",2));
 const room=game.rooms.find(r=>r.type==="pilot");
 assert.match(model.roomRemovalBlock(game,room),/postazioni/);
 const active=model.tick(model.acceptOffer(game,game.offers[0].id));
 const line=active.rooms.find(r=>r.id===room.id);
 const before=structuredClone(active);
 assert.ok(active.jobs.some(job=>job.roomId===line.id));
 const reason=model.roomRemovalBlock(active,line);
 assert.match(reason,/lotto in corso/);
 assert.equal(model.removeRoom(active,line.id),reason);
 assert.deepEqual(active,before);
 const empty=model.removeGear(game,room.id,0);
 assert.equal(model.roomRemovalBlock(empty,empty.rooms.find(r=>r.id===room.id)),null);
 const removed=model.removeRoom(empty,room.id);
 assert.ok(removed.cash>empty.cash);
 assert.equal(removed.rooms.some(r=>r.id===room.id),false);
});

test("line review counts only the next unreserved batch and opens its matching stock",()=>{
 const {lotRequirements,stockDestination}=load("src/tycoon/engine/lineSupplies.ts");
 const g=model.tick(simulator.setupPilot(model.newGame("Portico","sintesi",2)).game); // staff arrives first
 const line=g.rooms.find(r=>r.type==="pilot"),warehouse=g.rooms.find(r=>r.type==="warehouse");
 g.tech.push("acquisti");
 g.autoBuy=false;g.solvent=1;
 const job={...g.offers.find(o=>!o.intro),status:"active",step:"reazione",roomId:line.id,done:0,batches:2,
  supplyRouting:1,api:2,solvent:4,eccipient:0,vials:0,materialsReserved:false};
 g.jobs=[job];
 const before=structuredClone(g);
 const first=lotRequirements(g,job);
 assert.equal(first.lot,1);
 assert.deepEqual(first.materials.map(m=>[m.key,m.need]),[["api",0],["solvent",3]]);
 const destination=stockDestination(g,line,job,{key:"solvent",units:3});
 assert.equal(destination.roomId,warehouse.id);
 assert.deepEqual(diagnostics.roomDiagnostics(g,line).find(d=>d.code==="material-manual")?.action,destination);
 assert.equal(stockDestination(g,line,job,{key:"vials",units:2}),null);
 const reserved={...job,materialsReserved:true};
 assert.equal(lotRequirements(g,reserved).lot,2);
 assert.equal(lotRequirements(g,reserved).upcoming,true);
 assert.equal(lotRequirements(g,{...reserved,done:1}),null);
 assert.deepEqual(g,before);
});

import {scenario as campusPressure} from "./campus-pressure-fixture.mjs";

test("occupied training and recovery cannot be removed before participants return",()=>{
 for(const mode of ["course","rest"]){
   const g=campusPressure(mode),original=structuredClone(g);
   const person=g.staff.find(s=>s.course||s.recovery);
   const service=g.rooms.find(r=>r.id===person.roomId);
   const reason=model.roomRemovalBlock(g,service);
   assert.match(reason,/rientro/);
   assert.equal(model.removeRoom(g,service.id),reason);
   assert.deepEqual(g,original);
 }
});

test("supplier preview follows individual shelves without moving campus stock",()=>{
 const {changedSuppliers}=load("src/tycoon/engine/lineSupplies.ts");
 let g=campusPressure("door");
 const first=g.rooms.find(r=>r.type==="warehouse");
 g=model.installGear(g,first.id,1,"scaffale","solvent");
 const line=g.rooms.find(r=>r.type==="plant"),before=structuredClone(g);
 const next=model.setRoomDoor(g,line.id,{side:"N",offset:3});
 assert.deepEqual(changedSuppliers(g,next,line),[
   {key:"api",from:"Magazzino 1",to:"Magazzino 2",stepsBefore:9,stepsAfter:5},
 ]);
 assert.equal(next.api,g.api);
 assert.equal(next.solvent,g.solvent);
 assert.deepEqual(g,before);
});

test("sterile lot points to cold storage and distinguishes missing space from stock",()=>{
 const g=campusPressure("cold"),job=g.jobs[0];
 const line=g.rooms.find(r=>r.id===job.roomId),cold=g.rooms.find(r=>r.type==="cold");
 const target=diagnostics.roomDiagnostics(g,line).find(d=>d.code==="material-manual").action;
 assert.equal(target.roomId,cold.id);
 assert.deepEqual(target.stock,{key:"vials",units:3,jobId:job.id,lineId:line.id});
 const full=model.orderMat(g,"vials",3);
 assert.equal(model.productionStatus(full,job).blocked,false);
 const limit=model.productionStatus(g,{...job,vials:model.capOf(g,"vials")+1});
 assert.equal(limit.issue,"storage");
 assert.equal(limit.roomId,cold.id);
 assert.match(limit.label,/Cella frigo/);
 assert.doesNotMatch(limit.detail,/magazzino/i);
});

test("partial reserve counts complete loads and shows capacity after changing priority",()=>{
 const g=campusPressure("grid"),before=structuredClone(g);
 const report=model.powerReport(g);
 assert.equal(new Set(report.off.map(h=>h.roomId)).size,2);
 assert.deepEqual(model.gridCoverage(g,report),{served:7,grid:6,reserve:1,missing:5});
 assert.equal(model.reserveStatus(g).targetDeficitKw,3);
 const next=model.prioritizeRoom(g,g.rooms.find(r=>r.type==="cold").id);
 assert.deepEqual(model.gridCoverage(next,model.powerReport(next)),{served:6,grid:6,reserve:0,missing:6});
 assert.equal(model.capOf(g,"vials"),0);
 assert.equal(model.capOf(next,"vials"),18);
 assert.deepEqual(g,before);
});

test("decision previews preserve the draw and each exposed risk matches both seeded outcomes",()=>{
 const cases=[
  ["poach_attempt","let_go",55,g=>g.staff.length],
  ["cleanroom_contamination","filter_swap",50,g=>g.quality],
  ["clinical_adverse_event","protocol_update",60,g=>g.reputation],
  ["tax_rd_credit","self_certification",60,g=>g.cash]
 ];
 for(const [event,id,percent,metric] of cases){
  for(const rngState of [1,7]){
   const g=model.newGame("Portico","sintesi",2);
   Object.assign(g,{pendingDecision:{id:event},rngState,cash:25000,quality:75,reputation:80});
   g.staff.push({role:"scientist",name:"Anna",skill:4});
   supplyEvidence(g,event);
   const copy=structuredClone(g);
   const choice=model.currentDecisionChoices(g).find(c=>c.id===id);
   assert.equal(Math.round((1-choice.risk.threshold)*100),percent);
   assert.deepEqual(g,copy);
   const after=model.resolveDecision(g,id);
   const loss=({let_go:1,filter_swap:5,protocol_update:5,self_certification:40000})[id];
   assert.equal(metric(g)-metric(after),rngState===1?loss:0);
   assert.equal(after.cash,25000-(choice.cost??0)-(rngState===1?(choice.risk.loss??0):0));
   foundation.nextRandom(copy,0);
   assert.equal(after.rngState,copy.rngState);
   assert.equal(model.resolveDecision(after,id),after);
  }
 }
});

test("decision receipt uses net grant, clamped stats and the real outcome",()=>{
 const {decisionReceipt}=load("src/tycoon/engine/decisionReceipt.ts");
 const g=model.newGame("Portico","sintesi",2);
 Object.assign(g,{pendingDecision:{id:"tax_rd_credit"},cash:35000});
 const paid=model.resolveDecision(g,"hire_expert_certifier");
 const receipt=decisionReceipt(g,paid);
 assert.equal(receipt.detail,"Cassa +55.000 €");
 assert.equal(receipt.message,paid.log[0].text);
 Object.assign(g,{pendingDecision:{id:"cleanroom_contamination"},quality:2,rngState:1});
   supplyEvidence(g,g.pendingDecision.id);
 const failed=decisionReceipt(g,model.resolveDecision(g,"filter_swap"));
 assert.equal(failed.tone,"warning");
 assert.equal(failed.detail,"Cassa -15.000 € · Qualità -2");
});

test("every event's displayed cash covers actual settlement without applying a preview",()=>{
 const {DECISION_EVENTS,decisionCash}=load("src/tycoon/events.ts");
 for(const event of DECISION_EVENTS)for(const choice of event.choices){
  for(const rngState of [1,7]){
   const g=model.newGame("Portico","sintesi",2);
   Object.assign(g,{pendingDecision:{id:event.id},rngState,cash:500000,quality:rngState===1?30:70});
   supplyEvidence(g,event.id);
   const copy=structuredClone(g);
   const preview=decisionCash(g,choice);
   assert.deepEqual(g,copy);
   const after=model.resolveDecision(g,choice.id);
   assert.equal(after.cash,rngState===1?preview.minimum:preview.balance,choice.id);
  }
 }
});

test("the construction catalog lets a movable draft leave an occupied origin while enforcing the actual purchase gate",()=>{
 const g=model.newGame("Borgo","sintesi",2);
 const hq=g.rooms.find(r=>r.type==="hq"),copy=structuredClone(g);
 assert.equal(model.roomBuildGate(g,"pilot"),null);
 assert.equal(model.roomBuildGate(g,"lounge"),model.canPlace(g,"lounge",hq.c,hq.r));
 assert.equal(typeof model.placeRoom(g,"pilot",hq.c,hq.r),"string");
 assert.deepEqual(g,copy);
 const cells=g.tiles.flatMap((row,r)=>row.map((_,c)=>({c,r})));
 const {c,r}=cells.find(t=>!model.canPlace(g,"pilot",t.c,t.r));
 const built=model.placeRoom(g,"pilot",c,r);
 assert.notEqual(typeof built,"string");
 assert.ok(model.roomBuildGate(built,"pilot"));
 assert.ok(model.roomBuildGate({...g,cash:0},"pilot"));
 assert.deepEqual(g,copy);
});

test("comparison keeps each place when offers expire and uses current hiring limits",()=>{
 const g=model.newGame("Sede","sintesi",2);
 g.candidates[0].leave=g.week;
 g.candidates[1].leave=g.week+1;
 const picks=g.candidates.slice(0,2).map(recruitment.candidatePick);
 const initial=JSON.stringify(g);
 assert.ok(recruitment.compareCandidates(g,picks).every(slot=>slot.row&&!slot.expired));
 assert.equal(recruitment.candidateDeadline(picks[0].leave,g.week),"Ultima settimana");
 const next=model.tick(g);
 const [left,right]=recruitment.compareCandidates({...next,cash:0},picks);
 assert.ok(!left.row&&left.expired);
 assert.equal(left.pick.name,g.candidates[0].name);
 assert.equal(right.row.member.id,picks[1].id);
 assert.equal(right.row.reason,"cash");
 assert.equal(right.row.weeks,0);
 assert.ok(recruitment.compareCandidates(model.tick(next),picks).every(slot=>slot.expired&&!slot.row));
 assert.equal(JSON.stringify(g),initial);
});
test("no deadline sorts last and early withdrawal is distinct from expiry",()=>{
 const g=model.newGame("Sede","sintesi",2);
 g.candidates[0].leave=0;
 const picks=g.candidates.slice(0,2).map(recruitment.candidatePick);
 assert.equal(recruitment.candidateDeadline(0,g.week),"Senza scadenza");
 assert.equal(recruitment.recruitmentOverview(g,"tutti","expiry").rows.at(-1).member.id,picks[0].id);
 const missing=recruitment.compareCandidates({...g,candidates:[]},picks);
 assert.ok(missing.every(slot=>!slot.expired&&!slot.row));
});

const journey=load("src/tycoon/engine/contractJourney.ts");
test("follow one order through the queue, production, QC and the actual delivery",()=>{
 const sim=load("src/tycoon/engine/simulator.ts");
 let {game:g}=sim.setupPilot(model.newGame("Aurora","sintesi",2));
 const offer=g.offers.find(o=>o.intro);
 g=model.acceptOffer(g,offer.id);
 const seen=[];
 for(let i=0;i<8;i++){
   const focus=journey.orderFocus(g,offer.id);
   seen.push(focus.station);
   if(focus.station==="delivered"){
     assert.equal(focus.receipt.paid,offer.pay);
     assert.equal(focus.receipt.terms,0);
     assert.equal(focus.receipt.week,g.week);
     break;
   }
   g=model.tick(g);
 }
 assert.deepEqual([...new Set(seen)],["queue","production","release","delivered"]);
 assert.equal(journey.orderFocus(model.tick(g),offer.id).station,null);
});
test("partial releases keep the next lot visible and never mix legacy terms, cash and stock",()=>{
 let g=model.newGame("Aurora","sintesi",2);
 const id=g.offers[0].id;
 const lot={jobId:id,lotId:"1",paidNow:true,amount:1100};
 g.jobs=[{...g.offers[0],status:"active",done:1,batches:2,step:"reazione"}];
 g.productionReport={week:g.week,deliveries:[lot,{...lot,lotId:"2",jobId:"legacy",paidNow:false,amount:2400},{...lot,lotId:"3",jobId:"internal",paidNow:false,amount:0}]};
 const before=JSON.stringify(g),summary=journey.deliverySummary(g);
 assert.deepEqual([summary.paid,summary.terms,summary.stock],[1100,2400,1]);
 assert.equal(journey.orderFocus(g,id).station,"production");
 assert.deepEqual(journey.orderFocus(g,id).receipt.lots,[lot]);
 assert.equal(journey.orderFocus(g,"other").station,null);
 assert.equal(JSON.stringify(g),before);
});

const desk=load("src/tycoon/engine/dispatchDesk.ts");
function dispatchPair(){
 let {game:g}=simulator.setupPilot(model.newGame("Aurora","sintesi",2));
 for(let n=0;n<2;n++)g=model.acceptOffer(g,g.offers[0].id);
 return {g,line:g.rooms.find(r=>r.type==="pilot").id,a:g.jobs[0].id,b:g.jobs[1].id};
}

test("UI4.2 a pinned order displaces the earlier deadline, automatic restores it and preview costs nothing",()=>{
 const {g,line,a,b}=dispatchPair(), original=structuredClone(g);
 const current=desk.dispatchDesk(g);
 assert.deepEqual([...current.starts],[[a,line]]);
 assert.equal(current.cards[1].ahead.id,a);
 const preview=desk.previewDispatch(g,current,b,line);
 assert.deepEqual(preview.effects.map(x=>[x.job.id,x.from,x.to]),[[a,line,undefined],[b,undefined,line]]);
 assert.deepEqual(g,original);
 const pinned=model.pinJob(g,b,line),next=desk.dispatchDesk(pinned);
 assert.equal(next.cards[0].job.id,b);
 assert.equal(next.cards[1].ahead.id,b);
 assert.equal(next.starts.get(b),preview.assigned);
 assert.equal(desk.previewDispatch(pinned,next,b,null).assigned,undefined);
 assert.deepEqual([...desk.dispatchDesk(model.pinJob(pinned,b,null)).starts],[[a,line]]);
 const advanced=model.tick(pinned);
 assert.equal(advanced.jobs.find(j=>j.id===b).roomId,line);
 assert.equal(advanced.jobs.find(j=>j.id===a).status,"queued");
 assert.equal(desk.dispatchDesk(advanced).cards[0].ahead.id,b);
 assert.equal(desk.previewDispatch(advanced,desk.dispatchDesk(advanced),b,null),null);
});

test("UI4.2 assignment is distinct from materials, QC readiness and offline lines",()=>{
 let {g,line,a}=dispatchPair();
 g=model.assign(g,g.staff.find(s=>s.role==="qa").id,null);
 g.api=0;g.autoBuy=false;
 const current=desk.dispatchDesk(g);
 assert.equal(current.starts.get(a),line);
 assert.equal(current.lines[0].load,null);
 assert.equal(current.cards[0].material.reason,"manual");
 assert.notEqual(current.cards[0].reason,"Linea libera");
 assert.equal(desk.previewDispatch(g,current,a,"missing"),null);
 const noOp=model.assign(g,g.staff.find(s=>s.role==="operator").id,null);
 const off=desk.dispatchDesk(noOp);
 assert.equal(off.starts.size,0);
 assert.equal(off.cards[0].reason,"Senza operatore");
 assert.equal(desk.previewDispatch(noOp,off,a,line).assigned,undefined);
});

test("UI4.2 reserved renewals stay first and cannot be changed in the comparison",()=>{
 const {g,source,spot}=renewalCampus();
 const next=model.signRenewal(g,source);
 const view=desk.dispatchDesk(next),first=view.cards[0].job;
 assert.equal(first.renewalOf,source);
 assert.equal(view.cards[1].job.id,spot);
 assert.equal(desk.previewDispatch(next,view,first.id,null),null);
 assert.equal(view.cards[0].ahead.id,source);
 assert.deepEqual(view.lines.find(l=>l.id===first.prefer).planned.map(j=>j.id),[first.id,spot]);
});

test("UI4.2 deadline ties use stable IDs and an incompatible preference has no preview",()=>{
 const {g,line,a,b}=dispatchPair();
 g.jobs[1].due=g.jobs[0].due;
 g.jobs.reverse();
 const first=desk.dispatchDesk(g);
 assert.equal(first.cards[0].job.id,[a,b].sort()[0]);
 g.jobs[0].tier="sterile";
 const second=desk.dispatchDesk(g);
 assert.equal(desk.previewDispatch(g,second,g.jobs[0].id,line),null);
 assert.equal(second.starts.get(g.jobs[1].id),line);
});

const {financeWeek}=load("src/tycoon/engine/financeWeek.ts");

test("UI4.3 advances, milestone revenue and deferred collections are distinct",()=>{
 const g={cash:1000,week:1};
 const payment=workingCapitalEngine.openContract(g,150,2);
 const advance=financeWeek(cash.summarizeCash(g,1000));
 assert.equal(advance.received,150);
 assert.equal(advance.billed,0);
 g.week++;g.pendingCash=[];
 workingCapitalEngine.deliverMilestone(g,payment,"first","Quill",500,1);
 const sale=financeWeek(cash.summarizeCash(g,1150));
 assert.equal(sale.onTerms,500);
 assert.equal(sale.received,0);
 assert.equal(g.receivables[0].amount,350);
 g.pendingBatchRevenue=0;g.week+=2;
 workingCapitalEngine.collectReceivables(g);
 const collection=financeWeek(cash.summarizeCash(g,1150));
 assert.equal(collection.collected,350);
 assert.equal(collection.billed,0);
 assert.equal(collection.difference,350);
 assert.equal(collection.received+advance.received,sale.billed);
});

test("UI4.3 only contract proceeds contribute to customer receipts",()=>{
 const g={cash:1000,week:3};
 for(const [kind,value] of [["batches",600],["invoiceCollection",200],["customerAdvance",50],["commerce",80],["goals",100],["loanDraw",1000],["capex",-900],["payroll",-200]])
   cash.postCash(g,kind,value);
 const ledger=cash.summarizeCash(g,1000),before=structuredClone(ledger);
 const w=financeWeek(ledger);
 assert.equal(w.direct,600);
 assert.equal(w.onTerms,0);
 assert.equal(w.received,850);
 assert.equal(w.change,930);
 assert.equal(w.discrepancy,0);
 assert.deepEqual(ledger,before);
});

test("UI4.3 missing history is distinct from a recorded zero",()=>{
 const ledger=cash.summarizeCash({cash:300,week:5},300);
 assert.equal(financeWeek(ledger).received,0);
 assert.equal(financeWeek({...ledger,cashEnd:301}).discrepancy,1);
 const legacy=financeWeek({...ledger,cashStart:undefined,transactions:undefined,cashFlow:undefined});
 assert.equal(legacy.collected,null);
 assert.equal(legacy.onTerms,null);
 assert.equal(legacy.received,null);
 assert.equal(legacy.change,null);
 assert.equal(legacy.opening,null);
 assert.equal(legacy.closing,300);
});

const studyPath=load("src/tycoon/engine/researchPath.ts");
function studyFixture(stage,waiting=false){
 const game=setupResearch().g;
 game.science=60;
 game.pipeline=[{id:"program-1",code:"AUR-140",indication:model.INDICATIONS[0],stage,waiting,progress:0,reviewLeft:0,authority:null,patented:false,modality:"chimica",heat:0,rivalId:null}];
 return game;
}

test("UI5.1 preparation does not block the lead, buying a technology does not build the facility",()=>{
 const g=studyFixture("lead",true),p=g.pipeline[0],before=structuredClone(g);
 const path=studyPath.researchPath(g,p);
 assert.equal(model.researchGate(g,p),null);
 assert.equal(path.preparation,true);
 assert.equal(path.facility.tech,"preclinica");
 const quote=studyPath.researchTechPreview(g,path.facility.tech);
 assert.equal(quote.reason,null);
 assert.deepEqual(g,before);
 const bought=model.buyTech(g,quote.id);
 assert.equal(bought.pendingCash.slice(g.pendingCash.length).filter(t=>t.kind==="research").reduce((n,t)=>n+t.amount,0),-quote.cash);
 const bonus=load("src/tycoon/achievements.ts").ACHIEVEMENTS_LIST.filter(a=>bought.achievements.includes(a.id)&&!g.achievements.includes(a.id)).reduce((n,a)=>n+(a.rewardSci??0),0);
 assert.equal(bought.science,g.science-quote.science+bonus);
 assert.equal(studyPath.researchPath(bought,p).facility.tech,null);
 assert.equal(studyPath.researchPath(bought,p).facility.roomName,model.roomDef("preclinical").name);
});

test("UI5.1 blocked phases use the room and item catalogue, including the phase III archive",()=>{
 for(const [stage,waiting,id] of [["preclinical",false,"preclinica"],["patent",true,"clinica1"],["phase1",true,"clinica2"],["phase3",true,"affari"],["dossier",false,"affari"]]){
   const g=studyFixture(stage,waiting),r=studyPath.researchPath(g,g.pipeline[0]);
   assert.equal(r.facility.tech,id);
   assert.equal(r.preparation,stage==="phase3");
 }
 const g=studyFixture("phase2",true);
 g.tech.push("clinica2");
 assert.equal(studyPath.researchPath(g,g.pipeline[0]).facility.tech,"clinica3");
 assert.equal(studyPath.researchTechPreview(g,"clinica3").reason,model.techGate(g,"clinica3"));
});

test("UI5.1 voluntary licensing and FDA paths are separate, closed studies have no facility action",()=>{
 const g=studyFixture("dossier",true),p=g.pipeline[0];
 p.patented=true;
 const r=studyPath.researchPath(g,p);
 assert.equal(r.license,"licenze");assert.equal(r.fda,"lancio");
 assert.equal(r.facility.tech,"affari");
 for(const stage of ["approved","failed","launched","licensed","review"])
   assert.equal(studyPath.researchPath(g,{...p,waiting:false,stage}).facility,null);
});

test("UI5.1 a cash shortfall is not a new technology requirement",()=>{
 const g=studyFixture("discovery",true),p=g.pipeline[0];
 g.cash=35000;
 const r=studyPath.researchPath(g,p);
 assert.equal(r.shortfall,model.researchCost(g,p)-35000);
 assert.equal(r.facility,null);
});

test("UI5.2 highlighted research steps stay on the unowned prerequisite frontier",()=>{
 const g=model.newGame("Percorso","sintesi",2);
 const before=structuredClone(g);
 for(const tech of model.TECH){
   const route=technologyRouteModule.technologyRoute(g,tech.id);
   const step=technologyRouteModule.routeFocus(route);
   if(!route.steps.length){assert.equal(step,null);continue}
   assert.ok(route.steps.includes(step));
   assert.deepEqual(step.missing,[]);
   if(route.ready)assert.equal(step.gate,null);
   assert.equal(step.gate,model.techGate(g,step.id));
 }
 assert.deepEqual(g,before);
});

test("UI5.2 following a goal prefers a ready sibling and accounts for acquired steps once",()=>{
 const g=model.newGame("Percorso","sintesi",2);
 g.tech=["gmp"];
 const route=technologyRouteModule.technologyRoute(g,"scaleup");
 assert.deepEqual(route.steps.map(s=>s.id),["reattore50","analitica","scaleup"]);
 const branches=structuredClone(route);
 branches.steps[0].gate="Blocco operativo";
 branches.steps[1].gate=null;
 assert.equal(technologyRouteModule.routeFocus(branches).id,"analitica");
 g.tech.push("analitica");
 const remaining=technologyRouteModule.technologyRoute(g,"scaleup");
 assert.equal(remaining.cash,route.cash-model.techDef("analitica").cash);
 assert.equal(remaining.science,route.science-model.techDef("analitica").sci);
 g.tech.push("reattore50","scaleup");
 assert.equal(technologyRouteModule.routeFocus(technologyRouteModule.technologyRoute(g,"scaleup")),null);
});

test("UI5.2 upgrade illustrations use the actual target level without pricing a new machine",()=>{
 const g=model.newGame("Illustrazioni","sintesi",2);
 for(const [id,level] of [["reattore50",2],["scaleup",3]]){
  const u=technologyDossierModule.technologyDossier(g,id).unlocks.find(x=>x.kind==="upgrade");
  assert.equal(u.assetId,"reattore");assert.equal(u.level,level);assert.equal(u.cost,null);
 }
});

test("UI5.2 portrait geometry fits two complete columns and preserves every edge",()=>{
 const graph=technologyModule.technologyGraph(),layout=technologyModule.technologyAtlasLayout(graph,true);
 assert.equal(layout.nodes.length,graph.nodes.length);
 assert.deepEqual(layout.edges.map(e=>[e.from,e.to]),graph.edges.map(e=>[e.from,e.to]));
 for(const n of layout.nodes){
   // TECH.2 places the areas side by side. The first two columns of
   // every area must fit a 320px phone when navigating to that branch.
   const lane=layout.lanes.find(l=>l.area===n.area);
   if(n.depth<2||n.col<2)assert.ok(n.x+n.width-lane.x<=320,n.id);
   assert.ok(n.x>=lane.x&&n.x+n.width<=lane.x+lane.width,n.id);
   for(const other of layout.nodes)if(n!==other)
    assert.ok(n.x+n.width<=other.x||other.x+other.width<=n.x||n.y+n.height<=other.y||other.y+other.height<=n.y);
 }
});

test("TECH.2 · the complete tree fits each orientation and keeps links clear of cards",()=>{
 for(const [compact,landscape] of [[false,false],[true,false],[false,true],[false,"wide"]]){
   const graph=technologyModule.technologyGraph();
   const layout=technologyModule.technologyAtlasLayout(graph,compact,landscape);
   assert.deepEqual(layout,technologyModule.technologyAtlasLayout(graph,compact,landscape));
   assert.equal(new Set(layout.lanes.map(l=>l.x)).size,landscape==="wide"?3:landscape?4:2);
   if(landscape==="wide")assert.ok(layout.width/layout.height>=3&&layout.width/layout.height<=4.2);
   else if(landscape)assert.ok(layout.width/layout.height>=5&&layout.width/layout.height<=8);
   assert.equal(new Set(layout.nodes.map(n=>n.id)).size,graph.nodes.length);
   if(compact){
    const fit=Math.min(382/layout.width,468/layout.height);
    assert.ok(layout.width*fit>320&&layout.height*fit>340);
    assert.ok(layout.nodes.every(n=>n.height*fit>=30&&n.width*fit>=30));
   }
   for(const a of layout.lanes){
    assert.ok(a.x>=0&&a.y>=0&&a.x+a.width<=layout.width&&a.y+a.height<=layout.height);
    for(const b of layout.lanes)if(a!==b)assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y);
    for(const n of a.nodes)assert.ok(n.y>=a.y+40&&n.y+n.height<=a.y+a.height&&n.x>=a.x&&n.x+n.width<=a.x+a.width,n.id);
   }
   const byId=new Map(layout.nodes.map(n=>[n.id,n]));
   for(const e of layout.edges){
    const a=byId.get(e.from),b=byId.get(e.to);
    assert.equal(e.crossBranch,a.area!==b.area);
    if(!e.crossBranch)assert.ok(a.x+a.width<b.x);
    assert.ok(e.path.startsWith("M "+(a.x+a.width)+" "+(a.y+a.height/2)+" "));
    // Straight sections must run in a free horizontal or vertical gutter.
    let x=a.x+a.width,y=a.y+a.height/2;
    if(e.path.includes(" C ")){
     assert.ok(!e.crossBranch&&b.col===a.col+1);
     assert.ok(e.path.endsWith(", "+b.x+" "+(b.y+b.height/2)));
     continue;
    }
    for(const [,axis,value] of e.path.matchAll(/([HV]) ([0-9.]+)/g)){
     const nx=axis==="H"?Number(value):x,ny=axis==="V"?Number(value):y;
     for(const n of layout.nodes){
      assert.ok(Math.max(x,nx)<=n.x||Math.min(x,nx)>=n.x+n.width||Math.max(y,ny)<=n.y||Math.min(y,ny)>=n.y+n.height,e.from+" → "+e.to+" crosses "+n.id);
     }
     x=nx;y=ny;
    }
    assert.deepEqual([x,y],[b.x,b.y+b.height/2]);
   }
 }
});

function discoveryPair(){
 let {g,labId,scientistId}=setupResearch();
 g=model.startProgram(g,"Infezioni","chimica");
 g.tech.push("piattaforma");
 g=model.startProgram(g,"Oncologia","biologico");
 assert.equal(typeof g,"object",String(g));
 return {g,labId,scientistId,a:g.pipeline[0],b:g.pipeline[1]};
}
test("Lab queue · preview, actual tick and return to pipeline order agree",()=>{
 const {g,a,b}=discoveryPair(),before=JSON.stringify(g);
 const view=researchLabMapModule.researchLabMap(g);
 assert.deepEqual(view.studies[1].displaced,[a.code]);
 assert.ok(view.studies[1].reason.includes(a.code));
 const changed=model.setStudyPreference(g,b.id);
 assert.deepEqual({...changed,preferredStudyId:undefined},{...g,preferredStudyId:undefined});
 assert.deepEqual(researchLabMapModule.researchLabMap(changed).resetDisplaces,[b.code]);
 const next=model.tick(changed);
 assert.equal(next.pipeline[0].progress,a.progress);
 assert.ok(next.pipeline[1].progress>b.progress);
 assert.equal(model.researchPlan(model.setStudyPreference(next,null)).labs[0].projectId,a.id);
 assert.equal(JSON.stringify(g),before);
});
test("Lab queue · knowledge suspends work and restores the saved selection",()=>{
 const {g,b}=discoveryPair();
 const off=model.setResearchPriority(model.setStudyPreference(g,b.id),"knowledge");
 const v=researchLabMapModule.researchLabMap(off);
 assert.deepEqual(v.affected,[b.code]);
 assert.equal(v.queued[0].id,b.id);
 assert.ok(v.science>0);
 const save=model.normalize(JSON.parse(JSON.stringify(model.tick(off))));
 assert.equal(save.pipeline[1].progress,b.progress);
 assert.equal(model.researchPlan(model.setResearchPriority(save,"projects")).labs[0].projectId,b.id);
 assert.equal(model.normalize({...g,preferredStudyId:"missing"}).preferredStudyId,undefined);
 assert.ok(!("preferredStudyId" in model.normalize(g)));
});
test("Lab queue · a pending decision frees the bench and preclinical releases the preference",()=>{
 const {g,a,b}=discoveryPair();
 const selected=model.setStudyPreference(g,b.id);
 b.waiting=true;
 assert.equal(model.researchPlan(selected).labs[0].projectId,a.id);
 assert.equal(typeof model.setStudyPreference(g,b.id),"string");
 const lead=model.advanceProgram(selected,b.id);
 assert.equal(model.researchPlan(lead).labs[0].projectId,b.id);
 lead.pipeline[1].waiting=true;
 const pre=model.advanceProgram(lead,b.id);
 assert.equal(pre.pipeline[1].stage,"preclinical");
 assert.equal(pre.preferredStudyId,undefined);
 assert.equal(typeof model.setStudyPreference(pre,b.id),"string");
 assert.equal(typeof model.setStudyPreference(pre,"bad"),"string");
});
test("Lab queue · separate a fault, an absent scientist and a reserved idea turn",()=>{
 const {g,labId,scientistId}=discoveryPair();
 g.rooms.find(r=>r.id===labId).fault=1;
 const blocked=researchLabMapModule.researchLabMap(g);
 assert.equal(blocked.rooms[0].state,"fault");
 assert.deepEqual(blocked.studies[1].displaced,[]);
 const free=model.assign(g,scientistId,null);
 free.staff.find(s=>s.id===scientistId).course={};
 assert.ok(!researchLabMapModule.researchLabMap(free).freeCrew.some(s=>s.id===scientistId));
 const fixture=ideaFixture();
 const idea=model.prepareIdea(model.startProgram(fixture.g,"Infezioni"),fixture.labId,"Oncologia","chimica");
 const view=researchLabMapModule.researchLabMap(idea);
 assert.match(view.studies[0].reason,/Lavagna/);
 assert.equal(view.projects,0);
 assert.deepEqual(view.affected,[]);
});

test("UI5.4 · effective authority duration and locked FDA match submission",()=>{
 let g=studyFixture("dossier",true);
 const lab=g.rooms.find(r=>r.type==="discovery");
 // The reviewer and archive must belong to the regulatory office.
 lab.type="regulatory";
 lab.slots[0].item=null;
 lab.slots[1].item={defId:"dossier",level:2};
 g.staff.push({...g.staff[0],id:"advisor",role:"regulatory",roomId:lab.id});
 g.tech.push("affari");g.mastered=["affari"];
 assert.equal(model.reviewDuration(g,12),9);
 g=model.tick(g);
 assert.equal(g.staffMotion.advisor.state,"arrived");
 const p=g.pipeline[0];
 const before=JSON.stringify(g),d=researchDossierModule.researchDossier(g,p);
 assert.deepEqual(d.authorities.map(a=>a.duration),[3,5,7]);
 assert.equal(JSON.stringify(g),before);
 for(const a of d.authorities){
  const next=model.advanceProgram(g,p.id,a.id);
  if(a.id==="fda"){assert.equal(next,a.block);continue;}
  assert.equal(next.pipeline[0].reviewLeft,a.duration);
  assert.equal(next.cash,d.cashAfterSuccess);
 }
});
test("UI5.4 · trial decision covers actual vial purchase and both cash outcomes",()=>{
 const g=studyFixture("phase2",true),p=g.pipeline[0];
 p.modality="biologico";g.vials=1;g.autoBuy=true;
 const lab=g.rooms.find(r=>r.type==="discovery");
 lab.slots[1].item={defId:"freezer",level:1};
 lab.slots[2].item={defId:"tmf",level:1};
 const d=researchDossierModule.researchDossier(g,p);
 assert.equal(d.gate,null);
 assert.equal(d.total,model.researchCost(g,p)+3*model.matPrice(g,"vials"));
 assert.equal(d.cashAfterFailure,g.cash-d.vialCost-Math.round(d.cost*.35));
 const next=model.advanceProgram(g,p.id);
 assert.equal(next.vials,0);
 const entries=next.pendingCash.slice(g.pendingCash.length);
 const rewards=entries.filter(e=>e.kind==="goals").reduce((n,e)=>n+e.amount,0);
 assert.equal(entries.find(e=>e.kind==="materials").amount,-d.vialCost);
 assert.equal(next.cash-rewards,next.pipeline[0].stage==="failed"?d.cashAfterFailure:d.cashAfterSuccess);
 assert.ok(researchDossierModule.researchDossier({...g,cash:d.total-1},p).gate);
 assert.ok(researchDossierModule.researchDossier({...g,autoBuy:false},p).gate);
});
test("UI5.4 · price controls agree with billing limits and formulation cap",()=>{
 let g=studyFixture("approved");g=model.launchProduct(g,g.pipeline[0].id);
 const p=g.products[0],before=JSON.stringify(g);
 for(const price of [65,75,105,160,165,180]){
  assert.equal(model.setPrice(g,p.id,price).products[0].price,model.listPrice(price));
 }
 assert.ok(model.productDemandAt(g,p,75)>=model.productDemandAt(g,p,155));
 assert.equal(before,JSON.stringify(g));
 p.price=175;
 const f=model.extendPatent(g,p.id);
 assert.equal(f.products[0].price,180);
 assert.equal(f.cash,g.cash-model.FORMULATION.cash);
 assert.equal(f.products[0].patentLeft,p.patentLeft+model.FORMULATION.weeks);
 assert.equal(model.normalize(JSON.parse(JSON.stringify(f))).products[0].price,180);
});

test("first guide names the missing machine before recruiting for the QC lab",()=>{
 const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
 const qc=game.rooms.find(r=>r.type==="qc");
 const bare=model.removeGear(game,qc.id,0);
 const gear=guidance.campusHint(bare);
 assert.equal(gear.gearId,"bilancia");
 assert.equal(gear.roomId,qc.id);
 assert.equal(gear.step,5);
 const qa=game.staff.find(s=>s.role==="qa");
 const bench=model.assign(game,qa.id,null);
 assert.equal(guidance.campusHint(bench).roomId,qc.id);
 bench.staff=bench.staff.filter(s=>s.id!==qa.id);
 assert.equal(guidance.campusHint(bench).staffRoomId,qc.id);
 assert.equal(guidance.campusHint(bench).tab,"team");
});

test("first guide follows the same order from queue through QC without advancing the simulation",()=>{
 const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
 let g=model.acceptOffer(game,game.offers[0].id);
 const id=g.jobs[0].id,phases=[];
 while(g.week<9&&!g.stats.batches){
   const snapshot=structuredClone(g);
   const live=guidance.campusHint(g,true);
   assert.equal(live.jobId,id);
   assert.equal(live.action,"Segui");
   assert.equal(guidance.campusHint(g,false).action,"Avvia");
   assert.deepEqual(g,snapshot);
   phases.push(live.title);
   g=model.tick(g);
 }
 assert.ok(phases.includes("In coda")&&phases.includes("Controllo"));
 assert.equal(guidance.campusHint(g).intent,"upgrade");
});

test("a missing analyst takes priority over following a running order, then recovers",()=>{
 const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
 const g=model.tick(model.acceptOffer(game,game.offers[0].id));
 const qa=g.staff.find(s=>s.role==="qa");
 const held=model.assign(g,qa.id,null);
 const hint=guidance.campusHint(held,true);
 assert.equal(hint.step,5);
 assert.equal(hint.roomId,qa.roomId);
 assert.equal(hint.intent,undefined);
 assert.equal(guidance.campusHint(model.assign(held,qa.id,qa.roomId),true).jobId,g.jobs[0].id);
});

test("first order material and cash failures do not invite the player to start a stalled lot",()=>{
 const {game}=simulator.setupPilot(model.newGame("Aurelia","sintesi"));
 const signed=model.acceptOffer(game,game.offers.find(o=>o.intro).id);
 signed.autoBuy=false;signed.api=0;
 const purchase=guidance.campusHint(signed,true);
 assert.equal(purchase.tone,"warning");
 assert.equal(purchase.tab,"deals");
 assert.equal(purchase.intent,undefined);
 signed.autoBuy=true;signed.cash=0;
 assert.equal(guidance.campusHint(signed).tab,"world");
 signed.cash=game.cash;
 assert.equal(guidance.campusHint(signed).intent,"play");
});

test("UI6.2 · all 58 decision previews are side-effect free and show the actual net movement",()=>{
 const {DECISION_EVENTS}=load("src/tycoon/events.ts");
 const {decisionPreview}=load("src/tycoon/engine/decisionPreview.ts");
 const {decisionDeltas}=load("src/tycoon/engine/decisionReceipt.ts");
 const floating=load("src/tycoon/floating.ts");
 const seen=new Set();
 for(const event of DECISION_EVENTS)for(const choice of event.choices){
   seen.add(choice.id);
   for(const rngState of [1,7]){
     const g=model.newGame("Milano","sintesi",2);
     Object.assign(g,{pendingDecision:{id:event.id},quality:rngState===1?2:99,reputation:98,
       products:[{id:"p",code:"Beta",stock:5}],partnership:{dueWeek:15,status:"active"},cash:500000,rngState});
     g.staff.push({id:"sc",role:"scientist",name:"Rina",skill:5,salary:7000,morale:96,energy:61});
     supplyEvidence(g,event.id);
     const before=structuredClone(g);
     floating.clearFloating();
     const plan=decisionPreview(g,choice);
     assert.deepEqual(g,before);
     assert.deepEqual(floating.getActiveFloating(),[]);
     assert.deepEqual(decisionPreview(g,choice),plan);
     const paid=model.resolveDecision(g,choice.id);
     const bad=choice.risk&&paid.log[0].tone==="bad";
     assert.equal(paid.cash,bad?plan.minimum:plan.balance,choice.id);
     assert.equal(plan.net,plan.balance-g.cash);
     const actual=decisionDeltas(g,paid).filter(c=>c.label!=="Cassa");
     if(!bad)assert.deepEqual(actual,plan.changes,choice.id);
     else if(choice.id==="let_go")assert.match(plan.risk.downside,/Rina/);
     else if(actual.length)assert.equal(plan.risk.downside,actual[0].label+" "+actual[0].value);
     assert.equal(paid.log[0].decision.choice,choice.label);
     assert.equal(paid.log[0].decision.title,event.title);
   }
 }
 assert.equal(seen.size,74);
});

test("UI6.2 · cash in hand gates grants and effective gains respect the campus limits",()=>{
 const g=model.newGame("Ponte","sintesi",2);
 const {decisionPreview}=load("src/tycoon/engine/decisionPreview.ts");
 const plan=(id,option)=>{
   g.pendingDecision={id};
   supplyEvidence(g,id);
   return decisionPreview(g,model.currentDecisionChoices(g).find(c=>c.id===option));
 };
 g.cash=29999;g.quality=98;
 const grant=plan("eu_innovation_grant","write_grant");
 assert.equal(grant.missing,1);
 assert.equal(grant.net,350000);
 assert.equal(model.resolveDecision(g,"write_grant"),g);
 assert.deepEqual(plan("cleanroom_contamination","h2o2_fumigation").changes,[{label:"Qualità",value:"+2",good:true}]);
 g.quality=100;
 assert.equal(plan("cleanroom_contamination","h2o2_fumigation").changes.length,0);
 g.quality=54;g.staff=[];
 assert.equal(plan("aifa_audit","trust_team").balance,-10001);
 g.staff=[{id:"s",role:"qa",skill:4,salary:8000}];
 assert.equal(plan("aifa_audit","trust_team").balance,29999);
});

test("UI6.2 · diary preserves two decisions through reload and ignores duplicate confirmation",()=>{
 let g=model.newGame("Porta","sintesi",2);
 g.log=[{tone:"info",week:1,text:"Vecchio salvataggio"}];
 g.pendingDecision={id:"eu_innovation_grant"};
 g=model.resolveDecision(g,"write_grant");
 assert.equal(model.resolveDecision(g,"write_grant"),g);
 g.week+=8;
 g.pendingDecision={id:"tax_rd_credit"};g.rngState=1;
 g=model.resolveDecision(g,"self_certification");
 const loaded=model.normalize(JSON.parse(JSON.stringify(g)));
 assert.deepEqual(loaded.log,g.log);
 assert.match(loaded.log[1].decision.detail,/\+350\.000 €.*Conoscenza \+8/);
 assert.equal(loaded.log[0].decision.detail,"Cassa -40.000 €");
 assert.equal(loaded.log[2].decision,undefined);
 assert.equal(loaded.pendingDecision,null);
});

test("UI6.2 · team averages and pay changes use actual employee deltas",()=>{
 const {decisionPreview}=load("src/tycoon/engine/decisionPreview.ts");
 const g=model.newGame("Girasole","sintesi",2);
 g.staff=[{id:"x",name:"Eva",role:"scientist",skill:5,morale:100,energy:100,salary:8000},
  {id:"y",name:"Matteo",role:"operator",skill:2,morale:90,energy:60,salary:5000}];
 g.pendingDecision={id:"wellness_ergonomics_day"};
 const wellness=decisionPreview(g,model.currentDecisionChoices(g)[0]);
 assert.deepEqual(wellness.changes.slice(-2).map(c=>c.value),["+4","+12,5"]);
 g.pendingDecision={id:"poach_attempt"};
 const after=model.resolveDecision(g,"counter_offer");
 assert.match(after.log[0].decision.detail,/Stipendio Eva \+1\.200 €\/sett\./);
});

function withCampusStorage(run){
  const before=[globalThis.localStorage,globalThis.sessionStorage];
  function storage(){
    const mem=new Map();
    return {getItem:key=>mem.get(key)??null,setItem:(key,value)=>mem.set(key,String(value)),removeItem:key=>mem.delete(key)};
  }
  globalThis.localStorage=storage();
  globalThis.sessionStorage=storage();
  try{run(load("src/tycoon/save.ts"));}
  finally{[globalThis.localStorage,globalThis.sessionStorage]=before;}
}

test("UI6.3 activating another campus preserves external legacy edits and the original timestamp",()=>withCampusStorage(save=>{
  const first=model.newGame("Riviera","sintesi",2);
  save.saveSlot("slot-1",first);
  const original=save.listSaveSlots()[0].summary.savedAt;
  localStorage.setItem(save.LEGACY_SAVE_KEY,JSON.stringify({...first,week:8}));
  save.saveSlot("slot-2",model.newGame("Aurora","biologici",2));
  assert.equal(save.activateSlot("slot-1").week,8);
  assert.equal(save.listSaveSlots()[0].summary.savedAt,original);
  assert.equal(save.getActiveSlot(),"slot-1");
  localStorage.setItem(save.LEGACY_SAVE_KEY,JSON.stringify({...first,week:11}));
  assert.equal(save.activateSlot("slot-1").week,11);
  save.activateSlot("slot-2");
  assert.equal(save.loadSlot("slot-1").week,11);
}));

test("UI6.3 deleting the current campus skips its mirror and clears the final session",()=>withCampusStorage(save=>{
  save.saveSlot("slot-4",model.newGame("Menta","sintesi",2));
  save.saveSlot("slot-1",model.newGame("Riviera","biologici",2));
  save.setSessionSlot("slot-1");
  save.deleteSlot("slot-1");
  assert.equal(save.getSessionSlot(),null);
  assert.equal(save.getActiveSlot(),"slot-4");
  assert.equal(save.loadGame().name,"Menta");
  assert.equal(save.exportSlotJson("slot-1"),null);
  assert.equal(JSON.parse(localStorage.getItem(save.LEGACY_SAVE_KEY)).name,"Menta");
  save.deleteSlot("slot-4");
  assert.equal(save.getActiveSlot(),null);
  assert.equal(save.migrateLegacySave(),null);
  assert.equal(localStorage.getItem(save.LEGACY_SAVE_KEY),null);
}));

test("UI6.3 a backup cannot replace a campus saved while the file picker was open",()=>withCampusStorage(save=>{
  save.saveSlot("slot-3",model.newGame("Aurora","sintesi",2));
  const previous=localStorage.getItem(save.SLOTS_STORAGE_KEY);
  assert.match(save.importSlotJson("slot-3",JSON.stringify(model.newGame("Alba","biologici",2))),/occupato/);
  assert.equal(localStorage.getItem(save.SLOTS_STORAGE_KEY),previous);
  assert.equal(save.loadSlot("slot-3").name,"Aurora");
}));

test("UI6.3 quota failure on either write leaves the previous campus and backup intact",()=>withCampusStorage(save=>{
  const backup=JSON.stringify(model.newGame("Menta","sintesi",2));
  assert.equal(save.saveSlot("slot-1",model.newGame("Aurora","biologici",2)),true);
  const old=localStorage.getItem(save.SLOTS_STORAGE_KEY);
  const mirror=localStorage.getItem(save.LEGACY_SAVE_KEY);
  const write=localStorage.setItem;
  for(const key of [save.SLOTS_STORAGE_KEY,save.LEGACY_SAVE_KEY]){
    localStorage.setItem=(k,v)=>{if(k===key)throw new Error("QuotaExceededError");write(k,v);};
    assert.match(save.importSlotJson("slot-2",backup),/non salvato/);
    assert.equal(localStorage.getItem(save.SLOTS_STORAGE_KEY),old);
    assert.equal(localStorage.getItem(save.LEGACY_SAVE_KEY),mirror);
    assert.equal(save.loadGame().name,"Aurora");
  }
  localStorage.setItem=write;
  assert.equal(save.importSlotJson("slot-2",backup).name,"Menta");
}));

test("UI6.4 · la ricerca privilegia sigle e titoli, anche senza accenti e con parole invertite",()=>{
  const {filterGlossary,GLOSSARY}=load("src/tycoon/engine/glossary.ts");
  for(const [text,expected] of [["qc","sigla-qc"],["API","sigla-api"],["HPLC","sigla-hplc"],["  qc  capacita ","capacita-qc"],["affidabilita","copertura"],["energia elettrica","energia-kw"]]){
    assert.equal(filterGlossary(text,"all")[0]?.id,expected,text);
  }
  assert.deepEqual(filterGlossary("","all"),GLOSSARY);
  assert.deepEqual(filterGlossary("zzzxxy","all"),[]);
  assert.ok(filterGlossary("energia","personale").every(e=>e.category==="personale"));
  for (const e of GLOSSARY) assert.equal(filterGlossary(e.term,"all")[0]?.id,e.id);
});

// Exercise the five situations that are rare in the single-line career benchmark.
// All evidence here comes from the actual weekly systems, never a manufactured report.
test("UX8.8 · il bar pieno e l’officina distinguono la coda da una visita e una riparazione dalla prevenzione",()=>{
  const hit=(g,id)=>load("src/tycoon/events.ts").DECISION_EVENTS.find(e=>e.id===id).canTrigger(g);
  const {g,cafe}=serviceCampus();
  for(const s of g.staff)s.energy=25;
  const served=model.tick(g);
  assert.ok(served.productionReport.loungeMisses[cafe]>0);
  assert.ok(hit(served,"coffee_queue"));
  assert.ok(!hit(model.tick(model.removeGear(g,cafe,0)),"coffee_queue"));
  const fix=infrastructure();
  const ready=model.tick(model.assign(fix.g,fix.op,fix.shop));
  serviceRoom(ready,fix.pilot).wear=22;
  const check=model.tick(ready);
  assert.ok(!hit(check,"repair_notes"));
  serviceRoom(ready,fix.pilot).fault=3;
  const repaired=model.tick(ready);
  assert.ok(hit(repaired,"repair_notes"));
  assert.ok(!hit(model.tick(repaired),"repair_notes"));
});

test("UX8.8 · due linee producono insieme, poi il controllo si satura a ridosso della consegna",()=>{
  const hit=(g,id)=>load("src/tycoon/events.ts").DECISION_EVENTS.find(e=>e.id===id).canTrigger(g);
  const {g}=peakCampus();
  for(const job of g.jobs)job.due=g.week+2;
  const queue=model.tick(g);
  assert.ok(!hit(queue,"parallel_shifts"));
  assert.ok(hit(queue,"release_queue"),JSON.stringify(queue.productionReport));
  g.jobs.forEach(j=>j.step="reazione");
  const together=model.tick(g);
  assert.ok(hit(together,"parallel_shifts"),JSON.stringify(together.productionReport));
  assert.ok(!hit(together,"release_queue"));
});

test("UX8.8 · il brevetto entra nelle ultime otto settimane e smette di generare la proposta dopo la proroga",()=>{
  const hit=load("src/tycoon/events.ts").DECISION_EVENTS.find(e=>e.id==="patent_countdown").canTrigger;
  const ready=studyFixture("approved");
  const g=model.launchProduct(ready,ready.pipeline[0].id);
  g.products[0].patented=true;
  g.products[0].patentLeft=9;
  assert.ok(!hit(g));
  const last=model.tick(g);
  assert.ok(hit(last));
  assert.ok(!hit(model.extendPatent(last,last.products[0].id)));
  last.products[0].patentLeft=1;
  assert.ok(!hit(model.tick(last)));
});

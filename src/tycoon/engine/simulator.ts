import * as M from "@/tycoon/model";
import { seedFromString } from "@/tycoon/engine/foundation";
import { withoutFloating } from "@/tycoon/floating";
import { operationalRevenue } from "@/tycoon/engine/cash";

export type Strategy = "idle" | "prudent" | "aggressive";
type Result = M.Game | string;
export type ScenarioResult = {
  strategy: Strategy; seed: number; weeks: number; firstBatchWeek: number | null;
  batches: number; cash: number; minCash: number; debt: number; reputation: number;
  quality: number; revenue: number; operating: number; investing: number; financing: number;
  reconciliationErrors: number; maxBacklog: number; negativeCashWeeks: number;
  setupErrors: string[]; bankrupt: boolean; actualWeeks: number; receivables: number;
};

export function setupPilot(g: M.Game,qcSize?:M.RoomSize): { game: M.Game; errors: string[] } {
  const errors: string[] = [];
  const apply = (r: Result) => { if (typeof r === "string") errors.push(r); else g = r; };
  apply(M.placeRoom(g, "warehouse", 0, 3));
  apply(M.placeRoom(g, "pilot", 4, 0));
  apply(M.placeRoom(g, "qc", 4, 3,qcSize));
  const warehouse = g.rooms.find(r => r.type === "warehouse");
  const pilot = g.rooms.find(r => r.type === "pilot");
  const qc = g.rooms.find(r => r.type === "qc");
  if (warehouse) apply(M.installGear(g, warehouse.id, 0, "scaffale", "api"));
  if (pilot) {
    apply(M.installGear(g, pilot.id, 0, "reattore"));
    const op = g.staff.find(s => s.role === "operator");
    if (op) apply(M.assign(g, op.id, pilot.id));
  }
  if (qc) {
    apply(M.installGear(g, qc.id, 0, "bilancia"));
    const qa = g.candidates.find(s => s.role === "qa");
    if (qa) {
      apply(M.hire(g, qa.id));
      apply(M.assign(g, qa.id, qc.id));
    }
  }
  if (!M.releaseReady(g)) errors.push("QC not ready");
  if (!M.deskLines(g, "pilota").some(l => l.ready)) errors.push("Pilot not ready");
  return { game: g, errors };
}

function decide(g: M.Game, strategy: Strategy): M.Game {
  const apply = (r: Result) => { if (typeof r !== "string") g = r; };
  if (g.pendingDecision) {
    const choices = [...g.pendingDecision.choices].filter(c => (c.cost ?? 0) <= Math.max(0, g.cash));
    choices.sort((a,b) => strategy === "prudent" ? (a.cost ?? 0)-(b.cost ?? 0) : (b.cost ?? 0)-(a.cost ?? 0));
    if (choices[0]) apply(M.resolveDecision(g, choices[0].id));
  }
  if(M.canRestructure(g)) apply(M.restructureCompany(g));
  const reserve = strategy === "prudent" ? 600_000 : 150_000;
  if (g.cash > reserve) {
    for (const id of ["gmp", "analitica"] as const) {
      if (!M.hasTech(g,id) && !M.techGate(g,id)) apply(M.buyTech(g,id));
    }
    const pilot = g.rooms.find(r => r.type === "pilot");
    if (pilot && (g.stats.batches>0||M.hasTech(g,"analitica")) && !pilot.slots.some(s => s.item?.defId === "filtro-pilota")) {
      const slot = pilot.slots.findIndex(s=>!s.item);
      if (slot >= 0) apply(M.installGear(g,pilot.id,slot,"filtro-pilota"));
    }
  }
  if (strategy === "aggressive" && g.cash < reserve) {
    const round = g.finance?.rounds.find(r=>!M.investmentGate(g,r));
    if (round) apply(M.acceptInvestmentRound(g,round.id));
  }
  const backlog = strategy === "prudent" ? 1 : 3;
  const offers = g.offers.filter(o=>o.tier==="pilota" && (strategy==="aggressive" || !o.clauses.rush));
  const estimates = new Map(offers.map(o=>[o.id,M.contractForecast(g,o)]));
  offers.sort((a,b)=> (estimates.get(b.id)?.margin??-100)-(estimates.get(a.id)?.margin??-100) || a.id.localeCompare(b.id));
  if (M.releaseReady(g) && g.rooms.some(r=>r.type==="pilot")) {
    for (const o of offers) {
      if (g.jobs.length>=backlog) break;
      const estimate=M.contractForecast(g,o);
      // Idle fixed costs are sunk for the week. A contribution-positive startup order can limit burn.
      if(strategy==="prudent" && (!estimate.feasible || estimate.deadlineRisk ||
        ((estimate.margin??-100)<0 && !(g.jobs.length===0 && estimate.contribution>0)))) continue;
      apply(M.acceptOffer(g,o.id));
    }
  }
  return g;
}

/** All construction, hiring, deals and upgrades use the same validated actions as UI. */
export function simulate(strategy: Strategy, seed: number, weeks: number): ScenarioResult {
  if (!Number.isSafeInteger(weeks) || weeks < 1 || weeks > 2600) throw new Error("Invalid horizon");
  return withoutFloating(() => {
    let g = M.newGame("Aurelia benchmark", "sintesi");
    g.rngState = seedFromString(String(seed));
    const setup = strategy==="idle" ? {game:g,errors:[]} : setupPilot(g);
    g=setup.game;
    let minCash=g.cash, firstBatchWeek: number|null=null, maxBacklog=0, negativeCashWeeks=0;
    let revenue=0, operating=0, investing=0, financing=0, reconciliationErrors=0;
    for(let i=0;i<weeks;i++){
      if(g.distress?.bankrupt) break;
      if(strategy!=="idle") g=decide(g,strategy);
      maxBacklog=Math.max(maxBacklog,g.jobs.length);
      g=M.tick(g);
      if(firstBatchWeek===null && g.stats.batches>0) firstBatchWeek=g.week;
      minCash=Math.min(minCash,g.cash);
      if(g.cash<0) negativeCashWeeks++;
      const l=g.lastWeekSummary!;
      revenue+=operationalRevenue(l);
      operating+=l.cashFlow?.operating??0;
      investing+=l.cashFlow?.investing??0;
      financing+=l.cashFlow?.financing??0;
      if(l.cashFlow?.reconciliation!==0) reconciliationErrors++;
    }
    return {strategy,seed,weeks,firstBatchWeek,batches:g.stats.batches,cash:g.cash,minCash,
      debt:g.finance?.loan??0,reputation:g.reputation,quality:g.quality,revenue,operating,
      investing,financing,reconciliationErrors,maxBacklog,negativeCashWeeks,setupErrors:setup.errors,
      bankrupt:!!g.distress?.bankrupt,actualWeeks:g.week-1,receivables:M.workingCapital(g).receivables};
  });
}

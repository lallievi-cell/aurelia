import * as M from "@/tycoon/model";
import { seedFromString } from "@/tycoon/engine/foundation";
import { setupPilot } from "@/tycoon/engine/simulator";
import { withoutFloating } from "@/tycoon/floating";
import { operationalRevenue } from "@/tycoon/engine/cash";
import { buyIntroUpgrade, canAdvance } from "@/tycoon/engine/session";

export const STRATEGY_PROFILES = ["cdmo_volume", "quality_partnership", "rd_products"] as const;
export type StrategyProfile = (typeof STRATEGY_PROFILES)[number];
export const STRATEGY_HORIZONS = [52, 104, 260] as const;
export const STRATEGY_SEEDS = [42, 79, 116, 153, 190, 227] as const;

export type StrategySample = {
  week: number;
  cash: number;
  minCash: number;
  coreNet: number;
  batches: number;
  scrap: number;
  scrapRate: number;
  science: number;
  techCount: number;
  partnershipsCompleted: number;
  licensesCompleted: number;
  productsLaunched: number;
  commerceRevenue: number;
  reconciliationErrors: number;
  bankrupt: boolean;
};

export type StrategyTrial = {
  strategy: StrategyProfile;
  seed: number;
  errors: string[];
  samples: StrategySample[];
};

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)]!;
}

/** Places a room at the first legal connected position on owned parcels. */
function buildAndConnectRoom(g: M.Game, type: M.RoomType): M.Game | null {
  const { cols, rows } = M.campusDimensions(g);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (M.canPlace(g, type, c, r)) continue;
      let next = M.placeRoom(g, type, c, r);
      if (typeof next === "string") continue;
      const room = next.rooms.find((rm) => rm.type === type && rm.c === c && rm.r === r);
      if (!room) continue;
      const path = M.connectionPlan(next, room);
      if (!path) continue;
      let ok = true;
      for (const cell of path) {
        const step = M.placeCorridor(next, cell.c, cell.r);
        if (typeof step === "string") {
          ok = false;
          break;
        }
        next = step;
      }
      if (ok) return next;
    }
  }
  return null;
}

function hireRoleIfAvailable(g: M.Game, role: M.Role, reserveCash: number): M.Game {
  if (g.staff.some((s) => s.role === role)) return g;
  const cand = g.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
  if (cand && g.staff.length < M.headroom(g) && g.cash >= reserveCash + M.hireCost(cand.skill)) {
    const hired = M.hire(g, cand.id);
    if (typeof hired !== "string") return hired;
  }
  return g;
}

function ensureStaffInRoom(g: M.Game, roomId: string, role: M.Role, reserveCash: number): M.Game {
  if (g.staff.some((s) => s.roomId === roomId && s.role === role)) return g;
  const free = g.staff.find((s) => s.role === role && !s.roomId);
  if (free) {
    const next = M.assign(g, free.id, roomId);
    if (typeof next !== "string") return next;
  }
  const cand = g.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
  if (cand && g.staff.length < M.headroom(g) && g.cash >= reserveCash + M.hireCost(cand.skill)) {
    const hired = M.hire(g, cand.id);
    if (typeof hired !== "string") {
      const assigned = M.assign(hired, cand.id, roomId);
      if (typeof assigned !== "string") return assigned;
      return hired;
    }
  }
  return g;
}

function ensureGearInRoom(g: M.Game, roomId: string, defId: string, reserveCash: number): M.Game {
  const room = g.rooms.find((r) => r.id === roomId);
  if (!room || room.slots.some((s) => s.item?.defId === defId)) return g;
  const idx = room.slots.findIndex((s) => !s.item);
  if (idx < 0) return g;
  const def = M.gearDef(defId);
  if (def.tech && !M.hasTech(g, def.tech)) return g;
  if (g.cash < reserveCash + def.cost) return g;
  const inst = M.installGear(g, roomId, idx, defId);
  return typeof inst === "string" ? g : inst;
}

function ensurePowerHeadroom(g: M.Game, neededKw: number, reserveCash: number): M.Game {
  const pr = M.powerReport(g);
  if (pr.supply - pr.demand >= neededKw) return g;
  if (!M.hasTech(g, "utilities")) {
    if (!M.techGate(g, "utilities") && g.cash >= reserveCash + 120_000) {
      const t = M.buyTech(g, "utilities");
      if (typeof t !== "string") g = t;
    } else return g;
  }
  let pwr = g.rooms.find((r) => r.type === "power");
  if (!pwr && g.cash >= reserveCash + 150_000) {
    const built = buildAndConnectRoom(g, "power");
    if (built) {
      g = built;
      pwr = g.rooms.find((r) => r.type === "power");
    }
  }
  if (!pwr) return g;
  const emptyIdx = pwr.slots.findIndex((s) => !s.item);
  if (emptyIdx >= 0 && g.cash >= reserveCash + 85_000) {
    const inst = M.installGear(g, pwr.id, emptyIdx, emptyIdx === 0 ? "trasformatore" : "generatore");
    if (typeof inst !== "string") return inst;
  }
  const supIdx = pwr.slots.findIndex(
    (s) => s.item && (s.item.defId === "trasformatore" || s.item.defId === "generatore") && s.item.level < 3,
  );
  if (supIdx >= 0 && g.cash >= reserveCash + 100_000) {
    const up = M.upgradeGear(g, pwr.id, supIdx);
    if (typeof up !== "string") return up;
  }
  return g;
}

function tryBuyTech(g: M.Game, id: M.TechId, reserveCash: number): M.Game {
  if (M.hasTech(g, id) || M.techGate(g, id)) return g;
  const cost = M.techDef(id).cash;
  if (g.cash < reserveCash + cost) return g;
  const next = M.buyTech(g, id);
  return typeof next === "string" ? g : next;
}

function tryBuyParcel(g: M.Game, id: M.ParcelId, reserveCash: number): M.Game {
  if (g.owned.includes(id)) return g;
  const q = M.parcelPurchaseQuote(g, id);
  if (!q || q.block || q.cashAfter < reserveCash) return g;
  const next = M.buyParcel(g, id);
  return typeof next === "string" ? g : next;
}

function upgradePilotAndQc(g: M.Game, reserveCash: number, targetBalanceLv: number): M.Game {
  const pilot = g.rooms.find((r) => r.type === "pilot");
  if (pilot && M.hasTech(g, "reattore50")) {
    const rIdx = pilot.slots.findIndex((s) => s.item?.defId === "reattore" && s.item.level < 2);
    if (rIdx >= 0 && g.cash >= reserveCash + 55_000) {
      const up = M.upgradeGear(g, pilot.id, rIdx);
      if (typeof up !== "string") g = up;
    }
  }
  const qc = g.rooms.find((r) => r.type === "qc");
  if (qc) {
    const bIdx = qc.slots.findIndex((s) => s.item?.defId === "bilancia" && s.item.level < targetBalanceLv);
    if (bIdx >= 0 && g.cash >= reserveCash + 45_000) {
      const up = M.upgradeGear(g, qc.id, bIdx);
      if (typeof up !== "string") g = up;
    }
  }
  return g;
}

// The player cannot wait for revenue at the patent prompt. Budget for the entire
// first licensing path before staffing the lab, plus six weeks of running costs.
function patentBudget(g: M.Game, reserve: number) {
  const plot = M.campusParcels(g).find((p) => p.id === "clinica")!;
  const clinic = M.techDef("clinica1");
  const licensing = M.techDef("licenze");
  return {
    cash: reserve + clinic.cash + plot.cost + M.roomDef("phase1").shell + M.gearDef("pharmacy").cost
      + M.NEXT_STAGE.patent!.cost + licensing.cash + 200_000, // hiring and corridor allowance
    science: clinic.sci + licensing.sci,
  };
}

// When no study needs these rooms, protect cash by selling idle facilities
// at the same partial resale value as the player. Keep scientists on payroll.
function downsizeIdleLabs(g: M.Game): M.Game {
  if (!g.stats.licenses || g.cash >= 10 * M.weeklyFixedCost(g).total) return g;
  if (g.pipeline.some((p) => !["failed", "launched", "licensed"].includes(p.stage))) return g;
  for (const room of g.rooms) {
    if (room.type !== "phase1" && room.type !== "preclinical") continue;
    for (const [index, slot] of room.slots.entries()) {
      if (slot.item) g = M.removeGear(g, room.id, index);
    }
    const next = M.removeRoom(g, room.id);
    if (typeof next !== "string") g = next;
  }
  return g;
}

function blockedWeek(g: M.Game): string {
  const p = M.waitingProgram(g);
  const reason = g.pendingDecision?.id ?? (p ? p.stage + " · " + (M.researchGate(g, p) ?? "decision pending") : "cannot advance");
  return `Week ${g.week}: ${reason}`;
}

export function strategyTrial(strategy: StrategyProfile, seed: number): StrategyTrial {
  return withoutFloating(() => {
    let g = M.newGame("Campus Strategia", "sintesi", 2);
    g.rngState = seedFromString(String(seed));
    const setup = setupPilot(g);
    g = setup.game;
    const errors = [...setup.errors];
    const samples: StrategySample[] = [];

    let minCash = g.cash;
    let scrap = 0;
    let coreNet = 0;
    let commerceRevenue = 0;
    let partnershipsCompleted = 0;
    let prevPartnerStatus: string | null = null;
    let reconciliationErrors = 0;
    let introDone = false;

    for (let week = 1; week <= 260; week++) {
      if (g.distress?.bankrupt) {
        if (STRATEGY_HORIZONS.includes(week as 52 | 104 | 260)) {
          samples.push({
            week,
            cash: g.cash,
            minCash,
            coreNet,
            batches: g.stats.batches,
            scrap,
            scrapRate: g.stats.batches + scrap > 0 ? scrap / (g.stats.batches + scrap) : 0,
            science: g.science,
            techCount: g.tech.length,
            partnershipsCompleted,
            licensesCompleted: g.stats.licenses,
            productsLaunched: g.products.length,
            commerceRevenue,
            reconciliationErrors,
            bankrupt: true,
          });
        }
        continue;
      }

      // 1. Resolve strategic dilemmas deterministically picking cheapest affordable choice.
      if (g.pendingDecision) {
        const choice = g.pendingDecision.choices
          .slice()
          .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))
          .find((c) => (c.cost ?? 0) <= Math.max(0, g.cash));
        if (choice) {
          g = M.resolveDecision(g, choice.id);
        }
      }

      const reserve = Math.max(120_000, 6 * M.weeklyFixedCost(g).total);

      // 2. First delivery upgrade tailored to strategy.
      if (!introDone && g.stats.batches > 0) {
        const next = buyIntroUpgrade(g, strategy === "quality_partnership" ? "quality" : "speed");
        if (typeof next !== "string") {
          g = next;
          introDone = true;
        }
      }

      // 3. Keep power headroom before installing new machines.
      g = ensurePowerHeadroom(g, strategy === "rd_products" ? 3 : 2, reserve);

      // 4. Strategy-specific investments using ONLY legal commands.
      if (strategy === "cdmo_volume") {
        g = tryBuyTech(g, "gmp", reserve);
        g = tryBuyTech(g, "reattore50", reserve);
        g = tryBuyTech(g, "commerciale", reserve);
        g = upgradePilotAndQc(g, reserve, 2);
      } else if (strategy === "quality_partnership") {
        // Hire the starter commercial specialist before candidates rotate away.
        if (g.stats.batches >= 1) {
          g = hireRoleIfAvailable(g, "commercial", reserve);
        }
        g = tryBuyTech(g, "gmp", reserve);
        g = tryBuyTech(g, "commerciale", reserve);
        g = tryBuyTech(g, "rinnovi", reserve);
        g = tryBuyTech(g, "partnership", reserve);
        g = tryBuyTech(g, "reattore50", reserve);
        g = tryBuyTech(g, "analitica", reserve);
        g = upgradePilotAndQc(g, reserve, 3);
        if (M.hasTech(g, "partnership")) {
          let meeting = g.rooms.find((r) => r.type === "meeting");
          if (!meeting && g.cash >= reserve + 75_000) {
            const built = buildAndConnectRoom(g, "meeting");
            if (built) {
              g = built;
              meeting = g.rooms.find((r) => r.type === "meeting");
            }
          }
          if (meeting) {
            g = ensureGearInRoom(g, meeting.id, "tavolo-negoziale", reserve);
            g = ensureGearInRoom(g, meeting.id, "terminale-accordi", reserve);
            g = ensureStaffInRoom(g, meeting.id, "commercial", reserve);
            if (g.partnership?.status !== "active" && g.cash >= reserve + 10_000) {
              const proposals = M.partnershipProposals(g, meeting.id);
              const pick = proposals[0];
              if (pick) {
                const signed = M.signPartnership(g, meeting.id, pick.client.id, ["zeroScrap"]);
                if (typeof signed !== "string") g = signed;
              }
            }
          }
        }
      } else if (strategy === "rd_products") {
        g = downsizeIdleLabs(g);
        // Stabilize CDMO cashflow first (pilot 50L + strong QC) to fund the R&D division.
        g = tryBuyTech(g, "gmp", reserve);
        g = tryBuyTech(g, "reattore50", reserve);
        g = upgradePilotAndQc(g, reserve, 3);

        const discReserve = Math.max(950_000, 10 * M.weeklyFixedCost(g).total);
        const budget = patentBudget(g, reserve);
        const preclinReserve = Math.max(budget.cash, 12 * M.weeklyFixedCost(g).total);
        g = tryBuyTech(g, "scoperta", discReserve);
        if (M.hasTech(g, "scoperta")) {
          // Discovery bundle: shell (110k) + banco (20k) + margin.
          let disc = g.rooms.find((r) => r.type === "discovery");
          if (!disc && g.cash >= discReserve + 180_000) {
            const built = buildAndConnectRoom(g, "discovery");
            if (built) {
              g = built;
              disc = g.rooms.find((r) => r.type === "discovery");
            }
          }
          if (disc) {
            g = ensureGearInRoom(g, disc.id, "banco", reserve);
            g = ensureStaffInRoom(g, disc.id, "scientist", reserve);
          }

          // Start a first molecule once discovery is online; wait for deeper cash before starting subsequent cycles.
          const hasAnyActive = g.pipeline.some((p) => !["failed", "launched", "licensed"].includes(p.stage));
          const startCashFloor = g.stats.licenses >= 1 ? Math.max(2_200_000, preclinReserve + 400_000) : discReserve + 100_000;
          if (!hasAnyActive && disc && disc.slots.some((s) => s.item?.defId === "banco") && g.cash >= startCashFloor) {
            const started = M.startProgram(g, "Infezioni", "chimica");
            if (typeof started !== "string") g = started;
          }

          // Research foundation techs.
          g = tryBuyTech(g, "preclinica", discReserve);
          g = tryBuyTech(g, "brevetti", discReserve);

          // Preclinical bundle: higher reserve so early scrap streaks cannot drain cash before the pilot line builds a cushion.
          if (M.hasTech(g, "brevetti") && g.science >= budget.science && g.pipeline.some((p) => p.stage === "preclinical")) {
            const hasPreclinRoom = g.rooms.some((r) => r.type === "preclinical");
            if (!hasPreclinRoom && !g.owned.includes("scienza") && g.cash >= preclinReserve + 680_000) {
              g = tryBuyParcel(g, "logistica", preclinReserve + 540_000);
              if (g.owned.includes("logistica")) g = tryBuyParcel(g, "scienza", preclinReserve + 340_000);
            }
            if (g.owned.includes("scienza")) {
              let prec = g.rooms.find((r) => r.type === "preclinical");
              if (!prec && g.cash >= preclinReserve + 400_000) {
                const built = buildAndConnectRoom(g, "preclinical");
                if (built) {
                  g = built;
                  prec = g.rooms.find((r) => r.type === "preclinical");
                }
              }
              if (prec) {
                // Install saggi and assign scientist immediately using reserve (never leave an empty draining room!).
                g = ensureGearInRoom(g, prec.id, "saggi", reserve);
                g = ensureStaffInRoom(g, prec.id, "scientist", reserve);
              }
            }
          }

          // Completing preclinical opens the patent prompt immediately. Only now
          // can the player unlock the clinic, without advancing the clock.
          const waiting = M.waitingProgram(g);
          if (waiting?.stage === "preclinical") {
            const result = M.advanceProgram(g, waiting.id);
            if (typeof result === "string") {
              errors.push(blockedWeek(g));
              break;
            }
            g = result;
          }

          // Once a molecule is patented, unlock licenze using reserve (licenseOut pays ~600k immediately) and monetize cleanly.
          const activeProg = g.pipeline.find((p) => !["failed", "launched", "licensed"].includes(p.stage));
          if (activeProg?.patented && !M.hasTech(g, "licenze") && M.hasTech(g, "brevetti")) {
            g = tryBuyTech(g, "licenze", reserve);
          }
          if (
            activeProg?.patented &&
            M.hasTech(g, "licenze") &&
            activeProg.stage !== "approved" &&
            (g.stats.licenses < 1 || g.cash < 2_400_000)
          ) {
            const licensed = M.licenseOut(g, activeProg.id);
            if (typeof licensed !== "string") g = licensed;
          }

          // Lazy clinical room bundles: patent -> phase1 sets program.patented = true (requires phase1 + pharmacy, NOT licenses >= 1).
          const progNow = g.pipeline.find((p) => !["failed", "launched", "licensed"].includes(p.stage));
          const needsPhase1 = progNow?.stage === "patent" || progNow?.stage === "phase1" || progNow?.stage === "phase2";
          const needsPhase2 = progNow?.stage === "phase1" || progNow?.stage === "phase2";

          if (needsPhase1 && M.hasTech(g, "preclinica") && M.hasTech(g, "brevetti")) {
            g = tryBuyTech(g, "clinica1", reserve);
            if (M.hasTech(g, "clinica1")) {
              if (g.owned.includes("scienza") && !g.owned.includes("clinica")) {
                g = tryBuyParcel(g, "clinica", reserve);
              }
              if (g.owned.includes("clinica")) {
                let p1 = g.rooms.find((r) => r.type === "phase1");
                if (!p1 && g.cash >= reserve + M.roomDef("phase1").shell) {
                  const built = buildAndConnectRoom(g, "phase1");
                  if (built) {
                    g = built;
                    p1 = g.rooms.find((r) => r.type === "phase1");
                  }
                }
                if (p1) {
                  g = ensureGearInRoom(g, p1.id, "pharmacy", reserve);
                  // Defer letti and clinical staff until after first license bootstrap and strong cash cushion.
                  if (g.stats.licenses >= 1 && g.cash >= 2_400_000) {
                    g = ensureGearInRoom(g, p1.id, "letti", reserve);
                    g = ensureStaffInRoom(g, p1.id, "clinical", reserve);
                  }
                }
              }
              if (g.stats.licenses >= 1 && g.cash >= 2_400_000) {
                g = tryBuyTech(g, "affari", discReserve);
              }
            }
          }

          if (needsPhase2 && g.stats.licenses >= 1 && M.hasTech(g, "clinica1") && g.owned.includes("clinica") && g.cash >= discReserve + 1_200_000) {
            g = tryBuyTech(g, "clinica2", discReserve);
            if (M.hasTech(g, "clinica2")) {
              g = tryBuyTech(g, "clinica3", discReserve);
              let p23 = g.rooms.find((r) => r.type === "phase23");
              if (!p23 && g.cash >= discReserve + 540_000) {
                const built = buildAndConnectRoom(g, "phase23");
                if (built) {
                  g = built;
                  p23 = g.rooms.find((r) => r.type === "phase23");
                }
              }
              if (p23) {
                g = ensureGearInRoom(g, p23.id, "unitdose", reserve);
                if (M.hasTech(g, "clinica3")) {
                  g = ensureGearInRoom(g, p23.id, "tmf", reserve);
                  g = ensureGearInRoom(g, p23.id, "biostat", discReserve);
                }
                g = ensureStaffInRoom(g, p23.id, "clinical", reserve);
              }
              if (M.hasTech(g, "affari")) {
                let reg = g.rooms.find((r) => r.type === "regulatory");
                if (!reg && g.cash >= discReserve + 210_000) {
                  const built = buildAndConnectRoom(g, "regulatory");
                  if (built) {
                    g = built;
                    reg = g.rooms.find((r) => r.type === "regulatory");
                  }
                }
                if (reg) {
                  g = ensureGearInRoom(g, reg.id, "dossier", reserve);
                  g = ensureStaffInRoom(g, reg.id, "regulatory", reserve);
                }
              }
            }
          }
        }

        // Advance active molecule or launch approved product.
        const prog = g.pipeline.find((p) => !["failed", "launched", "licensed"].includes(p.stage));
        if (prog?.stage === "approved") {
          const launched = M.launchProduct(g, prog.id);
          if (typeof launched !== "string") g = launched;
        } else if (prog?.waiting && !M.researchGate(g, prog)) {
          const adv = M.advanceProgram(g, prog.id, "aifa");
          if (typeof adv !== "string") g = adv;
        }

        // Manage M5.3 physical stock policy: protect against stockout while keeping full margin when stocked.
        for (const prod of g.products) {
          if ((prod.stock ?? 0) <= 6 && prod.productionMode !== "outsource") {
            g = M.setProductProductionMode(g, prod.id, "outsource");
          } else if ((prod.stock ?? 0) >= 24 && prod.productionMode === "outsource") {
            g = M.setProductProductionMode(g, prod.id, "inhouse");
          }
        }
      }

      // 5. Contract acceptance policy.
      const maxBacklog = strategy === "quality_partnership" ? 1 : 2;
      const offers = g.offers
        .filter((o) => {
          if (o.tier === "pilota") return true;
          if (o.tier === "standard" && M.hasTech(g, "reattore50")) return true;
          return false;
        })
        .filter((o) => strategy !== "quality_partnership" || M.contractKind(o) !== "rush")
        .map((o) => ({ o, f: M.contractForecast(g, o) }))
        .sort(
          (a, b) =>
            Number(!!b.o.intro) - Number(!!a.o.intro) ||
            (b.f.margin ?? -100) - (a.f.margin ?? -100) ||
            a.o.id.localeCompare(b.o.id),
        );

      for (const { o, f } of offers) {
        if (g.jobs.length >= maxBacklog) break;
        if (!f.feasible || (strategy === "quality_partnership" && f.deadlineRisk)) continue;
        const acc = M.acceptOffer(g, o.id);
        if (typeof acc !== "string") g = acc;
      }

      // 6. Never simulate income through a pause that also blocks manual stepping.
      if (!canAdvance(g)) {
        errors.push(blockedWeek(g));
        break;
      }
      minCash = Math.min(minCash, g.cash);
      g = M.tick(g);
      minCash = Math.min(minCash, g.cash);

      const statusNow = g.partnership?.status ?? null;
      if (prevPartnerStatus === "active" && statusNow === "completed") partnershipsCompleted++;
      prevPartnerStatus = statusNow;

      const report = g.productionReport!;
      scrap += report.scrapped;
      const ledger = g.lastWeekSummary!;
      coreNet += operationalRevenue(ledger) - ledger.expenses.total + (ledger.cashFlow?.investing ?? 0);
      commerceRevenue += ledger.revenue.commerce;
      if (ledger.cashFlow?.reconciliation !== 0) reconciliationErrors++;

      if (STRATEGY_HORIZONS.includes(week as 52 | 104 | 260)) {
        samples.push({
          week,
          cash: g.cash,
          minCash,
          coreNet,
          batches: g.stats.batches,
          scrap,
          scrapRate: g.stats.batches + scrap > 0 ? scrap / (g.stats.batches + scrap) : 0,
          science: g.science,
          techCount: g.tech.length,
          partnershipsCompleted,
          licensesCompleted: g.stats.licenses,
          productsLaunched: g.products.length,
          commerceRevenue,
          reconciliationErrors,
          bankrupt: !!g.distress?.bankrupt,
        });
      }
    }

    return { strategy, seed, errors, samples };
  });
}

export function summarizeStrategies(trials: StrategyTrial[]) {
  return STRATEGY_PROFILES.map((strategy) => {
    const group = trials.filter((t) => t.strategy === strategy);
    return {
      strategy,
      n: group.length,
      horizons: STRATEGY_HORIZONS.map((week, idx) => {
        const rows = group.map((t) => t.samples[idx]!);
        return {
          week,
          bankrupt: rows.filter((r) => r.bankrupt).length,
          cash: median(rows.map((r) => r.cash)),
          minCash: median(rows.map((r) => r.minCash)),
          coreNet: median(rows.map((r) => r.coreNet)),
          batches: median(rows.map((r) => r.batches)),
          scrapRate: Number(median(rows.map((r) => r.scrapRate)).toFixed(4)),
          science: Number(median(rows.map((r) => r.science)).toFixed(1)),
          techCount: median(rows.map((r) => r.techCount)),
          partnershipsCompleted: median(rows.map((r) => r.partnershipsCompleted)),
          licensesCompleted: median(rows.map((r) => r.licensesCompleted)),
          productsLaunched: median(rows.map((r) => r.productsLaunched)),
          commerceRevenue: median(rows.map((r) => r.commerceRevenue)),
          reconciliationErrors: rows.reduce((s, r) => s + r.reconciliationErrors, 0),
        };
      }),
    };
  });
}

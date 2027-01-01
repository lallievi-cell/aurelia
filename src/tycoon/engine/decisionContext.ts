import { decisionRival } from "@/tycoon/engine/activeRivals";
import { BALANCE } from "@/tycoon/balance";
import { campusRoomName, gearOn, lotId, type Game, type Room } from "@/tycoon/model";
import { eventStockFits } from "@/tycoon/engine/decisionStock";

type Anchor = { key: string; label: string };
const fact = (key: string, label: string): Anchor => ({ key, label });
const report = (g: Game) => (g.productionReport?.week === g.week ? g.productionReport : undefined);
const machine = { pilot: "reattore", plant: "reattore-gmp", sterile: "bioreattore" };
export function equippedLine(g: Game, room: Room) {
  const type = room.type;
  return (
    (type === "pilot" || type === "plant" || type === "sterile") &&
    room.slots.some((s, i) => s.item?.defId === machine[type] && gearOn(g, room.id, i))
  );
}

// Work on an earlier attempt (even of the same order) cannot justify an incident.
function lineWork(g: Game, sterile: boolean) {
  for (const w of report(g)?.work ?? []) {
    if (w.phase !== "reazione" || !(w.amount > 0) || w.sourceRoomId !== w.roomId) continue;
    const job = g.jobs.find((j) => j.id === w.jobId);
    if (
      !job ||
      job.intro ||
      job.status !== "active" ||
      job.roomId !== w.roomId ||
      job.step === "rilascio" ||
      !job.materialsReserved ||
      job.done >= job.batches ||
      lotId(job) !== w.lotId
    )
      continue;
    const room = g.rooms.find((r) => r.id === w.roomId);
    if (
      !room ||
      (room.type === "sterile") !== sterile ||
      (room.type !== "pilot" && room.type !== "plant" && room.type !== "sterile") ||
      room.slots[w.stationIndex]?.item?.defId !== machine[room.type] ||
      !gearOn(g, room.id, w.stationIndex)
    )
      continue;
    return fact(
      [w.lotId, w.roomId, w.stationIndex].join("/"),
      job.client +
        " · Lotto " +
        (job.done + 1) +
        "/" +
        job.batches +
        " · " +
        campusRoomName(g, room),
    );
  }
}

export function hospitalStock(g: Game) {
  return g.products
    .filter((p) => (p.stock ?? 0) >= BALANCE.ownProduct.unitsPerBatch)
    .sort((a, b) => (b.stock ?? 0) - (a.stock ?? 0))[0];
}
export function emptyShelf(g: Game) {
  return g.products
    .filter(
      (p) =>
        p.productionMode !== "outsource" &&
        p.stock === 0 &&
        (p.stockoutWeeks ?? 0) > 0 &&
        (p.weeklyDemand ?? 0) > 0 &&
        (p.salesWeek === undefined || p.salesWeek === g.week),
    )
    .sort((a, b) => (b.stockoutWeeks ?? 0) - (a.stockoutWeeks ?? 0))[0];
}
export function windowProduct(g: Game) {
  return g.products.find(
    (p) =>
      (p.stock ?? 0) > 0 && (p.stock ?? 0) < BALANCE.ownProduct.maxStock && (p.lastSold ?? 0) > 0,
  );
}
export function deliveredClient(g: Game) {
  const parcel = report(g)?.deliveries.find(
    (d) => d.amount > 0 && d.onTime && !d.intro && d.clientId,
  );
  const client = parcel && g.clients.find((c) => c.id === parcel.clientId);
  if (parcel && client) return { parcel, client };
}
export function waitingLot(g: Game) {
  const r = report(g);
  if (!r?.waitingQC || !r.qcCapacity || r.qcUsed < r.qcCapacity - 1e-8) return;
  return g.jobs.find(
    (j) =>
      !j.intro &&
      !j.partnershipId &&
      !j.ownProductId &&
      j.status === "active" &&
      j.step === "rilascio" &&
      j.due >= g.week &&
      j.due <= g.week + 2 &&
      !j.lateHit,
  );
}

function facility(g: Game, type: Room["type"], ...tools: string[]) {
  const room = g.rooms.find(
    (r) =>
      r.type === type &&
      r.slots.some((s, i) => s.item && tools.includes(s.item.defId) && gearOn(g, r.id, i)),
  );
  if (room) return fact(room.id, campusRoomName(g, room));
}
const anchors: Record<string, (g: Game) => Anchor | undefined> = {
  reactor_breakdown: (g) => lineWork(g, false),
  cleanroom_contamination: (g) => lineWork(g, true),
  batch_rush_emergency: (g) => {
    const p = hospitalStock(g);
    if (p) return fact(p.id, p.code + " · " + p.stock + " unità in magazzino");
  },
  own_product_stockout_press: (g) => {
    const p = emptyShelf(g);
    if (p)
      return fact(
        p.id,
        p.code +
          " · Scorte finite · " +
          p.weeklyDemand +
          (p.weeklyDemand === 1 ? " richiesta" : " richieste"),
      );
  },
  own_product_pharmacy_boom: (g) => {
    const p = windowProduct(g);
    if (p) return fact(p.id, p.code + " · " + p.lastSold + " unità vendute");
  },
  rival_counterfeit: (g) => {
    const rival = decisionRival(g, "rival_counterfeit");
    if (rival) return fact(rival.id, rival.name);
  },
  poach_attempt: (g) => {
    const rival = decisionRival(g, "poach_attempt");
    const s = g.staff.find((s) => s.role === "scientist" && s.skill >= 4);
    if (rival && s) return fact(s.id + "/" + rival.id, s.name + " · " + rival.name);
  },
  clinical_adverse_event: (g) => {
    const p = g.pipeline.find(
      (p) => p.stage.startsWith("phase") && !p.waiting && p.workWeek === g.week,
    );
    if (p) return fact(p.id + "/" + p.stage, p.code + " · Studio in corso");
  },
  partnership_milestone_dinner: (g) => {
    const a = g.partnership;
    if (a?.status === "active")
      return fact(a.id, a.clientName + " · " + a.delivered + "/" + a.targetBatches + " lotti");
  },
  prototype_benchmark_leak: (g) => {
    for (const r of g.rooms) {
      if (r.type !== "proto") continue;
      const s = r.prototypeStudy ?? r.lastPrototypeStudy;
      if (s) return fact(s.id, s.programCode + " · " + campusRoomName(g, r));
    }
  },
  devstudio_focus_group: (g) => {
    const r = g.rooms.find((r) => r.type === "devstudio" && r.devStudy);
    if (r?.devStudy)
      return fact(r.devStudy.programId, r.devStudy.programCode + " · " + campusRoomName(g, r));
  },
  workshop_spare_parts_offer: (g) => facility(g, "workshop", "banco-riparazioni"),
  qc_rapid_calibration_check: (g) => facility(g, "qc", "analizzatore-rapido", "autoverifica"),
  reserve_grid_surge: (g) => facility(g, "power", "accumulatore"),
  green_synthesis_patent: (g) => facility(g, "discovery", "banco"),
  ai_drug_design: (g) => facility(g, "discovery", "banco"),
  punctual_delivery: (g) => {
    const d = deliveredClient(g);
    if (d) return fact(d.parcel.lotId, d.client.name + " · Consegna puntuale");
  },
  release_queue: (g) => {
    const j = waitingLot(g);
    if (j) return fact(lotId(j), j.client + " · Consegna entro la sett. " + j.due);
  },
  scrap_review: (g) => {
    const count = report(g)?.scrapped;
    if (count)
      return fact(
        String(count),
        count === 1
          ? "1 lotto scartato questa settimana"
          : count + " lotti scartati questa settimana",
      );
  },
  repair_notes: (g) => {
    const visit = g.rooms.find(
      (r) => r.type === "workshop" && r.serviceLog?.week === g.week,
    )?.serviceLog;
    if (visit && !visit.preventive)
      return fact(visit.worker + "/" + visit.targetId, "Riparazione · " + visit.target);
  },
  coffee_queue: (g) => {
    const misses = report(g)?.loungeMisses;
    const cafe = g.rooms.find((r) => r.type === "cafe" && (misses?.[r.id] ?? 0) > 0);
    if (cafe) return fact(cafe.id, campusRoomName(g, cafe) + " · Pause saltate");
  },
  first_permission: (g) => {
    const project = g.pipeline.find((p) => p.stage === "approved" && p.approvalWeek === g.week);
    if (project) return fact(project.id, project.code + " · Approvato questa settimana");
  },
  patent_countdown: (g) => {
    const p = g.products.find((p) => p.patented && p.patentLeft > 0 && p.patentLeft <= 8);
    if (p) return fact(p.id, p.code + " · Brevetto fino alla sett. " + (g.week + p.patentLeft));
  },
  parallel_shifts: (g) => {
    const lines = new Set(
      report(g)
        ?.work?.filter((w) => w.amount > 0 && w.phase !== "rilascio")
        .map((w) => w.sourceRoomId),
    );
    if (lines.size >= 2)
      return fact([...lines].sort().join("/"), lines.size + " linee al lavoro questa settimana");
  },
};

export function decisionContext(g: Game, id: string): Anchor | undefined {
  return Object.hasOwn(anchors, id) ? anchors[id]!(g) : undefined;
}
export function decisionRelevant(g: Game, id: string, saved?: { key: string; week: number }) {
  if (!eventStockFits(g, id)) return false;
  if (!Object.hasOwn(anchors, id)) return !saved;
  const anchor = decisionContext(g, id);
  if (!anchor) return false;
  // Old saves only pinned the employee, or nobody. Do not silently substitute
  // a new competitor if one was acquired before the player reopened the alert.
  if (g.pendingDecision?.id === id && (id === "poach_attempt" || id === "rival_counterfeit")) {
    if (!saved) return !g.rivals.some((r) => r.acquired);
    if (id === "poach_attempt" && anchor.key === saved.key + "/" + decisionRival(g, id)?.id)
      return saved.week === g.week && !g.rivals.some((r) => r.acquired);
  }
  return !saved || (saved.week === g.week && saved.key === anchor.key);
}

import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { DECISION_EVENTS } = load("src/tycoon/events.ts");
const { decisionContext } = load("src/tycoon/engine/decisionContext.ts");
const base = setupPilot(m.newGame("Milano", "sintesi", 2)).game;
export function workingLine() {
  let g = structuredClone(base);
  g = m.acceptOffer(g, g.offers.find((o) => !o.intro).id);
  g.week = 12;
  g.jobs[0].due = 18;
  return m.tick(g);
}

// Supply one specific fact to a unit test. The tests retain their own cash,
// RNG state and boundary values. The career benchmark uses no synthetic facts.
export function supplyEvidence(g, id) {
  const deck = (type, ...items) => {
    if (!g.rooms.some((r) => r.type === "pilot")) {
      const { rooms, tiles, owned } = structuredClone(base);
      Object.assign(g, { rooms, tiles, owned });
    }
    const r = g.rooms.find((r) => r.type === "pilot");
    r.type = type;
    for (const [i, defId] of items.entries()) r.slots[i].item = { defId, level: 1 };
    return r;
  };
  const report = () =>
    (g.productionReport = {
      week: g.week,
      deliveries: [],
      qcCapacity: 0,
      qcUsed: 0,
      waitingQC: 0,
      scrapped: 0,
      work: [],
    });
  const product = {
    id: "p",
    code: "Ilex",
    stock: 64,
    lastSold: 4,
    productionMode: "inhouse",
    salesWeek: g.week,
    weeklyDemand: 4,
    patented: true,
    patentLeft: 5,
  };
  switch (id) {
    case "reactor_breakdown":
    case "cleanroom_contamination":
    case "release_queue": {
      const live = workingLine();
      const sterile = id === "cleanroom_contamination";
      const line = deck(sterile ? "sterile" : "pilot", sterile ? "bioreattore" : "reattore");
      if (sterile) line.slots[2].item = { defId: "generatore", level: 1 };
      g.jobs = live.jobs;
      g.jobs[0].roomId = line.id;
      g.jobs[0].due = g.week + 1;
      g.productionReport = live.productionReport;
      g.productionReport.week = g.week;
      for (const w of g.productionReport.work) w.roomId = w.sourceRoomId = line.id;
      if (id === "release_queue") {
        g.jobs[0].step = "rilascio";
        Object.assign(g.productionReport, { waitingQC: 1, qcCapacity: 1, qcUsed: 1 });
      }
      break;
    }
    case "api_supplier_crisis":
    case "raw_material_cartel":
    case "receiving_dock_discount": {
      deck("pilot", "reattore");
      g.solvent = g.eccipient = 0;
      if (id === "receiving_dock_discount") {
        g.tech.push("ricevimento");
        const warehouse = g.rooms.find((r) => r.type === "warehouse");
        warehouse.slots[1].item = { defId: "accettazione", level: 1 };
        warehouse.slots[2].item = { defId: "pianificatore", level: 1 };
      }
      break;
    }
    case "reserve_grid_surge":
      deck("power", "accumulatore").reserveCharge = g.rngState === 1 ? 1 : 4;
      break;
    case "workshop_spare_parts_offer":
      deck("workshop", "banco-riparazioni");
      break;
    case "green_synthesis_patent":
    case "ai_drug_design":
      deck("discovery", "banco");
      break;
    case "qc_rapid_calibration_check":
      deck("qc", "analizzatore-rapido");
      break;
    case "prototype_benchmark_leak":
      g.tech.push("prototipi");
      g.pipeline = [{ id: "p", code: "Ilex", stage: "discovery" }];
      deck("proto", "banco-prototipi").prototypeStudy = {
        id: "proto",
        programId: "p",
        programCode: "Ilex",
        options: [{}, {}],
      };
      break;
    case "devstudio_focus_group":
      g.tech.push("sviluppo-prodotto");
      g.pipeline = [{ id: "p", code: "Ilex", stage: "approved" }];
      deck("devstudio", "banco-prove").devStudy = { programId: "p", programCode: "Ilex" };
      break;
    case "wellness_ergonomics_day":
      deck("wellness", "lettino");
      break;
    case "union_strike":
      while (g.staff.length < 4) g.staff.push({ ...g.staff[0], id: "extra" + g.staff.length });
      break;
    case "poach_attempt":
      if (!g.staff.some((s) => s.role === "scientist" && s.skill >= 4))
        g.staff.push({
          id: "sc",
          role: "scientist",
          name: "Rina",
          skill: 5,
          salary: 7000,
          morale: 96,
          energy: 61,
        });
      break;
    case "batch_rush_emergency":
    case "own_product_pharmacy_boom":
    case "patent_countdown":
      g.products = [product];
      break;
    case "own_product_stockout_press":
      g.products = [{ ...product, stock: 0, stockoutWeeks: 2, lastSold: 0 }];
      break;
    case "partnership_milestone_dinner":
      g.partnership = {
        roomId: deck("meeting").id,
        id: "p",
        clientName: "Quill",
        dueWeek: g.week + 3,
        status: "active",
        delivered: 1,
        targetBatches: 3,
      };
      break;
    case "clinical_adverse_event":
      g.pipeline = [{ id: "p", code: "Ilex", stage: "phase1", waiting: false, workWeek: g.week }];
      break;
    case "first_permission":
      g.pipeline = [{ id: "p", code: "Ilex", stage: "approved", approvalWeek: g.week }];
      break;
    case "punctual_delivery":
      report().deliveries.push({
        clientId: g.clients[0].id,
        amount: 40000,
        lotId: "o9:L001",
        onTime: true,
      });
      break;
    case "scrap_review":
      report().scrapped = 1;
      break;
    case "repair_notes":
      deck("workshop", "banco-riparazioni").serviceLog = {
        week: g.week,
        target: "Linea 1",
        targetId: "l1",
        worker: "p3",
        preventive: false,
      };
      break;
    case "coffee_queue":
      g.staff[0].energy = 78;
      report().loungeMisses = { [deck("cafe", "espresso").id]: 2 };
      break;
    case "parallel_shifts":
      report().work = ["a", "b"].map((sourceRoomId) => ({
        sourceRoomId,
        amount: 1,
        phase: "reazione",
      }));
      break;
  }
  return g;
}
export function eventSave(id) {
  const g = m.newGame("Visita", "sintesi", 2);
  Object.assign(g, { week: 40, guideHidden: true, cash: 500000, reputation: 60, science: 10 });
  g.stats.batches = 8;
  supplyEvidence(g, id);
  const { title, category, description, choices } = DECISION_EVENTS.find((e) => e.id === id);
  const anchor = decisionContext(g, id);
  g.eventHistory = [id];
  g.pendingDecision = {
    id,
    title,
    category,
    description,
    choices: choices.map(({ id, cost, label, blurb }) => ({ id, cost, label, blurb })),
    ...(anchor ? { target: { key: anchor.key, week: g.week } } : {}),
  };
  return g;
}

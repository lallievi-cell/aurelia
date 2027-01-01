import {
  devStudioService,
  gearOn,
  powerReport,
  prototypeService,
  receiptBlock,
  serviceBlock,
  wellnessService,
  type Game,
  type Room,
} from "@/tycoon/model";

type Broadcast = { text: string; tone: "info" | "good" | "bad" };
type Story = (g: Game) => string | undefined;
export type CampusAnnouncement = Broadcast & {
  id: string;
  when?: (g: Game) => boolean;
  story?: Story;
};

// Keep stable catalogue IDs and predicates. A missing fact excludes the entire
// story, including the punchline. The picker evaluates each story just once.
function news(id: string, text: string, tone: Broadcast["tone"], story: Story): CampusAnnouncement {
  return { id, text, tone, story, when: (g) => Boolean(story(g)) };
}

function report(g: Game) {
  return g.productionReport?.week === g.week ? g.productionReport : undefined;
}

function powered(g: Game, room: Room, id: string) {
  return room.slots.some((slot, i) => slot.item?.defId === id && gearOn(g, room.id, i));
}

function firstName(name: string | undefined) {
  return typeof name === "string" ? name.trim().split(/\s+/)[0] : undefined;
}

export const CAMPUS_ANNOUNCEMENTS: readonly CampusAnnouncement[] = [
  news("ctx_partnership_active", "Il traguardo si avvicina.", "good", (g) => {
    const pact = g.partnership;
    if (
      pact?.status !== "active" ||
      !pact.clientName ||
      pact.delivered < 1 ||
      pact.delivered >= pact.targetBatches
    )
      return;
    const order = g.jobs.find((job) => job.partnershipId === pact.id);
    if (!order || !report(g)?.deliveries.some((d) => d.jobId === order.id && d.amount > 0)) return;
    return `Accordo con ${pact.clientName} · ${pact.delivered} ${pact.delivered === 1 ? "lotto" : "lotti"} su ${pact.targetBatches}.`;
  }),
  news("ctx_arcade", "Chi chiede la rivincita?", "good", (g) => {
    for (const room of g.rooms) {
      if (room.type !== "arcade") continue;
      const match = room.gameLog?.find((m) => m.week === g.week && powered(g, room, m.gear));
      if (!match?.names) continue;
      const [a, b] = match.names.map(firstName);
      if (a && b)
        return `Partita in Sala giochi per ${a === b ? match.names.join(" e ") : a + " e " + b}.`;
    }
  }),
  news("ctx_cafe", "Qualcuno ha visto lo zucchero?", "info", (g) => {
    const visits = report(g)?.staffLoungeVisits;
    if (!visits) return;
    for (const [id, v] of Object.entries(visits)) {
      if (!v.quick || v.rest <= 0) continue;
      const room = g.rooms.find((r) => r.id === v.roomId && r.type === "cafe");
      const guest = firstName(g.staff.find((s) => s.id === id)?.name);
      if (guest && room?.coffeeWeek === g.week && !serviceBlock(g, room))
        return `Pausa caffè per ${guest}.`;
    }
  }),
  news("ctx_wellness", "Ripartiamo con calma!", "good", (g) => {
    for (const room of g.rooms) {
      if (room.type !== "wellness") continue;
      const name = firstName(room.recoveryLog?.find((r) => r.week === g.week)?.staffName);
      if (name && !wellnessService(g, room).block) return `${name} ha finito il recupero.`;
    }
  }),
  news("ctx_proto", "Meglio spendere meno o finire prima?", "info", (g) => {
    const room = g.rooms.find(
      (r) => r.type === "proto" && r.prototypeStudy?.done && prototypeService(g, r).ready,
    );
    if (room?.prototypeStudy)
      return `Prototipi a confronto per ${room.prototypeStudy.programCode}.`;
  }),
  news("ctx_devstudio", "A chi vuoi venderlo?", "info", (g) => {
    const room = g.rooms.find(
      (r) => r.type === "devstudio" && r.devStudy?.done && devStudioService(g, r).ready,
    );
    if (room?.devStudy) return `Analisi di mercato pronta per ${room.devStudy.programCode}.`;
  }),
  news("ctx_product_stockout", "Controlla la produzione o cerca un fornitore.", "bad", (g) => {
    const product = g.products.find(
      (p) =>
        p.productionMode !== "outsource" &&
        (p.stockoutWeeks ?? 0) > 0 &&
        p.stock === 0 &&
        p.lastSold === 0,
    );
    if (product) return `Scorte esaurite per ${product.code}.`;
  }),
  news("ctx_product_live", "Un applauso alla squadra!", "good", (g) => {
    if (g.products.some((p) => (p.stockoutWeeks ?? 0) > 0)) return;
    const product = g.products.find((p) => (p.lastSold ?? 0) > 0);
    if (product)
      return `${product.code} · ${product.lastSold} unità ${product.lastSold === 1 ? "venduta" : "vendute"}.`;
  }),
  news("ctx_workshop", "Grazie, Officina!", "good", (g) => {
    const shop = g.rooms.find((r) => r.type === "workshop" && r.serviceLog?.week === g.week);
    if (!shop?.serviceLog || !powered(g, shop, "banco-riparazioni")) return;
    const name = firstName(g.staff.find((s) => s.id === shop.serviceLog?.worker)?.name);
    if (name)
      return shop.serviceLog.secondTarget
        ? `${name} ha seguito due linee in un giro.`
        : `${name} ha completato la manutenzione.`;
  }),
  news("ctx_qc_rapid", "Meno tempo ai controlli!", "info", (g) => {
    const production = report(g);
    const rapid = production?.rapidByRoom;
    if (!rapid) return;
    const lab = g.rooms.find(
      (r) => r.type === "qc" && rapid[r.id] > 0 && powered(g, r, "analizzatore-rapido"),
    );
    if (!lab) return;
    const task = production.work?.find(
      (w) =>
        w.roomId === lab.id &&
        w.phase === "rilascio" &&
        lab.slots[w.stationIndex]?.item?.defId === "analizzatore-rapido",
    );
    const name = firstName(g.staff.find((s) => s.id === task?.staffId)?.name);
    return name ? `${name} ha usato l’analizzatore rapido.` : "Analizzatore rapido in azione.";
  }),
  {
    id: "ctx_power_tight",
    text: "Corrente al limite. Controlla i consumi prima di ampliare il campus.",
    tone: "bad",
    when: (g) => {
      const pr = powerReport(g);
      return pr.demand > 0 && pr.supply - pr.demand <= 1;
    },
  },
  news("ctx_warehouse_dock", "Grazie a chi ha scaricato!", "good", (g) => {
    const arrival = g.rooms.find(
      (r) =>
        r.type === "warehouse" &&
        r.receipt?.week === g.week &&
        !r.receipt.issue &&
        !receiptBlock(g, r),
    )?.receipt;
    if (arrival)
      return `Magazzino · ${arrival.units} unità ${arrival.units === 1 ? "arrivata" : "arrivate"} come da programma.`;
  }),
  news("gen_clean_batch", "Grazie a chi ha seguito l’ordine!", "good", (g) => {
    // An active multi-lot delivery gets its progress story, not two entries in the draw.
    const pact = g.partnership;
    const ongoing =
      pact?.status === "active" ? g.jobs.find((job) => job.partnershipId === pact.id) : undefined;
    const order = report(g)?.deliveries.find(
      (d) => d.amount > 0 && d.client && d.jobId !== ongoing?.id,
    );
    if (order) return `Lotto consegnato a ${order.client}.`;
  }),
  {
    id: "gen_badges",
    text: "Se cerchi il tesserino, prima di tutto guarda se ce l’hai al collo.",
    tone: "info",
  },
  {
    id: "gen_plants",
    text: "Un grazie a chi si ricorda di dare da bere anche alle piante.",
    tone: "good",
  },
  {
    id: "gen_clipboard",
    text: "Oggetti smarriti. Di chi è il quaderno col gatto in camice?",
    tone: "info",
  },
  {
    id: "gen_gloves",
    text: "I guanti blu stanno bene con tutto. Anche con il pollice verde.",
    tone: "info",
  },
  {
    id: "gen_pipette",
    text: "Idee brillanti cercasi. Vanno bene anche su un tovagliolo.",
    tone: "info",
  },
  {
    id: "gen_corridor_flow",
    text: "In corridoio tenete la destra. E salutate chi viene dall’altra parte!",
    tone: "info",
  },
  {
    id: "gen_rain",
    text: "Se piove, pranzo al coperto. Se esce il sole, tutti fuori!",
    tone: "info",
  },
  {
    id: "gen_cookies",
    text: "La Direzione ricorda che i biscotti non fanno parte delle scorte.",
    tone: "info",
  },
  {
    id: "gen_labels",
    text: "Un’etichetta col nome sul pranzo evita molte riunioni.",
    tone: "info",
  },
];

export function pickCampusAnnouncement(
  g: Game,
  rollValue: number,
  previousText?: string,
): Broadcast {
  const safeRoll = Number.isFinite(rollValue) ? Math.max(0, Math.min(0.999999, rollValue)) : 0;
  const contextual: Broadcast[] = [],
    general: Broadcast[] = [];
  for (const item of CAMPUS_ANNOUNCEMENTS) {
    const { tone, story, when } = item;
    const fact = story?.(g);
    if (story && !fact) continue;
    if (!story && when && !when(g)) continue;
    const text = fact ? fact + " " + item.text : item.text;
    if (text === previousText) continue;
    (when ? contextual : general).push({ text, tone });
  }
  const pool = contextual.length ? contextual : general;
  return pool[Math.floor(safeRoll * pool.length)]!;
}

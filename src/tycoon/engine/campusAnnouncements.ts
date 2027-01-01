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

type Broadcast = { id: string; text: string; tone: "info" | "good" | "bad" };
type Story = (g: Game) => string | undefined;
export type CampusAnnouncement = Broadcast & {
  alternatives?: readonly string[];
  when?: (g: Game) => boolean;
  story?: Story;
};

// Keep stable catalogue IDs and predicates. A missing fact excludes the entire
// story, including the punchline. The picker evaluates each story just once.
function news(
  id: string,
  [text, ...alternatives]: [string, ...string[]],
  tone: Broadcast["tone"],
  story: Story,
): CampusAnnouncement {
  return { id, text, alternatives, tone, story, when: (g) => Boolean(story(g)) };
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

function joke(id: string, text: string, tone: Broadcast["tone"] = "info"): CampusAnnouncement {
  return { id, text, tone };
}

function guestOnBreak(g: Game, activity: "reading" | "lounge" | "canteen") {
  for (const [id, visit] of Object.entries(report(g)?.staffLoungeVisits ?? {})) {
    if (!(visit.rest > 0)) continue;
    const type = activity === "canteen" ? "canteen" : "lounge";
    const room = g.rooms.find((r) => r.type === type && r.id === visit.roomId);
    if (!room) continue;
    const seat = room.slots[visit.stationIndex]?.item?.defId;
    if (
      activity === "reading" &&
      !(seat === "angolo-lettura" && visit.reading && visit.rest >= 0.08)
    )
      continue;
    if (activity === "lounge" && seat !== "poltrona" && seat !== "divano") continue;
    if (activity === "canteen" && !(seat === "tavolo-mensa" && powered(g, room, "bancone-mensa")))
      continue;
    const name = firstName(g.staff.find((s) => s.id === id)?.name);
    if (name && gearOn(g, room.id, visit.stationIndex)) return name;
  }
}

// Commerce dates every result before Radio runs. Keep the undated snapshot
// fallback only for legacy callers without a weekly report.
function currentSales(g: Game) {
  return g.products.filter(
    (p) => p.salesWeek === g.week || (p.salesWeek === undefined && !g.productionReport),
  );
}

export const CAMPUS_ANNOUNCEMENTS: readonly CampusAnnouncement[] = [
  news(
    "ctx_partnership_active",
    [
      "Il traguardo si avvicina.",
      "È presto per la foto di gruppo?",
      "Per i cori da stadio, aspettiamo l’ultima consegna.",
    ],
    "good",
    (g) => {
      const pact = g.partnership;
      if (
        pact?.status !== "active" ||
        !pact.clientName ||
        pact.delivered < 1 ||
        pact.delivered >= pact.targetBatches
      )
        return;
      const order = g.jobs.find((job) => job.partnershipId === pact.id);
      if (
        !order ||
        !report(g)?.deliveries.some(
          (d) => d.jobId === order.id && d.client === pact.clientName && d.amount > 0,
        )
      )
        return;
      return `Accordo con ${pact.clientName} · ${pact.delivered} ${pact.delivered === 1 ? "lotto" : "lotti"} su ${pact.targetBatches}.`;
    },
  ),
  news(
    "ctx_arcade",
    [
      "Chi chiede la rivincita?",
      "Per i reclami, citofonare all’arbitro immaginario.",
      "Il tifo da corridoio è ammesso.",
    ],
    "good",
    (g) => {
      for (const room of g.rooms) {
        if (room.type !== "arcade") continue;
        const match = room.gameLog?.find((m) => m.week === g.week && powered(g, room, m.gear));
        if (match?.names?.length !== 2) continue;
        const [a, b] = match.names.map(firstName);
        if (a && b)
          return `Partita in Sala giochi per ${a === b ? match.names.join(" e ") : a + " e " + b}.`;
      }
    },
  ),
  news(
    "ctx_cafe",
    [
      "Qualcuno ha visto lo zucchero?",
      "Vietato dire «già che sei qui» al primo sorso.",
      "Prima del secondo sorso, solo domande facili.",
    ],
    "info",
    (g) => {
      const visits = report(g)?.staffLoungeVisits;
      if (!visits) return;
      for (const [id, v] of Object.entries(visits)) {
        if (!v.quick || !(v.rest > 0)) continue;
        const room = g.rooms.find((r) => r.id === v.roomId && r.type === "cafe");
        const guest = firstName(g.staff.find((s) => s.id === id)?.name);
        if (guest && room?.coffeeWeek === g.week && !serviceBlock(g, room))
          return `Pausa caffè per ${guest}.`;
      }
    },
  ),
  news(
    "ctx_wellness",
    [
      "Ripartiamo con calma!",
      "Piano con gli applausi, qui ci si rilassa.",
      "Inspira. Espira. Ancora un minuto prima di aprire la posta.",
    ],
    "good",
    (g) => {
      for (const room of g.rooms) {
        if (room.type !== "wellness") continue;
        const name = firstName(room.recoveryLog?.find((r) => r.week === g.week)?.staffName);
        if (name && !wellnessService(g, room).block) return `${name} ha finito il recupero.`;
      }
    },
  ),
  news(
    "ctx_proto",
    [
      "Meglio spendere meno o finire prima?",
      "Prego, niente suggerimenti dal fondo.",
      "Per il verdetto, meglio lasciar stare la monetina.",
    ],
    "info",
    (g) => {
      const room = g.rooms.find(
        (r) =>
          r.type === "proto" &&
          r.prototypeStudy?.done &&
          r.prototypeStudy.completedWeek === g.week &&
          prototypeService(g, r).ready,
      );
      if (room?.prototypeStudy)
        return `Prototipi a confronto per ${room.prototypeStudy.programCode}.`;
    },
  ),
  news(
    "ctx_devstudio",
    [
      "A chi vuoi venderlo?",
      "Il parere della mamma vale solo come spareggio.",
      "«A tutti» è una risposta un po’ vaga.",
    ],
    "info",
    (g) => {
      const room = g.rooms.find(
        (r) =>
          r.type === "devstudio" &&
          r.devStudy?.done &&
          r.devStudy.completedWeek === g.week &&
          devStudioService(g, r).ready,
      );
      if (room?.devStudy) return `Analisi di mercato pronta per ${room.devStudy.programCode}.`;
    },
  ),
  news(
    "ctx_product_stockout",
    [
      "Controlla la produzione o cerca un fornitore.",
      "Verifica a che punto è il rifornimento.",
      "Puoi anche affidare la produzione all’esterno.",
    ],
    "bad",
    (g) => {
      const product = currentSales(g).find(
        (p) =>
          p.productionMode !== "outsource" &&
          p.weeklyDemand !== 0 &&
          (p.stockoutWeeks ?? 0) > 0 &&
          p.stock === 0 &&
          p.lastSold === 0,
      );
      if (product) return `Scorte esaurite per ${product.code}.`;
    },
  ),
  news(
    "ctx_product_live",
    [
      "Un applauso alla squadra!",
      "Battete il cinque. Anche a distanza.",
      "Per gli inchini, uno alla volta.",
    ],
    "good",
    (g) => {
      const sales = currentSales(g);
      if (sales.some((p) => p.productionMode !== "outsource" && (p.stockoutWeeks ?? 0) > 0)) return;
      const product = sales.find((p) => (p.lastSold ?? 0) > 0);
      if (product)
        return `${product.code} · ${product.lastSold} unità ${product.lastSold === 1 ? "venduta" : "vendute"}.`;
    },
  ),
  news(
    "ctx_workshop",
    [
      "Grazie, Officina!",
      "Un applauso, ma senza chiavi inglesi in mano.",
      "Un saluto a chi sa a cosa servono tutte quelle viti.",
    ],
    "good",
    (g) => {
      const shop = g.rooms.find((r) => r.type === "workshop" && r.serviceLog?.week === g.week);
      if (!shop?.serviceLog || !powered(g, shop, "banco-riparazioni")) return;
      const name = firstName(g.staff.find((s) => s.id === shop.serviceLog?.worker)?.name);
      if (name)
        return shop.serviceLog.secondTarget
          ? `${name} ha seguito due linee in un giro.`
          : `${name} ha completato la manutenzione.`;
    },
  ),
  news(
    "ctx_qc_rapid",
    ["Meno tempo ai controlli!", "Il cronometro può tirare il fiato.", "In pista col camice!"],
    "info",
    (g) => {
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
    },
  ),
  news(
    "ctx_power_tight",
    [
      "Controlla i consumi prima di ampliare il campus.",
      "Verifica quanta ne serve prima di aggiungere macchine.",
      "Prima di espanderti, valuta se aumentare la potenza.",
    ],
    "bad",
    (g) => {
      const pr = powerReport(g);
      if (pr.demand > 0 && pr.supply - pr.demand <= 1) return "Corrente al limite.";
    },
  ),
  news(
    "ctx_warehouse_dock",
    [
      "Grazie a chi ha scaricato!",
      "Chi tiene la porta merita una medaglia.",
      "Chi vuole fare un castello con gli scatoloni?",
    ],
    "good",
    (g) => {
      const arrival = g.rooms.find(
        (r) =>
          r.type === "warehouse" &&
          r.receipt?.week === g.week &&
          !r.receipt.issue &&
          !receiptBlock(g, r),
      )?.receipt;
      if (arrival && arrival.units > 0)
        return `Magazzino · ${arrival.units} unità ${arrival.units === 1 ? "arrivata" : "arrivate"} come da programma.`;
    },
  ),
  news(
    "gen_clean_batch",
    [
      "Grazie a chi ha seguito l’ordine!",
      "Applausi anche a chi ha trovato il capo del nastro adesivo.",
      "Di chi è il turno di suonare la campanella?",
    ],
    "good",
    (g) => {
      // An active multi-lot delivery gets its progress story, not two entries in the draw.
      const pact = g.partnership;
      const ongoing =
        pact?.status === "active" ? g.jobs.find((job) => job.partnershipId === pact.id) : undefined;
      const order = report(g)?.deliveries.find(
        (d) => d.amount > 0 && d.client && d.jobId !== ongoing?.id,
      );
      if (order) return `Lotto consegnato a ${order.client}.`;
    },
  ),
  news(
    "ctx_course",
    [
      "Ora si possono passare gli appunti.",
      "Per festeggiare, oggi niente compiti.",
      "Microfono aperto per i ringraziamenti. Massimo tre parole.",
    ],
    "good",
    (g) => {
      const time = report(g)?.staffWorkTime;
      if (!time) return;
      const student = g.staff.find(
        (s) =>
          s.course?.modules === 2 &&
          !s.course.returning &&
          !(s.course.mode === "tutor" && s.course.second) &&
          time[s.id] === 0.5 &&
          g.rooms.some((r) => r.id === s.roomId && r.type === "classroom"),
      );
      const name = firstName(student?.name);
      if (name) return name + " ha finito il corso.";
    },
  ),
  news(
    "ctx_reading",
    [
      "Niente anticipazioni sul finale, grazie.",
      "Non piegate gli angoli. I segnalibri hanno una famiglia.",
      "«Solo un’altra pagina» è un impegno serio.",
    ],
    "info",
    (g) => {
      const name = guestOnBreak(g, "reading");
      if (name) return "Pausa di lettura per " + name + ".";
    },
  ),
  news(
    "ctx_lounge",
    [
      "Abbassiamo il volume della radio. Anzi, sussurriamo.",
      "È il momento sbagliato per chiedere «hai due minuti?»",
      "Rimandiamo di cinque minuti le domande «al volo».",
    ],
    "info",
    (g) => {
      const name = guestOnBreak(g, "lounge");
      if (name) return "Pausa in Sala relax per " + name + ".";
    },
  ),
  news(
    "ctx_canteen",
    [
      "Il dolce ha uno stomaco a parte.",
      "Alzi la mano chi ha già guardato nel piatto del vicino.",
      "Il bis si chiede con gli occhi e col piatto vuoto.",
    ],
    "info",
    (g) => {
      const name = guestOnBreak(g, "canteen");
      if (name) return "Pausa in mensa per " + name + ".";
    },
  ),
  news(
    "ctx_selfcheck",
    [
      "Adesso possiamo controllare che ore sono.",
      "Si può spuntare «controllare i controlli».",
      "Ora chi controlla il controllore?",
    ],
    "good",
    (g) => {
      const checks = report(g)?.selfChecks;
      if (!checks) return;
      for (const lab of g.rooms) {
        const check = checks[lab.id],
          result = lab.selfCheckLog;
        if (
          lab.type !== "qc" ||
          !check ||
          result?.week !== g.week ||
          result.issue ||
          check.staffId !== result.worker
        )
          continue;
        const name = firstName(g.staff.find((s) => s.id === check.staffId)?.name);
        if (name) return name + " ha completato l’autoverifica del laboratorio.";
      }
    },
  ),
  news(
    "ctx_network",
    [
      "Qui la carica si divide volentieri.",
      "Un grazie a chi ha pensato al piano B.",
      "Per il tè, oggi va bene anche quello freddo.",
    ],
    "info",
    (g) => {
      const network = g.rooms.find(
        (r) => r.type === "energycenter" && r.networkLog?.week === g.week,
      )?.networkLog;
      if (!network) return;
      const rooms = new Set(
        network.allocations
          .filter((a) => a.kw > 0 && g.rooms.some((r) => r.id === a.roomId))
          .map((a) => a.roomId),
      );
      if (rooms.size)
        return (
          "Corrente di riserva per " +
          (rooms.size === 1 ? "una stanza" : rooms.size + " stanze") +
          "."
        );
    },
  ),
  news(
    "ctx_changeover",
    [
      "Ci vuole la patente per guidarlo?",
      "Si prega di non usarlo per le gare in corridoio.",
      "E senza chiedere un passaggio!",
    ],
    "good",
    (g) => {
      const saved = report(g)?.changeoverSavings;
      if (
        saved &&
        g.rooms.some(
          (r) => r.type === "pilot" && saved[r.id] > 0 && powered(g, r, "carrello-modulare"),
        )
      )
        return "Il carrello ha accorciato i tempi in linea.";
    },
  ),
  news(
    "ctx_rack",
    [
      "L’ordine paga. Ditelo alla mia scrivania.",
      "Un posto per tutto. Tranne che per le chiavi di casa.",
      "C’è ancora speranza per il cassetto dei calzini.",
    ],
    "good",
    (g) => {
      const saved = report(g)?.rackSavings;
      if (
        saved &&
        g.rooms.some((r) => r.type === "qc" && saved[r.id] > 0 && powered(g, r, "portacampioni"))
      )
        return "Il portacampioni ha fatto risparmiare tempo.";
    },
  ),
  joke("gen_badges", "Se cerchi il tesserino, prima di tutto guarda se ce l’hai al collo."),
  joke("gen_plants", "Un grazie a chi si ricorda di dare da bere anche alle piante.", "good"),
  joke("gen_clipboard", "Oggetti smarriti. Di chi è il quaderno col gatto in camice?"),
  joke("gen_gloves", "I guanti blu stanno bene con tutto. Anche con il pollice verde."),
  joke("gen_pipette", "Idee brillanti cercasi. Vanno bene anche su un tovagliolo."),
  joke(
    "gen_corridor_flow",
    "In corridoio tenete la destra. E salutate chi viene dall’altra parte!",
  ),
  joke("gen_rain", "Se piove, pranzo al coperto. Se esce il sole, tutti fuori!"),
  joke("gen_cookies", "La Direzione ricorda che i biscotti non fanno parte delle scorte."),
  joke("gen_labels", "Un’etichetta col nome sul pranzo evita molte riunioni."),
  joke("gen_ficus", "Niente tesserino al ficus. Poi ci chiede le ferie."),
  joke("gen_meetings", "Le idee per accorciare le riunioni si raccolgono per iscritto."),
  joke("gen_yogurt", "Sullo yogurt basta la data. La scritta «urgente» è facoltativa."),
  joke("gen_cables", "Nel cassetto dei cavetti c’è anche quello che cercate. In teoria."),
  joke("gen_birthday", "Chi taglia la torta non può chiamare «fetta» un quarto di torta."),
  joke("gen_coats", "Per la foto di gruppo, chi ha il camice bianco si stacchi dal muro."),
  joke("gen_sooner", "«Arrivo subito» non è un’unità di misura del tempo."),
  joke("gen_printer", "Se la stampante sente che avete fretta, è finita."),
  joke("gen_pens", "La penna si presta. Il tappo resta qui come garanzia."),
  joke("gen_units", "Domanda per gli esperti. Quanto misura, di preciso, «un goccino»?"),
  joke("gen_email", "Prima di scrivere «in allegato», ricordatevi l’allegato."),
  joke(
    "gen_silence",
    "Facciamo dieci secondi di silenzio per chi sta contando e ha perso il conto.",
  ),
  joke("gen_umbrella", "Oggetti smarriti. Un ombrello nero. Sì, anche stavolta è nero."),
  joke("gen_cake", "Il plurale di «tiramisù» è «ne prendo un altro»."),
  joke("gen_pizza", "Se aprite un gruppo per scegliere la pizza, teneteci fuori."),
  joke("gen_tour", "Ai nuovi arrivati consigliamo un giro del campus. Se vi perdete ne vale due."),
  joke("gen_mute", "Esistono videochiamate che non iniziano con «mi sentite?»"),
  joke("gen_clock", "Fissare l’orologio non accelera il tempo. Abbiamo provato."),
  joke("gen_friday", "Il venerdì ci si veste comodi. Il lunedì ci si veste al buio."),
  joke("gen_radio", "Prova microfono. Uno, due… Chi è che ha detto «tre»?"),
  joke("gen_calendar", "Se cercate un buco in agenda, provate con la perforatrice."),
];

// Different catalogue entries can still sound like the same subject to a player.
const relatedTopics = [
  ["ctx_network", "ctx_power_tight"],
  ["ctx_reading", "ctx_lounge", "ctx_wellness"],
  ["ctx_cafe", "ctx_canteen"],
  ["gen_cookies", "gen_labels", "gen_cake", "gen_pizza", "gen_birthday", "gen_yogurt"],
  ["gen_plants", "gen_ficus", "gen_badges"],
  ["gen_clipboard", "gen_umbrella", "gen_rain"],
  ["gen_calendar", "gen_meetings", "gen_mute"],
];

function heardLine(text: string | undefined, line: string) {
  return typeof text === "string" && (text === line || text.endsWith(" " + line));
}

export function pickCampusAnnouncement(
  g: Game,
  rollValue: number,
  previousText?: string,
): Broadcast {
  const safeRoll = Number.isFinite(rollValue) ? Math.max(0, Math.min(0.999999, rollValue)) : 0;
  // The diary is newest first. Old radio entries may only have their text.
  const recent = g.log.filter((e) => e.week < g.week && e.news?.kind === "radio").slice(0, 8);
  const heard = [previousText, ...recent.map((e) => e.text)];
  const last = previousText ?? recent[0]?.text;
  const previousId =
    (last === recent[0]?.text ? recent[0]?.news?.announcementId : undefined) ??
    CAMPUS_ANNOUNCEMENTS.find(
      (item) =>
        heardLine(last, item.text) || item.alternatives?.some((line) => heardLine(last, line)),
    )?.id;
  const skip = previousId
    ? (relatedTopics.find((group) => group.includes(previousId)) ?? [previousId])
    : [];
  const contextual: Broadcast[][] = [],
    general: Broadcast[][] = [];
  for (const item of CAMPUS_ANNOUNCEMENTS) {
    const { id, tone, story, when } = item;
    // A real delivery that advances a multi-lot agreement is new progress.
    if (id !== "ctx_partnership_active" && skip.includes(id)) continue;
    const fact = story?.(g);
    if (story && !fact) continue;
    if (!story && when && !when(g)) continue;
    const lines = [item.text, ...(item.alternatives ?? [])];
    const fresh = lines.filter((line) => !heard.some((text) => heardLine(text, line)));
    if (!fresh.length) continue;
    (when ? contextual : general).push(
      fresh.map((line) => ({ id, tone, text: fact ? fact + " " + line : line })),
    );
  }
  // One ticket per theme. The fractional part selects a line without another roll.
  const pool = contextual.length ? contextual : general;
  const draw = safeRoll * pool.length;
  const theme = pool[Math.floor(draw)]!;
  return theme[Math.floor((draw - Math.floor(draw)) * theme.length)]!;
}

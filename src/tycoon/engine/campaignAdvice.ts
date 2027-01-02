import {
  contractForecast,
  contractKind,
  deskLines,
  euro,
  gownOk,
  hasTech,
  researchPlan,
  roomBuildGate,
  roomDef,
  techDef,
  techGate,
  type Game,
  type Room,
  type RoomType,
  type TechId,
} from "@/tycoon/model";
import { roomIssue } from "@/tycoon/engine/guidance";
import { staffWelfare } from "@/tycoon/engine/staffWelfare";
import { energyOf, NEEDS } from "@/tycoon/engine/staffNeeds";
import { staffRestRoundTrip, STEPS_PER_WEEK } from "@/tycoon/engine/staffMotion";
import { introUpgrades } from "@/tycoon/engine/session";
import type { Objective } from "@/tycoon/engine/scenarios";
import type { CampusGame } from "@/tycoon/engine/scenarioProgress";

export type CampaignLink =
  | { to: "team" | "deals" | "growth" | "world" | "map" | "research" }
  | { to: "room"; roomId: string }
  | { to: "tech"; tech: TechId };
export type CampaignTip = { text: string; link?: CampaignLink };

function openRoom(room: Room, text: string): CampaignTip {
  return { text, link: { to: "room", roomId: room.id } };
}

function build(g: Game, type: RoomType, text: string): CampaignTip {
  const block = roomBuildGate(g, type);
  return block
    ? { text: roomDef(type).name + " · " + block, link: { to: "deals" } }
    : { text, link: { to: "map" } };
}

function study(tech: TechId, text: string): CampaignTip {
  return { text, link: { to: "tech", tech } };
}

function restTip(g: Game): CampaignTip {
  const welfare = staffWelfare(g);
  const rooms = welfare.rooms.filter((r) => r.type !== "wellness");
  if (!welfare.seats) {
    const room = g.rooms.find((r) => rooms.some((x) => x.id === r.id));
    if (!room)
      return build(
        g,
        "lounge",
        "Costruisci una Sala relax vicino alla linea e aggiungi un divano per due persone.",
      );
    return openRoom(room, roomDef(room.type).name + " · " + roomIssue(g, room).detail);
  }
  const full = rooms.find((r) => r.missed > 0);
  if (full)
    return {
      text:
        full.name +
        " · Nell’ultimo turno qualcuno non ha trovato posto. Aumenta i posti per le pause.",
      link: { to: "room", roomId: full.id },
    };
  const working = g.staff.filter(
    (s) => (s.role === "operator" || s.role === "qa") && s.roomId && !s.course && !s.recovery,
  );
  if (!working.length)
    return {
      text: "Assegna un operatore alla produzione e un analista ai controlli. Le pause partono da sole.",
      link: { to: "team" },
    };
  const link = { to: "team" } as const;
  if (welfare.visits)
    return {
      text: "C’è stata una pausa nell’ultimo turno. Le prossime contano quando qualcuno recupera energia.",
      link,
    };
  // Count each destination once. Never infer an impossible trip from a person still walking.
  const destinations = rooms.filter((room) => room.seats > 0);
  const far = working
    .filter((s) => energyOf(s) < NEEDS.breakEnd)
    .sort((a, b) => energyOf(a) - energyOf(b))
    .find(
      (s) =>
        g.staffMotion?.[s.id]?.state === "arrived" &&
        destinations.length &&
        destinations.every(
          (room) => (staffRestRoundTrip(g, s.id, room.id)?.length ?? Infinity) >= STEPS_PER_WEEK,
        ),
    );
  if (far)
    return {
      text: `${far.name} non riesce ad andare e tornare in un turno. Avvicina un posto per le pause al suo reparto.`,
      link: { to: "map" },
    };
  if (working.every((s) => energyOf(s) >= NEEDS.breakEnd))
    return {
      text: `La squadra è riposata. Con energia prevista sotto ${NEEDS.breakEnd} chi ha tempo libero può fare una pausa.`,
      link,
    };
  return {
    text: "Ci sono posti liberi. Avvicinali a chi si stanca, così resta tempo per riposare e tornare al lavoro.",
    link,
  };
}

// A room can be present without being usable. Check the same facts as the
// contract board, including a busy but staffed line and a powered locker.
export function factoryLines(g: Game) {
  const usual = deskLines(g, "pilota");
  const sterile = deskLines(g, "sterile");
  return usual.map((l, i) => (sterile[i]?.fit ? sterile[i] : l));
}

// Do not steer a player to a rush order simply because it pays a premium.
// Compare the offers that can actually be completed on the idle pilot line.
export function factoryOpportunity(g: CampusGame) {
  if (
    g.scenario?.id !== "fabbrica" ||
    !g.stats.batches ||
    g.pendingDecision ||
    g.jobs.length ||
    g.rooms.some((r) => r.type === "plant" || r.type === "sterile") ||
    !g.offers.some((o) => o.tier === "pilota" && contractKind(o) === "rush")
  )
    return;
  const best = g.offers
    .filter((o) => o.tier === "pilota" && o.expires >= g.week)
    .map((offer) => ({ offer, plan: contractForecast(g, offer) }))
    .filter(({ plan }) => plan.feasible && !plan.deadlineRisk && (plan.profit ?? 0) > 0)
    .sort(
      (a, b) => (b.plan.margin ?? 0) - (a.plan.margin ?? 0) || a.offer.id.localeCompare(b.offer.id),
    )[0];
  if (best && contractKind(best.offer) === "rush") return best;
}

function lineTip(g: Game, goal: Objective): CampaignTip {
  const lines = factoryLines(g);
  const active = lines.filter((l) => l.operational);
  if (active.length >= 2) {
    const required = goal.id === "fabbrica.lines-2" ? 2 : 1;
    const counts = goal.lotsByLine;
    const behind = active.filter((line) => (counts?.get(line.id) ?? 0) < required);
    const single = behind.length === 1 ? behind[0] : undefined;
    const text = single
      ? `Per il prossimo ordine prova la linea ${single.name}. Ogni settimana escono dal conteggio le consegne di quattro settimane fa.`
      : "Distribuisci gli ordini su due linee. Il lotto conta quando arriva al cliente.";
    return { text, link: { to: "deals" } };
  }
  const target = lines.find((l) => !l.operational);
  const room = g.rooms.find((r) => r.id === target?.id);
  if (room && target && (room.type === "pilot" || gownOk(g))) {
    const issue = roomIssue(g, room);
    return openRoom(
      room,
      target.name + " · " + (issue.tone === "warning" ? issue.detail : target.why + "."),
    );
  }
  const opportunity = factoryOpportunity(g);
  if (opportunity)
    return {
      text: `Per finanziare la seconda linea valuta l’urgenza di ${opportunity.offer.client}. Guadagno stimato ${euro(opportunity.plan.profit!)} se consegni in tempo.`,
      link: { to: "deals" },
    };
  if (!hasTech(g, "classeC")) {
    const needed = (["gmp", "reattore50", "classeC"] as const).find((id) => !hasTech(g, id))!;
    const def = techDef(needed),
      block = techGate(g, needed);
    if (!block)
      return study(needed, `Sblocca ${def.name}. Con Classe C puoi aprire una seconda linea.`);
    if (g.science < def.sci) {
      const lab = g.rooms.find((r) => r.type === "discovery");
      if (!hasTech(g, "scoperta") && !techGate(g, "scoperta"))
        return study(
          "scoperta",
          "Per arrivare prima a Classe C, sblocca il Laboratorio di ricerca. Uno scienziato al Banco chimico produce conoscenza.",
        );
      if (lab) {
        const issue = roomIssue(g, lab);
        if (issue.tone === "warning")
          return openRoom(
            lab,
            "Laboratorio di ricerca · " +
              (issue.missing === "power"
                ? "Il Banco chimico è spento. Controlla la corrente e la Centralina."
                : issue.detail),
          );
        const plan = researchPlan(g);
        if (plan.science > 0)
          return study(
            needed,
            `Il laboratorio produce ${plan.science.toLocaleString("it-IT", { maximumFractionDigits: 2 })} punti a settimana. ${def.name} · ${block}`,
          );
        if (plan.labs.some((l) => l.projectId))
          return {
            text: "Il laboratorio segue un progetto. Per accumulare conoscenza dai priorità alle tecnologie.",
            link: { to: "research" },
          };
        if (plan.labs.some((l) => l.ideating))
          return openRoom(
            lab,
            "Il laboratorio dedica il turno a un’idea. Dal prossimo turno potrà produrre conoscenza.",
          );
      } else if (hasTech(g, "scoperta"))
        return build(
          g,
          "discovery",
          "Apri il Laboratorio di ricerca e assegna uno scienziato al Banco chimico. Controlla che ci sia corrente.",
        );
    }
    return study(needed, def.name + " · " + block);
  }
  if (g.layoutVersion !== 2 && !g.owned.includes("produzione") && !room)
    return {
      text: "Acquista il terreno Produzione. Lì puoi costruire l’Impianto GMP per la seconda linea.",
      link: { to: "map" },
    };
  const gown = g.rooms.find((r) => r.type === "gown");
  if (!gown)
    return build(g, "gown", "Per la seconda linea costruisci uno Spogliatoio con gli Armadietti.");
  if (!gownOk(g))
    return openRoom(
      gown,
      "Installa gli Armadietti nello Spogliatoio e controlla che siano attivi.",
    );
  return build(
    g,
    "plant",
    "Costruisci un Impianto GMP. Installa il Reattore GMP e assegna un operatore.",
  );
}

export function campaignTip(g: Game, goals: Objective[], upgrading: boolean): CampaignTip {
  if (upgrading) return { text: "Miglioria installata! Avanza di una settimana per registrarla." };
  const missing = goals.filter((goal) => !goal.met);
  const upgrade = missing.some((goal) => goal.id === "officina.upgrade");
  if (upgrade && introUpgrades(g).length)
    return {
      text: "Il filtro accelera la linea. Calibrare la Bilancia rende i controlli più affidabili.",
      link: { to: "growth" },
    };
  // Give time to prepare a second line or a seat while the first orders are running.
  const keyOf = (goal: Objective) => goal.id.split(".")[1]?.split("-")[0];
  const next =
    (g.stats.batches > 0 && missing.find((goal) => ["lines", "rest"].includes(keyOf(goal)))) ||
    missing[0];
  if (!next)
    return { text: "Mantieni i risultati fino alla fine della settimana per ottenere la stella." };
  const deals = { to: "deals" } as const;
  switch (keyOf(next)) {
    case "upgrade":
      return {
        text: "Aggiungi il Filtro in linea nel Locale pilota oppure porta la Bilancia al livello 2 in laboratorio.",
      };
    case "cash":
      return {
        text: "Confronta gli incassi previsti con le spese. Per la stella la cassa deve superare zero a fine settimana.",
        link: { to: "world" },
      };
    case "surplus":
      return {
        text: "Somma ordini, vendite e licenze e sottrai le spese. Ogni turno le due coppie si spostano di una settimana.",
        link: { to: "world" },
      };
    case "rest":
      return restTip(g);
    case "training": {
      if (!hasTech(g, "formazione"))
        return study(
          "formazione",
          "Sblocca Formazione per aprire un’Aula e mandare a lezione il personale.",
        );
      const room = g.rooms.find((r) => r.type === "classroom");
      return room
        ? openRoom(room, roomIssue(g, room).detail)
        : build(g, "classroom", "Prepara l’Aula con la Postazione docente e la Lavagna didattica.");
    }
    case "morale":
      return {
        text: "La media comprende anche chi aspetta un incarico. Controlla chi ha il morale basso e migliora il comfort del reparto.",
        link: { to: "team" },
      };
    case "pace":
      return {
        text: "Controlla i lotti vicini alla consegna. Devono arrivare ai clienti nelle stesse quattro settimane.",
        link: deals,
      };
    case "lines":
      return lineTip(g, next);
    case "queue":
      return {
        text: "Con due lotti in attesa di controllo si riparte da zero. Controlla che il laboratorio abbia strumenti e analisti.",
        link: deals,
      };
    case "commitments":
      return {
        text: "Conta solo l’ultimo lotto di un ordine. Controlla la scadenza prima di firmare.",
        link: deals,
      };
    case "punctual":
      return {
        text: "Dai la precedenza agli ordini in scadenza. Anche un lotto consegnato nella settimana indicata è puntuale.",
        link: deals,
      };
    default:
      return {
        text:
          upgrade && g.stats.batches === 0
            ? "Dopo il primo lotto consegnato puoi scegliere la miglioria."
            : "Conta ogni lotto consegnato a un cliente. I lotti per le tue scorte restano esclusi.",
        link: deals,
      };
  }
}

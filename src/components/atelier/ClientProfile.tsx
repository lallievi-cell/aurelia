import { useContext, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Award, Handshake, ChevronDown, ChevronRight, Clock3, PackageCheck, X } from "lucide-react";
import {
  clientRecoveryQuote,
  signRecovery,
  contractForecast,
  TIER_LABEL,
  type Client,
  type Game,
} from "@/tycoon/model";
import { clientPolicy, reactionText, returnWeek } from "@/tycoon/engine/clientOffers";
import { clientIdentity } from "@/tycoon/engine/clientDirectory";
import {
  relationshipSummary,
  rankLabels,
  standing,
  hasTerms,
} from "@/tycoon/engine/clientRelationship";
import { earlierDebt, type ClientClosure } from "@/tycoon/engine/clientMemory";
import { promiseReceipt, trustText } from "@/tycoon/engine/clientPromise";
import { ClientDirectory, type ClientVisit, type ClientEntry as Entry } from "./clientVisit";
import { NaraNote } from "./Nara";
import "./clientProfile.css";

const money = (n: number) => n.toLocaleString("it-IT") + " €";
const lotCount = (n: number) => (n === 1 ? "1 lotto" : n + " lotti");
const brand = (id: string) => ({ "--client-ink": clientIdentity(id).color }) as CSSProperties;
const trustLabel = (client: Client) => "Fiducia " + Math.round(client.trust) + "%";

export function ClientName({
  game,
  id,
  name,
  source,
  order,
}: {
  game: Game;
  id?: string;
  name: string;
  source: "offer" | "job" | "delivery";
  order?: string;
}) {
  const open = useContext(ClientDirectory);
  if (!id || !game.clients.some((c) => c.id === id)) return <>{name}</>;
  return (
    <button
      type="button"
      className="client-name-link"
      aria-haspopup="dialog"
      aria-label={"Profilo di " + name}
      data-testid={"client-open-" + source}
      data-client-id={id}
      onClick={() =>
        open({ id, from: order && source !== "delivery" ? { kind: source, id: order } : undefined })
      }
    >
      <span>{name}</span>
      <ChevronRight aria-hidden="true" size={16} strokeWidth={3} />
    </button>
  );
}

function Seal({ id }: { id: string }) {
  return (
    <span aria-hidden="true" className="client-seal" style={brand(id)}>
      {clientIdentity(id).initials}
    </span>
  );
}

export function ClientTile({ client, children }: { client: Client; children: ReactNode }) {
  const open = useContext(ClientDirectory);
  return (
    <button
      type="button"
      data-testid="client-open-list"
      data-client-id={client.id}
      className="dispatch-client client-tile"
      aria-haspopup="dialog"
      onClick={() => open({ id: client.id })}
    >
      <Seal id={client.id} />
      <strong>{client.name}</strong>
      <small>
        {standing(client).suspended ? "Ordini sospesi" : rankLabels[standing(client).level]}
      </small>
      <span className="client-tile-trust">{trustLabel(client)}</span>
      {children}
      <ChevronRight className="client-tile-arrow" aria-hidden="true" size={17} />
    </button>
  );
}

function resultOf(row: ClientClosure) {
  const promise = promiseReceipt(row.promise);
  if (promise) return promise;
  const outcome =
    row.week > row.due ? "In ritardo" : row.scrap ? "In tempo dopo uno scarto" : "In tempo";
  return { text: outcome + " · " + trustText(row.delta), recovery: "" };
}
const kindLabel = {
  recovery: "Prova di rientro",
  guided: "Primo ordine",
  agreement: "Accordo",
  renewal: "Rinnovo",
  order: "Ordine",
};

function Latest({ client }: { client: Client }) {
  const m = client.memory,
    row = m?.history[0];
  const result = row && resultOf(row);
  return (
    <section className="client-latest" data-testid="client-last" data-setback={!!result?.recovery}>
      <h3>
        {row ? "Ultimo ordine concluso" : "Ultimo ordine"}
        {row && <span>Settimana {row.week}</span>}
      </h3>
      {row && result ? (
        <>
          <strong>{result.text}</strong>
          {reactionText(row.promise?.reaction) && (
            <p data-testid="client-reaction">{reactionText(row.promise?.reaction)}</p>
          )}
          {result.recovery && !standing(client).suspended ? (
            <p>{result.recovery}</p>
          ) : (
            <p>
              {lotCount(row.lots)} · Consegna prevista entro la settimana {row.due}.
            </p>
          )}
        </>
      ) : m?.partial ? (
        <p>
          {client.last > 0 ? "Ultima consegna nota nella settimana " + client.last + ". " : ""}Lo
          storico dettagliato parte dalla settimana {m.since}.
        </p>
      ) : (
        <p>{m?.lots ? "Il primo ordine è in corso." : "Nessun ordine concluso finora."}</p>
      )}
    </section>
  );
}

function ClientDetails({ game, client }: { game: Game; client: Client }) {
  const info = clientIdentity(client.id);
  const m = client.memory;
  const old = earlierDebt(game, client);
  const relation = relationshipSummary(client);
  return (
    <details className="client-depth">
      <summary data-testid="client-details">
        Storico e preferenze <ChevronDown aria-hidden="true" size={21} />
      </summary>
      {m && (
        <section data-testid="client-ledger">
          <h3>
            Le nostre consegne <span>Dalla settimana {m.since}</span>
          </h3>
          {m.partial && <p>Contiamo solo i lotti consegnati dalla ripresa della partita.</p>}
          {relation.suspended ? (
            <p>Le nuove offerte riprendono dopo una promessa mantenuta.</p>
          ) : hasTerms(relation.rank) ? (
            <p>
              Nuovi ordini ordinari da più lotti · puoi scambiare parte del compenso per una
              settimana in più. Nei rinnovi la settimana è gratuita.
            </p>
          ) : (
            <p>
              Per il livello Abituale servono 50 di fiducia e quattro lotti in almeno due settimane
              diverse. Contano le promesse mantenute negli ultimi cinque ordini, almeno uno da più
              lotti. La guida è esclusa.
            </p>
          )}
          <dl>
            <div>
              <dt>Lotti consegnati</dt>
              <dd>{m.lots}</dd>
            </div>
            <div>
              <dt>Ordini conclusi</dt>
              <dd>{m.closed}</dd>
            </div>
            <div>
              <dt>Ordini puntuali</dt>
              <dd>{m.closed ? m.onTime + " su " + m.closed : "—"}</dd>
            </div>
            <div>
              <dt>Valore consegnato</dt>
              <dd>{money(m.earned)}</dd>
            </div>
            <div>
              <dt>Incassato</dt>
              <dd>{money(m.collected)}</dd>
            </div>
            {m.appliedAdvance > 0 && (
              <div>
                <dt>Di cui anticipi</dt>
                <dd>{money(m.appliedAdvance)}</dd>
              </div>
            )}
            <div>
              <dt>Da incassare</dt>
              <dd>{money(m.earned - m.collected)}</dd>
            </div>
          </dl>
          {old > 0 && <p>Restano anche {money(old)} di fatture precedenti, escluse dai totali.</p>}
          {m.history.length > 0 && (
            <ol className="client-history" aria-label="Ultimi ordini conclusi">
              {m.history.map((row) => (
                <li key={row.jobId}>
                  <strong>
                    S{row.week} · {kindLabel[row.kind]} · {lotCount(row.lots)}
                  </strong>
                  <span>{resultOf(row).text}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
      <section>
        <h3>Conosci il cliente</h3>
        <dl>
          <div>
            <dt>Specialità</dt>
            <dd>{info.specialty}</dd>
          </div>
          <div>
            <dt>Ordini preferiti</dt>
            <dd>{TIER_LABEL[client.taste] ?? "Vari"}</dd>
          </div>
          <div>
            <dt>Dimensione</dt>
            <dd>{info.size}</dd>
          </div>
          <div>
            <dt>Budget</dt>
            <dd>
              {client.id === "nara" && game.nara?.outcome === "funded" ? "Finanziato" : info.budget}
            </dd>
          </div>
          <div>
            <dt>Attenzione al prezzo</dt>
            <dd>{info.price}</dd>
          </div>
          <div>
            <dt>Attenzione ai tempi</dt>
            <dd>{info.timing}</dd>
          </div>
          <div>
            <dt>Attenzione alla qualità</dt>
            <dd>{info.quality}</dd>
          </div>
        </dl>
        <p>Le condizioni di ogni ordine sono quelle dell’offerta.</p>
      </section>
    </details>
  );
}

function NextContact({
  game,
  visit,
  follow,
  apply,
}: {
  apply: (value: Game | string) => void;
  game: Game;
  visit: ClientVisit;
  follow: (e: Entry) => void;
}) {
  const { id, from } = visit;
  const jobs = game.jobs
    .filter((j) => !j.ownProductId && j.clientId === id && j.done < j.batches)
    .sort((a, b) => a.due - b.due);
  const offers = game.offers
    .filter((o) => o.clientId === id && o.expires >= game.week)
    .sort((a, b) => a.expires - b.expires);
  const offer = offers.find((o) => from?.kind === "offer" && o.id === from.id) ?? offers[0];
  const job = jobs.find((j) => from?.kind === "job" && j.id === from.id) ?? jobs[0];
  if (!job && !offer && game.clients.find((c) => c.id === id)?.memory?.relationship?.suspended) {
    const q = clientRecoveryQuote(game, id);
    if (typeof q === "string")
      return (
        <p data-testid="client-next" className="client-no-order">
          {q}
        </p>
      );
    const { offer: trial, estimate, due } = q;
    return (
      <section className="client-trial" data-testid="client-next">
        <h3>Una seconda occasione</h3>
        <p>
          Un lotto · {TIER_LABEL[trial.tier]} · entro S{due}
          {estimate.profit !== null && (
            <span className="block">
              {estimate.profit < 0 ? "Perdita stimata" : "Guadagno stimato"}{" "}
              {money(Math.abs(estimate.profit))}
            </span>
          )}
        </p>
        {(estimate.serviceRisk || estimate.deadlineRisk || estimate.tightDeadline) && (
          <p>Controlla la linea. Rischi un ritardo.</p>
        )}
        <button
          type="button"
          className="client-next"
          data-testid="accept-recovery"
          onClick={() => {
            const next = signRecovery(game, id);
            apply(next);
            if (typeof next !== "string") follow({ kind: "job", id: next.jobs.at(-1)!.id });
          }}
        >
          <PackageCheck aria-hidden="true" />
          <span>
            <strong>Accetta la prova · {money(trial.pay)}</strong>
            <small>Consegna prevista in {estimate.expectedWeeks} sett.</small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      </section>
    );
  }
  if (!job && !offer && id === "nara" && game.nara && !game.nara.outcome) return null;
  if (
    !job &&
    !offer &&
    id === "nara" &&
    game.nara?.outcome === "deferred" &&
    game.week < returnWeek(game.nara)
  ) {
    const other = game.offers.find((o) => o.story === "bridge" && o.expires >= game.week);
    if (!other) return null;
    return (
      <button
        type="button"
        data-testid="client-next"
        className="client-next"
        onClick={() => follow({ kind: "offer", id: other.id })}
      >
        <PackageCheck aria-hidden="true" />
        <span>
          <strong>{other.client} anticipa due lotti</strong>
          <small>Vedi offerta · {money(other.pay)}</small>
        </span>
        <ChevronRight aria-hidden="true" />
      </button>
    );
  }
  if (!job && !offer)
    return (
      <p className="client-no-order" data-testid="client-next">
        Nessun ordine o offerta al momento.
      </p>
    );
  const useOffer = offer && (!job || from?.kind === "offer");
  const entry: Entry = useOffer ? { kind: "offer", id: offer.id } : { kind: "job", id: job!.id };
  const risk = useOffer ? contractForecast(game, offer) : null;
  const action = useOffer
    ? "Vedi offerta · " + money(offer.pay)
    : "Apri ordine · " + job!.done + " di " + job!.batches + " lotti";
  const hint = useOffer
    ? risk?.feasible
      ? risk.deadlineRisk
        ? "Rischio di ritardo"
        : (risk.tightDeadline ? "Tempi stretti · Firma entro S" : "Firma entro la settimana ") +
          offer.expires
      : "Controlla cosa manca per accettare"
    : game.week > job!.due
      ? "In ritardo dalla settimana " + job!.due
      : "Consegna entro la settimana " + job!.due;
  return (
    <button
      className="client-next"
      type="button"
      data-testid="client-next"
      onClick={() => follow(entry)}
    >
      {useOffer ? <Clock3 aria-hidden="true" /> : <PackageCheck aria-hidden="true" />}
      <span>
        <strong>{action}</strong>
        <small>{hint}</small>
      </span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
}

export function ClientProfile({
  game,
  visit,
  close,
  go,
  apply,
}: {
  apply: (value: Game | string) => void;
  game: Game;
  visit: ClientVisit;
  close: () => void;
  go: (entry: Entry) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const client = game.clients.find((c) => c.id === visit.id);
  const info = clientIdentity(visit.id);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);
  if (!client) return null;
  const relation = relationshipSummary(client);
  const sofiaUpdate =
    client.id === "nara" &&
    game.nara &&
    (!game.nara.outcome ||
      (game.nara.outcome === "deferred" && game.week < returnWeek(game.nara)) ||
      game.offers.some((o) => o.clientId === client.id && o.story && o.expires >= game.week) ||
      game.jobs.some((j) => j.clientId === client.id && j.story));
  const Badge = hasTerms(relation.rank) ? Award : Handshake;
  return (
    <dialog
      ref={ref}
      className="client-profile"
      style={brand(visit.id)}
      data-testid="client-profile"
      data-client-id={visit.id}
      aria-labelledby="client-profile-title"
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="client-paper">
        <header>
          <Seal id={visit.id} />
          <div>
            <h2 id="client-profile-title">{client.name}</h2>
            <p>{info.contact} · Referente</p>
          </div>
          <button
            type="button"
            data-testid="client-close"
            aria-label="Chiudi profilo cliente"
            onClick={close}
          >
            <X size={23} />
          </button>
        </header>
        <div className="client-body">
          <div className="client-priority">
            <strong>{info.priority}</strong>
            <span>{trustLabel(client)}</span>
          </div>
          <section
            className="client-rank"
            data-testid="client-rank"
            data-rank={relation.rank}
            data-review={relation.review || relation.suspended}
          >
            <Badge size={23} aria-hidden="true" />
            <div>
              <strong>{relation.suspended ? "Ordini sospesi" : relation.label}</strong>
              <p data-testid="client-next-step">
                {relation.suspended &&
                game.jobs.some((j) => j.clientId === client.id && j.due < game.week)
                  ? "Termina il lavoro in ritardo. Poi potrai proporre una prova."
                  : relation.next}
              </p>
            </div>
          </section>
          {sofiaUpdate ? <NaraNote game={game} profile /> : <blockquote>«{info.quote}»</blockquote>}
          {!relation.suspended && !sofiaUpdate && clientPolicy(client) && (
            <p data-testid="client-policy" className="client-policy">
              {clientPolicy(client)}
            </p>
          )}
          <Latest client={client} />
          <NextContact
            apply={apply}
            game={game}
            visit={visit}
            follow={(entry) => {
              close();
              if (visit.from?.id !== entry.id || visit.from.kind !== entry.kind) go(entry);
            }}
          />
          <ClientDetails game={game} client={client} />
        </div>
      </div>
    </dialog>
  );
}

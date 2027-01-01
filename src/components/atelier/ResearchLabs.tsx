import { useCallback, useMemo, useState } from "react";
import { ChevronRight, ChevronDown, CheckCircle2, ArrowUp, RotateCcw } from "lucide-react";
import {
  assign,
  buyTech,
  euro,
  gearDef,
  hasTech,
  roomDef,
  roomDecorLayout,
  setResearchPriority,
  setStudyPreference,
  STAGE_LABEL,
  techDef,
  techGate,
  type Game,
  type Modality,
  type Program,
  type Stage,
} from "@/tycoon/model";
import { researchLabMap } from "@/tycoon/engine/researchLabMap";
import { RESEARCH_OUTCOME_LABEL, outcomeTone, type ResearchOutcome } from "@/tycoon/engine/researchOutcomes";
import { useStudyPortrait, type StudyArt } from "./useStudyPortrait";
import { AtelierIcon } from "./Atelier";
import { PersonnelPortrait } from "./PersonnelPortrait";
import { CampusBadge } from "./CampusBadge";
import { ProductSupplyCard } from "./ProductSupplyCard";

type Action = { game: Game; apply: (value: Game | string) => void };
type Controls = Action & { onRoom: (id: string) => void; onProject?: (id: string) => void };
type View = ReturnType<typeof researchLabMap>;
const number = (n: number) => n.toLocaleString("it-IT", { maximumFractionDigits: 2 });
const labels: Record<string, string> = {
  ideation: "Lavagna idee",
  project: "In sviluppo",
  knowledge: "Conoscenza",
  connection: "Collega la stanza",
  paused: "Laboratorio in pausa",
  bench: "Installa il banco chimico",
  power: "Controlla la potenza",
  staff: "Assegna uno scienziato",
  fault: "Guasto da riparare",
  unavailable: "Non operativo",
};
export function ResearchArtwork({
  stage,
  code,
  modality,
  glyph,
}: {
  stage?: Stage;
  code?: string;
  modality?: Modality;
  glyph: Parameters<typeof AtelierIcon>[0]["name"];
}) {
  const load = useCallback((art: StudyArt, signal: AbortSignal) =>
    stage ? art.researchStationPortrait(stage, signal) : art.researchProgramPortrait(code ?? "", modality ?? "chimica", signal),
    [stage, code, modality]);
  const { host, src, state, fail } = useStudyPortrait(load);
  return (
    <span
      ref={host}
      className={stage ? "aurelia-research-station-art" : "aurelia-research-program-art"}
      data-research-art={stage ?? modality ?? "chimica"}
      data-art-state={state}
      aria-hidden="true"
    >
      {src && state === "ready" ? (
        <img src={src} width={192} height={192} alt="" draggable={false} onError={fail} />
      ) : (
        <AtelierIcon name={glyph} />
      )}
    </span>
  );
}
function DiscoveryLabScene({ game, roomId, benchLevel }: { game: Game; roomId?: string; benchLevel?: number }) {
  const room = roomId ? game.rooms.find(r => r.id === roomId) : undefined;
  const door = room && !benchLevel ? roomDecorLayout(game, room).options.door : undefined;
  const side = door?.side, offset = door?.offset;
  const width = room?.w, depth = room?.h, level = room?.level;
  const load = useCallback((art: StudyArt, signal: AbortSignal) => {
    if (benchLevel) return art.catalogPreview("banco", benchLevel, undefined, signal);
    const def = roomDef("discovery");
    if (!width || !depth) return art.roomCatalogPreview(def, true, {}, signal);
    // An existing lab without a bench must not borrow the shop's furnished sample.
    return art.roomCatalogPreview({ ...def, w: width, h: depth }, false, {
      level,
      door: side && offset !== undefined ? { side, offset } : null,
    }, signal);
  }, [benchLevel, width, depth, level, side, offset]);
  const { host, src, state, fail } = useStudyPortrait(load);
  return (
    <span ref={host} className="lab-model" data-art-state={state} data-model={benchLevel ? "banco" : room ? "shell" : "sample"} data-level={benchLevel ?? level ?? 1} aria-hidden="true">
      {src ? <img src={src} width={240} height={180} alt="" draggable={false} onError={fail} /> : <AtelierIcon name="research" />}
    </span>
  );
}

function Priorities({ game, apply, v }: Action & { v: View }) {
  const gate = techGate(game, "scoperta");
  const plural = v.affected.length > 1;
  const effect =
    v.priority === "projects"
      ? plural
        ? "Con Tecnologie vanno in pausa"
        : "Con Tecnologie va in pausa"
      : plural
        ? "Con Progetti ripartono"
        : "Con Progetti riparte";
  return (
    <>
      <div className="lab-strategy">
        <div className="lab-title">
          <strong>Prossima settimana</strong>
          <span>
            Laboratori attivi · {v.operational}/{v.rooms.length}
          </span>
        </div>
        <div className="lab-choice" role="group" aria-label="Priorità scientifica">
          {(["projects", "knowledge"] as const).map((id) => {
            const current = id === v.priority;
            const plan = current ? v : v.preview;
            return (
              <button
                type="button"
                key={id}
                aria-pressed={current}
                data-testid={"research-priority-" + id}
                onClick={() => apply(setResearchPriority(game, id))}
              >
                <CampusBadge name={id === "projects" ? "research" : "tech"} />
                <b>{id === "projects" ? "Progetti" : "Tecnologie"}</b>
                <small>{plan.projects} in sviluppo</small>
                <small>+{number(plan.science)} conoscenza</small>
                {current && <CheckCircle2 size={17} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <p aria-live="polite">
          {v.affected.length
            ? `${effect} ${v.affected.join(", ")}. ${v.scienceSacrificed > 0 ? (v.priority === "projects" ? `Con Tecnologie recuperi ${number(v.scienceSacrificed)} punti di conoscenza/sett.` : `Con Progetti sacrifichi ${number(v.scienceSacrificed)} punti di conoscenza/sett.`) : ""}`.trim()
            : v.operational && v.rooms.filter((r) => r.state === "ideation").length === v.operational
              ? "Turno riservato alla Lavagna idee."
              : v.operational
                ? "I laboratori liberi producono punti di conoscenza."
                : "Serve un laboratorio operativo per iniziare."}
        </p>
      </div>
      {!hasTech(game, "scoperta") && (
        <div className="lab-shell">
          <div className="lab-identity">
            <ResearchArtwork stage="discovery" glyph="research" />
            <div>
              <strong>Il primo laboratorio</strong>
              <p>{gate ?? "Sblocca il laboratorio e il banco chimico."}</p>
            </div>
          </div>
          <button
            type="button"
            className="lab-gold"
            data-testid="unlock-research"
            disabled={!!gate}
            onClick={() => apply(buyTech(game, "scoperta"))}
          >
            Sblocca ricerca · {euro(techDef("scoperta").cash)}
          </button>
        </div>
      )}
    </>
  );
}

function Queue({ game, apply, onProject, v }: Controls & { v: View }) {
  if (!v.studies.length && !v.preferred) return null;
  const queueLabel = (kind: View["studies"][number]["queueKind"], index: number) =>
    kind === "active"
      ? "Lab " + (index + 1)
      : kind === "paused_by_priority"
        ? "In pausa con Tecnologie"
        : kind === "ideation_turn"
          ? "In attesa (Lavagna idee)"
          : kind === "blocked_lab"
            ? "Laboratorio fermo"
            : "In coda";
  return (
    <section className="lab-queue" aria-label="Ordine dei progetti">
      <div className="lab-title">
        <strong>Progetti in laboratorio</strong>
        <span>{v.priority === "knowledge" ? `${v.studies.length} in pausa` : `${v.queued.length} in coda`}</span>
      </div>
      {v.preferred && (
        <button
          type="button"
          className="lab-light"
          data-testid="study-auto"
          onClick={() => apply(setStudyPreference(game, null))}
        >
          <RotateCcw size={17} />
          <span>
            Ripristina ordine automatico
            <small>
              {v.preferred.waiting
                ? v.preferred.code + " attende una decisione"
                : v.resetDisplaces.length
                  ? v.resetDisplaces.join(", ") + " passa in coda"
                  : "Rimuovi la precedenza di " + v.preferred.code}
            </small>
          </span>
        </button>
      )}
      {v.studies.map(({ program: p, pace, index, reason, displaced, queueKind }, i) => {
        const preferred = p.id === v.preferred?.id;
        const percent = Math.max(0, Math.min(100, Math.floor((p.progress / pace.need) * 100)));
        const content = (
          <>
            <ResearchArtwork code={p.code} modality={p.modality} glyph="research" />
            <span className="lab-meta">
              <small>
                {queueLabel(queueKind, index)} · {STAGE_LABEL[p.stage]}
                {preferred ? " · Prioritario" : ""}
              </small>
              <strong>
                {p.code} · {p.indication}
              </strong>
              <span className="lab-progress">
                <progress value={percent} max={100} aria-label={"Avanzamento " + p.code} />
                {percent}%
              </span>
            </span>
            {onProject && <ChevronRight size={19} />}
          </>
        );
        return (
          <article className="lab-shell" key={p.id} data-testid={"study-order-" + p.id} data-active={index >= 0} data-queue-kind={queueKind}>
            {onProject ? (
              <button
                type="button"
                className="lab-identity"
                aria-label={"Dossier " + p.code}
                onClick={() => onProject(p.id)}
              >
                {content}
              </button>
            ) : (
              <div className="lab-identity">{content}</div>
            )}
            <p>
              {!v.operational && v.rooms.length === 1
                ? "Lab 1 · " + labels[v.rooms[0].state]
                : (reason ?? pace.text + " · " + v.rooms[index].scientist)}
            </p>
            {queueKind === "paused_by_priority" && (
              <button
                type="button"
                data-testid={"resume-projects-" + p.id}
                className="lab-gold min-h-11"
                onClick={() => apply(setResearchPriority(game, "projects"))}
              >
                <ArrowUp size={18} />
                <span>
                  Torna a Progetti
                  {v.scienceSacrificed > 0 && <small>−{number(v.scienceSacrificed)} punti di conoscenza/sett.</small>}
                </span>
              </button>
            )}
            {!v.preferred && i > 0 && (
              <button
                type="button"
                data-testid={"prefer-" + p.id}
                className="lab-gold"
                onClick={() => apply(setStudyPreference(game, p.id))}
              >
                <ArrowUp size={18} />
                <span>
                  Dai precedenza{displaced.length > 0 && <small>{displaced.join(", ")} passa in coda</small>}
                  {v.priority === "knowledge" && <small>Al ritorno su Progetti</small>}
                </span>
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}

function Rooms({
  game,
  apply,
  onRoom,
  v,
  selected,
  select,
  compact,
}: Controls & { v: View; selected?: string; select: (id: string) => void; compact: boolean }) {
  const lab = v.rooms.find((r) => r.id === selected) ?? v.rooms[0];
  const bench = lab?.gear.find((g) => g.id === "banco");
  return (
    <div className="lab-rooms">
      {compact && (
        <div className="lab-count" data-testid="research-lab-allocation">
          {[
            ["Progetti", v.projects],
            ["Conoscenza", v.knowledge],
            ["Scienziati liberi", v.freeCrew.length],
          ].map(([label, n]) => (
            <div key={label}>
              <b>{n}</b>
              {label}
            </div>
          ))}
        </div>
      )}
      {!lab ? (
        <div className="lab-shell" data-testid="research-lab-empty">
          <div className="lab-identity">
            <DiscoveryLabScene game={game} />
            <div>
              <strong>Costruisci sul campus</strong>
              <p>Collega la stanza, installa un banco e assegna uno scienziato.</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {v.rooms.length > 1 && (
            <div className="lab-filters" role="group" aria-label="Laboratori di scoperta">
              {v.rooms.map((r, i) => (
                <button type="button" key={r.id} aria-pressed={lab.id === r.id} onClick={() => select(r.id)}>
                  Lab {i + 1}
                  <small>{r.arrival?.title ?? r.project?.code ?? labels[r.state]}</small>
                </button>
              ))}
            </div>
          )}
          <section className="lab-shell" data-testid={"visual-lab-" + lab.id} data-state={lab.state}>
            <div className="lab-title">
              <strong>
                Lab {v.rooms.indexOf(lab) + 1} · Liv. {lab.level}
              </strong>
              <span>{lab.arrival?.title ?? lab.project?.code ?? labels[lab.state]}</span>
            </div>
            <div className="lab-team" data-testid={"research-lab-" + lab.id}>
              <div>
                <DiscoveryLabScene game={game} roomId={lab.id} benchLevel={bench?.level} />
                <small>{bench ? (bench.powered ? "Banco alimentato" : "Banco inattivo") : "Banco da installare"}</small>
              </div>
              <div>
                {lab.crewMembers.length ? (
                  lab.crewMembers.map((s) => (
                    <div className="lab-member" key={s.id}>
                      <PersonnelPortrait game={game} member={game.staff.find((m) => m.id === s.id)!} />
                      <span>
                        <b>{s.name}</b>
                        <small>
                          {s.active ? "Responsabile" : "Assegnato"} · {s.skill}/6
                        </small>
                      </span>
                    </div>
                  ))
                ) : (
                  <p>Nessuno scienziato assegnato</p>
                )}
              </div>
            </div>
            <div className="lab-gear" aria-label="Attrezzature installate">
              {lab.gear.length
                ? lab.gear.map((g) => (
                    <span key={g.index} data-powered={g.powered}>
                      {gearDef(g.id).name} · L{g.level}
                      {!g.powered && " · Spento"}
                    </span>
                  ))
                : "Nessuna attrezzatura"}
            </div>
            {lab.arrival && <p>{lab.arrival.detail}{lab.project && " Prossimo progetto · " + lab.project.code}</p>}
            {lab.state === "knowledge" && (
              <p>
                {lab.arrival && "All’arrivo · "}+{number(lab.science)} conoscenza/sett.
                {lab.archiveBonus > 0 && " di cui " + number(lab.archiveBonus) + " dall’archivio"}
              </p>
            )}
            {lab.state === "ideation" && <p>Questo turno è riservato alla preparazione di un’idea.</p>}
            {lab.state === "staff" &&
              v.freeCrew.map((s) => (
                <button
                  type="button"
                  className="lab-gold"
                  key={s.id}
                  data-testid={"lab-assign-" + s.id}
                  onClick={() => apply(assign(game, s.id, lab.id))}
                >
                  Assegna {s.name} · {s.skill}/6
                </button>
              ))}
            <button type="button" className="lab-light" onClick={() => onRoom(lab.id)}>
              <CampusBadge name="campus" />
              {compact ? "Apri laboratorio" : "Vai al laboratorio nel campus"}
            </button>
          </section>
          <small>
            Scienziati disponibili · {v.freeCrew.length}
            {v.freeCrew.map((s) => " · " + s.name + " (" + s.skill + "/6)")}
          </small>
        </>
      )}
      <small>Puoi dare la precedenza solo nelle prime due fasi. Dalla preclinica in poi i progetti condividono personale e strumenti.</small>
    </div>
  );
}

export function ResearchCapacity({
  compact = true,
  selected,
  select,
  ...props
}: Controls & { compact?: boolean; selected?: string; select?: (id: string) => void }) {
  const [local, setLocal] = useState<string>();
  const v = useMemo(() => researchLabMap(props.game), [props.game]);
  const rooms = (
    <Rooms {...props} compact={compact} selected={select ? selected : local} select={select ?? setLocal} v={v} />
  );
  return (
    <section className="lab-command" data-testid={compact ? "research-capacity" : "research-visual-labs"}>
      <Priorities {...props} v={v} />
      <Queue {...props} v={v} />
      {compact ? (
        <details data-testid="research-lab-board">
          <summary>
            Laboratori e risorse <ChevronDown size={18} />
          </summary>
          {rooms}
        </details>
      ) : (
        hasTech(props.game, "scoperta") && rooms
      )}
    </section>
  );
}

export function ResearchOutcomeDeck({
  outcomes,
  programs,
  onProject,
  archive,
}: {
  outcomes: ResearchOutcome[];
  programs?: readonly Program[];
  onProject: (id: string) => void;
  archive: () => void;
}) {
  const saved = programs?.filter((p) => ["failed", "launched", "licensed"].includes(p.stage)).length;
  // Only the most recent result can still call for an action. A later
  // submission is visible in the project even before it produces an outcome.
  const current = (o: ResearchOutcome) =>
    outcomes.find((entry) => entry.id === o.id) === o &&
    (!programs || programs.some((p) => p.id === o.id && p.stage === o.to));
  return (
    <section className="lab-command" data-testid="research-outcomes">
      <div className="lab-title">
        <strong>Questa sessione</strong>
        <span>{outcomes.length} / 20</span>
      </div>
      {outcomes.map((o, i) => (
        <article
          className="lab-shell"
          key={o.id + "-" + o.week + "-" + i}
          data-kind={o.kind}
          data-tone={outcomeTone(o.kind)}
        >
          <div className="lab-title">
            <strong>{RESEARCH_OUTCOME_LABEL[o.kind]}</strong>
            <span>Sett. {o.week}</span>
          </div>
          <button type="button" className="lab-identity" onClick={() => onProject(o.id)} aria-label={"Dossier " + o.code}>
            <ResearchArtwork code={o.code} modality={o.modality} glyph="research" />
            <span>
              <strong>
                {o.code} · {o.indication}
              </strong>
              <small>
                {STAGE_LABEL[o.from]} → {STAGE_LABEL[o.to]}
              </small>
            </span>
            <ChevronRight size={19} />
          </button>
          {o.authority && (o.kind === "approved" || o.kind === "returned") && <b>{o.authority}</b>}
          {o.kind === "returned" && current(o) && <p>Puoi inviare di nuovo la domanda a pagamento.</p>}
          {o.kind === "approved" && current(o) && <p>Apri il progetto per mettere il farmaco in vendita.</p>}
          {o.kind === "failed" && <p>Lo sviluppo di questa molecola si è concluso.</p>}
          {o.kind === "licensed" && <p>Hai incassato la licenza. Il progetto prosegue in un’altra azienda.</p>}
          {o.product && (
            <p>
              Al lancio · {o.product.price}% del prezzo base · {o.product.patentLeft} settimane di brevetto
            </p>
          )}
        </article>
      ))}
      {!outcomes.length && (
        <div className="lab-shell lab-empty">
          <ResearchArtwork stage="review" glyph="quality" />
          <strong>Nessun nuovo esito</strong>
          <p>{saved
            ? saved === 1
              ? "Hai già un progetto concluso. Lo ritrovi nell’archivio."
              : "Hai già " + saved + " progetti conclusi. Li ritrovi nell’archivio."
            : "Qui vedrai i risultati delle domande, i progetti interrotti, le licenze e i lanci di questa sessione."}</p>
        </div>
      )}
      <button type="button" className="lab-light" onClick={archive}>
        Apri archivio <ChevronRight size={18} />
      </button>
    </section>
  );
}
export function ArchivedResearchProgram({
  market,
  game,
  program,
  outcome,
  apply,
  onInspectOrder,
}: Action & { market:(id:string)=>void;program: Program; outcome?: ResearchOutcome; onInspectOrder?: (jobId: string) => void }) {
  const product = game.products.find((p) => p.code === program.code);
  return (
    <section className="lab-command" data-testid="research-archived-dossier" data-stage={program.stage}>
      <div className="lab-shell" data-tone={program.stage === "failed" ? "warning" : "success"}>
        <div className="lab-identity">
          <ResearchArtwork code={program.code} modality={program.modality} glyph="research" />
          <div>
            <small>{STAGE_LABEL[program.stage]}</small>
            <strong>
              {program.code} · {program.indication}
            </strong>
          </div>
        </div>
        {outcome ? (
          <small>Sett. {outcome.week} · {STAGE_LABEL[outcome.from]} → {STAGE_LABEL[outcome.to]}</small>
        ) : null}
        {program.stage === "licensed" && <p>Hai ceduto i diritti. Le vendite future spettano a un’altra azienda.</p>}
        {program.stage === "failed" && <p>Lo sviluppo si è fermato prima del lancio.</p>}
      </div>
      {product&&<button className="lab-gold" data-testid={"visit-market-"+product.id} type="button" onClick={()=>market(product.id)}>
        <CampusBadge name="finance"/> Mercato · Regola prezzo <ChevronRight size={17}/>
      </button>}
      {product && <ProductSupplyCard game={game} product={product} apply={apply} onInspectOrder={onInspectOrder} />}
    </section>
  );
}

export function ResearchArchive({
  market,
  game,
  apply,
  programs,
  onProject,
  filter,
  setFilter,
  onInspectOrder,
}: Action & { market:(id:string)=>void;programs: Program[]; onProject?: (id: string) => void; filter?: Stage; setFilter?: (stage?: Stage) => void; onInspectOrder?: (jobId: string) => void }) {
  const stages = Array.from(new Set(programs.map((p) => p.stage)));
  const selected = filter && stages.includes(filter) ? filter : undefined;
  return (
    <section className="lab-command" data-testid="study-archive">
      <div className="lab-title">
        <strong>Programmi conclusi</strong>
        <span>{programs.length}</span>
      </div>
      {setFilter && stages.length > 1 && (
        <div className="lab-filters" role="group" aria-label="Filtra archivio">
          {[undefined, ...stages].map((stage) => (
            <button type="button" key={stage ?? "all"} aria-pressed={selected === stage} onClick={() => setFilter(stage)}>
              {stage ? STAGE_LABEL[stage] : "Tutti"}
            </button>
          ))}
        </div>
      )}
      {!programs.length && (
        <div className="lab-shell lab-empty">
          <ResearchArtwork stage="launched" glyph="contracts" />
          <strong>La storia del campus</strong>
          <p>
            Troverai qui i farmaci lanciati, i programmi ceduti e quelli interrotti, anche dopo aver ricaricato la partita.
          </p>
        </div>
      )}
      {programs
        .filter((p) => !selected || p.stage === selected)
        .map((p) => {
          if (!onProject)
            return (
              <div key={p.id} data-program-id={p.id} tabIndex={-1}>
                <ArchivedResearchProgram market={market} game={game} program={p} apply={apply} onInspectOrder={onInspectOrder} />
              </div>
            );
          const product = game.products.find((d) => d.code === p.code);
          return (
            <article key={p.id} className="lab-shell" data-tone={p.stage === "failed" ? "warning" : "success"}>
              <button
                className="lab-identity"
                type="button"
                onClick={() => onProject(p.id)}
                aria-label={"Dossier " + p.code}
              >
                <ResearchArtwork code={p.code} modality={p.modality} glyph="research" />
                <span>
                  <small>
                    {STAGE_LABEL[p.stage]} · {p.modality === "biologico" ? "Biologico" : "Chimica"}
                  </small>
                  <strong>
                    {p.code} · {p.indication}
                  </strong>
                  {product && (
                    <small>
                      {product.price}% del prezzo base · brevetto {product.patentLeft} sett.
                    </small>
                  )}
                </span>
                <ChevronRight size={19} />
              </button>
            </article>
          );
        })}
    </section>
  );
}

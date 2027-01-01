import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  Search,
  ShieldCheck,
  SpellCheck,
  Star,
  X,
} from "lucide-react";
import {
  GLOSSARY,
  GLOSSARY_CATEGORIES,
  filterGlossary,
  glossaryEntry,
  type GlossaryFilter,
  type GlossaryTermId,
} from "@/tycoon/engine/glossary";
import { CampusBadge } from "./CampusBadge";
import { brandAsset } from "./BrandLogo";
import "./campusGlossary.css";

type OpenHelp = (id: GlossaryTermId, note?: string) => void;
export const GlossaryContext = createContext<OpenHelp | null>(null);

export function CampusGlossaryTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="aurelia-glossary-trigger"
      data-testid="open-campus-glossary"
      onClick={onOpen}
    >
      <span className="aurelia-glossary-trigger-emblem">
        <BookOpen size={22} />
      </span>
      <span className="aurelia-glossary-trigger-copy">
        <strong>Atlante del campus</strong>
        <small>Glossario · {GLOSSARY.length} voci e consigli</small>
      </span>
      <span className="aurelia-glossary-trigger-go">
        Apri <ChevronRight size={16} />
      </span>
    </button>
  );
}

export function GlossaryLink({
  term,
  label,
  note,
  onOpen,
}: {
  term: GlossaryTermId;
  label: string;
  note?: string;
  onOpen?: OpenHelp;
}) {
  const context = useContext(GlossaryContext);
  const show = onOpen ?? context;
  if (!show) return null;
  return (
    <button
      type="button"
      className="aurelia-glossary-link"
      data-testid={"glossary-link-" + term}
      aria-haspopup="dialog"
      onClick={(event) => {
        // Touch browsers do not all focus the button before showing a dialog.
        event.currentTarget.focus({ preventScroll: true });
        show(term, note);
      }}
    >
      <HelpCircle size={18} />
      <span>{label}</span>
    </button>
  );
}

const labels: Record<GlossaryFilter, string> = {
  starter: "Per iniziare",
  all: "Tutte le voci",
  qualita: "Qualità e controlli",
  produzione: "Produzione",
  personale: "Personale",
  contratti: "Contratti e finanza",
  ricerca: "Ricerca",
  campus: "Campus",
  sigle: "Sigle",
};
const topics: GlossaryFilter[] = [...GLOSSARY_CATEGORIES.map((c) => c.id), "all"];
const counts = new Map(
  [...topics, "starter" as const].map((id) => [id, filterGlossary("", id).length]),
);

function Emblem({ topic }: { topic: GlossaryFilter }) {
  const badges = {
    personale: "staff",
    ricerca: "research",
    campus: "campus",
    contratti: "contracts",
    produzione: "tech",
  } as const;
  return (
    <span className="atlas-medal" data-topic={topic} aria-hidden="true">
      {topic === "qualita" ? (
        <ShieldCheck fill="#85f8db" />
      ) : topic === "sigle" ? (
        <SpellCheck />
      ) : topic === "starter" ? (
        <Star fill="#ffe064" />
      ) : topic === "all" ? (
        <BookOpen fill="#fff9cd" />
      ) : (
        <CampusBadge name={badges[topic]} />
      )}
    </span>
  );
}

type Props = {
  open: boolean;
  activeTerm: GlossaryTermId | null;
  note?: string;
  origin: "menù" | "guida" | "gioco";
  onClose: () => void;
};

export function CampusGlossaryModal(props: Props) {
  return props.open ? createPortal(<Atlas {...props} />, document.body) : null;
}

type Page = { id: GlossaryTermId; top: number; expanded: boolean };
const pageFor = (id: GlossaryTermId): Page => ({ id, top: 0, expanded: false });

function Atlas({ origin, activeTerm, note, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const detail = useRef<HTMLElement>(null);
  const listTop = useRef(0);
  const lastButton = useRef<HTMLButtonElement | null>(null);
  const [filter, setFilter] = useState<GlossaryFilter | null>(null);
  const [query, setQuery] = useState("");
  const [trail, setTrail] = useState<Page[]>(() => (activeTerm ? [pageFor(activeTerm)] : []));
  const current = trail.at(-1);
  const entry = current && glossaryEntry(current.id);
  const results = filterGlossary(query, filter ?? "all");
  const home = !filter && !query.trim();
  const contextual = !!activeTerm && entry?.id === activeTerm && trail.length === 1 && home;
  const exitLabel =
    origin === "menù"
      ? "Torna al menù"
      : origin === "guida"
        ? "Torna alla guida"
        : "Torna al gioco";

  useLayoutEffect(() => {
    const el = dialog.current!;
    const trigger = document.activeElement;
    const width = window.innerWidth;
    const height = window.innerHeight;
    el.showModal();
    return () => {
      el.close();
      // A pixel offset in portrait can leave the help link outside the
      // landscape inspector. Leave ordinary back navigation untouched.
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        trigger.matches(".aurelia-glossary-link, .aurelia-glossary-trigger") &&
        (width !== window.innerWidth || height !== window.innerHeight)
      ) {
        trigger.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      }
    };
  }, []);

  // The list remains mounted while reading. Restore only on an actual page turn.
  useLayoutEffect(() => {
    if (current && detail.current) {
      detail.current.focus({ preventScroll: true });
      detail.current.scrollTop = current.top;
    } else if (list.current) {
      list.current.scrollTop = listTop.current;
      lastButton.current?.focus({ preventScroll: true });
    }
  }, [current]);

  function selectTopic(topic: GlossaryFilter | null, value = "") {
    listTop.current = 0;
    lastButton.current = null;
    setFilter(topic);
    setQuery(value);
    setTrail([]);
    if (list.current) list.current.scrollTop = 0;
  }
  function changeSearch(value: string) {
    setQuery(value);
    if (list.current) list.current.scrollTop = 0;
  }
  function openTerm(id: GlossaryTermId, button: HTMLButtonElement) {
    listTop.current = list.current?.scrollTop ?? 0;
    lastButton.current = button;
    setTrail([pageFor(id)]);
  }
  function follow(id: GlossaryTermId) {
    if (!current) return;
    const saved = {
      ...current,
      top: detail.current?.scrollTop ?? 0,
      expanded: !!detail.current?.querySelector("details")?.open,
    };
    setTrail([...trail.slice(0, -1), saved, pageFor(id)]);
  }
  function back() {
    if (contextual || (!entry && home)) {
      onClose();
      return;
    }
    if (entry) {
      setTrail(trail.slice(0, -1));
      return;
    }
    selectTopic(null);
  }
  const backLabel = entry ? (trail.length > 1 ? "Voce precedente" : "Elenco") : "Indice";
  return (
    <dialog
      ref={dialog}
      className="aurelia-codex-shell campus-atlas"
      data-testid="campus-glossary"
      aria-label="Glossario e guida del campus"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
    >
      <header className="atlas-head">
        {!contextual && (entry || !home) ? (
          <button
            type="button"
            className="atlas-round"
            aria-label={backLabel}
            data-testid="glossary-back-to-list"
            onClick={back}
          >
            <ArrowLeft />
          </button>
        ) : (
          <Emblem topic="all" />
        )}
        <h2>{entry ? "Glossario" : home ? "Atlante del campus" : labels[filter ?? "all"]}</h2>
        <button
          type="button"
          className="atlas-round"
          aria-label="Chiudi glossario"
          onClick={onClose}
        >
          <X />
        </button>
      </header>
      <div className="atlas-index" hidden={!!entry}>
        <div className="atlas-search">
          <Search size={19} />
          <input
            ref={search}
            type="search"
            aria-label="Cerca nel glossario"
            enterKeyHint="search"
            placeholder={
              filter && filter !== "all" ? "Cerca in questa sezione" : "Cerca «perdo soldi» o «QC»"
            }
            value={query}
            onChange={(e) => changeSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                const first = list.current?.querySelector<HTMLButtonElement>(".atlas-entry");
                if (first) {
                  search.current?.blur();
                  first.click();
                }
              }
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Azzera ricerca"
              onClick={() => {
                changeSearch("");
                search.current?.focus();
              }}
            >
              <X size={19} />
            </button>
          )}
        </div>
        <div className="atlas-scroll" ref={list} data-testid="glossary-list">
          {home ? (
            <nav aria-label="Filtra glossario" className="atlas-grid">
              <button
                type="button"
                className="atlas-start"
                data-testid="glossary-filter-starter"
                onClick={() => selectTopic("starter")}
              >
                <img src={brandAsset("campus-sunrise.webp")} alt="" />
                <span>
                  <strong>Per iniziare</strong>
                  <small>{counts.get("starter")} voci per le prime settimane</small>
                </span>
                <ChevronRight />
              </button>
              {topics.map((id) => (
                <button
                  type="button"
                  key={id}
                  data-testid={"glossary-filter-" + id}
                  className="atlas-topic"
                  onClick={() => selectTopic(id)}
                >
                  <Emblem topic={id} />
                  <strong>{labels[id]}</strong>
                  <b>{counts.get(id)}</b>
                </button>
              ))}
            </nav>
          ) : (
            <>
              <div className="atlas-results" aria-live="polite">
                <strong>{results.length === 1 ? "1 voce" : results.length + " voci"}</strong>
                {query.trim() && filter && filter !== "all" && (
                  <button type="button" onClick={() => selectTopic("all", query)}>
                    Cerca ovunque
                  </button>
                )}
              </div>
              {results.length ? (
                <nav className="atlas-entries" aria-label="Voci del glossario">
                  {results.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className="atlas-entry"
                      data-testid={"glossary-term-" + item.id}
                      onClick={(e) => openTerm(item.id, e.currentTarget)}
                    >
                      <Emblem topic={item.category} />
                      <span>
                        <small>{labels[item.category]}</small>
                        <strong>{item.term}</strong>
                      </span>
                      <ChevronRight size={18} />
                    </button>
                  ))}
                </nav>
              ) : (
                <div className="atlas-empty">
                  <Search size={32} />
                  <strong>Nessuna voce trovata</strong>
                  <p>Prova con una parola come «guasto», «stipendi» o «corrente».</p>
                  <button type="button" onClick={() => selectTopic("all")}>
                    Mostra tutte le voci
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {entry && current && (
        <>
          <article
            key={entry.id}
            ref={detail}
            tabIndex={-1}
            className="atlas-scroll atlas-detail"
            aria-label={entry.term}
            data-testid="glossary-detail"
          >
            <header className="atlas-title">
              <Emblem topic={entry.category} />
              <div>
                <small>{GLOSSARY_CATEGORIES.find((c) => c.id === entry.category)?.label}</small>
                <h3>{entry.term}</h3>
              </div>
            </header>
            <div className="atlas-body">
              <div>
                {entry.id === activeTerm && note && (
                  <aside data-testid="glossary-context">
                    <h4>Nel tuo campus</h4>
                    {note}
                  </aside>
                )}
                <p>{entry.summary}</p>
                <section className="atlas-tip">
                  <h4>
                    <Lightbulb size={20} fill="#ffdb4e" />
                    Cosa puoi fare
                  </h4>
                  <p>{entry.tip}</p>
                </section>
              </div>
              <div>
                {(entry.example || entry.numbers) && (
                  <details open={current.expanded}>
                    <summary>
                      {entry.example
                        ? entry.numbers
                          ? "Esempio e dettagli"
                          : "Un esempio"
                        : "Più dettagli"}
                      <ChevronDown size={18} />
                    </summary>
                    {entry.example && <p className="atlas-example">{entry.example}</p>}
                    {entry.numbers && <p>{entry.numbers}</p>}
                  </details>
                )}
                {entry.related?.length && (
                  <section className="atlas-related">
                    <h4>Voci collegate</h4>
                    {entry.related.map((id) => (
                      <button
                        key={id}
                        type="button"
                        data-testid={"glossary-related-" + id}
                        onClick={() => follow(id)}
                      >
                        {glossaryEntry(id)?.term}
                        <ChevronRight size={17} />
                      </button>
                    ))}
                  </section>
                )}
              </div>
            </div>
          </article>
          <footer>
            <button type="button" onClick={() => selectTopic(null)}>
              <BookOpen size={17} />
              Indice
            </button>
            <button type="button" className="atlas-return" onClick={onClose}>
              {exitLabel}
            </button>
          </footer>
        </>
      )}
    </dialog>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  Factory,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react";
import {
  GLOSSARY,
  GLOSSARY_CATEGORIES,
  filterGlossary,
  glossaryEntry,
  type GlossaryCategory,
  type GlossaryEntry,
  type GlossaryFilter,
  type GlossaryTermId,
} from "@/tycoon/engine/glossary";
import "./campusGlossary.css";

const CATEGORY_LABEL: Record<GlossaryCategory, string> = Object.fromEntries(
  GLOSSARY_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<GlossaryCategory, string>;

const CATEGORY_ICON: Record<GlossaryCategory, typeof ShieldCheck> = {
  qualita: ShieldCheck,
  produzione: Factory,
  personale: Users,
  contratti: Briefcase,
  ricerca: FlaskConical,
  campus: Building2,
  sigle: Tag,
};

const STARTER_COUNT = GLOSSARY.filter((e) => e.starter).length;

export function CampusGlossaryTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="aurelia-glossary-trigger"
      data-testid="open-campus-glossary"
      onClick={onOpen}
    >
      <span className="aurelia-glossary-trigger-emblem" aria-hidden="true">
        <BookOpen size={18} />
      </span>
      <span className="aurelia-glossary-trigger-copy">
        <strong>Glossario e guida del campus</strong>
        <small>{GLOSSARY.length} voci spiegate · base e numeri esatti</small>
      </span>
      <span className="aurelia-glossary-trigger-go" aria-hidden="true">
        Apri <ArrowRight size={15} />
      </span>
    </button>
  );
}

export function CampusGlossaryModal({
  open,
  activeTerm,
  onSelectTerm,
  onClose,
}: {
  open: boolean;
  activeTerm: GlossaryTermId | null;
  onSelectTerm: (id: GlossaryTermId | null) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<GlossaryFilter>("starter");
  const [mobileReading, setMobileReading] = useState(false);
  const wasOpenRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const detailRef = useRef<HTMLElement>(null);

  // Initialize state ONLY on modal open transition so internal taps never reset the active filter.
  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    if (activeTerm) {
      setFilter("all");
      setQuery("");
      setMobileReading(true);
    } else {
      setFilter("starter");
      setQuery("");
      setMobileReading(false);
    }
    const frame = requestAnimationFrame(() => {
      if (activeTerm) {
        detailRef.current?.focus({ preventScroll: true });
      } else {
        closeRef.current?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, activeTerm]);

  const entries = useMemo(
    () =>
      filterGlossary(
        query,
        query.trim() ? (filter === "starter" ? "all" : filter) : filter,
      ),
    [query, filter],
  );

  const selectedEntry: GlossaryEntry | null = useMemo(() => {
    if (activeTerm) {
      const found = glossaryEntry(activeTerm);
      if (found) return found;
    }
    return entries[0] ?? null;
  }, [activeTerm, entries]);

  if (!open) return null;

  const CategoryIcon = selectedEntry
    ? CATEGORY_ICON[selectedEntry.category]
    : BookOpen;

  const scrollDetailTop = () => {
    requestAnimationFrame(() => {
      if (detailRef.current) {
        detailRef.current.scrollTop = 0;
        detailRef.current.focus({ preventScroll: true });
      }
    });
  };

  const handleSelectEntry = (id: GlossaryTermId) => {
    // Preserve current filter & query so "← Elenco" returns to the exact list the player came from.
    onSelectTerm(id);
    setMobileReading(true);
    scrollDetailTop();
  };

  const handleJumpRelated = (relId: GlossaryTermId) => {
    const target = glossaryEntry(relId);
    if (!target) return;
    const inCurrentFilter =
      filter === "all" ||
      (filter === "starter" && !!target.starter) ||
      target.category === filter;
    if (!inCurrentFilter) {
      setFilter("all");
      setQuery("");
    }
    onSelectTerm(relId);
    setMobileReading(true);
    scrollDetailTop();
  };

  const handleFilterChange = (next: GlossaryFilter) => {
    setFilter(next);
    setMobileReading(false);
    if (activeTerm) {
      const current = glossaryEntry(activeTerm);
      const stillVisible =
        next === "all" ||
        (next === "starter" && current?.starter) ||
        current?.category === next;
      if (!stillVisible) onSelectTerm(null);
    }
  };

  const categoryCounts = GLOSSARY_CATEGORIES.map((c) => ({
    ...c,
    count: GLOSSARY.filter((e) => e.category === c.id).length,
  }));

  return (
    <div
      className="aurelia-codex-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Glossario e guida del campus"
      data-testid="campus-glossary"
    >
      <div
        className="aurelia-codex-shell"
        data-mobile-reading={mobileReading ? "true" : "false"}
      >
        <header className="aurelia-codex-head">
          <button
            type="button"
            className="aurelia-codex-head-back"
            data-testid="glossary-back-to-list"
            onClick={() => setMobileReading(false)}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Elenco</span>
          </button>

          <div className="aurelia-codex-brand">
            <span className="aurelia-codex-emblem" aria-hidden="true">
              <BookOpen size={22} />
            </span>
            <div>
              <p>ATLANTE DEL CAMPUS · AURELIA</p>
              <h2>Glossario e Guida</h2>
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            className="aurelia-codex-close"
            aria-label="Chiudi glossario"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
            <span>Chiudi</span>
          </button>
        </header>

        <div className="aurelia-codex-toolbar">
          <div className="aurelia-codex-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Cerca nel glossario"
              placeholder="Cerca termine o sigla…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setMobileReading(false);
              }}
            />
            {query && (
              <button
                type="button"
                className="aurelia-codex-clear"
                onClick={() => setQuery("")}
              >
                Azzera
              </button>
            )}
            <span className="aurelia-codex-count" aria-live="polite">
              {entries.length}/{GLOSSARY.length}
            </span>
          </div>

          <div
            className="aurelia-codex-filters"
            role="group"
            aria-label="Filtra glossario"
          >
            <button
              type="button"
              data-kind="starter"
              aria-pressed={filter === "starter"}
              onClick={() => handleFilterChange("starter")}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Per iniziare</span>
              <b>{STARTER_COUNT}</b>
            </button>
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => handleFilterChange("all")}
            >
              <span>Tutte</span>
              <b>{GLOSSARY.length}</b>
            </button>
            {categoryCounts.map((item) => {
              const Icon = CATEGORY_ICON[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  data-category={item.id}
                  aria-pressed={filter === item.id}
                  onClick={() => handleFilterChange(item.id)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{item.label}</span>
                  <b>{item.count}</b>
                </button>
              );
            })}
          </div>
        </div>

        <div className="aurelia-codex-body">
          <nav className="aurelia-codex-list" aria-label="Voci del glossario">
            {entries.length === 0 ? (
              <div className="aurelia-codex-empty">
                <p>Nessun termine corrisponde alla ricerca.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  Mostra tutte le {GLOSSARY.length} voci
                </button>
              </div>
            ) : (
              entries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id;
                const Icon = CATEGORY_ICON[entry.category];
                return (
                  <button
                    key={entry.id}
                    type="button"
                    data-testid={`glossary-term-${entry.id}`}
                    data-category={entry.category}
                    data-selected={isSelected ? "true" : "false"}
                    data-highlighted={entry.id === activeTerm ? "true" : "false"}
                    aria-current={isSelected ? "true" : undefined}
                    className="aurelia-codex-item"
                    onClick={() => handleSelectEntry(entry.id)}
                  >
                    <span className="aurelia-codex-item-dot" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span className="aurelia-codex-item-copy">
                      <span className="aurelia-codex-item-meta">
                        <small>{CATEGORY_LABEL[entry.category]}</small>
                        {entry.starter && <em>Base</em>}
                      </span>
                      <strong>{entry.term}</strong>
                      <span className="aurelia-codex-item-preview">
                        {entry.summary}
                      </span>
                    </span>
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      className="aurelia-codex-item-chevron"
                    />
                  </button>
                );
              })
            )}
          </nav>

          <article
            ref={detailRef}
            tabIndex={-1}
            className="aurelia-codex-detail"
            data-category={selectedEntry?.category}
            aria-label={
              selectedEntry ? `Scheda: ${selectedEntry.term}` : "Scheda voce"
            }
          >
            {selectedEntry ? (
              <>
                <header className="aurelia-codex-detail-head">
                  <div className="aurelia-codex-badges">
                    <span
                      className="aurelia-codex-cat-badge"
                      data-category={selectedEntry.category}
                    >
                      <CategoryIcon size={14} aria-hidden="true" />
                      {CATEGORY_LABEL[selectedEntry.category]}
                    </span>
                    {selectedEntry.starter && (
                      <span className="aurelia-codex-starter-badge">
                        <Sparkles size={13} aria-hidden="true" />
                        Per iniziare
                      </span>
                    )}
                  </div>
                  <h3>{selectedEntry.term}</h3>
                  {selectedEntry.aliases &&
                    selectedEntry.aliases.length > 0 && (
                      <p className="aurelia-codex-aliases">
                        Detto anche:{" "}
                        <strong>{selectedEntry.aliases.join(" · ")}</strong>
                      </p>
                    )}
                </header>

                <section className="aurelia-codex-block">
                  <h4>In parole semplici</h4>
                  <p className="aurelia-codex-summary">
                    {selectedEntry.summary}
                  </p>
                  {selectedEntry.example && (
                    <div className="aurelia-codex-example">
                      <strong>Esempio pratico</strong>
                      <p>{selectedEntry.example}</p>
                    </div>
                  )}
                </section>

                <section className="aurelia-codex-tip">
                  <span className="aurelia-codex-tip-icon" aria-hidden="true">
                    <Lightbulb size={18} />
                  </span>
                  <div>
                    <h4>Cosa fare in gioco</h4>
                    <p>{selectedEntry.tip}</p>
                  </div>
                </section>

                {selectedEntry.numbers && (
                  <details className="aurelia-codex-numbers" open>
                    <summary>
                      <span>Numeri esatti per ottimizzare</span>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <p>{selectedEntry.numbers}</p>
                  </details>
                )}

                {selectedEntry.related && selectedEntry.related.length > 0 && (
                  <section className="aurelia-codex-related">
                    <h4>Argomenti collegati</h4>
                    <div>
                      {selectedEntry.related.map((relId) => {
                        const rel = glossaryEntry(relId);
                        if (!rel) return null;
                        return (
                          <button
                            key={relId}
                            type="button"
                            onClick={() => handleJumpRelated(relId)}
                          >
                            <span>{rel.term}</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                <button
                  type="button"
                  className="aurelia-codex-back"
                  onClick={() => setMobileReading(false)}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Torna all’elenco</span>
                </button>
              </>
            ) : (
              <div className="aurelia-codex-empty">
                <p>
                  Seleziona una voce dall’elenco per leggere la spiegazione
                  completa.
                </p>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}

export function GlossaryLink({
  term,
  label,
  onOpen,
}: {
  term: GlossaryTermId;
  label: string;
  onOpen: (id: GlossaryTermId) => void;
}) {
  return (
    <button
      type="button"
      className="aurelia-glossary-link"
      data-testid={`glossary-link-${term}`}
      onClick={() => onOpen(term)}
    >
      <HelpCircle size={14} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

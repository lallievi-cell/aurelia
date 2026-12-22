import { useEffect, useRef, useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import {
  GLOSSARY,
  GLOSSARY_CATEGORIES,
  filterGlossary,
  type GlossaryCategory,
  type GlossaryTermId,
} from "@/tycoon/engine/glossary";
import "./campusGlossary.css";

const CATEGORY_LABEL: Record<GlossaryCategory, string> = Object.fromEntries(
  GLOSSARY_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<GlossaryCategory, string>;

export function CampusGlossary({
  activeTerm,
  onSelectTerm,
}: {
  activeTerm: GlossaryTermId | null;
  onSelectTerm: (id: GlossaryTermId | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GlossaryCategory | "all">("all");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeTerm) return;
    setOpen(true);
    setCategory("all");
    setQuery("");
    const frame = requestAnimationFrame(() => {
      const target = listRef.current?.querySelector<HTMLElement>(
        `[data-testid="glossary-term-${activeTerm}"]`,
      );
      target?.scrollIntoView({ block: "nearest", behavior: "instant" });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTerm]);

  const entries = filterGlossary(query, category);

  return (
    <details
      className="aurelia-glossary"
      data-testid="campus-glossary"
      open={open}
      onToggle={(event) => {
        const nextOpen = event.currentTarget.open;
        setOpen(nextOpen);
        if (!nextOpen && activeTerm) onSelectTerm(null);
      }}
    >
      <summary>
        <span>
          <strong>Glossario del campus</strong>
          <small>{GLOSSARY.length} termini spiegati</small>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      </summary>

      <div className="aurelia-glossary-body">
        <div className="aurelia-glossary-search">
          <input
            type="search"
            aria-label="Cerca nel glossario"
            placeholder="Cerca copertura, scarti, kW…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (activeTerm) onSelectTerm(null);
            }}
          />
          <button
            type="button"
            disabled={!query}
            onClick={() => setQuery("")}
          >
            Azzera
          </button>
        </div>

        <div
          className="aurelia-glossary-filters"
          role="group"
          aria-label="Filtra glossario"
        >
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => {
              setCategory("all");
              if (activeTerm) onSelectTerm(null);
            }}
          >
            Tutte
          </button>
          {GLOSSARY_CATEGORIES.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={category === item.id}
              onClick={() => {
                setCategory(item.id);
                if (activeTerm) onSelectTerm(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="aurelia-glossary-list" ref={listRef}>
          {entries.length === 0 ? (
            <p className="aurelia-glossary-empty">
              Nessun termine corrisponde alla ricerca.
            </p>
          ) : (
            entries.map((entry) => {
              const highlighted = entry.id === activeTerm;
              return (
                <article
                  key={entry.id}
                  tabIndex={-1}
                  data-testid={`glossary-term-${entry.id}`}
                  data-highlighted={highlighted ? "true" : "false"}
                  className="aurelia-glossary-card"
                >
                  <header>
                    <small>{CATEGORY_LABEL[entry.category]}</small>
                    <h4>{entry.term}</h4>
                    {entry.aliases && entry.aliases.length > 0 && (
                      <span className="aurelia-glossary-aliases">
                        Detto anche: {entry.aliases.join(" · ")}
                      </span>
                    )}
                  </header>
                  <p>{entry.summary}</p>
                  <p className="aurelia-glossary-impact">{entry.impact}</p>
                  {entry.related && entry.related.length > 0 && (
                    <div className="aurelia-glossary-related">
                      {entry.related.map((relId) => {
                        const rel = GLOSSARY.find((g) => g.id === relId);
                        if (!rel) return null;
                        return (
                          <button
                            key={relId}
                            type="button"
                            onClick={() => onSelectTerm(relId)}
                          >
                            → {rel.term}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </details>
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

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronRight, Download, FolderOpen, Play, Plus, Trash2, Upload, Volume2, VolumeX, X } from "lucide-react";
import { GAME_TAGLINE } from "@/tycoon/brand";
import { DIFFICULTY_PROFILES, euro } from "@/tycoon/model";
import {
  deleteSlot,
  exportSlotJson,
  importSlotJson,
  listSaveSlots,
  type SaveSlotId,
  type SaveSlotSummary,
} from "@/tycoon/save";
import type { AudioSettings } from "@/tycoon/audio";
import { brandAsset, BrandLogo } from "./BrandLogo";
import "./mainMenu.css";

type MainMenuProps = {
  slotsVersion: number;
  audio: AudioSettings;
  onChangeAudio: (next: AudioSettings) => void;
  onContinue: (slotId: SaveSlotId) => void;
  onNewGame: (slotId?: SaveSlotId) => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onSlotsChanged: () => void;
  onOpenGlossary: () => void;
};

const SLOT_LABEL: Record<SaveSlotId, string> = {
  "slot-1": "Slot 1",
  "slot-2": "Slot 2",
  "slot-3": "Slot 3",
  "slot-4": "Slot 4",
};

function formatDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat("it-IT", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

export function MainMenu({
  slotsVersion,
  audio,
  onChangeAudio,
  onContinue,
  onNewGame,
  onLoadSlot,
  onSlotsChanged,
  onOpenGlossary,
}: MainMenuProps) {
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [armedDelete, setArmedDelete] = useState<SaveSlotId | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importTargetRef = useRef<SaveSlotId>("slot-1");

  const entries = listSaveSlots();
  const filledCount = entries.filter((e) => !!e.summary).length;
  const latest: SaveSlotSummary | null =
    entries
      .map((e) => e.summary)
      .filter((s): s is SaveSlotSummary => !!s)
      .sort((a, b) => b.savedAt - a.savedAt)[0] ?? null;

  // Keep lint happy if slotsVersion changes externally
  void slotsVersion;

  useEffect(() => {
    if (!slotsOpen && !audioOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (slotsOpen) {
        setSlotsOpen(false);
        setArmedDelete(null);
      } else if (audioOpen) {
        setAudioOpen(false);
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slotsOpen, audioOpen]);

  function triggerExport(slotId: SaveSlotId, company: string) {
    const json = exportSlotJson(slotId);
    if (!json) {
      setFeedback({ tone: "error", text: "Impossibile esportare questo slot." });
      return;
    }
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "campus";
    a.href = url;
    a.download = `pharma-campus-${safeName}-${slotId}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback({ tone: "ok", text: `Backup di ${company} scaricato.` });
  }

  function triggerImport(slotId: SaveSlotId) {
    importTargetRef.current = slotId;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importSlotJson(importTargetRef.current, text);
      if (typeof result === "string") {
        setFeedback({ tone: "error", text: result });
        return;
      }
      setFeedback({
        tone: "ok",
        text: `Importato "${result.name}" in ${SLOT_LABEL[importTargetRef.current]}.`,
      });
      onSlotsChanged();
    } catch {
      setFeedback({ tone: "error", text: "Lettura del file non riuscita." });
    }
  }

  function handleDelete(slotId: SaveSlotId) {
    if (armedDelete !== slotId) {
      setArmedDelete(slotId);
      return;
    }
    deleteSlot(slotId);
    setArmedDelete(null);
    setFeedback({ tone: "ok", text: `${SLOT_LABEL[slotId]} eliminato.` });
    onSlotsChanged();
  }

  return (
    <main className="pct-menu" data-testid="main-menu">
      <img
        src={brandAsset("menu-hero.webp")}
        alt=""
        className="pct-menu-backdrop"
        aria-hidden="true"
      />
      <div className="pct-menu-scrim" aria-hidden="true" />

      <div className="pct-menu-topbar">
        <span className="pct-menu-edition">Edizione Campus 3D</span>
        <div className="pct-menu-quick">
          <button
            type="button"
            className="pct-menu-chip"
            data-testid="menu-glossary"
            onClick={onOpenGlossary}
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>Glossario</span>
          </button>
          <button
            type="button"
            className="pct-menu-chip"
            data-testid="menu-audio"
            aria-expanded={audioOpen}
            onClick={() => setAudioOpen((v) => !v)}
          >
            {audio.muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            <span>Audio</span>
          </button>
        </div>
      </div>

      {audioOpen && (
        <section className="pct-menu-audio" role="region" aria-label="Audio del gioco">
          <div className="pct-menu-audio-head">
            <strong>Audio</strong>
            <button type="button" aria-label="Chiudi audio" onClick={() => setAudioOpen(false)}>
              <X size={16} />
            </button>
          </div>
          <div className="pct-menu-audio-toggles">
            <button
              type="button"
              aria-pressed={!audio.muted}
              onClick={() => onChangeAudio({ ...audio, muted: !audio.muted })}
            >
              {audio.muted ? "Audio disattivato" : "Audio attivo"}
            </button>
            <button
              type="button"
              aria-pressed={audio.ambient}
              onClick={() => onChangeAudio({ ...audio, ambient: !audio.ambient })}
            >
              Ambiente {audio.ambient ? "attivo" : "off"}
            </button>
            <button
              type="button"
              aria-pressed={audio.music}
              onClick={() => onChangeAudio({ ...audio, music: !audio.music })}
            >
              Musica {audio.music ? "attiva" : "off"}
            </button>
          </div>
          <label className="pct-menu-audio-slider">
            <span>Volume <strong>{Math.round(audio.volume * 100)}%</strong></span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              aria-label="Volume audio"
              value={Math.round(audio.volume * 100)}
              onChange={(e) => onChangeAudio({ ...audio, volume: Number(e.target.value) / 100 })}
            />
          </label>
        </section>
      )}

      <div className="pct-menu-body">
        <section className="pct-menu-panel" aria-label="Menù principale">
          <div className="pct-menu-brand">
            <BrandLogo size="hero" subtitle="Gestionale Farmaceutico 3D" />
            <p className="pct-menu-tagline">{GAME_TAGLINE}</p>
          </div>

          <div className="pct-menu-actions" data-has-save={!!latest}>
            {latest && (
              <button
                type="button"
                className="pct-menu-btn pct-menu-btn-primary pct-menu-continue"
                data-testid="menu-continue"
                onClick={() => onContinue(latest.slotId)}
              >
                <span className="pct-menu-continue-icon" aria-hidden="true">
                  <Play size={20} fill="currentColor" />
                </span>
                <span className="pct-menu-continue-copy">
                  <strong>Continua · {latest.company}</strong>
                  <small>
                    Anno {latest.year} · S{latest.week} · {euro(latest.cash)} · {latest.rooms} stanze
                    {latest.difficulty !== "standard" ? ` · ${DIFFICULTY_PROFILES[latest.difficulty].label}` : ""}
                  </small>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            )}

            <div className="pct-menu-secondary-grid">
              <button
                type="button"
                className={`pct-menu-btn ${latest ? "pct-menu-btn-secondary" : "pct-menu-btn-primary"}`}
                data-testid="menu-new-game"
                onClick={() => onNewGame()}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Nuova partita</span>
              </button>

              <button
                type="button"
                className="pct-menu-btn pct-menu-btn-secondary"
                data-testid="menu-load-game"
                onClick={() => {
                  setFeedback(null);
                  setArmedDelete(null);
                  setSlotsOpen(true);
                }}
              >
                <FolderOpen size={18} aria-hidden="true" />
                <span>Carica partita</span>
                <span className="pct-menu-count">{filledCount}/4</span>
              </button>

              <button
                type="button"
                className="pct-menu-btn pct-menu-btn-ghost"
                data-testid="menu-open-glossary"
                onClick={onOpenGlossary}
              >
                <BookOpen size={18} aria-hidden="true" />
                <span>Atlante e glossario</span>
              </button>
            </div>
          </div>

          <p className="pct-menu-footnote">
            Salvataggi locali automatici multi-slot · Compatibile con i campus precedenti
          </p>
        </section>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="pct-menu-file-input"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onFileSelected}
      />

      {slotsOpen && (
        <div
          className="pct-slots-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Gestione salvataggi"
          data-testid="save-slots-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSlotsOpen(false);
              setArmedDelete(null);
            }
          }}
        >
          <div className="pct-slots-dialog">
            <header className="pct-slots-head">
              <div>
                <span>SALVATAGGI DEL CAMPUS</span>
                <h2>Carica o gestisci partita</h2>
              </div>
              <button
                type="button"
                className="pct-slots-close"
                aria-label="Chiudi salvataggi"
                onClick={() => {
                  setSlotsOpen(false);
                  setArmedDelete(null);
                }}
              >
                <X size={18} />
                <span>Chiudi</span>
              </button>
            </header>

            {feedback && (
              <div className="pct-slots-feedback" data-tone={feedback.tone} role="status">
                {feedback.text}
              </div>
            )}

            <div className="pct-slots-list">
              {entries.map(({ slotId, summary }) => (
                <article
                  key={slotId}
                  className="pct-slot-card"
                  data-empty={!summary}
                  data-testid={`save-slot-${slotId}`}
                >
                  <div className="pct-slot-meta">
                    <div className="pct-slot-topline">
                      <span className="pct-slot-tag">{SLOT_LABEL[slotId]}</span>
                      {summary && (
                        <span className="pct-slot-pill">
                          {summary.focus === "biologici" ? "Biologici" : "Sintesi"}
                        </span>
                      )}
                      {summary && (
                        <span className="pct-slot-pill" data-difficulty={summary.difficulty}>
                          {DIFFICULTY_PROFILES[summary.difficulty].label}
                        </span>
                      )}
                      {summary?.bankrupt && <span className="pct-slot-pill pct-slot-pill-warn">Insolvente</span>}
                    </div>
                    {summary ? (
                      <>
                        <h3>{summary.company}</h3>
                        <p>
                          {summary.chapter} · Anno {summary.year} · S{summary.week} · {euro(summary.cash)} · {summary.rooms} stanze · {summary.batches} lotti
                        </p>
                        <small>Salvato il {formatDate(summary.savedAt)}</small>
                      </>
                    ) : (
                      <>
                        <h3>Slot libero</h3>
                        <p>Pronto per una nuova azienda farmaceutica o un backup JSON.</p>
                      </>
                    )}
                  </div>

                  <div className="pct-slot-actions">
                    {summary ? (
                      <>
                        <button
                          type="button"
                          className="pct-slot-btn pct-slot-btn-primary"
                          data-testid={`load-slot-${slotId}`}
                          onClick={() => onLoadSlot(slotId)}
                        >
                          <Play size={15} />
                          <span>Carica</span>
                        </button>
                        <button
                          type="button"
                          className="pct-slot-btn"
                          title="Esporta backup JSON"
                          onClick={() => triggerExport(slotId, summary.company)}
                        >
                          <Download size={15} />
                          <span>Esporta</span>
                        </button>
                        <button
                          type="button"
                          className={`pct-slot-btn ${armedDelete === slotId ? "pct-slot-btn-danger" : ""}`}
                          onClick={() => handleDelete(slotId)}
                        >
                          <Trash2 size={15} />
                          <span>{armedDelete === slotId ? "Conferma" : "Elimina"}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="pct-slot-btn pct-slot-btn-primary"
                          onClick={() => {
                            setSlotsOpen(false);
                            onNewGame(slotId);
                          }}
                        >
                          <Plus size={15} />
                          <span>Nuova qui</span>
                        </button>
                        <button
                          type="button"
                          className="pct-slot-btn"
                          onClick={() => triggerImport(slotId)}
                        >
                          <Upload size={15} />
                          <span>Importa JSON</span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, ChevronRight, Coins, Building2, PackageCheck, Clock3, FolderHeart, Download, FolderOpen, Play, Plus, Trash2, Upload, Volume2, VolumeX, X } from "lucide-react";
import { GAME_TITLE } from "@/tycoon/brand";
import { decisionStory } from "@/tycoon/events";
import { currentDecisionChoices, DIFFICULTY_PROFILES, euro, waitingProgram, type Difficulty } from "@/tycoon/model";
import { campusHint } from "@/tycoon/engine/guidance";
import { SCENARIOS, type ScenarioRun } from "@/tycoon/engine/scenarios";
import {
  LEGACY_SAVE_KEY,
  SLOTS_STORAGE_KEY,
  deleteSlot,
  getActiveSlot,
  exportSlotJson,
  importSlotJson,
  listSaveSlots,
  loadSlot,
  previewSlotJson,
  type SaveSlotId,
  type SaveSlotSummary,
  type SlotPreview,
} from "@/tycoon/save";
import type { AudioSettings } from "@/tycoon/audio";
import { brandAsset } from "./BrandLogo";
import "./mainMenu.css";

type MainMenuProps = {
  slotsVersion: number;
  audio: AudioSettings;
  onChangeAudio: (next: AudioSettings) => void;
  onContinue: (slotId: SaveSlotId) => boolean;
  onNewGame: (slotId?: SaveSlotId) => void;
  onLoadSlot: (slotId: SaveSlotId) => boolean;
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

type SlotReview =
  | { kind: "delete"; slotId: SaveSlotId; token: string }
  | { kind: "import"; slotId: SaveSlotId; raw: string; preview: SlotPreview };

function modeLabel(run?: Pick<ScenarioRun, "id" | "stars">, difficulty?: Difficulty) {
  if (difficulty === "sandbox" || run?.id === "sandbox") return SCENARIOS.sandbox.name;
  if (!run) return "Classica";
  return `${SCENARIOS[run.id].name} · ${run.stars}/3\u00a0★`;
}

// Match the actual pause on entry. Only inspect the highlighted save, not all four campuses.
function resumeHint(slot?: SaveSlotSummary) {
  if (!slot) return "";
  try {
    const game = loadSlot(slot.slotId);
    if (!game) return "";
    if (game.distress?.bankrupt) return "Il campus ha chiuso";
    if (game.pendingDecision) return currentDecisionChoices(game).length ? `Decidi · ${decisionStory(game.pendingDecision).title}` : "Avviso superato";
    const waiting = waitingProgram(game);
    if (waiting) return `${waiting.code} aspetta una decisione`;
    const hint = campusHint(game);
    if (hint.tone === "warning") return hint.title;
    const next = game.jobs.reduce((first, job) => job.due < first.due ? job : first, game.jobs[0]);
    if (next) return `${next.client} · consegna entro S${next.due}`;
    const postponed = game.pipeline.find((p) => p.waiting && p.deferred);
    if (postponed) return `${postponed.code} · decisione rinviata`;
    return hint.title;
  } catch {
    // Missing details in old saves must not prevent reaching the archive.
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
  const [review, setReview] = useState<SlotReview | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importTargetRef = useRef<{ slotId: SaveSlotId } | null>(null);
  const [reading, setReading] = useState(false);
  const { entries, active } = useMemo(() => ({
    entries: listSaveSlots(), active: getActiveSlot(), slotsVersion,
  }), [slotsVersion]);
  const filledCount = entries.filter((e) => !!e.summary || e.blocked).length;
  const unavailable = entries.every(e => e.blocked);
  const recent = entries.map(e => e.summary)
    .filter((s): s is SaveSlotSummary => !!s)
    .sort((a, b) => b.savedAt - a.savedAt);
  const latest = recent.find(s => s.slotId === active) ?? recent[0];
  const [selected, setSelected] = useState<SaveSlotId>("slot-1");
  const selectedSlot = entries.find(e => e.slotId === selected)!;
  const campus = selectedSlot.summary;
  const preview = review?.kind === "import" && review.slotId === selected ? review.preview : null;
  const latestHint = useMemo(() => resumeHint(latest), [latest]);
  const selectedHint = useMemo(() => {
    if (!slotsOpen || !campus) return "";
    return campus === latest ? latestHint : resumeHint(campus);
  }, [campus, latest, latestHint, slotsOpen]);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (review) cancelButton.current?.focus();
    else if (restoreFocus.current) reviewButton.current?.focus();
    restoreFocus.current = false;
  }, [review]);

  function clearReview() {
    importTargetRef.current = null;
    setReading(false);
    setReview(null);
    setFeedback(null);
  }

  function cancelReview() {
    restoreFocus.current = true;
    clearReview();
  }

  function closeSlots() {
    clearReview();
    setSlotsOpen(false);
  }

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key && event.key !== SLOTS_STORAGE_KEY && event.key !== LEGACY_SAVE_KEY) return;
      if (review || importTargetRef.current) {
        clearReview();
        setFeedback({ tone: "error", text: "Un’altra finestra ha modificato i salvataggi. Controlla la partita selezionata." });
      }
      onSlotsChanged();
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [review, onSlotsChanged]);

  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    el.showModal();
    return ()=>el.close();
  },[slotsOpen,audioOpen]);

  function resume(id: SaveSlotId, open: MainMenuProps["onLoadSlot"]) {
    if (open(id)) return;
    setSelected(id);
    setSlotsOpen(true);
    setFeedback({tone:"error",text:"Impossibile aprire il campus. Controlla lo spazio libero e i permessi del browser."});
  }

  function triggerExport(slotId: SaveSlotId, company: string) {
    const json = exportSlotJson(slotId);
    if (!json) {
      setFeedback({ tone: "error", text: "Non riesco a scaricare una copia della partita." });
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
    setFeedback(null);
    importTargetRef.current = { slotId };
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const request = importTargetRef.current;
    if (!file || !request) return;
    setReading(true);
    try {
      const raw = await file.text();
      // Changing slot, closing the dialog or choosing another file invalidates this read.
      if (request !== importTargetRef.current) return;
      const result = previewSlotJson(request.slotId, raw);
      if (typeof result === "string") {
        setFeedback({ tone: "error", text: result });
        return;
      }
      setReview({ kind: "import", slotId: request.slotId, raw, preview: result });
    } catch {
      if (request === importTargetRef.current)
        setFeedback({ tone: "error", text: "Lettura del file non riuscita." });
    } finally {
      if (request === importTargetRef.current) {
        setReading(false);
        importTargetRef.current = null;
      }
    }
  }

  function confirmImport() {
    if (review?.kind !== "import" || selected !== review.slotId) return;
    const result = importSlotJson(selected, review.raw, review.preview.token);
    setReview(null);
    setFeedback(typeof result === "string"
      ? { tone: "error", text: result }
      : { tone: "ok", text: `Importato in ${SLOT_LABEL[selected]}.` });
    onSlotsChanged();
  }

  function handleDelete(slotId: SaveSlotId) {
    if (review?.kind !== "delete" || review.slotId !== slotId) return;
    setReview(null);
    if (!deleteSlot(slotId, review.token)) {
      setFeedback({tone:"error",text:"La partita è ancora salvata. Controlla i permessi del browser."});
      onSlotsChanged();
      return;
    }
    setFeedback({ tone: "ok", text: `${SLOT_LABEL[slotId]} eliminato.` });
    onSlotsChanged();
  }

  return (
    <main className="pct-menu" data-testid="main-menu">
      <img
        src={brandAsset("campus-sunrise.webp")}
        alt=""
        className="pct-menu-backdrop"
        aria-hidden="true"
      />
      <div className="pct-menu-scrim" aria-hidden="true" />

      <div className="pct-menu-topbar">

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
        <dialog ref={dialog} onCancel={()=>setAudioOpen(false)} className="pct-menu-audio" aria-label="Audio del gioco">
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
        </dialog>
      )}

      <div className="pct-menu-body">
        <section className="pct-menu-panel" aria-label="Menù principale">
          <div className="pct-menu-brand">
            <h1><img src={brandAsset("campus-title.webp")} width={960} height={640} alt={GAME_TITLE}/></h1>
          </div>

          <div className="pct-menu-actions" data-has-save={!!latest}>
            {latest && (
              <button
                type="button"
                className="pct-menu-btn pct-menu-btn-primary pct-menu-continue"
                data-testid="menu-continue"
                onClick={() => resume(latest.slotId,onContinue)}
              >
                <span className="pct-menu-continue-icon" aria-hidden="true">
                  <Play size={20} fill="currentColor" />
                </span>
                <span className="pct-menu-continue-copy">
                  <strong>Continua · {latest.company}</strong>
                  <small>{SLOT_LABEL[latest.slotId]} · S{latest.week} · {modeLabel(latest.scenario, latest.difficulty)}</small>
                  {latestHint && <small className="pct-menu-hint" data-testid="menu-resume-hint">{latestHint}</small>}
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
                  clearReview();
                  setSelected(latest?.slotId ?? "slot-1");
                  setSlotsOpen(true);
                }}
              >
                <FolderOpen size={18} aria-hidden="true" />
                <span>Carica partita</span>
                <span className="pct-menu-count">{unavailable ? "!" : `${filledCount}/4`}</span>
              </button>

            </div>
          </div>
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
        <dialog ref={dialog} className="pct-slots-overlay" aria-label="Gestione salvataggi"
          data-testid="save-slots-modal"
          onCancel={e => {
            e.preventDefault();
            if (review || reading) cancelReview();
            else closeSlots();
          }}>
          <header className="pct-slots-head">
            <FolderHeart size={30} aria-hidden="true"/>
            <div><h2>I miei campus</h2><span>{unavailable ? "Archivio non leggibile" : `${filledCount} di 4 · Su questo dispositivo`}</span></div>
            <button type="button" aria-label="Chiudi salvataggi" onClick={closeSlots}><X/></button>
          </header>
          <div className="pct-save-board">
            <div className="pct-slot-grid" role="group" aria-label="Scegli un campus">
              {entries.map(({slotId,summary,blocked}) => (
                <button key={slotId} type="button" data-testid={"save-slot-"+slotId}
                  className="pct-slot-tile" data-empty={!summary && !blocked} aria-pressed={selected === slotId}
                  onClick={() => {clearReview();setSelected(slotId);}}>
                  <span><b>{SLOT_LABEL[slotId]}</b>
                    {blocked ? "Errore" : latest?.slotId === slotId ? "Continua" : summary ? "S"+summary.week : "Libero"}
                    {selected === slotId && <Check size={16} strokeWidth={4}/>}
                  </span>
                  <strong>{blocked ? "Da verificare" : summary?.company ?? "Nuova partita"}</strong>
                </button>
              ))}
            </div>
            <section className="pct-save-detail" aria-live="polite" aria-atomic="true">
              {selectedSlot.blocked ? <>
                <div className="pct-delete-warning">
                  <strong>{SLOT_LABEL[selected]} non leggibile</strong>
                  <p>La partita resta al sicuro. Controlla i permessi del browser e riprova.</p>
                </div>
                <button type="button" onClick={onSlotsChanged}>Riprova</button>
              </> : preview ? <>
                <div className="pct-save-scene" data-focus={preview.game.focus} data-testid="import-preview">
                  <img src={brandAsset("campus-paths.webp")} alt=""/>
                  <span>Importa in {SLOT_LABEL[selected]}</span>
                  <h3>{preview.game.name}</h3>
                  <p>{modeLabel(preview.game.scenario, preview.game.difficulty)} · Settimana&nbsp;{preview.game.week}</p>
                </div>
                <div className="pct-save-records" data-testid="import-changes">
                  {preview.changes.length ? <>
                    <strong>Nuovi record di carriera</strong>
                    {preview.changes.map(({id,before,after}) => (
                      <p key={id}><span>{SCENARIOS[id].name}</span><b>{before} → {after} ★</b></p>
                    ))}
                  </> : <strong>I record di carriera restano invariati.</strong>}
                </div>
                <div className="pct-save-actions">
                  <button type="button" ref={cancelButton} data-testid="import-cancel" onClick={cancelReview}>Annulla</button>
                  <button type="button" className="pct-save-play" data-testid="import-confirm" onClick={confirmImport}>Importa</button>
                </div>
              </> : campus ? <>
                <div className="pct-save-scene" data-focus={campus.focus}>
                  <img src={brandAsset("campus-paths.webp")} alt=""/>
                  <span>{SLOT_LABEL[selected]} · {campus.focus==="biologici"?"Biologici":"Sintesi"} · {DIFFICULTY_PROFILES[campus.difficulty].label}</span>
                  <h3>{campus.company}</h3>
                  <p>{modeLabel(campus.scenario, campus.difficulty)} · Settimana&nbsp;{campus.week}</p>
                </div>
                {review?.kind === "delete" && review.slotId === selected ? <>
                  <div className="pct-delete-warning">
                    <strong>Eliminare {SLOT_LABEL[selected]}?</strong>
                    <p>Perderai questa partita. I record di carriera restano.</p>
                  </div>
                  <div className="pct-save-actions">
                    <button type="button" ref={cancelButton} onClick={cancelReview}>Annulla</button>
                    <button type="button" className="pct-save-danger" data-testid="delete-confirm" onClick={() => handleDelete(selected)}>Elimina partita</button>
                  </div>
                </> : <>
                  {selectedHint && <p className="pct-slot-hint" data-testid="slot-resume-hint">{selectedHint}</p>}
                  <div className="pct-save-stats">
                    <span><Coins/>{euro(campus.cash)}</span>
                    <span><Building2/>{campus.rooms} {campus.rooms===1?"stanza":"stanze"}</span>
                    <span><PackageCheck/>{campus.batches} {campus.batches===1?"lotto":"lotti"}</span>
                  </div>
                  <small><Clock3 size={15}/>Salvato il {formatDate(campus.savedAt)}</small>
                  <button type="button" className="pct-save-play" data-testid={"load-slot-"+selected}
                    onClick={() => resume(selected,onLoadSlot)}><Play size={18} fill="currentColor"/>Riprendi in pausa</button>
                  <div className="pct-save-actions">
                    <button type="button" onClick={() => triggerExport(selected,campus.company)}><Download size={17}/>Esporta</button>
                    <button type="button" className="pct-save-remove" ref={reviewButton} onClick={() => {
                      setFeedback(null);
                      setReview({kind:"delete", slotId:selected, token:selectedSlot.token});
                    }}><Trash2 size={17}/>Elimina</button>
                  </div>
                </>}
              </> : <>
                <div className="pct-save-scene">
                  <img src={brandAsset("campus-sunrise.webp")} alt=""/>
                  <span>{SLOT_LABEL[selected]} · Libero</span>
                  <h3>Un nuovo campus</h3>
                  <p>Fonda un’azienda o carica una copia salvata.</p>
                </div>
                <button type="button" className="pct-save-play" data-testid="slot-new"
                  onClick={() => {closeSlots();onNewGame(selected);}}><Plus size={19}/>Nuova partita</button>
                <button type="button" ref={reviewButton} disabled={reading} onClick={() => triggerImport(selected)}>
                  <Upload size={18}/>{reading ? "Leggo il backup…" : "Importa backup JSON"}
                </button>
              </>}
              {feedback && <p className="pct-save-feedback" data-tone={feedback.tone}>{feedback.text}</p>}
            </section>
          </div>
        </dialog>
      )}
    </main>
  );
}

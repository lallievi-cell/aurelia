import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronRight, Coins, Building2, PackageCheck, Clock3, FolderHeart, Download, FolderOpen, Play, Plus, Trash2, Upload, Volume2, VolumeX, X } from "lucide-react";
import { GAME_TITLE } from "@/tycoon/brand";
import { DIFFICULTY_PROFILES, euro } from "@/tycoon/model";
import { SCENARIOS } from "@/tycoon/engine/scenarios";
import {
  deleteSlot,
  getActiveSlot,
  exportSlotJson,
  importSlotJson,
  listSaveSlots,
  type SaveSlotId,
  type SaveSlotSummary,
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
  const active = getActiveSlot();
  const recent = entries.map(e => e.summary)
    .filter((s): s is SaveSlotSummary => !!s)
    .sort((a, b) => b.savedAt - a.savedAt);
  const latest = recent.find(s => s.slotId === active) ?? recent[0];
  const [selected, setSelected] = useState<SaveSlotId>("slot-1");
  const campus = entries.find(e => e.slotId === selected)?.summary;
  const cancelDelete = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (armedDelete) cancelDelete.current?.focus();
  }, [armedDelete]);

  function closeSlots() {
    setArmedDelete(null);
    setSlotsOpen(false);
  }

  // Keep lint happy if slotsVersion changes externally
  void slotsVersion;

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
    if (armedDelete !== slotId) return;
    if (!deleteSlot(slotId)) {
      setArmedDelete(null);
      setFeedback({tone:"error",text:"Eliminazione non riuscita. Controlla i permessi del browser."});
      return;
    }
    setArmedDelete(null);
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
                  <small>
                    {latest.scenario && latest.scenario.id !== "sandbox"
                      ? <>{SCENARIOS[latest.scenario.id].name} · {latest.scenario.stars}/3 ★ · S{latest.week}</>
                      : <>Slot {latest.slotId.slice(-1)} · S{latest.week} · {euro(latest.cash)}
                          {latest.difficulty !== "standard" ? ` · ${DIFFICULTY_PROFILES[latest.difficulty].label}` : ""}</>}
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
                  setSelected(latest?.slotId ?? "slot-1");
                  setSlotsOpen(true);
                }}
              >
                <FolderOpen size={18} aria-hidden="true" />
                <span>Carica partita</span>
                <span className="pct-menu-count">{filledCount}/4</span>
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
            if (armedDelete) setArmedDelete(null);
            else closeSlots();
          }}>
          <header className="pct-slots-head">
            <FolderHeart size={30} aria-hidden="true"/>
            <div><h2>I miei campus</h2><span>{filledCount} di 4 · Su questo dispositivo</span></div>
            <button type="button" aria-label="Chiudi salvataggi" onClick={closeSlots}><X/></button>
          </header>
          <div className="pct-save-board">
            <div className="pct-slot-grid" role="group" aria-label="Scegli un campus">
              {entries.map(({slotId,summary}) => (
                <button key={slotId} type="button" data-testid={"save-slot-"+slotId}
                  className="pct-slot-tile" data-empty={!summary} aria-pressed={selected === slotId}
                  onClick={() => {setSelected(slotId);setArmedDelete(null);setFeedback(null);}}>
                  <span><b>{SLOT_LABEL[slotId]}</b>
                    {latest?.slotId === slotId ? "Continua" : summary ? "S"+summary.week : "Libero"}
                    {selected === slotId && <Check size={16} strokeWidth={4}/>}
                  </span>
                  <strong>{summary?.company ?? "Nuova partita"}</strong>
                </button>
              ))}
            </div>
            <section className="pct-save-detail" aria-live="polite" aria-atomic="true">
              {campus ? <>
                <div className="pct-save-scene" data-focus={campus.focus}>
                  <img src={brandAsset("campus-paths.webp")} alt=""/>
                  <span>{SLOT_LABEL[selected]} · {campus.focus==="biologici"?"Biologici":"Sintesi"} · {DIFFICULTY_PROFILES[campus.difficulty].label}</span>
                  <h3>{campus.company}</h3>
                  <p>{campus.bankrupt ? "Insolvente" : campus.scenario && campus.scenario.id !== "sandbox"
                    ? <>{SCENARIOS[campus.scenario.id].name} · {campus.scenario.stars}/3 ★</>
                    : campus.chapter} · Anno {campus.year} · S{campus.week}</p>
                </div>
                {armedDelete === selected ? <>
                  <div className="pct-delete-warning">
                    <strong>Eliminare {SLOT_LABEL[selected]}?</strong>
                    <p>Perderai questa partita. {campus.scenario?.stars ? "I record restano in carriera." : "Puoi prima esportarne una copia."}</p>
                  </div>
                  <div className="pct-save-actions">
                    <button type="button" ref={cancelDelete} onClick={() => setArmedDelete(null)}>Annulla</button>
                    <button type="button" className="pct-save-danger" data-testid="delete-confirm" onClick={() => handleDelete(selected)}>Elimina partita</button>
                  </div>
                </> : <>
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
                    <button type="button" className="pct-save-remove" onClick={() => {setFeedback(null);setArmedDelete(selected);}}><Trash2 size={17}/>Elimina</button>
                  </div>
                </>}
              </> : <>
                <div className="pct-save-scene">
                  <img src={brandAsset("campus-sunrise.webp")} alt=""/>
                  <span>{SLOT_LABEL[selected]} · Libero</span>
                  <h3>Un nuovo campus</h3>
                  <p>Fonda un’azienda o recupera una partita da un backup.</p>
                </div>
                <button type="button" className="pct-save-play" data-testid="slot-new"
                  onClick={() => {closeSlots();onNewGame(selected);}}><Plus size={19}/>Nuova partita</button>
                <button type="button" onClick={() => triggerImport(selected)}><Upload size={18}/>Importa backup JSON</button>
              </>}
              {feedback && <p className="pct-save-feedback" data-tone={feedback.tone}>{feedback.text}</p>}
            </section>
          </div>
        </dialog>
      )}
    </main>
  );
}

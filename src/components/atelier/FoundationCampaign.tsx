import { useState } from "react";
import { ArrowLeft, ChevronRight, Dices, Flag, SlidersHorizontal, Star, Trophy, Infinity as Sandbox } from "lucide-react";
import { DEFAULT_COMPANY_NAME, pickRandomCompanyName } from "@/tycoon/brand";
import { DIFFICULTY_PROFILES, euro, type Difficulty, type Focus } from "@/tycoon/model";
import type { SaveSlotEntry, SaveSlotId } from "@/tycoon/save";
import { SCENARIOS, type CampusId, type Career, type ScenarioId } from "@/tycoon/engine/scenarios";
import { AtelierIcon } from "./Atelier";
import { brandAsset } from "./BrandLogo";
import { ScenarioPicker } from "./ScenarioPicker";
import "./foundationCampaign.css";

const routes = [
  {
    id: "sintesi",
    title: "Sintesi",
    art: "top",
    badge: "Chimica",
    description: "La ricerca iniziale sui farmaci chimici è più veloce.",
  },
  {
    id: "biologici",
    title: "Biologici",
    art: "bottom",
    badge: "Biologia",
    description: "Ricerca iniziale più veloce sui biologici. Puoi già costruire lo Spogliatoio.",
  },
] as const;

const DIFFICULTIES: readonly Difficulty[] = ["standard", "sfida", "sandbox"];
const SLOT_SHORT: Record<SaveSlotId, string> = {
  "slot-1": "Slot 1",
  "slot-2": "Slot 2",
  "slot-3": "Slot 3",
  "slot-4": "Slot 4",
};

type Props = {
  company: string;
  focus: Focus;
  difficulty: Difficulty;
  career: Career;
  initialCampus?: CampusId;
  targetSlot: SaveSlotId;
  slots: SaveSlotEntry[];
  onCompany: (value: string) => void;
  onFocus: (value: Focus) => void;
  onDifficulty: (value: Difficulty) => void;
  onTargetSlot: (slotId: SaveSlotId) => void;
  onBack: () => void;
  onFound: (scenario: ScenarioId | undefined, expectedToken: string, quick: boolean, slotId: SaveSlotId) => void;
};

export function FoundationCampaign({
  company,
  focus,
  difficulty,
  career,
  initialCampus,
  targetSlot,
  slots,
  onCompany,
  onFocus,
  onDifficulty,
  onTargetSlot,
  onBack,
  onFound,
}: Props) {
  const profile = DIFFICULTY_PROFILES[difficulty];
  // A campus unlocked from a reward already has an explicit destination.
  const [custom, setCustom] = useState(!!initialCampus);
  const [picked, setPicked] = useState(false);
  const target = slots.find((s) => s.slotId === targetSlot);
  const free = target?.token === ":empty" ? target : slots.find((s) => s.token === ":empty");
  // Never treat the old "oldest slot" fallback as permission to replace it.
  const destination = picked && (custom || !free) ? target : free;
  const ready = !!destination && !destination.blocked;
  const [campus, setCampus] = useState<CampusId | undefined>(initialCampus);
  const scenario = difficulty === "sandbox" ? "sandbox" : campus;

  function chooseScenario(id?: ScenarioId) {
    if (id === "sandbox") {
      onDifficulty("sandbox");
      return;
    }
    if (difficulty === "sandbox") onDifficulty("standard");
    setCampus(id);
  }

  function launch(quick: boolean) {
    if (ready) onFound(quick ? "officina" : scenario, destination.token, quick, destination.slotId);
  }

  const back = (
    <button type="button" className="aurelia-foundation-back" data-testid="foundation-back"
      aria-label="Menù" onClick={onBack}>
      <ArrowLeft size={18} aria-hidden="true" />
      <span>Menù</span>
    </button>
  );

  const slotPicker = (
    <div className="aurelia-foundation-slots" role="group" aria-label="Posti per i salvataggi">
      <span className="aurelia-foundation-slots-label" aria-live="polite">
        {!slots.some(s => !s.blocked) ? "Salvataggi non disponibili" :
          !destination ? "Scegli la partita da sostituire" :
          destination.blocked ? "Posto non disponibile" :
          destination.summary ? (
            <><strong>{SLOT_SHORT[destination.slotId]} · Sett. {destination.summary.week}</strong>
              <span>{destination.summary.company}</span></>
          ) : <>Salva in <strong>{SLOT_SHORT[destination.slotId]}</strong> · libero</>}
      </span>
      <div className="aurelia-foundation-slot-pills">
        {slots.map((entry) => {
          const label = entry.blocked ? "non disponibile" : entry.summary?.company ?? "libero";
          return (
            <button type="button" key={entry.slotId} disabled={entry.blocked}
              data-occupied={!!entry.summary} data-testid={"foundation-" + entry.slotId}
              aria-label={SLOT_SHORT[entry.slotId] + ", " + label}
              aria-pressed={destination?.slotId === entry.slotId}
              onClick={() => {setPicked(true); onTargetSlot(entry.slotId);}}
              title={SLOT_SHORT[entry.slotId] + " · " + label}>
              {entry.slotId.slice(-1)}
            </button>
          );
        })}
      </div>
    </div>
  );

  if (!custom) return (
    <main className="aurelia-foundation" data-testid="foundation-campaign">
      <img className="found-sky" src={brandAsset("campus-sunrise.webp")} alt=""/>
      <section className="foundation-quick-frame" data-full={!free} aria-label="Nuova partita">
        <header className="foundation-quick-title">
          {back}
          <h2>Nuova partita</h2>
          <img src={brandAsset("emblem.webp")} width={44} height={44} alt=""/>
        </header>
        <div className="foundation-quick-scene">
          <div className="foundation-quick-ribbon">
            <Flag aria-hidden="true"/> Campagna
            {!!career.officina && <span><Star aria-hidden="true"/>{career.officina}/3</span>}
          </div>
          <div className="foundation-quick-room" aria-hidden="true"/>
        </div>
        <div className="foundation-quick-plan">
          <div className="foundation-quick-copy">
            <h1>{DEFAULT_COMPANY_NAME}</h1>
            <p>Prepara la linea e consegna il primo ordine.</p>
          </div>
          <div className="foundation-quick-defaults">
            Sintesi · {DIFFICULTY_PROFILES.standard.label}
            {free && <span>{SLOT_SHORT[free.slotId]} libero</span>}
          </div>
          {!free && slotPicker}
          <button type="button" className="foundation-quick-play" data-testid="foundation-quick"
            disabled={!ready} onClick={() => launch(true)}>
            Inizia da {SCENARIOS.officina.name} <ChevronRight aria-hidden="true"/>
          </button>
          <button type="button" className="foundation-customize" data-testid="foundation-customize"
            aria-label="Personalizza" aria-describedby="foundation-choices" onClick={() => setCustom(true)}>
            <SlidersHorizontal aria-hidden="true"/>
            <span>Personalizza<small id="foundation-choices">Classica · Sfida · Sandbox</small></span>
            <ChevronRight aria-hidden="true"/>
          </button>
        </div>
      </section>
    </main>
  );

  return (
    <main className="aurelia-foundation" data-testid="foundation-campaign">
      <img className="found-sky" src={brandAsset("campus-sunrise.webp")} alt=""/>
      <form
        className="aurelia-foundation-frame"
        onSubmit={(e) => {
          e.preventDefault();
          launch(false);
        }}
      >
        <section className="aurelia-foundation-left" aria-label="Configurazione azienda e difficoltà">
          <div className="aurelia-foundation-top">
            {back}
            <h2>Personalizza</h2>
            <button type="button" className="foundation-reset" data-testid="foundation-reset"
              onClick={() => {setPicked(false); setCustom(false);}}>Avvio rapido</button>
          </div>
          <ScenarioPicker selected={scenario} career={career} onChoose={chooseScenario} />
          <label className="aurelia-foundation-name">
            <span>Nome dell&apos;azienda</span>
            <div className="aurelia-foundation-name-row">
              <input
                data-testid="foundation-company-input"
                value={company}
                maxLength={22}
                enterKeyHint="done"
                onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.blur();}}}
                onChange={(e) => onCompany(e.target.value)}
                placeholder={DEFAULT_COMPANY_NAME}
                autoComplete="off"
              />
              <button
                type="button"
                className="aurelia-foundation-dice"
                aria-label="Genera nome casuale"
                title="Suggerisci un nome azienda"
                onClick={() => onCompany(pickRandomCompanyName(company))}
              >
                <Dices size={18} aria-hidden="true" />
              </button>
            </div>
          </label>

          <fieldset className="aurelia-foundation-difficulty">
            <legend>Difficoltà</legend>
            <div className="aurelia-foundation-diff-grid">
              {DIFFICULTIES.map((id) => {
                const item = DIFFICULTY_PROFILES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`foundation-difficulty-${id}`}
                    aria-pressed={difficulty === id}
                    onClick={() => onDifficulty(id)}
                    className="aurelia-foundation-diff"
                  >
                    {id==="sfida"?<Trophy/>:id==="sandbox"?<Sandbox/>:<Flag/>}
                    <strong>{item.label}</strong>
                    <span>{euro(item.cash)}</span>
                  </button>
                );
              })}
            </div>
            <p className="aurelia-foundation-diff-note">{profile.summary}</p>
          </fieldset>

          <div className="aurelia-foundation-summary" aria-label="Riepilogo condizioni iniziali">

            <div><span>Reputazione</span><strong>{profile.reputation}</strong></div>

            <div><span>Chiusura</span><strong>{profile.allowBankruptcy ? `dopo ${profile.bankruptcyWeeks} sett. in rosso` : "Mai"}</strong></div>
          </div>

          {slotPicker}
        </section>

        <section className="aurelia-foundation-right" aria-label="Specializzazione e avvio">
          <fieldset className="aurelia-foundation-routes">
            <legend>Specializzazione</legend>
            <div className="aurelia-foundation-route-grid">
              {routes.map((route) => (
                <button
                  type="button"
                  key={route.id}
                  data-testid={`foundation-focus-${route.id}`}
                  aria-label={route.title}
                  aria-describedby={"route-description-" + route.id}
                  aria-pressed={focus === route.id}
                  onClick={() => onFocus(route.id)}
                  className="aurelia-foundation-route"
                >
                  <div className="aurelia-foundation-route-art">
                    <img src={brandAsset("campus-paths.webp")} data-part={route.art} alt="" />
                    <span className="aurelia-foundation-badge">{route.badge}</span>
                    <span className="aurelia-foundation-selection" aria-hidden="true">
                      {focus === route.id ? <AtelierIcon name="check" /> : null}
                    </span>
                  </div>
                  <div className="aurelia-foundation-route-copy">
                    <strong>{route.title}</strong>
                    <p id={"route-description-" + route.id}>{route.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="aurelia-foundation-launch">
            <p className="aurelia-foundation-goal">
              <AtelierIcon name="info" />
              <span>{scenario === "fabbrica"
                ? "Risparmia per costruire la seconda linea."
                : scenario === "sandbox" ? "Gioca liberamente, senza stelle."
                : scenario === "crescita" ? "Prepara uno spazio per le pause."
                : "Consegna il primo ordine. Inizi in pausa."}</span>
            </p>
            <button type="submit" className="aurelia-foundation-start" disabled={!ready} data-testid="foundation-start">
              <span>Apri il campus</span>
              <AtelierIcon name="arrow" />
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}

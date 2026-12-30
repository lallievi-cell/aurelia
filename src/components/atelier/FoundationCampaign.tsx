import { useState } from "react";
import { ArrowLeft, Dices, Flag, Trophy, Infinity as Sandbox } from "lucide-react";
import { DEFAULT_COMPANY_NAME, pickRandomCompanyName } from "@/tycoon/brand";
import { DIFFICULTY_PROFILES, euro, type Difficulty, type Focus } from "@/tycoon/model";
import type { SaveSlotEntry, SaveSlotId } from "@/tycoon/save";
import type { CampusId, Career, ScenarioId } from "@/tycoon/engine/scenarios";
import { AtelierIcon } from "./Atelier";
import { brandAsset } from "./BrandLogo";
import { ScenarioPicker } from "./ScenarioPicker";
import "./foundationCampaign.css";

const routes = [
  {
    id: "sintesi",
    title: "Sintesi",
    art: "top",
    kicker: "Percorso classico",
    badge: "Chimica",
    description: "Parti dal laboratorio pilota e sblocca le tecnologie di base.",
  },
  {
    id: "biologici",
    title: "Biologici",
    art: "bottom",
    kicker: "GMP sbloccata",
    badge: "Biotech",
    description: "Con GMP di base arrivi prima alla Suite sterile.",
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
  onFound: (scenario?: ScenarioId) => void;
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
  const targetEntry = slots.find((s) => s.slotId === targetSlot);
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

  return (
    <main className="aurelia-foundation" data-testid="foundation-campaign">
      <img className="found-sky" src={brandAsset("campus-sunrise.webp")} alt=""/>
      <form
        className="aurelia-foundation-frame"
        onSubmit={(e) => {
          e.preventDefault();
          onFound(scenario);
        }}
      >
        <section className="aurelia-foundation-left" aria-label="Configurazione azienda e difficoltà">
          <div className="aurelia-foundation-top">
            <button
              type="button"
              className="aurelia-foundation-back"
              data-testid="foundation-back"
              onClick={onBack}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Menù</span>
            </button>
            <h2>Nuova partita</h2>
            <img src={brandAsset("campus-title.webp")} width={84} height={56} alt="Pharma Campus Tycoon"/>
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

            <div><span>Insolvenza</span><strong>{profile.allowBankruptcy ? `${profile.bankruptcyWeeks} sett.` : "Disattivata"}</strong></div>
          </div>

          <div className="aurelia-foundation-slots" role="group" aria-label="Slot di salvataggio">
            <span className="aurelia-foundation-slots-label">
              {targetEntry?.summary
                ? <><strong>{SLOT_SHORT[targetSlot]}</strong> occupato<span>{targetEntry.summary.company}</span></>
                : <>Salva in <strong>{SLOT_SHORT[targetSlot]}</strong> · libero</>}
            </span>
            <div className="aurelia-foundation-slot-pills">
              {slots.map((entry) => (
                <button
                  key={entry.slotId}
                  type="button"
                  data-occupied={!!entry.summary}
                  data-testid={"foundation-"+entry.slotId}
                  aria-label={SLOT_SHORT[entry.slotId]+", "+(entry.summary?.company ?? "libero")}
                  aria-pressed={targetSlot === entry.slotId}
                  onClick={() => onTargetSlot(entry.slotId)}
                  title={entry.summary ? `${SLOT_SHORT[entry.slotId]}: ${entry.summary.company}` : `${SLOT_SHORT[entry.slotId]}: libero`}
                >
                  {SLOT_SHORT[entry.slotId].replace("Slot ", "")}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="aurelia-foundation-right" aria-label="Scelta vocazione e avvio">
          <fieldset className="aurelia-foundation-routes">
            <legend>Specializzazione</legend>
            <div className="aurelia-foundation-route-grid">
              {routes.map((route) => (
                <button
                  type="button"
                  key={route.id}
                  data-testid={`foundation-focus-${route.id}`}
                  aria-label={route.title}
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
                    <span>{route.kicker}</span>
                    <p>{route.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="aurelia-foundation-launch">
            <p className="aurelia-foundation-goal">
              <AtelierIcon name="info" />
              <span>{scenario === "fabbrica"
                ? focus === "biologici" ? "GMP sbloccata. Finanzia la seconda linea." : "Prevedi fondi per GMP e seconda linea."
                : scenario === "sandbox" ? "Niente stelle o rischi di insolvenza."
                : "Consegna il primo lotto. Inizi in pausa."}</span>
            </p>
            <button type="submit" className="aurelia-foundation-start" aria-label="Apri il lotto">
              <span>Apri il lotto</span>
              <AtelierIcon name="arrow" />
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}

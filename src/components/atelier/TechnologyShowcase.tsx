import { useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Armchair, ArrowUpCircle, Building2, ChevronDown, ChevronLeft, ChevronRight,
  Coins, FlaskConical, Images, LandPlot, MapPin, Maximize2, Settings2, X,
} from "lucide-react";
import { automationStatus, verificationStatus, campusDimensions, campusParcels, ERA_LABEL, euro, gearDef, roomBuildGate, roomDef, type Game } from "@/tycoon/model";
import type { technologyDossier, TechnologyUnlock } from "@/tycoon/engine/technologyDossier";
import { technologyArea } from "@/tycoon/engine/technologyAreas";
import { loungeBuildCell } from "@/tycoon/engine/guidance";
import { automationQuote, verificationQuote, flexibleLineQuote, marketStudyQuote, technologyOffer, type TechnologyOffer } from "@/tycoon/engine/technologyOffer";
import { technologySamples } from "@/tycoon/art/technologyPortraits";
import { AtelierIcon } from "./Atelier";
import { DecorPortrait } from "./DecorPortrait";
import { MapChoiceVisibility } from "./MapChoices";
import { TechnologyPortrait } from "./TechnologyNode";
import { technologyStates } from "./technologyStates";
import { unlockThumbnail } from "./unlockThumbs";
import { useStudyPortrait, type StudyArt } from "./useStudyPortrait";

type Dossier = ReturnType<typeof technologyDossier>;
const sections = [
  { id: "room", name: "Stanze", label: "Stanza", icon: Building2 },
  { id: "equipment", name: "Attrezzature", label: "Attrezzatura", icon: Settings2 },
  { id: "upgrade", name: "Potenziamenti", label: "Potenziamento", icon: ArrowUpCircle },
  { id: "parcel", name: "Terreni", label: "Terreno", icon: LandPlot },
  { id: "decor", name: "Ambiente e decoro", label: "Arredo", icon: Armchair },
] as const;

type InvestmentRoom = "automation" | "verification";
type RoomNavigation = {
  game: Game;
  onBuildSite: (site: { c: number; r: number }, room: InvestmentRoom) => void;
  onRoom: (id: string) => void;
};

function RoomInvestment({ game, type, owned, researchDue, onBuildSite, onRoom }: RoomNavigation & {
  type: InvestmentRoom; owned: boolean; researchDue: number;
}) {
  const room = game.rooms.find(r => r.type === type);
  const def = roomDef(type);
  const quote = type === "automation" ? automationQuote(game) : verificationQuote(game);
  const gate = owned && !room ? roomBuildGate(game, type) : null;
  const site = owned && !room && !gate ? loungeBuildCell(game, type) : null;
  const summary = "bonus" in quote
    ? room ? automationStatus(game).status : "Produzione +" + Math.round(100 * quote.bonus) + "% su una linea"
    : room ? verificationStatus(game).block ?? "Sala pronta per le verifiche"
    : "Velocità del controllo finale +" + Math.round(100 * (quote.speed - 1)) + "% · +" +
      Math.round(100 * (quote.withDesk - 1)) + "% con Banco esiti";
  const fit = type === "automation" ? "console e ripetitore" : "stazione inclusa";
  return (
    <div className={"tech-" + type} data-testid={"tech-" + type}>
      <strong>{summary}</strong>
      {!room && <>
        <span>{type === "automation" ? "Centro" : "Sala"} {def.w} × {def.h}, {fit} · {euro(quote.cost)}</span>
        {researchDue > 0 && <span>Con questa ricerca · {euro(quote.cost + researchDue)}</span>}
        <span>{euro(quote.upkeep)}/sett. + stipendio · {quote.kw} kW</span>
        {type==="verification"&&<span>Ordini specialistici in corso o in coda · {verificationStatus(game).orders.length}</span>}
      </>}
      {owned && (room || site
        ? <button type="button" data-testid={"tech-" + type + "-open"} className="atlas-locate min-h-11"
            onClick={() => room ? onRoom(room.id) : site && onBuildSite(site, type)}>
            <MapPin size={18} aria-hidden="true"/>
            {!room ? "Scegli dove costruire" : type === "automation" ? "Vai al Centro" : "Vai alla Sala verifiche"}
          </button>
        : <span>{gate ?? "Libera spazio vicino a un corridoio."}</span>)}
    </div>
  );
}

function MarketStudyInvestment({ game, onRoom }: Pick<RoomNavigation, "game" | "onRoom">) {
  const { room, studio, device, missing, researchDue, cost, total, upkeep, kw } = marketStudyQuote(game);
  const tools = missing.filter(t => t.id !== device.id);
  return (
    <div className="tech-market-study" data-testid="tech-market-study">
      <strong>Impegni lo Studio e un ricercatore <span className="whitespace-nowrap">per una settimana</span></strong>
      <span>{device.name} · {missing.includes(device) ? euro(device.cost) : "già installato"}</span>
      {!studio && <span>Studio {room.w} × {room.h} e tre strumenti · {euro(cost - device.cost)}</span>}
      {studio && tools.length > 0 && <span>Da aggiungere anche {tools.map(t => t.name).join(", ")}</span>}
      {(researchDue > 0 || tools.length > 0) && (
        <strong>{researchDue > 0 ? "Con questa ricerca" : "Per completare lo Studio"} · {euro(total)}</strong>
      )}
      {cost > 0 && <span>Spese in più · {euro(upkeep)}/sett. · {kw} kW</span>}
      {studio && <button type="button" data-testid="tech-market-study-open" className="atlas-locate min-h-11"
        onClick={() => onRoom(studio.id)}>
        <MapPin size={18} aria-hidden="true"/>Vai allo Studio
      </button>}
    </div>
  );
}

function FlexibleLineInvestment({ game, owned, onRoom }: Pick<RoomNavigation, "game" | "onRoom"> & { owned: boolean }) {
  const { selector, plant, plants, researchDue, total, downtime } = flexibleLineQuote(game);
  const pause = downtime === 0.25 ? "¼" : downtime === 0.125 ? "⅛" : (downtime * 100).toLocaleString("it-IT") + "%";
  return (
    <div className="tech-flexible" data-testid="tech-flexible">
      <strong>Fermo al cambio automatico · <span className="whitespace-nowrap">{pause} di turno</span></strong>
      <span>La tua scelta ha sempre la precedenza.</span>
      {!plants.length && <span>Serve un {plant.name}. Stanza vuota <span className="whitespace-nowrap">{plant.w} × {plant.h} · {euro(plant.shell)}</span></span>}
      {plants.length > 0 && !owned && <span>Hai già l’Impianto GMP.</span>}
      <span>Selettore · {total > 0 && euro(selector.cost) + " · "}{euro(selector.upkeep)}/sett. · {selector.kw} kW</span>
      {(researchDue > 0 || !plants.length) && <strong>
        {researchDue > 0 ? "Con questa ricerca" : "Stanza e selettore"} · {euro(total)}
      </strong>}
      {!plants.length && <span>Terreno e altre attrezzature a parte.</span>}
      {owned && plants.map(p =>
        <button key={p.id} type="button" data-testid={"tech-flexible-open-" + p.id} className="atlas-locate min-h-11"
          onClick={() => onRoom(p.id)}>
          <MapPin size={18} aria-hidden="true"/>
          {p.installed ? "Gestisci" : "Apri"} {p.name}
        </button>)}
    </div>
  );
}

export function TechnologyHeading({ dossier, state, ...navigation }: RoomNavigation & { dossier: Dossier; state: keyof typeof technologyStates }) {
  const { tech, cash, science } = dossier;
  const { label, icon: Seal } = technologyStates[state];
  const owned = state === "owned" || state === "mastered";
  return <>
    <div className="aurelia-tech-dossier-title">
      <TechnologyPortrait id={tech.id} branch={tech.branch}/>
      <div>
        <p>{technologyArea[tech.id]} · {ERA_LABEL[tech.era]}</p>
        <h3>{tech.name}</h3>
      </div>
      <span className="aurelia-tech-state"><Seal size={14} strokeWidth={3} aria-hidden="true"/>{label}</span>
    </div>
    <p className="tech-impact">{tech.blurb}</p>
    <div className="aurelia-tech-price dossier-investment" data-testid="tech-base-cost">
      <div><Coins aria-hidden="true"/><small>{owned ? "Ricerca acquisita" : state === "planned" ? "Già pagato" : "Costo ricerca"}</small><strong>{euro(cash)}</strong></div>
      <div><FlaskConical aria-hidden="true"/><small>Conoscenza</small><strong>{science}</strong></div>
    </div>
    {(tech.id === "automazione" || tech.id === "specialistiche") && navigation.game.layoutVersion === 2 &&
      <RoomInvestment {...navigation} type={tech.id === "automazione" ? "automation" : "verification"}
        owned={owned} researchDue={owned || state === "planned" ? 0 : cash}/>}
    {tech.id === "flessibili" && navigation.game.layoutVersion === 2 &&
      <FlexibleLineInvestment game={navigation.game} onRoom={navigation.onRoom} owned={owned}/>}
    {tech.id === "scenari-mercato" && navigation.game.layoutVersion === 2 &&
      <MarketStudyInvestment game={navigation.game} onRoom={navigation.onRoom}/>}
  </>;
}

function ModelPreview({ item, empty, detailed }: { item: TechnologyUnlock; empty: boolean; detailed: boolean }) {
  const { kind, roomType, assetId, level = 1 } = item;
  const load = useCallback((art: StudyArt, signal: AbortSignal) => {
    if (kind === "room" && roomType) return art.roomCatalogPreview(roomDef(roomType), !empty, {}, signal, detailed);
    if (kind === "equipment" && assetId) return art.catalogPreview(assetId, 1, undefined, signal, detailed);
    if (kind === "upgrade" && assetId) return art.upgradePreview(assetId, level, signal, detailed);
  }, [kind, roomType, assetId, level, empty, detailed]);
  const { host, src, state, fail } = useStudyPortrait(load);
  const title = kind === "room" ? item.name + (empty ? " vuota" : " · esempio di arredo") : item.name + " · livello " + level;
  const tile = unlockThumbnail(item, empty);
  return <span ref={host} role="img" aria-label={title} className="aurelia-tech-unlock-preview"
    data-preview-state={state} data-model={assetId ?? roomType} data-level={level} data-kind={kind}
    data-empty={kind === "room" ? empty : undefined}>
    {tile ? <span className="unlock-thumbnail" style={tile}/> : !src && <AtelierIcon name={kind === "room" ? "build" : "reactor"}/>}
    {src && <img src={src} width={kind === "upgrade" ? 192 : 240} height={kind === "upgrade" ? 192 : 180}
      alt="" draggable={false} onLoad={e => { e.currentTarget.dataset.decoded = "true"; }} onError={fail}/>}
  </span>;
}

type Display = { game: Game; item: TechnologyUnlock };
function UnlockArt({ game, item, empty = false, detailed = false }: Display & { empty?: boolean; detailed?: boolean }) {
  if (item.kind === "decor") return <span className="atlas-decor-swatch"><DecorPortrait id={item.id.slice(6)}/></span>;
  if (item.kind === "parcel") {
    const { cols, rows } = campusDimensions(game), id = item.id.slice(7);
    return <span role="img" aria-label={"Posizione del lotto " + item.name} data-plot={id}
      className="atlas-plot" style={{ aspectRatio: cols + "/" + rows }}>
      {campusParcels(game).map(p => <span key={p.id} data-plot-id={p.id} data-selected={id === p.id} data-owned={game.owned.includes(p.id)}
        style={{ left: p.c0 / cols * 100 + "%", top: p.r0 / rows * 100 + "%",
          width: (p.c1 - p.c0) / cols * 100 + "%", height: (p.r1 - p.r0) / rows * 100 + "%" }}>
        {id === p.id && !detailed && <AtelierIcon name="focus"/>}
      </span>)}
      {detailed && <svg viewBox={"0 0 " + cols + " " + rows} className="plot-plan" aria-hidden="true">
        <defs>
          <pattern id="plot-cell" width="1" height="1" patternUnits="userSpaceOnUse">
            <path d="M1 0 H0 V1" stroke="#075073" strokeWidth=".08" fill="none" opacity=".36"/>
          </pattern>
        </defs>
        <rect width={cols} height={rows} fill="url(#plot-cell)"/>
        {game.rooms.map(r => <rect key={r.id} x={r.c + .1} y={r.r + .1} width={r.w - .2} height={r.h - .2}
          rx=".38" fill="#247699" stroke="white" strokeWidth=".2"/>)}
        {campusParcels(game).filter(p => p.id === id).map(p =>
          <g key={p.id} transform={"translate(" + (p.c0 + p.c1) / 2 + "," + (p.r0 + p.r1) / 2 + ")"}>
            <circle r="1.6" fill="#784208" stroke="white" strokeWidth=".23"/>
            <path d="M-.52 1V-1H.97L.48-.35 .97.3H-.52" stroke="white" strokeWidth=".2" fill="#ffdd6e" strokeLinejoin="round"/>
          </g>)}
      </svg>}
    </span>;
  }
  return <ModelPreview item={item} empty={empty} detailed={detailed}/>;
}

function Exhibit({ game, item }: Display) {
  const [before, setBefore] = useState(false);
  const room = item.kind === "room";
  const level = item.kind === "upgrade" ? item.level : undefined;
  // This switches the view only. Prices and effects always describe the
  // unlocked target, even when showing the previous level for comparison.
  const variant: TechnologyUnlock = before && level ? {
    ...item, level: level - 1, kind: level === 2 ? "equipment" : "upgrade",
    name: item.assetId ? gearDef(item.assetId).name : item.name,
  } : item;
  return <>
    <div className="exhibit-art">
      <UnlockArt detailed key={String(before)} item={variant} game={game} empty={room && before}/>
    </div>
    {item.kind === "parcel" && <div className="plot-legend"><span>Il tuo campus</span><span>Questo lotto</span></div>}
    {(room || level) && <div className="exhibit-compare" role="group" aria-label="Confronta i modelli">
      <button type="button" aria-pressed={before} data-testid="tech-show-before" onClick={() => setBefore(true)}>
        {room ? "Vuota" : "Livello " + (level! - 1)}
      </button>
      <button type="button" aria-pressed={!before} data-testid="tech-show-after" onClick={() => setBefore(false)}>
        {room ? "Esempio arredato" : "Livello " + level}
      </button>
    </div>}
  </>;
}

const price = (offer: TechnologyOffer) => offer.cost === null ? "Variabile" : euro(offer.cost);
type Entry = { item: TechnologyUnlock; offer: TechnologyOffer };
function Showcase({ game, entries, start, close, technology }: {
  game: Game; entries: Entry[]; start: number; close: () => void; technology: string;
}) {
  const notify = useContext(MapChoiceVisibility);
  const dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(start);
  const { item, offer } = entries[index];
  const { icon: Kind, label } = sections.find(s => s.id === item.kind)!;
  const size = entries.length;
  const turn = (step: number) => setIndex(i => (i + step + size) % size);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    notify(true);
    return () => { el.close(); notify(false); };
  }, [notify]);
  useLayoutEffect(() => { view.current!.scrollTop = 0; }, [index]);

  return <dialog className="tech-showcase" ref={dialog} data-testid="tech-showcase" data-item={item.id}
    data-kind={item.kind} aria-label={"Sblocchi di " + technology}
    onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}
    onKeyDown={e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        turn(e.key === "ArrowRight" ? 1 : -1);
      }
    }}>
    <header>
      <span><Kind size={24} aria-hidden="true"/></span>
      <div aria-live="polite" aria-atomic="true">
        <small>{label} · {technology}</small>
        <strong>{item.name}</strong>
      </div>
      <button type="button" data-testid="tech-item-close" aria-label="Chiudi anteprima" onClick={close}><X size={21}/></button>
    </header>
    <div className="exhibit-view" ref={view}
      onTouchStart={e => { const p = e.touches[0]; swipe.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }}
      onTouchCancel={() => { swipe.current = null; }}
      onTouchEnd={e => {
        const start = swipe.current;
        swipe.current = null;
        if (!start || e.touches.length) return;
        const p = e.changedTouches[0], dx = p.clientX - start.x;
        if (Math.abs(dx) > Math.max(42, Math.abs(p.clientY - start.y) * 1.6)) turn(dx < 0 ? 1 : -1);
      }}>
      <div className="exhibit-stage"><Exhibit key={item.id} game={game} item={item}/></div>
      <section>
        <div className="exhibit-location"><MapPin size={16} aria-hidden="true"/>{offer.location}</div>
        <p data-testid="tech-item-benefit">{offer.benefit}</p>
        <div className="exhibit-price" data-testid="tech-item-price">
          <div><small>Spesa separata dalla ricerca</small><strong>{offer.priceLabel}</strong></div>
          <b>{price(offer)}</b>
        </div>
        {offer.note && <small className="exhibit-note">{offer.note}</small>}
      </section>
    </div>
    {size > 1 && <footer>
      <button type="button" data-testid="tech-item-previous" aria-label="Sblocco precedente" onClick={() => turn(-1)}><ChevronLeft/></button>
      <div><strong>{index + 1} di {size}</strong><span aria-hidden="true"><i style={{ width: ((index + 1) / size * 100) + "%" }}/></span></div>
      <button type="button" data-testid="tech-item-next" aria-label="Sblocco successivo" onClick={() => turn(1)}><ChevronRight/></button>
    </footer>}
  </dialog>;
}

export function TechnologyUnlocks({ game, dossier, search }: { game: Game; dossier: Dossier; search: string }) {
  const [active, setActive] = useState<string | null>(null);
  const { tech, unlocks } = dossier;
  if (!unlocks.length) return <p className="dossier-direct">Effetto sul campus · Nessun acquisto aggiuntivo</p>;
  const groups = sections.map(section => ({ ...section,
    entries: unlocks.filter(item => item.kind === section.id).map(item => ({ item, offer: technologyOffer(game, item) })),
  })).filter(group => group.entries.length);
  const entries = groups.flatMap(group => group.entries);
  const samples = technologySamples(tech.id, entries.map(e => e.item));
  const match = search.length >= 2 && unlocks.find(item => item.name.toLocaleLowerCase("it").includes(search));
  const featured = match || samples[0];
  const index = entries.findIndex(e => e.item.id === active);
  return <div className="dossier-gallery">
    <button className="dossier-feature" type="button" aria-haspopup="dialog" data-testid={"tech-feature-" + tech.id}
      onClick={() => setActive(featured.id)}>
      <Images aria-hidden="true" size={20}/><span>{unlocks.length === 1 ? "1 sblocco" : unlocks.length + " sblocchi"}</span>
      <strong>Anteprima <ChevronRight size={17}/></strong>
    </button>
    <details className="aurelia-inspector-disclosure aurelia-tech-unlocks" data-testid="tech-unlocks" open={match ? true : undefined}>
      <summary>
        <span><strong>Acquisti separati</strong><small>Vedi l’elenco completo</small></span><ChevronDown size={18} aria-hidden="true"/>
        <span className="atlas-samples">{samples.map(item => <span key={item.id} data-sample={item.id}>
          <UnlockArt item={item} game={game}/><strong>{item.name}</strong>
          <small>{price(entries.find(e => e.item === item)!.offer)}</small>
        </span>)}</span>
      </summary>
      <div className="dossier-groups">
        {groups.map(group => <section key={group.id}>
          <h5>{group.name} · {group.entries.length}</h5>
          {group.id === "room" && <p className="atlas-note">Prezzo della stanza vuota. Arredo di esempio.</p>}
          <div className="aurelia-tech-unlock-grid">{group.entries.map(({ item, offer }) =>
            <article key={item.id} data-testid={"tech-unlock-" + item.id} data-match={match && match.id === item.id}
              className="aurelia-tech-unlock-item">
              <UnlockArt item={item} game={game}/><strong>{item.name}</strong><small>{offer.location}</small>
              <button type="button" data-testid={"tech-preview-" + item.id} aria-haspopup="dialog"
                aria-label={"Anteprima di " + item.name + " · " + price(offer)}
                onClick={() => setActive(item.id)}>{price(offer)}<Maximize2 size={15}/></button>
            </article>)}</div>
        </section>)}
      </div>
    </details>
    {index >= 0 && createPortal(<Showcase game={game} technology={tech.name} entries={entries}
      start={index} close={() => setActive(null)}/>, document.body)}
  </div>;
}

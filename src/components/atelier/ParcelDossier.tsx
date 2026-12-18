import {campusDimensions,campusParcels,euro,parcelPurchaseQuote,type Game,type ParcelId} from "@/tycoon/model";
import {AtelierCommand} from "./Atelier";
import "./parcelDossier.css";

export function ParcelDossier({game,id,onSelect,onBuy}:{game:Game;id:ParcelId;onSelect:(id:ParcelId)=>void;onBuy:()=>void}){
 const quote=parcelPurchaseQuote(game,id);
 if(!quote)return null;
 const {parcel,space,requirements,cost,cashAfter,block}=quote,{cols,rows}=campusDimensions(game);
 const plots=campusParcels(game).map(p=>({p,q:parcelPurchaseQuote(game,p.id)!}));
 const ownedArea=plots.filter(x=>x.q.owned).reduce((n,x)=>n+x.q.space.total,0);
 const state=(q:NonNullable<ReturnType<typeof parcelPurchaseQuote>>)=>q.owned?"owned":q.block?"locked":"available";
 return <section className="aurelia-land-dossier" data-testid="parcel-dossier" data-parcel={id}>
  <header><span>ESPANSIONE DEL CAMPUS</span><strong>{game.owned.length} / {plots.length} terreni</strong><small>{ownedArea} / {cols*rows} caselle di proprietà</small></header>
  <div className="aurelia-land-plan" role="group" aria-label="Mappa dei terreni" style={{aspectRatio:cols+"/"+rows}}>
   {plots.map(({p,q})=><button type="button" key={p.id} data-testid={"parcel-select-"+p.id} data-state={state(q)} aria-label={p.name+" · "+(q.owned?"di proprietà":q.block?"bloccato":"acquistabile")} aria-pressed={p.id===id} disabled={q.owned} onClick={()=>onSelect(p.id)} style={{left:p.c0/cols*100+"%",top:p.r0/rows*100+"%",width:(p.c1-p.c0)/cols*100+"%",height:(p.r1-p.r0)/rows*100+"%"}}><span>{p.name}</span><small>{q.owned?"Tuo":q.block?"Bloccato":"Libero"}</small></button>)}
  </div>
  <div className="aurelia-land-legend"><span data-state="owned">Di proprietà</span><span data-state="available">Acquistabile</span><span data-state="locked">Bloccato</span></div>
  <div className="aurelia-land-quote"><div><small>Superficie</small><strong>{parcel.c1-parcel.c0} × {parcel.r1-parcel.r0}</strong></div><div><small>Edificabili</small><strong data-testid="parcel-space">{space.free} / {space.total}</strong></div><div><small>Investimento</small><strong>{euro(cost)}</strong></div><div><small>Cassa dopo l'acquisto</small><strong>{euro(cashAfter)}</strong></div></div>
  <p className="aurelia-land-note">{game.layoutVersion===2?"Scegli liberamente la destinazione del terreno. Tecnologie e capacità delle stanze restano valide.":"Le stanze disponibili dipendono dalla destinazione del lotto."}</p>
  <div className="aurelia-land-requirements"><strong>Requisiti di acquisto</strong>{requirements.map(r=><div key={r.id} data-ready={String(r.ok)}><span aria-hidden="true">{r.ok?"✓":"–"}</span><span>{r.label}</span></div>)}</div>
  {block&&<p className="aurelia-land-block" role="status">{block}</p>}
  <AtelierCommand variant="primary" glyph="build" data-testid="buy-parcel" disabled={!!block} onClick={onBuy}>Compra il lotto · {euro(cost)}</AtelierCommand>
  <small className="aurelia-land-note">Il preventivo non include eventuali premi di traguardo.</small>
 </section>;
}

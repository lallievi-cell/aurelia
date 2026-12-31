import {Check,LockKeyhole,MapPin,TreeDeciduous,Flag} from "lucide-react";
import {campusDimensions,campusParcels,parcelPurchaseQuote,previewParcel,type Game,type ParcelId} from "@/tycoon/model";
import {AtelierCommand} from "./Atelier";
import "./parcelDossier.css";

const money=(n:number)=>n.toLocaleString("it-IT")+" €";
export function ParcelDossier({game,id,onSelect,onBuy}:{game:Game;id:ParcelId;onSelect:(id:ParcelId)=>void;onBuy:()=>void}){
 const quote=parcelPurchaseQuote(game,id);
 if(!quote)return null;
 const {parcel,space,requirements,cost,cashAfter,block}=quote,{cols,rows}=campusDimensions(game);
 const preview=previewParcel(game,id);
 const plots=campusParcels(game).map(p=>({p,q:parcelPurchaseQuote(game,p.id)!}));
 const ownedArea=plots.filter(x=>x.q.owned).reduce((n,x)=>n+x.q.space.total,0);
 return <section className="aurelia-land-dossier" data-testid="parcel-dossier" data-parcel={id}>
  <header><Flag/><strong>{game.owned.length}/{plots.length} terreni</strong><span>{ownedArea}/{cols*rows} caselle</span></header>
  <div className="aurelia-land-plan" role="group" aria-label="Mappa dei terreni">
   {plots.map(({p,q})=>{
     const status=q.owned?"Tuo":q.block?"Bloccato":"Acquistabile";
     const Icon=p.id===id?MapPin:q.owned?Check:q.block?LockKeyhole:TreeDeciduous;
     return <button type="button" key={p.id} data-testid={"parcel-select-"+p.id} data-state={q.owned?"owned":q.block?"locked":"available"}
       aria-label={p.name+" · "+status} aria-pressed={p.id===id} disabled={q.owned} onClick={()=>onSelect(p.id)}
       style={{left:p.c0/cols*100+"%",top:p.r0/rows*100+"%",width:(p.c1-p.c0)/cols*100+"%",height:(p.r1-p.r0)/rows*100+"%"}}>
       <Icon size={16} aria-hidden="true"/><span>{p.name}</span><small>{q.owned?"Tuo":q.block?"Bloccato":money(p.cost)}</small>
     </button>;
   })}
  </div>
  <div className="land-order">
   <div className="land-yield"><strong data-testid="parcel-space">{space.free} / {space.total} edificabili</strong><span>{parcel.c1-parcel.c0} × {parcel.r1-parcel.r0}</span></div>
   <small data-testid="parcel-comparison" className="block text-xs text-mist">
    ~{Math.round(cost/Math.max(1,space.free)).toLocaleString("it-IT")} € / casella edificabile · {requirements.every(r=>r.ok)?"Collegabile subito ai tuoi terreni":"Requisiti da completare"}
   </small>
   <div className="land-checks" aria-label="Requisiti di acquisto">
    {requirements.map(r=><span key={r.id} data-ready={r.ok}>{r.ok?<Check/>:<LockKeyhole/>}{r.label}</span>)}
   </div>
   {block?<p role="status" className="land-stop">{block}{cashAfter<0?" Mancano "+money(-cashAfter)+".":""}</p>:
    preview&&<><p className="land-balance">Cassa dopo l’acquisto <strong data-testid="land-balance">{money(preview.balance)}</strong></p>
      {preview.reward>0&&<small className="site-award">Premi inclusi +{money(preview.reward)}</small>}</>}
   <AtelierCommand variant="primary" glyph="build" data-testid="buy-parcel" disabled={!!block} onClick={onBuy}>Compra · {money(cost)}</AtelierCommand>
   <small data-testid="parcel-rules-note">{game.layoutVersion===2
    ?"Campus esteso: puoi costruire qualsiasi stanza ordinaria su ogni terreno acquistato (il nome indica solo l’area sulla mappa)."
    :"Mappa classica: le stanze disponibili dipendono dalla destinazione del lotto."}</small>
  </div>
 </section>;
}

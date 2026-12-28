import {useRef} from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Lightbulb, Package, FlaskConical, X } from "lucide-react";
import type { lineRoutes, LineRoute } from "@/tycoon/engine/lineRoutes";
import "./lineRoutes.css";

type Props = {
  plan: NonNullable<ReturnType<typeof lineRoutes>>;
  route?: LineRoute;
  select: (id:string) => void;
  close: () => void;
  visit: (id:string) => void;
};

export function LineRoutesCard({plan,route,select,close,visit}:Props) {
  const count=plan.routes.length;
  const index=route ? plan.routes.indexOf(route) : 0;
  const next=(delta:number)=>select(plan.routes[(index+count+delta)%count].otherId);
  const origin=useRef<{x:number;y:number}|null>(null);
  const inbound=route?.kind==="supply";
  const Icon=inbound?Package:FlaskConical;
  return <section className="line-routes" data-testid="line-routes" data-kind={route?.kind} aria-label="Percorsi della linea"
    onTouchStart={e=>{
      const t=e.touches[0];
      origin.current=t&&count>1&&e.touches.length===1?{x:t.clientX,y:t.clientY}:null;
    }}
    onTouchCancel={()=>{origin.current=null;}}
    onTouchEnd={e=>{
      const start=origin.current,end=e.changedTouches[0];origin.current=null;
      if(!start||!end||e.touches.length)return;
      const dx=end.clientX-start.x,dy=end.clientY-start.y;
      if(Math.abs(dx)>=42&&Math.abs(dx)>Math.abs(dy)*1.5)next(dx<0?1:-1);
    }}>
    <div className="line-routes-title">
      <strong>{plan.title}</strong>
      {count>1 && <>
        <button aria-label="Percorso precedente" onClick={()=>next(-1)}><ChevronLeft/></button>
        <span>{index+1} / {count}</span>
        <button aria-label="Percorso successivo" onClick={()=>next(1)}><ChevronRight/></button>
      </>}
      <button aria-label="Torna alla linea" onClick={close}><X/></button>
    </div>
    <div aria-live="polite">
      {route && <button className="line-routes-leg" data-testid="line-route-visit" onClick={()=>visit(route.otherId)}
        aria-label={"Apri "+route.name}>
        <Icon aria-hidden="true"/>
        <span><b>{inbound?"Da":"Verso"} {route.name} · {route.cells.length-1} passi</b>
          <small>{route.used?"Usato questa settimana":"Previsto"} · {route.detail}</small>
        </span>
        <ArrowRight aria-hidden="true"/>
      </button>}
      {count>1&&<div className="route-dots" aria-hidden>{plan.routes.map(r=><i key={r.otherId} data-selected={r===route}/>)}</div>}
      <p><Lightbulb aria-hidden="true"/>{plan.advice}</p>
    </div>
  </section>;
}

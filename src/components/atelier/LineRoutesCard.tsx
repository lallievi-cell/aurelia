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
  const inbound=route?.kind==="supply";
  const Icon=inbound?Package:FlaskConical;
  return <section className="line-routes" data-testid="line-routes" data-kind={route?.kind} aria-label="Percorsi della linea">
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
      <p><Lightbulb aria-hidden="true"/>{plan.advice}</p>
    </div>
  </section>;
}

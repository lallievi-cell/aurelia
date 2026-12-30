import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  interviewBody, interviewCard, candidateBody, candidateScan,
  negotiationBody, negotiationPen, agreementsBody, agreementsSeal,
} from "./conversations.generated.ts";

function pedestal(k:ProductionKit,meeting:boolean){
  k.base(meeting?1.72:1.65,meeting?1.28:1.24);
  k.dockSignals(meeting?"tavolo-negoziale":"colloqui",-.581,.4,.247);
  for(const z of [-.235,.235])for(const x of [-.723,.723]){
    k.inset(.052,.026,.014,x,.62,z,"lamp");
    k.inset(.063,.022,.012,x,.093,Math.sign(z)*(meeting?.637:.617),"gold");
  }
}

function terminal(k:ProductionKit,meeting:boolean){
  k.base(meeting?1.56:1.65,1.14);
  k.dockSignals(meeting?"terminale-accordi":"candidature",0,.33,.495);
  for(const z of [-.494,.494])for(const x of [-.454,.454]){
    for(const dx of [-.133,0,.133])k.inset(.085,.061,.014,x+dx,.336,z,"lamp");
  }
}

function slider(k:ProductionKit,name:string,data:typeof interviewCard,x:number,y:number,z:number){
  const g=new Group();
  g.name=name;
  g.position.set(x,y,z);
  k.baked(name,data,g);
  k.root.add(g);
  return g;
}

export function interviewDesk(k:ProductionKit){
  pedestal(k,false);
  k.baked("interview-body",interviewBody).name="interview-body";
  const lift=k.slide(slider(k,"interview-card",interviewCard,.555,.921,0),0,.124,0);
  k.setMotion((state,t)=>{
    if(state==="working")lift(.5-.5*Math.cos(t*2.85));
  });
}

export function candidateTerminal(k:ProductionKit){
  terminal(k,false);
  k.baked("candidate-body",candidateBody).name="candidate-body";
  const scan=k.slide(slider(k,"candidate-scan",candidateScan,0,.76,.26),0,.4,0);
  k.setMotion((state,t)=>{
    if(state==="working")scan(.5-.5*Math.cos(t*3.1));
  });
}

export function negotiationTable(k:ProductionKit){
  pedestal(k,true);
  k.baked("negotiation-body",negotiationBody).name="negotiation-body";
  const sign=k.slide(slider(k,"negotiation-pen",negotiationPen,.451,.775,.112),.155,0,-.049);
  k.setMotion((state,t)=>{
    if(state==="working")sign(.5-.397*Math.cos(t*2.6)-.101*Math.cos(t*13));
  });
}

export function agreementsTerminal(k:ProductionKit){
  terminal(k,true);
  k.baked("agreements-body",agreementsBody).name="agreements-body";
  const stamp=k.slide(slider(k,"agreements-seal",agreementsSeal,0,.967,-.049),0,-.296,0);
  k.setMotion((state,t)=>{
    if(state==="working"){
      const strike=.5-.5*Math.cos(t*3.25);
      stamp(strike*strike);
    }
  });
}

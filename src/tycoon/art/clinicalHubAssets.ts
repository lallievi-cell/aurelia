import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  hubConsole, hubScan, hubWings, hubCrown, atlasDesk, atlasPiston0, atlasPiston1,
  atlasPiston2, atlasPiston3, watchDesk, watchBell,
} from "./clinicalHub.generated.ts";

function pedestal(k:ProductionKit,id:"monitor-2"|"biostat"|"pv"){
  k.base();
  k.dockSignals(id,0,.284,.507);
  for(const z of [-.487,.487])for(const x of [-.462,.462]){
    for(const offset of [-.083,.083])k.inset(.119,.058,.015,x+offset,.284,z,"lamp");
  }
}

function carriage(k:ProductionKit,name:string,part:typeof hubScan,x:number,y:number,z:number){
  const group=new Group();
  group.name=name;
  group.position.set(x,y,z);
  k.baked(name,part,group);
  k.root.add(group);
  return group;
}

function ease(v:number){
  const u=Math.min(1,Math.max(0,v));
  return u*u*(3-2*u);
}

export function centralMonitor(k:ProductionKit,level:number){
  pedestal(k,"monitor-2");
  k.baked("hub-console",hubConsole).name="hub-console";
  if(level>1)k.baked("hub-wings",hubWings).name="hub-wings";
  if(level>2)k.baked("hub-crown",hubCrown).name="hub-crown";
  const scan=k.slide(carriage(k,"hub-scan",hubScan,-.374,1.036,.053),.748,0,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t*(.39+level*.045)%1;
    // One long read, a short hold and a faster return to the start.
    scan(ease(Math.min(phase/.668,(1-phase)/.229)));
  });
}

export function biostatOffice(k:ProductionKit){
  pedestal(k,"biostat");
  k.baked("atlas-desk",atlasDesk).name="atlas-desk";
  const starts=[.944,1.058,.901,1.168];
  const bars=[atlasPiston0,atlasPiston1,atlasPiston2,atlasPiston3].map((mesh,index)=>{
    const part=carriage(k,"atlas-bar-"+index,mesh,(index-1.5)*.298,starts[index],-.105);
    return k.slide(part,0,starts[(index+1)%starts.length]-starts[index],0);
  });
  // Offset the strokes to form a wave, leaving time to read either profile.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    for(let i=0;i<bars.length;i++){
      const phase=t%3.2-.103*i;
      bars[i](ease(Math.min(phase/.89,(2.86-phase)/.96)));
    }
  });
}

export function vigilanceStation(k:ProductionKit){
  pedestal(k,"pv");
  k.baked("watch-desk",watchDesk).name="watch-desk";
  const chime=k.slide(carriage(k,"watch-bell",watchBell,0,1.04,-.061),0,-.089,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%2.03;
    // A spring-loaded double tap, followed by a quiet beat.
    const tap=(u:number)=>ease(Math.min(u/.164,(.626-u)/.435));
    chime(tap(phase)+.61*tap(phase-.661));
  });
}

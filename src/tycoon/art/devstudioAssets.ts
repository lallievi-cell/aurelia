import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  swatchDesk, travellingLoupe, marketPanorama, trendCursor, studioWindow, bottleTray,
} from "./devstudio.generated.ts";

function pedestal(k:ProductionKit, id:"banco-prove"|"simulatore-mercato"|"armadio-campioni",
                  w:number, d:number, face:number) {
  k.base(w,d);
  k.dockSignals(id,0,.289,face+.033);
  for(const s of [-1,1]) for(const x of [-1,1]){
    k.inset(.201,.046,.017,x*(face+.039),.300,s*(face+.021),"lamp");
  }
}

function ease(f:number){
  const u=Math.max(0,Math.min(1,f));
  return u*u*(3-2*u);
}

export function trialDesk(k:ProductionKit){
  pedestal(k,"banco-prove",1.64,1.14,.467);
  k.baked("swatch-desk",swatchDesk).name="trial-body";
  const lens=new Group();
  lens.name="trial-lens";
  lens.position.set(-.49,1.16,.068);
  k.baked("travelling-loupe",travellingLoupe,lens);
  k.cyl(.249,.026,0,0,0,"glass",lens).rotation.x=Math.asin(.6);
  k.root.add(lens);
  const inspect=k.slide(lens,.708,0,0);
  // Pause over each swatch, then move smoothly to its neighbour.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t/.87%4;
    const run=phase<2?phase:4-phase;
    const stop=Math.floor(run);
    inspect((stop+ease((run-stop-.19)/.62))*.5);
  });
}

export function marketDeck(k:ProductionKit){
  pedestal(k,"simulatore-mercato",1.578,1.116,.431);
  k.baked("market-panorama",marketPanorama).name="market-body";
  k.inset(.153,.029,.116,-.023,.758,.263,"lamp");
  const cursor=new Group();
  cursor.name="market-cursor";
  cursor.position.set(-.471,1.031,.109);
  k.baked("trend-cursor",trendCursor,cursor);
  k.root.add(cursor);
  const trace=k.slide(cursor,.868,.37,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%3.1;
    trace(ease(Math.min(phase/1.82,(3.1-phase)/.875)));
  });
}

export function sampleDisplay(k:ProductionKit){
  pedestal(k,"armadio-campioni",1.52,1.042,.396);
  k.baked("studio-window",studioWindow).name="sample-showcase";
  k.inset(1.145,.416,.015,0,1.208,.314,"glass");
  const plinth=new Group();
  plinth.name="sample-plinth";
  plinth.position.set(0,.558,.073);
  k.baked("bottle-tray",bottleTray,plinth);
  k.root.add(plinth);
  const present=k.slide(plinth,0,0,.215);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%3.82;
    present(ease(Math.min((phase-.08)/.85,(3.32-phase)/.90)));
  });
}

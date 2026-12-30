import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  assayBench, assayFocus, assayCrown, assayOptics, shieldPod, shieldCursor, snowConsole, snowHatch,
} from "./preclinical.generated.ts";

function pedestal(k:ProductionKit, id:"saggi"|"toss"|"freezer-campioni"){
  k.base();
  k.dockSignals(id,0,.284,.511);
  for(const z of [-.501,.501]){
    for(const x of [-.449,.449]){
      for(const dx of [-.104,0,.104])k.inset(.068,.056,.016,x+dx,.294,z,"lamp");
    }
  }
}

function ease(value:number){
  const u=Math.min(1,Math.max(0,value));
  return u*u*(3-2*u);
}

export function assayStage(k:ProductionKit,level:number){
  pedestal(k,"saggi");
  k.baked("assay-bench",assayBench).name="assay-body";
  if(level>1)k.baked("assay-crown",assayCrown).name="assay-crown";
  if(level>2)k.baked("assay-optics",assayOptics).name="assay-optics";
  const focus=new Group();
  focus.name="assay-focus";
  focus.position.set(-.164,1.177,.112);
  k.baked("assay-lens",assayFocus,focus);
  k.root.add(focus);
  const lower=k.slide(focus,0,-.205,0);
  // A soft second bounce gives the magnifier a searching gesture.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t*(.39+.063*level)%1;
    lower(ease(Math.min(phase/.37,(.94-phase)/.31))*(1-.18*ease(Math.min((phase-.38)/.09,(.60-phase)/.12))));
  });
}

export function shieldStation(k:ProductionKit){
  pedestal(k,"toss");
  k.baked("shield-pod",shieldPod).name="shield-body";
  const slider=new Group();
  slider.name="shield-slider";
  slider.position.set(-.504,.987,.237);
  k.baked("shield-cursor",shieldCursor,slider);
  k.root.add(slider);
  const move=k.slide(slider,1.008,0,0);
  // Mark the centre of each enamel tile on the way out, then glide home.
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const beat=t%3.1/.55;
    const step=Math.floor(beat);
    move(beat<4?(step+ease((beat-step)/.68))*.25:1-ease((beat-4.18)/1.32));
  });
}

export function snowChest(k:ProductionKit){
  pedestal(k,"freezer-campioni");
  k.baked("snow-console",snowConsole).name="snow-body";
  const hatch=new Group();
  hatch.name="snow-lid";
  hatch.position.set(0,1.236,.237);
  k.baked("snow-hatch",snowHatch,hatch);
  k.root.add(hatch);
  const retract=k.slide(hatch,0,0,-.411);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t%3.4;
    retract(ease(Math.min(phase/.84,(2.86-phase)/.66)));
  });
}

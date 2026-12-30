import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  dossierBody,dossierDrawer,dossierTray,dossierCrown,patentBody,patentStamp,
} from "./regulatory.generated.ts";

function pedestal(k:ProductionKit,id:"dossier"|"brevetti-desk"){
  k.base();
  k.dockSignals(id,0,.277,.505);
  for(const z of [-.49,.49])for(const x of [-.446,.446]){
    k.inset(.192,.049,.016,x,.282,z,"lamp");
  }
}

function glide(k:ProductionKit,name:string,part:typeof patentStamp,x:number,y:number,z:number){
  const group=new Group();
  group.name=name;
  group.position.set(x,y,z);
  k.baked(name,part,group);
  k.root.add(group);
  return group;
}

export function dossierArchive(k:ProductionKit,level:number){
  pedestal(k,"dossier");
  k.baked("dossier-body",dossierBody).name="dossier-body";
  if(level>1)k.baked("dossier-tray",dossierTray).name="dossier-tray";
  if(level>2)k.baked("dossier-crown",dossierCrown).name="dossier-crown";
  const drawer=k.slide(glide(k,"dossier-drawer",dossierDrawer,.304,.607,.327),0,0,.155);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const u=.5-.5*Math.cos(t*2.7);
    drawer(u*u*(3-2*u));
  });
}

export function patentDesk(k:ProductionKit){
  pedestal(k,"brevetti-desk");
  k.baked("patent-body",patentBody).name="patent-body";
  const stamp=k.slide(glide(k,"patent-stamp",patentStamp,-.39,.919,.146),0,-.094,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // Quick double impression with a longer pause between grants.
    const beat=t%1.85;
    const hit=beat<.73?beat/.73:Math.min(1,(beat-.73)/.44);
    stamp(Math.sin(hit*Math.PI)**2);
  });
}

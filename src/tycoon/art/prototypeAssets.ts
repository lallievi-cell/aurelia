import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { ideaTable, frugalModel, swiftModel, comparisonDial, costPointer } from "./prototype.generated.ts";

export function prototypeBench(k:ProductionKit){
  k.base(1.66,1.16);
  k.baked("idea-table",ideaTable).name="proto-body";
  k.dockSignals("banco-prototipi",0,.364,.49);
  // The two options have matching status strips on both drawer faces.
  for(const z of [-.536,.536])for(const x of [-.473,.473]){
    k.inset(.201,.032,.021,x,.412,z,"lamp");
  }
  const lifts=[frugalModel,swiftModel].map((model,index)=>{
    const holder=new Group();
    holder.name=index?"proto-gold":"proto-mint";
    holder.position.set(index?.375:-.375,1.026,-.018);
    k.baked(holder.name,model,holder);
    k.root.add(holder);
    return k.slide(holder,0,.138,0);
  });
  // Alternate which option is presented. Neither is chosen by the artwork.
  k.setMotion((activity,t)=>{
    if(activity!=="working")return;
    const raised=.5-.5*Math.cos(t*2.7);
    lifts[0](1-raised);
    lifts[1](raised);
  });
}

export function projectComparator(k:ProductionKit){
  k.base(1.52,1.10);
  k.baked("comparison-dial",comparisonDial).name="comparator-body";
  k.dockSignals("comparatore",0,.398,.487);
  k.inset(.396,.02,.119,0,.905,.341,"lamp");
  // Mark both ends of the scale even with the controls facing away.
  for(const face of [-1,1])for(const x of [-.584,.584]){
    k.inset(.044,.109,.015,x,1.024,-.089+face*.267,"lamp");
  }
  const needle=new Group();
  needle.name="price-pointer";
  needle.position.x=-.416;
  k.baked("cost-pointer",costPointer,needle);
  k.root.add(needle);
  const sweep=k.slide(needle,.832,0,0);
  k.setMotion((activity,t)=>{
    if(activity==="working")sweep(.5-.5*Math.cos(2.7*t));
  });
}

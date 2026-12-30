import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { pwBody, pwWave, pwBubbles, wfiBody, wfiWave, wfiBubbles } from "./water.generated.ts";

export function waterLoop(k:ProductionKit,hot:boolean){
  const id=hot?"wfi":"pw";
  k.base();
  k.dockSignals(id,0,.289,.515);
  for(const z of [-.516,.516])for(const x of [-.446,.446]){
    for(const delta of [-.099,0,.099])k.inset(.064,.056,.014,x+delta,.289,z,"lamp");
  }
  k.baked(id+"-shell",hot?wfiBody:pwBody).name=id+"-body";

  function float(name:string,part:typeof pwWave,travel:number){
    const group=new Group();
    group.name=id+"-"+name;
    k.baked(group.name,part,group);
    k.root.add(group);
    return k.slide(group,0,travel,0);
  }
  const swell=float("wave",hot?wfiWave:pwWave,hot?.113:.156);
  const rise=float("bubbles",hot?wfiBubbles:pwBubbles,hot?.079:.122);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const phase=t*(hot?4.7:3.3);
    swell(.5-.5*Math.cos(phase));
    rise(.5-.5*Math.cos(phase*1.5));
  });
}

import { registerDiningChair } from "./diningChair.ts";
import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  wingFrame,sofaFrame,sofaSeat,loungeSeat,loungeFoot,loungePillow,readingNook,
  canteenTable,canteenChair,tomatoSalad,sunnyEgg,canteenCounter,canteenTray,coffeeKiosk,coffeeCarriage,
} from "./leisure.generated.ts";

function part(k:ProductionKit,key:string,data:typeof loungeFoot,x=0,y=0,z=0){
  const piece=k.baked(key,data);
  piece.name=key;
  piece.position.set(x,y,z);
  return piece;
}

function feet(k:ProductionKit,width:number){
  for(const x of [-width,width])for(const z of [-.274,.274])part(k,"lounge-foot",loungeFoot,x,0,z);
}

export function welfareArmchair(k:ProductionKit){
  part(k,"lounge-armchair",wingFrame);
  part(k,"armchair-seat",loungeSeat);
  part(k,"lounge-pillow",loungePillow,-.192,.458,-.151).rotation.z=.15;
  feet(k,.384);
  for(const side of [-1,1])k.inset(.022,.106,.009,side*.436,.42,.408,"gold");
}

export function readingCorner(k:ProductionKit){
  welfareArmchair(k);
  part(k,"reading-nook",readingNook);
}

export function welfareSofa(k:ProductionKit){
  part(k,"lounge-sofa",sofaFrame);
  feet(k,.746);
  for(const side of [-1,1]){
    part(k,"sofa-seat",sofaSeat,.37*side);
    part(k,"lounge-pillow",loungePillow,.522*side,.452,-.117).rotation.z=-.13*side;
  }
}

export function welfareTable(k:ProductionKit){
  part(k,"canteen-table",canteenTable);
  for(const side of [-1,1])for(const x of [-.36,.36]){
    const yaw=side===1?0:Math.PI;
    const chair=part(k,"canteen-chair",canteenChair,x,0,side*.64);
    chair.rotation.y=yaw;
    registerDiningChair(k.root,chair);
    const salad=x*side>0;
    part(k,salad?"tomato-salad":"sunny-egg",salad?tomatoSalad:sunnyEgg,x,.698,side*.165).rotation.y=yaw;
  }
}

function carriage(k:ProductionKit,key:string,data:typeof coffeeCarriage,y:number,z:number){
  const group=new Group();
  group.name=key;
  group.position.set(0,y,z);
  k.baked(key,data,group);
  k.root.add(group);
  return group;
}

export function welfareCounter(k:ProductionKit){
  part(k,"canteen-counter",canteenCounter);
  k.dockSignals("bancone-mensa",0,.459,.346);
  const serve=k.slide(carriage(k,"canteen-tray",canteenTray,.861,-.114),0,0,.319);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    // Ease the plate forward, pause at handover, then retract along the runners.
    const u=.5-.5*Math.cos(t*2.35);
    serve(u*u*(3-2*u));
  });
}

export function welfareCoffee(k:ProductionKit){
  part(k,"coffee-kiosk",coffeeKiosk);
  k.dockSignals("caffe",0,.704,.287);
  const press=k.slide(carriage(k,"coffee-carriage",coffeeCarriage,.451,.395),0,-.085,0);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    const u=Math.min(1,(1-Math.cos(t*2.95))*.76);
    press(u*u*(3-2*u));
  });
}

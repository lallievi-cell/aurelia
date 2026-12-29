import { ScenicView } from "./scenicView.ts";
import * as THREE from "three";
import { Masonry, ring, type Point } from "./scenicMesh.ts";
import { createLakesideVillage } from "./lakesideVillage.ts";
import { createLakefront } from "./lakefront.ts";
import { createBelvedere } from "./belvedere.ts";

const cream=0xffecc9, coral=0xd64b38, iron=0x284652, brass=0xffb636;
const seaLevel=-2.23;

/** Cliff strata share an irregular outline. Each skerry has a pale tide line,
 * cooler vertical rock faces and sunlit turf above the spray line. */
function headland(x:number,z:number,r:number,h:number,beacon=false){
  const m=new Masonry();
  const rock=(cx:number,cz:number,radius:number,height:number,green:boolean)=>{
    const phases=ring(cx,0,cz,1,13).map(([u,,v],i)=>{
      const a=1+.088*Math.sin(i*12.98+cx)+.068*Math.cos(i*3.1+cz);
      return [(u-cx)*a,(v-cz)*a*.88];
    });
    const layers=[
      [1.32,0,0x68c8c0],[1.17,.009,0x9fe5d6],[1.08,.018,0xf5ffed],
      [1.015,.022,0x789da2],[.98,.12,0x6a8083],[.85,.57,0xa1917d],
      [.74,.83,0xc0ad8e],[.7,.95,green?0x648756:0xc2b190],
      [.61,1,green?0x91b965:0xd9c8a9]
    ];
    let prev:Point[]=[];
    for(const [scale,y,color] of layers){
      const current:Point[]=phases.map(([u,v])=>[cx+u*radius*scale,y*height,cz+v*radius*scale]);
      if(prev.length)m.band(color,prev,current,.86);
      prev=current;
    }
    for(let i=1;i<prev.length-1;i++)m.face(green?0x8db352:0xd0bf9d,prev[0],prev[i],prev[i+1]);
  };
  rock(0,0,r,h,true);
  rock(r*.79,r*.55,r*.33,h*.44,false);
  rock(-r*.96,r*.25,r*.27,h*.32,false);
  rock(r*.74,-r*.73,r*.44,h*.66,true);
  for(const [dx,dz,size] of [[-.36,.09,1],[-.29,-.19,.79],[.23,-.27,.68],[.39,-.08,.83]]){
    const u=dx*r,v=dz*r,a=size*r*.18;
    m.drum(u,h,v,.16*a,1.15*a,0x7f5741);
    m.drum(u,h+.6*a,v,.49*a,1.43*a,0x236859,.79*a,8);
    m.drum(u,h+2.03*a,v,.79*a,1.84*a,0x4f9651,.12*a,8);
  }
  if(beacon){
    m.drum(0,h,0,1.94,.39,0xd3c2a2,1.94,16);
    for(let i=0;i<5;i++){
      m.drum(0,h+.39+i*1.27,0,1.44-i*.1,1.27,i%2?coral:cream,1.34-i*.1,16);
    }
    m.drum(0,h+6.74,0,1.01,.36,iron,1.35,16);
    m.drum(0,h+7.10,0,.81,1.30,brass,.81,12);
    m.drum(0,h+7.62,0,1.3,.09,iron,1.3,16);
    for(const [u,,v] of ring(0,0,0,1.22,8))m.drum(u,h+7.1,v,.041,.58,iron,.041,5);
    for(const [u,,v] of ring(0,0,0,.8,6))m.drum(u,h+7.1,v,.056,1.3,iron,.056,5);
    m.drum(0,h+8.4,0,1.11,.92,coral,.25,12);
    m.drum(0,h+9.32,0,.12,.48,brass);
    m.box(-.38,h+.39,1.28,.76,1.43,.19,iron);
    m.box(-.21,h+3.26,1.16,.42,.67,.13,iron);
    m.box(1.11,h+3.26,-.21,.14,.67,.42,iron);
  }
  const mesh=m.mesh();
  mesh.position.set(x,seaLevel,z);
  mesh.name=beacon?"aurelia-faro":"aurelia-scoglio";
  return mesh;
}

function ferry(){
  const m=new Masonry();
  const hull=(y:number,r:number):Point[]=>[
    [-1*r,y,-2.8*r],[-1.09*r,y,1.6*r],[-.64*r,y,2.52*r],[0,y,3.05*r],
    [.64*r,y,2.52*r],[1.09*r,y,1.6*r],[1*r,y,-2.8*r]
  ];
  const deck=hull(.88,1);
  m.band(0x14435b,hull(-.1,.78),hull(.57,.98));
  m.band(coral,hull(.57,.98),deck);
  for(let i=1;i<deck.length-1;i++)m.face(cream,deck[0],deck[i],deck[i+1]);
  m.box(-.89,.88,-2.27,1.78,.42,3.76,cream);
  m.box(-.85,1.3,-2.17,1.70,.57,3.58,0x256783);
  m.box(-.98,1.87,-2.34,1.96,.14,3.92,cream);
  for(const u of [-.86,.86])for(let i=0;i<5;i++)m.box(u-.046,1.3,-2.14+i*.86,.092,.57,.11,cream);
  m.drum(0,2.01,-1.37,.32,.67,coral);
  m.drum(0,2.68,-1.37,.34,.19,iron);
  m.drum(0,2.01,.47,.055,1.34,iron);
  m.face(brass,[0,3.34,.47],[0,2.99,.47],[0,3.17,-.37]);
  m.face(brass,[0,3.34,.47],[0,3.17,-.37],[0,2.99,.47]);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const dz=-i*2.15, dx=(1.03+.49*i)*side;
      const a:Point=[dx,.008,dz],b:Point=[dx+.47*side,.008,dz-2.12],c:Point=[dx-.14*side,.008,dz-1.42];
      m.face(i===0?0xc2fbeb:0x79d6d3,a,side===1?b:c,side===1?c:b);
    }
  }
  const ship=m.mesh();
  ship.name="aurelia-battello";
  return ship;
}

/** Constant speed on a rounded rectangle parallel to the shore.
 * 47 units from the inner rectangle keeps the wake beyond the pier and reef. */
export function ferryPose(w:number,d:number,distance:number){
  const a=w/2+3,b=d/2+3,r=47,turn=Math.PI*r/2;
  const length=4*(a+b+turn);
  let t=((distance%length)+length)%length;
  for(let side=0;side<4;side++){
    const angle=Math.PI*side/2, c=Math.cos(angle),s=Math.sin(angle);
    const across=side%2?b:a, along=side%2?a:b;
    if(t<2*along){
      return {x:c*(across+r)-s*(t-along),z:s*(across+r)+c*(t-along),yaw:-angle,length};
    }
    t-=2*along;
    if(t<turn){
      const theta=angle+t/r;
      return {x:c*across-s*along+r*Math.cos(theta),z:s*across+c*along+r*Math.sin(theta),yaw:-theta,length};
    }
    t-=turn;
  }
  return {x:a+r,z:-b,yaw:0,length};
}

export function createRiviera(w:number,d:number){
  const root=new THREE.Group();
  root.name="aurelia-riviera";
  const ship=ferry();
  const districts=[
    createLakesideVillage(w,d),createLakefront(w,d),createBelvedere(w,d),
    headland(-w/2-25,d/2+30,5.25,2.8,true),
    headland(w/2+30,-d/2-25,5.8,4.7),
    headland(w/2+23,-d/2-31,2.8,1.55),
    headland(-w/2-38,-d/2-54,13,6.7),
    headland(w/2+58,d/2+46,14,7.6),
    headland(w/2+43,d/2+54,6,3.5),
  ];
  root.add(...districts,ship);
  // Long facades have loose bounding spheres. Test their actual boxes so
  // room close-ups don't submit all the scenery on every frame.
  const bounds=districts.map(o=>new THREE.Box3().setFromObject(o));
  const view=new ScenicView();
  let distance=d*.36;
  function pose(){
    const p=ferryPose(w,d,distance);
    ship.position.set(p.x,seaLevel,p.z);
    ship.rotation.y=p.yaw;
  }
  pose();
  return {root,ship,
    advance(delta:number,reduced:boolean){
      if(delta<=0||reduced)return;
      distance+=delta*1.72;
      pose();
    },
    cull(camera:THREE.Camera){
      if(!view.changed(camera))return;
      for(let i=0;i<districts.length;i++)districts[i].visible=view.intersects(bounds[i]);
    }
  };
}

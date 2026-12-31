import { ScenicView } from "./scenicView.ts";
import * as THREE from "three";
import { Masonry, ring, type Point } from "./scenicMesh.ts";
import { createLakesideVillage } from "./lakesideVillage.ts";
import { islandCypress, islandMill, islandPine, islandShrub, keeperLanding, stampIsletMesh, wildIsletTopY } from "./shoreIslands.ts";
import { islets } from "./islets.generated.ts";
import { createLakefront } from "./lakefront.ts";
import { createBelvedere } from "./belvedere.ts";

const cream=0xffecc9, coral=0xd64b38, iron=0x284652, brass=0xffb636;
const seaLevel=-2.23;
const bendRadius=47, wakeLength=10;

interface StackSpec { dx:number; dz:number; sx:number; sy:number; sz:number; yaw:number; }

/** Sculpted Mediterranean coastal islet backed by Blender 4.0.2 assets (islets.generated.ts).
 * Keeps every islet in a single static Masonry mesh with zero extra draw calls. */
function headland(
  x:number,z:number,r:number,h:number,
  landmark?:"beacon"|"mill",yaw=0,stacks:readonly StackSpec[]=[]
){
  const beacon=landmark==="beacon",mill=landmark==="mill";
  const m=new Masonry();
  if(beacon||mill){
    // Level central plateau (y = h) + recessed +Z landing chute for the lighthouse stairs.
    stampIsletMesh(m,islets.scoglioLandmark,0,0,0,r,h,r,yaw);
  }else{
    // Organic stratified cliff with rolling sloped grassy hilltop.
    stampIsletMesh(m,islets.scoglioWild,0,0,0,r,h,r,yaw);
  }
  for(const st of stacks){
    stampIsletMesh(m,islets.seaStack,st.dx*r,0,st.dz*r,st.sx*r,st.sy*h,st.sz*r,st.yaw);
  }

  if(beacon){
    // Ground maritime pines, wind-bent cypresses, and maquis strictly clear of tower & +Z stairs.
    islandPine(m,2.10,h,-.28,.78,0.6,true);
    islandCypress(m,-2.18,h,-.55,2.45,1.4,true);
    islandCypress(m,-1.95,h,.88,1.85,2.8,true);
    islandShrub(m,1.42,h,1.25,.85,0.4);
    islandShrub(m,-1.28,h,-1.65,.78,2.2);
    keeperLanding(m,h);
    // Stone landing and two steps to the keeper's front door.
    m.drum(-.21,h+.012,.14,2.14,.017,0x537543,2.14,16);
    m.drum(0,h+.029,0,1.94,.30,0xb5a180,1.94,16);
    m.drum(0,h+.329,0,2.02,.061,0xffe6bc,2.02,16);
    m.box(0,h,2.33,1.57,.14,.56,0xcfb695);
    m.box(0,h+.14,2.13,1.45,.14,.41,0xe5cc98);
    m.box(0,h+.28,1.95,1.38,.11,.45,cream);
    for(const [u,v,t] of [[-1.42,1.85,.54],[1.68,1.74,.44],[1.34,2,.30],[-1.95,1.48,.31]]){
      islandShrub(m,u,h,v,t*1.45,u+v);
    }
    for(let i=0;i<5;i++){
      m.drum(0,h+.39+i*1.27,0,1.44-i*.1,1.27,i%2?coral:cream,1.34-i*.1,16);
    }
    m.drum(0,h+6.74,0,1.01,.36,iron,1.35,16);
    m.drum(0,h+7.10,0,1.42,.09,0x486878,1.42,16);
    m.drum(0,h+7.19,0,.84,1.19,0xffea8a,.84,12);
    m.drum(0,h+7.62,0,1.3,.09,iron,1.3,16);
    for(const [u,,v] of ring(0,0,0,1.22,8))m.drum(u,h+7.1,v,.041,.58,iron,.041,5);
    for(const [u,,v] of ring(0,0,0,.8,6))m.drum(u,h+7.1,v,.056,1.3,iron,.056,5);
    m.drum(0,h+8.36,0,1.03,.095,iron,1.16,12);
    m.drum(0,h+8.455,0,1.11,.865,coral,.25,12);
    m.drum(0,h+9.32,0,.12,.48,brass);
    m.box(0,h+.39,1.39,.96,1.57,.17,iron);
    m.box(0,h+.39,1.48,.69,1.32,.08,0x43788c);
    m.box(0,h+1.32,1.53,.39,.29,.04,0xffe8a4);
    m.box(-.23,h+.95,1.53,.09,.09,.07,brass);
    m.box(0,h+1.88,1.52,1.14,.12,.43,iron);
    for(const side of [-1,1]){
      m.box(0,h+3.26,side*1.20,.46,.68,.14,iron);
      m.box(side*1.20,h+3.26,0,.14,.68,.46,iron);
      m.box(0,h+3.4,side*1.28,.26,.38,.04,0x81b3bd);
      m.box(side*1.28,h+3.4,0,.04,.38,.26,0x81b3bd);
      m.box(0,h+3.22,side*1.20,.56,.11,.33,0xb79267);
      m.box(side*1.20,h+3.22,0,.33,.11,.56,0xb79267);
    }
  }
  if(mill){
    // Keep front rotor sweep (z > 1.2) completely clear of coastal trees.
    islandPine(m,-2.25,h,-1.35,.88,1.9,true);
    islandCypress(m,2.42,h,-.92,2.75,0.5,true);
    islandCypress(m,1.92,h,-1.85,2.05,2.1,true);
    islandShrub(m,-1.65,h,.42,.88,1.2);
    islandShrub(m,2.12,h,.35,.76,3.4);
  }
  if(!beacon&&!mill){
    const ground=(dx:number,dz:number)=>wildIsletTopY(dx*r,dz*r,r,h,yaw)-.05;
    if(r>10){
      // Broad outer Riviera islands: asymmetric coastal pine/cypress grove & maquis on sloped hills.
      islandPine(m,-.14*r,ground(-.14,-.20),-.20*r,r*.21,yaw+.4,false);
      islandPine(m,.22*r,ground(.22,.06),.06*r,r*.17,yaw+2.1,false);
      islandPine(m,-.26*r,ground(-.26,.22),.22*r,r*.14,yaw+4.0,false);
      islandCypress(m,.08*r,ground(.08,-.32),-.32*r,r*.36,yaw+1.1,false);
      islandCypress(m,-.36*r,ground(-.36,-.08),-.08*r,r*.30,yaw+2.7,false);
      islandCypress(m,.32*r,ground(.32,-.14),-.14*r,r*.28,yaw+0.3,false);
      for(const [dx,dz,sc] of [[.04,.24,1.35],[-.08,.04,1.15],[.36,.22,1.10],[-.32,-.26,1.05],[.18,-.10,1.25]] as const){
        islandShrub(m,dx*r,ground(dx,dz),dz*r,r*.08*sc,dx*9+yaw);
      }
    }else if(r>4){
      islandPine(m,-.10*r,ground(-.10,-.16),-.16*r,r*.24,yaw+.8,false);
      islandCypress(m,.22*r,ground(.22,.08),.08*r,r*.40,yaw+1.6,false);
      islandShrub(m,-.24*r,ground(-.24,.18),.18*r,r*.14,yaw+2.4);
      islandShrub(m,.06*r,ground(.06,.26),.26*r,r*.11,yaw+0.5);
    }else{
      // Tiny rocky skerry near the mill: one wind-swept pine & shrub on its sloped crest.
      islandPine(m,.02*r,ground(.02,-.04),-.04*r,r*.30,yaw+.5,false);
      islandShrub(m,-.18*r,ground(-.18,.14),.14*r,r*.22,yaw+1.9);
    }
  }
  const rotor=mill?islandMill(m,h):null;
  const mesh=m.mesh();
  rotor?.(mesh);
  mesh.position.set(x,seaLevel,z);
  mesh.name=beacon?"aurelia-faro":"aurelia-scoglio";
  return mesh;
}

/** Two tapered bow crests split around the keel. The propeller wash trails
 * between them. Each row is local Z, offset, width and tint of the next span. */
function addWake(m:Masonry){
  for(const side of [-1,1]){
    function ribbon(rows:number[][]){
      for(let i=0;i<rows.length-1;i++){
        const [z,x,w,color]=rows[i], [z2,x2,w2]=rows[i+1];
        const a:Point=[side*x,-.04,z], b:Point=[side*(x+w),-.04,z];
        const c:Point=[side*(x2+w2),-.04,z2], d:Point=[side*x2,-.04,z2];
        if(side>0)m.face(color,a,b,c,d);
        else m.face(color,b,a,d,c);
      }
    }
    ribbon([[2.55,0,.035,0xeaffef],[2.12,.33,.32,0xe4fff6],[1.34,.79,.38,0xc7f6eb],
      [.38,.94,.46,0x99dbd5],[-1.18,1.12,.38,0x76cec6],[-3.48,2.1,.05]]);
    ribbon([[-1.46,1.17,.04,0xcaf4ed],[-2.63,1.21,.38,0x9fede6],[-3.77,1.55,.47,0x79c6c6],
      [-5.16,2.23,.25,0x62b9c3],[-7.68,3.34,.03]]);
    ribbon([[-2.13,.12,.43,0xc1f2e7],[-2.97,.04,.77,0x87d5cc],[-4.24,.39,.69,0x52afbc],
      [-5.28,.64,.59,0x4ca9b9],[-7.44,1.32,.29,0x4498ae],[-wakeLength,2.1,.03]]);
    ribbon([[-4.14,.28,.04,0xc6f5eb],[-5.48,.06,.47,0x86d2d7],[-6.98,.25,.07]]);
  }
}

function ferry(){
  const m=new Masonry();
  const hull=(y:number,r:number):Point[]=>[
    [-1*r,y,-2.8*r],[-1.09*r,y,1.6*r],[-.64*r,y,2.52*r],[0,y,3.05*r],
    [.64*r,y,2.52*r],[1.09*r,y,1.6*r],[1*r,y,-2.8*r]
  ];
  const deck=hull(.88,1);
  m.band(0x14435b,hull(-.13,.78),hull(.46,.96),.58);
  m.band(coral,hull(.46,.96),hull(.76,1));
  m.band(cream,hull(.76,1),deck);
  for(let i=1;i<deck.length-1;i++)m.face(0xb6764f,deck[0],deck[i],deck[i+1]);
  m.box(-.89,.88,-2.27,1.78,.42,3.76,cream);
  m.box(-.85,1.3,-2.17,1.70,.57,3.58,0x256783);
  m.box(-.98,1.87,-2.34,1.96,.14,3.92,cream,.66);
  for(const u of [-.86,.86])for(let i=0;i<5;i++)m.box(u-.046,1.3,-2.14+i*.86,.092,.57,.11,cream);
  // Striped funnel and raised wheelhouse stay legible in the map overview.
  m.drum(0,2.01,-1.26,.53,.17,iron,.46);
  m.drum(0,2.18,-1.26,.41,.62,coral,.37);
  m.drum(0,2.8,-1.26,.37,.15,cream);
  m.drum(0,2.95,-1.26,.4,.19,iron);
  m.box(-.68,2.01,.23,1.36,.41,1.02,0x1f5868);
  m.box(-.76,2.42,.15,1.52,.14,1.18,coral);
  for(const side of [-1,1]){
    m.box(.63*side-.06,2.01,1.19,.12,.41,.12,cream);
    m.box(.68*side-.04,.88,1.6,.08,.28,.72,cream);
  }
  m.drum(0,2.56,.74,.055,1.05,iron);
  m.face(brass,[0,3.61,.74],[0,3.04,.74],[0,3.37,-.43]);
  m.face(brass,[0,3.61,.74],[0,3.37,-.43],[0,3.04,.74]);
  const firstWake=m.positions.length;
  addWake(m);
  const ship=m.mesh();
  // Pre-bend the wake along the turning circle. Only one scalar changes
  // during travel. No per-frame vertex writes, second mesh or render pass.
  const turned=new Float32Array(m.positions.length);
  for(let i=firstWake;i<turned.length;i+=3){
    const x=m.positions[i],z=m.positions[i+2];
    if(z>=-2)continue;
    const distance=z+2, theta=distance/bendRadius;
    turned[i]=(bendRadius+x)*(Math.cos(theta)-1);
    turned[i+2]=(bendRadius+x)*Math.sin(theta)-distance;
  }
  ship.geometry.morphTargetsRelative=true;
  ship.geometry.morphAttributes.position=[new THREE.BufferAttribute(turned,3)];
  ship.updateMorphTargets();
  ship.name="aurelia-battello";
  return ship;
}

/** Constant speed on a rounded rectangle parallel to the shore.
 * 47 units from the inner rectangle keeps the wake beyond the pier and reef. */
export function ferryPose(w:number,d:number,distance:number){
  const a=w/2+3,b=d/2+3,r=bendRadius,turn=Math.PI*r/2;
  const length=4*(a+b+turn);
  let t=((distance%length)+length)%length;
  for(let side=0;side<4;side++){
    const angle=Math.PI*side/2, c=Math.cos(angle),s=Math.sin(angle);
    const across=side%2?b:a, along=side%2?a:b;
    if(t<2*along){
      const bend=Math.max(0,1-t/wakeLength)**2;
      return {x:c*(across+r)-s*(t-along),z:s*(across+r)+c*(t-along),yaw:-angle,length,bend};
    }
    t-=2*along;
    if(t<turn){
      const theta=angle+t/r;
      const bend=1-Math.max(0,1-t/wakeLength)**2;
      return {x:c*across-s*along+r*Math.cos(theta),z:s*across+c*along+r*Math.sin(theta),yaw:-theta,length,bend};
    }
    t-=turn;
  }
  return {x:a+r,z:-b,yaw:0,length,bend:1};
}

export function createRiviera(w:number,d:number){
  const root=new THREE.Group();
  root.name="aurelia-riviera";
  const ship=ferry();
  const mill=headland(w/2+28,-d/2-25,5.8,4.7,"mill",0.25,[
    {dx:-.82,dz:-.46,sx:.30,sy:.52,sz:.28,yaw:1.1},
    {dx:.78,dz:.42,sx:.24,sy:.38,sz:.25,yaw:3.4},
  ]);
  const districts=[
    createLakesideVillage(w,d),createLakefront(w,d),createBelvedere(w,d),
    headland(-w/2-25,d/2+30,5.25,2.8,"beacon",0,[
      {dx:.78,dz:-.54,sx:.32,sy:.48,sz:.30,yaw:0.8},
      {dx:-.82,dz:-.20,sx:.26,sy:.36,sz:.24,yaw:2.6},
    ]),
    mill,
    headland(w/2+23,-d/2-31,2.8,1.55,undefined,1.4,[
      {dx:.88,dz:.32,sx:.36,sy:.52,sz:.32,yaw:0.4},
    ]),
    headland(-w/2-43,-d/2-59,13,6.7,undefined,0.6,[
      {dx:.88,dz:.38,sx:.26,sy:.52,sz:.24,yaw:1.7},
      {dx:-.92,dz:-.22,sx:.22,sy:.40,sz:.21,yaw:3.9},
      {dx:.32,dz:-.86,sx:.24,sy:.46,sz:.23,yaw:5.1},
    ]),
    headland(w/2+58,d/2+46,14,7.6,undefined,2.3,[
      {dx:-.88,dz:.36,sx:.25,sy:.48,sz:.24,yaw:0.9},
      {dx:.84,dz:-.42,sx:.28,sy:.54,sz:.25,yaw:2.8},
      {dx:-.28,dz:-.86,sx:.22,sy:.38,sz:.20,yaw:4.7},
    ]),
    headland(w/2+43,d/2+54,6,3.5,undefined,4.2,[
      {dx:.84,dz:.46,sx:.32,sy:.48,sz:.30,yaw:1.3},
      {dx:-.82,dz:-.36,sx:.26,sy:.40,sz:.24,yaw:3.6},
    ]),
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
    ship.morphTargetInfluences![0]=p.bend;
    const wind=(distance-d*.36)*.38;
    mill.morphTargetInfluences![0]=Math.cos(wind)-1;
    mill.morphTargetInfluences![1]=Math.sin(wind);
  }
  pose();
  return {root,ship,mill,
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

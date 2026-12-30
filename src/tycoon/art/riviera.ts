import { ScenicView } from "./scenicView.ts";
import * as THREE from "three";
import { Masonry, ring, type Point } from "./scenicMesh.ts";
import { createLakesideVillage } from "./lakesideVillage.ts";
import { islandMill, islandPine, keeperLanding } from "./shoreIslands.ts";
import { createLakefront } from "./lakefront.ts";
import { createBelvedere } from "./belvedere.ts";

const cream=0xffecc9, coral=0xd64b38, iron=0x284652, brass=0xffb636;
const seaLevel=-2.23;
const bendRadius=47, wakeLength=10;

/** Cliff strata share an irregular outline. Each skerry has a pale tide line,
 * cooler vertical rock faces and sunlit turf above the spray line. */
function headland(x:number,z:number,r:number,h:number,landmark?:"beacon"|"mill"){
  const beacon=landmark==="beacon",mill=landmark==="mill";
  const m=new Masonry();
  const rock=(cx:number,cz:number,radius:number,height:number,green:boolean)=>{
    const phases=ring(cx,0,cz,1,13).map(([u,,v],i)=>{
      const a=1+.088*Math.sin(i*12.98+cx)+.068*Math.cos(i*3.1+cz);
      return [(u-cx)*a,(v-cz)*a*.88];
    });
    // Breakers wrap the same irregular silhouette as the rock. Keep the
    // fringe narrow even on the large outer islands, with gaps between crests.
    const fringe=Math.min(.39,1.28/radius);
    const layers=[
      [1+fringe,-.045,0x389da7],[1+.64*fringe,-.03,0x49b8b7],[1+.31*fringe,0,0x87d9cd],
      [1,.02,0xc0ebe0],[.98,.12*height,0x637b7c],[.85,.57*height,0xa1917d],
      [.74,.83*height,0xc0ad8e],[.7,.95*height,green?0x648756:0xc2b190],
      [.61,height,green?0x91b965:0xd9c8a9]
    ];
    let prev:Point[]=[];
    for(const [scale,y,color] of layers){
      const current:Point[]=phases.map(([u,v],i)=>{
        // Uneven bedding, with level tide and turf for the wave and tower.
        const rough=y>.05*height&&y<height ? Math.min(.09,.5*(1-y/height)) : 0;
        const tilt=rough*height*Math.sin(i*1.63+cx+scale*9);
        return [cx+u*radius*scale,y+tilt,cz+v*radius*scale];
      });
      if(prev.length)m.band(color,prev,current,.86);
      prev=current;
    }
    for(let i=1;i<prev.length-1;i++)m.face(green?0x8db352:0xd0bf9d,prev[0],prev[i],prev[i+1]);
    const surf=(i:number,offset:number):Point=>{
      const [u,v]=phases[i%phases.length],scale=radius*(1+fringe*offset);
      return [cx+u*scale,.008+.0007*radius,cz+v*scale];
    };
    for(let i=Math.floor(radius)%3;i<phases.length-1;i+=3){
      const tip=surf(i+1,.32);
      m.face(0xe4fff6,surf(i,.74),surf(i+1,.58),tip);
      m.face(0xa6ece1,tip,surf(i+1,.58),surf(i+2,.85));
    }
  };
  rock(0,0,r,h,true);
  rock(r*.79,r*.55,r*.33,h*.44,false);
  rock(-r*.96,r*.25,r*.27,h*.32,false);
  rock(r*.74,-r*.73,r*.44,h*.66,true);
  const grove=beacon?[[-.47,-.02,1],[.39,-.28,.63]]:
    mill?[[-.40,-.22,.84],[.41,-.16,.71]]:
    r>10?[[-.36,.09,.65],[-.29,-.19,.79],[.25,-.27,.66]]:
    r>4?[[-.06,.21,.79],[.35,.04,.45]]:[];
  for(const [dx,dz,size] of grove){
    const u=dx*r,v=dz*r,a=size*r*.18;
    // Small evergreen shadow lying on the turf, away from the sun.
    const shade=ring(u-a*.24,h+.009,v+a*.19,a*.67,8);
    for(let i=0;i<8;i++)m.face(0x567d40,[u,h+.009,v],shade[i],shade[(i+1)%8]);
    m.drum(u,h,v,.16*a,1.15*a,0x7f5741);
    m.drum(u,h+.6*a,v,.49*a,1.43*a,0x236859,.79*a,8);
    m.drum(u,h+2.03*a,v,.79*a,1.84*a,0x4f9651,.12*a,8);
  }
  if(beacon){
    islandPine(m,2.48,h,.1,.79);
    keeperLanding(m,h);
    // Stone landing and two steps to the keeper's front door.
    m.drum(-.21,h+.012,.14,2.14,.017,0x537543,2.14,16);
    m.drum(0,h+.029,0,1.94,.30,0xb5a180,1.94,16);
    m.drum(0,h+.329,0,2.02,.061,0xffe6bc,2.02,16);
    m.box(0,h,2.33,1.57,.14,.56,0xcfb695);
    m.box(0,h+.14,2.13,1.45,.14,.41,0xe5cc98);
    m.box(0,h+.28,1.95,1.38,.11,.45,cream);
    for(const [u,v,t] of [[-1.42,1.85,.54],[1.68,1.74,.44],[1.34,2,.30],[-1.95,1.48,.31]]){
      m.drum(u,h,v,t,.52*t,0x428354,t*.87,7);
      m.drum(u,h+.52*t,v,.87*t,.62*t,0x82b046,t*.37,7);
      m.drum(u+.08,h+1.14*t,v,t*.22,t*.21,brass,t*.26,5);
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
  if(!beacon&&!mill){
    if(r>4){
      islandPine(m,-.12*r,h,-.26*r,r*.24);
      islandPine(m,.23*r,h,.03*r,r*.17);
    }else{
      islandPine(m,.05,h,.03,r*.295);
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
  const mill=headland(w/2+28,-d/2-25,5.8,4.7,"mill");
  const districts=[
    createLakesideVillage(w,d),createLakefront(w,d),createBelvedere(w,d),
    headland(-w/2-25,d/2+30,5.25,2.8,"beacon"),
    mill,
    headland(w/2+23,-d/2-31,2.8,1.55),
    headland(-w/2-43,-d/2-59,13,6.7),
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

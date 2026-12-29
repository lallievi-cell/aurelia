import * as THREE from "three";
import { Masonry, ring, type Point } from "./scenicMesh.ts";
import type { AvenueSession } from "./avenueMotion.ts";
import { createCampusVan, createRivieraCar } from "./campusVan.ts";
import { setEntranceService } from "./exteriorArchitecture.ts";
import { treeShade } from "./park.ts";

const ink=0x203c51,ivory=0xffefcb,amber=0xf5a220,lagoon=0x098685;
const roadLevel=-.16;

function landing(z:number){
  const m=new Masonry(),lights=new Masonry();
  // Sloped landings join the plinth and the outer walk to the lower asphalt.
  for(const s of [-1,1]){
    const height=s===1?-.124:.012;
    function ramp(x:number,w:number,start:number,end:number,color:number,raise=0){
      const edge=(dx:number,depth:number):Point=>[x+dx*w,height+(roadLevel+.003-height)*(3.45-depth)/.75+raise,s*depth];
      m.face(color,edge(-s*.5,start),edge(-s*.5,end),edge(s*.5,end),edge(s*.5,start));
    }
    ramp(0,5.75,2.7,3.45,0xcfc3ae);
    ramp(0,5.72,2.76,2.97,0xe39c42,.006);
    for(let i=-6;i<=6;i++)ramp(i*.435,.23,2.81,2.915,ivory,.012);
    const x=-s*2.59,depth=s*3.58;
    m.drum(x,height,depth,.16,.17,ink,.12);
    m.drum(x,height+.17,depth,.053,1.52,ink,.038);
    for(let i=0;i<3;i++)m.drum(x,height+.32+i*.24,depth,.056,.12,ivory);
    m.box(x,height+1.23,depth,.105,.69,.69,ivory);
    m.box(x,height+1.26,depth,.112,.63,.63,0x196499);
    for(const dir of [-1,1]){
      const a=height+1.32;
      const point=(y:number,v:number):Point=>[x+dir*.058,y,depth+v*dir];
      m.face(ivory,point(a,-.264),point(a+.51,0),point(a,.264));
      const mark=(y:number,v:number,h:number,w:number)=>m.box(x+dir*.061,a+y,depth+v*dir,.012,h,w,ink);
      mark(.31,0,.068,.068);mark(.12,0,.17,.061);
      for(const k of [-1,1]){
        mark(.065,k*.045,.072,.054);mark(.022,k*.083,.045,.054);
        mark(.171,k*.06,.047,.064);
      }
    }
    m.drum(x,height+1.92,depth,.085,.064,ink);
    lights.drum(x,height+1.98,depth,.093,.132,0xffffff,.07);
  }
  const base=m.mesh(),signal=lights.mesh();
  base.position.z=signal.position.z=z;
  return {base,signal};
}

/** A visitor in a saffron windbreaker. The local limb pivots stay at the
 * shoulders, hips and knees. Shoes follow the swing of the lower leg. */
function visitor(){
  const root=new THREE.Group(),coat=new Masonry(),skin=0xc78055,red=0xe05a37;
  const oval=(y:number,rx:number,rz:number,z=0)=>ring(0,y,0,1,10).map(([a,b,c]):Point=>[a*rx,b,c*rz+z]);
  const loft=(part:Masonry,color:number,...sections:[number,number,number,number?][])=>{
    let last=oval(...sections[0]);
    for(const section of sections.slice(1)){
      const next=oval(...section);
      part.band(color,last,next,.84);last=next;
    }
    for(let i=1;i<last.length-1;i++)part.face(color,last[0],last[i],last[i+1]);
  };
  loft(coat,ink,[.375,.108,.075],[.485,.14,.106]);
  loft(coat,amber,[.445,.164,.125],[.55,.16,.112],[.745,.182,.119],[.82,.095,.073]);
  coat.box(0,.448,.119,.021,.323,.012,ivory);
  coat.drum(0,.769,0,.111,.066,lagoon,.117);
  loft(coat,skin,[.815,.077,.077,.032],[.867,.147,.117,.038],[1.028,.16,.145,.024],[1.1,.12,.105]);
  loft(coat,0x4a2d24,[.856,.135,.087,-.066],[1.012,.171,.144,-.028],[1.078,.155,.145]);
  coat.drum(0,1.018,0,.178,.065,lagoon,.166);
  coat.drum(0,1.082,0,.166,.074,lagoon,.097);
  coat.drum(0,1.155,0,.036,.012,amber);
  coat.box(0,1.017,.153,.31,.024,.15,lagoon);
  coat.box(0,.556,-.139,.272,.219,.122,red);
  coat.box(0,.607,-.198,.22,.076,.027,ivory);
  coat.box(0,.637,-.218,.069,.061,.018,lagoon);
  for(const side of [-1,1]){
    coat.box(side*.066,.947,.16,.026,.037,.023,ink);
    coat.box(side*.118,.577,.089,.031,.2,.018,red);
  }
  const body=coat.mesh();root.add(body);
  const arms=new Masonry(),leg=new Masonry(),shin=new Masonry();
  loft(arms,amber,[-.27,.048,.045,.088],[-.182,.056,.06,.016],[0,.069,.071],[.041,.034,.04]);
  arms.drum(0,-.331,.101,.047,.073,skin,.044);
  arms.drum(0,-.275,.088,.05,.024,lagoon);
  loft(leg,ink,[-.222,.056,.058],[-.07,.064,.071],[.02,.054,.064]);
  loft(shin,0x2d516c,[-.18,.048,.052],[0,.057,.058]);
  shin.box(0,-.21,.029,.105,.056,.176,ivory);
  shin.box(0,-.18,.027,.109,.045,.163,red);
  const limbs=[arms.mesh(),leg.mesh(),shin.mesh()];
  const pairs=[-1,1].map((s,i)=>{
    const [arm,thigh,knee]=i===0?limbs:limbs.map(m=>m.clone());
    arm.position.set(.187*s,.735,0);arm.rotation.z=s*.07;
    thigh.position.set(.072*s,.445,0);knee.position.y=-.208;
    thigh.add(knee);root.add(thigh,arm);
    return {arm,thigh,knee};
  });
  const shade=new THREE.Mesh(treeShade(),new THREE.MeshBasicMaterial({color:0x182535,transparent:true,vertexColors:true,depthWrite:false}));
  shade.position.y=.006;shade.scale.set(.73,1,.62);root.add(shade);
  function pose(phase:number,walking:boolean){
    const step=walking?Math.sin(phase):0;
    body.position.y=.018*step*step;
    body.rotation.y=step*.079;
    pairs.forEach(({arm,thigh,knee},i)=>{
      const swing=i===0?step:-step;
      arm.rotation.x=.36*swing-.06;
      // Negative X rotation brings a hanging leg forward (+Z).
      thigh.rotation.x=-swing*.445;
      knee.rotation.x=walking?Math.max(0,Math.cos(phase)*(i===0?1:-1))*.46:0;
    });
  }
  return {root,pose};
}

export function createAvenue(w:number,d:number,entrance:THREE.Group,session:AvenueSession){
  const root=new THREE.Group();
  root.name="aurelia-avenue";
  const motion=session.site(w,d),z=motion.road.roadZ;
  const van=createCampusVan(),car=createRivieraCar(),person=visitor(),crossing=landing(z);
  root.add(van.root,car.root,person.root,crossing.base,crossing.signal);
  function pose(){
    const frame=motion.snapshot();
    for(const vehicle of [van,car]){
      const v=vehicle===van?frame.van:frame.car;
      vehicle.root.position.set(v.x,roadLevel,v.z);
      vehicle.root.rotation.y=v.yaw;
      vehicle.pose(v.distance,v.steering,v.brake,vehicle===van&&frame.service);
    }
    const p=frame.pedestrian;
    const ramp=THREE.MathUtils.clamp((Math.abs(p.z-z)-2.7)/.75,0,1);
    const y=THREE.MathUtils.lerp(-.137,p.z < z ? .018 : -.118,ramp);
    person.root.position.set(p.x,y,p.z);
    person.root.rotation.y=p.yaw;
    person.pose(p.steps,p.walking);
    crossing.signal.material.color.setHex(p.walking?0xffab27:0x644337);
    setEntranceService(entrance,frame.lift,frame.service||frame.pending);
    return frame;
  }
  let frame=pose();
  return {root,roadZ:z,
    advance(delta:number){motion.advance(delta);frame=pose();},
    evidence(){return frame;},
  };
}

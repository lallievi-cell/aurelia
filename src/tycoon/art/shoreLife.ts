import * as THREE from "three";
import { Masonry, type Point } from "./scenicMesh.ts";
import { LAKE_LEVEL } from "./lakeReflections.ts";
import { ScenicView } from "./scenicView.ts";
import { createPromenadeWalkers } from "./shoreWalkers.ts";

const ivory=0xfff7dc,rail=0x143a50,teak=0xe6a45e;
const tau=Math.PI*2;

/** Small touring dinghies. The deck follows the shear of the hull and both
 * sails have a curved belly. The wash stays in the same draw as the hull. */
export function sailingDinghy(port:boolean){
  const m=new Masonry(),stripe=port?0xf05742:0x1289aa,accent=port?0xffba39:0x5ddbbb;
  const hull=(y:number,r:number):Point[]=>[
    [-.49*r,y,-1.92*r],[-.83*r,y,-.92*r],[-.84*r,y,.27*r],[-.58*r,y,1.22*r],
    [0,y+.17,2.2*r],[.58*r,y,1.22*r],[.84*r,y,.27*r],[.83*r,y,-.92*r],[.49*r,y,-1.92*r]
  ];
  const deck=hull(.54,1);
  m.band(rail,hull(-.13,.77),hull(.14,.94));
  m.band(stripe,hull(.14,.94),hull(.45,1));
  m.band(ivory,hull(.45,1),deck);
  for(let i=1;i<deck.length-1;i++)m.face(teak,deck[0],deck[i],deck[i+1]);
  m.box(0,.545,-.66,1.19,.06,1.86,rail);
  m.box(0,.605,-.66,.94,.02,1.65,0x844838);
  for(const z of [-1.23,-.18])m.box(0,.625,z,1.18,.07,.22,ivory);
  m.drum(0,.54,.32,.052,4.35,rail,.035,6);
  m.box(0,1.17,-.66,.069,.076,2.02,teak);
  for(const jib of [false,true]){
    const shape=(v:number,u:number):Point=>{
      const w=(1-v)*u,full=Math.sin(u*Math.PI)*(1-v);
      return [(port?1:-1)*(.36*full+.16*w),1.22+(jib?2.77:3.47)*v+(jib?-.37:.08)*w,
        .32+(jib?.08:-.068)+(jib?1.67:-1.91)*w];
    };
    const bands=jib?[ivory,accent,ivory]:[stripe,ivory,accent,ivory,stripe,ivory];
    for(let i=0;i<bands.length;i++)for(let j=0;j<4;j++){
      const a=shape(i/bands.length,j/4),b=shape(i/bands.length,(j+1)/4);
      const c=shape((i+1)/bands.length,(j+1)/4),d=shape((i+1)/bands.length,j/4);
      if(i===bands.length-1){m.face(bands[i],a,b,c);m.face(bands[i],b,a,c);}
      else{m.face(bands[i],a,b,c,d);m.face(bands[i],b,a,d,c);}
    }
  }
  m.face(stripe,[0,4.86,.32],[0,4.59,.32],[.16,4.81,-.44]);
  m.face(stripe,[0,4.59,.32],[0,4.86,.32],[.16,4.81,-.44]);
  for(const side of [-1,1]){
    const p=(x:number,z:number):Point=>[x*side,.034,z];
    const strip=(a:Point,b:Point,c:Point,color:number)=>side===1?m.face(color,a,b,c):m.face(color,a,c,b);
    strip(p(.1,2.11),p(1.34,-1.56),p(.91,-.76),0x92e4d8);
    strip(p(.1,2.11),p(.91,-.76),p(.63,.24),0xfffce9);
    strip(p(.78,-1.17),p(1.75,-3.38),p(1.18,-2.36),0xc4f0e2);
    strip(p(.12,-1.38),p(.85,-3.43),p(.18,-2.42),0x58bcbf);
  }
  const boat=m.mesh();
  boat.name=port?"aurelia-vela-corallo":"aurelia-vela-azzurra";
  return boat;
}

/** Two straight reaches and two half circles, with a continuous tangent at
 * the buoys. Keep the whole boat between the fixed moorings and ferry lane. */
export function dinghyCourse(w:number,d:number,port:boolean,time:number){
  // Start the west turns beyond the moored yellow sailboat. The stern
  // swings inward before the bow, especially on the short classic shore.
  const r=port?2.8:5.5,reach=d*.5-(port?r:5);
  const lap=4*reach+tau*r, across=w/2+(port?40.42:34.7);
  const speed=port?1.48:1.75;
  let t=(time*speed+reach+(port?-4:7))%lap,x=r,z=0,yaw=0;
  if(t<2*reach)z=t-reach;
  else if((t-=2*reach)<Math.PI*r){
    const a=t/r;
    x=r*Math.cos(a);z=reach+r*Math.sin(a);yaw=-a;
  }else if((t-=Math.PI*r)<2*reach){
    x=-r;z=reach-t;yaw=-Math.PI;
  }else{
    const a=(t-2*reach)/r+Math.PI;
    x=r*Math.cos(a);z=-reach+r*Math.sin(a);yaw=-a;
  }
  const sign=port?-1:1;
  return {x:sign*(across-x),z:port?z:-z,yaw:port?yaw:yaw+Math.PI,period:lap/speed};
}

function seabirds(){
  const m=new Masonry();
  const fold:number[]=[];
  for(const [x,y,z,span] of [[0,0,0,1.1],[2.25,-.68,-2.48,.89],[-1.88,.43,-3.52,1]]){
    const first=m.positions.length;
    for(const s of [-1,1]){
      const root:Point=[x,y,z+.25],heel:Point=[x,y,z-.19];
      const elbow:Point=[x+s*.54*span,y+.22,z+.17],edge:Point=[x+s*.55*span,y+.19,z-.09];
      const tip:Point=[x+s*1.03*span,y+.32,z-.39];
      if(s>0){m.face(0xfffcf4,root,elbow,edge,heel);m.face(0x345268,elbow,tip,edge);}
      else{m.face(0xfffcf4,heel,edge,elbow,root);m.face(0x345268,edge,tip,elbow);}
    }
    m.face(0xfff7df,[x,y+.04,z+.42],[x+.11,y+.02,z-.4],[x-.11,y+.02,z-.4]);
    for(let i=first;i<m.positions.length;i+=3)fold.push(0,-.8*Math.abs(m.positions[i]-x)**1.5,0);
  }
  const birds=m.mesh();
  birds.geometry.morphTargetsRelative=true;
  birds.geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(fold,3)];
  birds.updateMorphTargets();
  birds.material.side=THREE.DoubleSide;
  birds.name="aurelia-gabbiani";
  return birds;
}

export function createShoreLife(w:number,d:number){
  const root=new THREE.Group(),view=new ScenicView();
  root.name="aurelia-vita-riviera";
  const boats=[sailingDinghy(true),sailingDinghy(false)];
  const birds=seabirds(),walkers=createPromenadeWalkers(w,d);
  root.add(...boats,birds,walkers.mesh);
  const a=w/2,b=d/2;
  const district=(x:number,z:number,rx:number,rz:number)=>new THREE.Box3(
    new THREE.Vector3(x-rx,-2.95,z-rz),new THREE.Vector3(x+rx,11,z+rz));
  const bounds=[district(-a-40.42,0,7.6,b+3),district(a+34.7,0,10,b+5),
    district(-a-25,b+30,17,17),district(-a-21.1,0,1.1,b)];
  let time=0,dirty=true;
  function pose(){
    for(let i=0;i<2;i++){
      const boat=boats[i];
      if(!boat.visible)continue;
      const p=dinghyCourse(w,d,i===0,time);
      boat.position.set(p.x,LAKE_LEVEL+.012*Math.sin(2.4*time+i),p.z);
      boat.rotation.set(0,p.yaw,.017*Math.sin(1.75*time+i),"YXZ");
    }
    if(birds.visible){
      const theta=.29*time+.31;
      birds.position.set(-a-25+10*Math.cos(theta),6.2+1.27*Math.sin(2*theta),b+30+10*Math.sin(theta));
      birds.rotation.set(.18*Math.sin(2*theta),-theta,.31,"YXZ");
      birds.morphTargetInfluences![0]=(.5+.5*Math.sin(7*time))*Math.max(0,Math.sin(.85*time));
    }
    if(walkers.mesh.visible)walkers.pose(time);
    dirty=false;
  }
  pose();
  return {root,boats,
    advance(delta:number,reduced:boolean){
      if(delta>0&&!reduced){time+=delta;dirty=true;}
    },
    prepare(camera:THREE.Camera){
      if(view.changed(camera)){
        for(let i=0;i<bounds.length;i++){
          const object=root.children[i],visible=view.intersects(bounds[i]);
          if(visible&&!object.visible)dirty=true;
          object.visible=visible;
        }
      }
      if(dirty)pose();
    }
  };
}

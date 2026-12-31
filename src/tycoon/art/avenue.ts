import * as THREE from "three";
import { Masonry, ring, type Point } from "./scenicMesh.ts";
import { roadLayout, ROAD_HALF, type RoundaboutSpec } from "./roadNetwork.ts";
import type { AvenueSession } from "./avenueMotion.ts";
import { createCampusVan, createRivieraCar, createBeachShuttle } from "./campusVan.ts";
import { setEntranceService } from "./exteriorArchitecture.ts";
import { treeShade } from "./park.ts";

const ink=0x203c51,ivory=0xffefcb,amber=0xf5a220,lagoon=0x098685;
const roadLevel=-.16;

// Sculpted Mediterranean olive/shrub centerpiece baked right inside the roundabout buffer.
function oliveTree(m:Masonry,cx:number,y:number,cz:number,scale=1){
  const bark=0x6d4a34,darkLeaf=0x4f7852,midLeaf=0x6f9d64,sageLeaf=0x9fc28a;
  m.drum(cx,y,cz,.16*scale,.56*scale,bark,.12*scale,7);
  // Three gently splayed limbs hold an airy asymmetric canopy.
  const crown:readonly [number,number,number,number,number][]=[
    [-.34,.72,.20,.54,darkLeaf],
    [.36,.78,.14,.50,midLeaf],
    [.06,.75,-.35,.52,darkLeaf],
    [-.14,1.02,-.06,.56,midLeaf],
    [.20,1.06,.08,.48,sageLeaf],
    [-.02,1.22,.02,.44,sageLeaf],
  ];
  for(const [dx,dy,dz,r,col] of crown){
    const x=cx+dx*scale,yy=y+dy*scale,z=cz+dz*scale,rad=r*scale;
    const base=ring(x,yy-.16*rad,z,rad*.72,7);
    const mid=ring(x,yy+.08*rad,z,rad,7);
    const top=ring(x,yy+.34*rad,z,rad*.54,7);
    m.band(col===sageLeaf?midLeaf:darkLeaf,base,mid,.82);
    m.band(col,mid,top,.92);
    for(let i=0;i<7;i++)m.face(col,top[i],top[(i+1)%7],[x,yy+.46*rad,z]);
  }
}

function lowCypress(m:Masonry,cx:number,y:number,cz:number,scale=1){
  m.drum(cx,y,cz,.10*scale,.35*scale,0x6b4530,.08*scale,6);
  const tiers:readonly [number,number,number,number][]=[
    [.26,.36,.48,0x275f51],
    [.68,.42,.56,0x347c55],
    [1.18,.31,.58,0x499560],
    [1.68,.15,.44,0x6cb06a],
  ];
  for(const [ty,r0,h,col] of tiers){
    m.drum(cx,y+ty*scale,cz,r0*scale,h*scale,col,r0*.45*scale,7);
  }
}

/** Three tree-lined driveable roundabouts (SW Faro, SE Belvedere olive island, NE Borgo plaza)
 * plus a stone footpath connecting NE roundabout straight into the village promenade.
 * Keeps exact 2 meshes: `aurelia-apron-asphalt` and `aurelia-turning-aprons`. */
function roundabouts(w:number,d:number,asphalt?:THREE.Texture){
  const net=roadLayout(w,d);
  const sections=new Masonry(),positions:number[]=[],uv:number[]=[];
  const repX=asphalt?.repeat.x||1, repY=asphalt?.repeat.y||1;
  const pushAsphalt=(p:Point)=>{
    positions.push(...p);
    // World-space tiling matches straight decks at every throat seam.
    uv.push(p[0]/(4.5*repX),-p[2]/(4.5*repY));
  };
  const insideStraight=(mx:number,mz:number)=>{
    if(mx>=net.sw.x&&mx<=net.se.x-1.2&&Math.abs(mz-net.roadZ)<ROAD_HALF-.06)return true;
    if(mz>=net.ne.z&&mz<=net.se.z-1.2&&Math.abs(mx-net.roadX)<ROAD_HALF-.06)return true;
    // Inner SE corner slip lane apron between campus corner and island.
    if(mx>=net.hw+1.52&&mx<=net.roadX+ROAD_HALF-.06&&mz>=net.hd+1.52&&mz<=net.roadZ+ROAD_HALF-.06)return true;
    return false;
  };
  const buildRing=(rb:RoundaboutSpec)=>{
    const segs=rb.id==="se"?32:28;
    const at=(i:number,r:number,y:number):Point=>{
      const a=i*Math.PI*2/segs;
      return [rb.x+r*Math.cos(a),y,rb.z+r*Math.sin(a)];
    };
    for(let i=0;i<segs;i++){
      const a0=at(i,rb.rIn,-.156), a1=at(i+1,rb.rIn,-.156);
      const b0=at(i,rb.rOut,-.156), b1=at(i+1,rb.rOut,-.156);
      // CCW winding when viewed from +Y gives exact upward normal (+Y).
      pushAsphalt(a0);pushAsphalt(b1);pushAsphalt(b0);
      pushAsphalt(a0);pushAsphalt(a1);pushAsphalt(b1);

      // Inner central island curb (continuous raised travertine apron).
      const ci0=at(i,rb.rIn,-.158), ci1=at(i+1,rb.rIn,-.158);
      const ct0=at(i,rb.rIn,-.07), ct1=at(i+1,rb.rIn,-.07);
      const cr0=at(i,rb.rIn-.24,-.06), cr1=at(i+1,rb.rIn-.24,-.06);
      sections.face(0xa88961,ci1,ci0,ct0,ct1);
      sections.face(i%3===0?0xf0d8ab:0xf7efd9,ct1,ct0,cr0,cr1);

      // Outer curb stops cleanly at road throats so no stone crosses any lane.
      const midA=(i+.5)*Math.PI*2/segs;
      const mx=rb.x+(rb.rOut-.05)*Math.cos(midA);
      const mz=rb.z+(rb.rOut-.05)*Math.sin(midA);
      if(!insideStraight(mx,mz)){
        const ol0=at(i,rb.rOut,-.158), ol1=at(i+1,rb.rOut,-.158);
        const ot0=at(i,rb.rOut,-.11), ot1=at(i+1,rb.rOut,-.11);
        const oc0=at(i,rb.rCurb,-.11), oc1=at(i+1,rb.rCurb,-.11);
        const ob0=at(i,rb.rCurb,-.32), ob1=at(i+1,rb.rCurb,-.32);
        sections.face(0xa88961,ol0,ol1,ot1,ot0);
        sections.face(i%4===0?0xf1d7a8:0xf7efd9,ot0,ot1,oc1,oc0);
        sections.face(0xb5a07d,oc0,oc1,ob1,ob0);
      }
    }

    // Central landscaped island body.
    const inner=Math.max(.4,rb.rIn-.24);
    sections.drum(rb.x,-.08,rb.z,inner,.09,0x6a9d52,inner-.06,16);
    sections.drum(rb.x,.01,rb.z,inner-.12,.06,0x82b45e,inner-.24,14);

    if(rb.id==="se"){
      // Terracotta rim accent + warm blossoms + focal Mediterranean olive tree.
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        const p=rb.x+(inner-.04)*Math.cos(a), q=rb.z+(inner-.04)*Math.sin(a);
        if(i%2===0)sections.drum(p,.01,q,.13,.11,i%4===0?0xf4a92c:0xe45a46,.08,5);
      }
      oliveTree(sections,rb.x,.06,rb.z,1.18);
    }else if(rb.id==="sw"){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+.3;
        sections.drum(rb.x+.58*Math.cos(a),.01,rb.z+.58*Math.sin(a),.18,.12,i%2?0x4b8e55:0xf5b83c,.10,5);
      }
      lowCypress(sections,rb.x,.05,rb.z,.95);
      for(const a of [Math.PI*.72,Math.PI,Math.PI*1.28]){
        const bx=rb.x+(rb.rCurb+.08)*Math.cos(a), bz=rb.z+(rb.rCurb+.08)*Math.sin(a);
        sections.box(bx,-.32,bz,.15,.48,.15,ink);
        sections.box(bx,.16,bz,.16,.09,.16,amber);
      }
    }else{
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        sections.drum(rb.x+.54*Math.cos(a),.01,rb.z+.54*Math.sin(a),.19,.14,i%2?0xe55d4a:0xf4d26a,.11,5);
      }
      oliveTree(sections,rb.x,.05,rb.z,.86);
      // Stone footpath linking NE Piazzetta del Borgo directly to the east edge of lakesideVillage.
      const xStart=net.hw-2.25, xEnd=net.ne.x-net.ne.rOut-.08;
      const fx=(xStart+xEnd)*.5, fw=xEnd-xStart, fz=net.ne.z;
      sections.box(fx,-.32,fz,fw,.185,1.86,0xd7c19e);
      sections.box(fx,-.135,fz,fw,.020,1.62,0xf0dfc2);
      for(const dz of [-.78,.78])sections.box(fx,-.134,fz+dz,fw,.021,.12,0x2f877f);
    }
  };

  // Fill the small inner quadrant corner asphalt where the SE slip lane meets southDeck/eastDeck.
  const c0=net.hw+1.52, c1=net.roadX+ROAD_HALF;
  const d0=net.hd+1.52, d1=net.roadZ+ROAD_HALF;
  pushAsphalt([c0,-.157,d0]);pushAsphalt([c0,-.157,d1]);pushAsphalt([c1,-.157,d1]);
  pushAsphalt([c0,-.157,d0]);pushAsphalt([c1,-.157,d1]);pushAsphalt([c1,-.157,d0]);

  for(const rb of net.roundabouts)buildRing(rb);

  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const surface=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    map:asphalt??null,color:asphalt?0xffffff:0x424b54,roughness:.84
  }));
  const rims=sections.mesh();
  surface.name="aurelia-apron-asphalt";
  rims.name="aurelia-turning-aprons";
  surface.receiveShadow=true;
  return [surface,rims];
}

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

export function createAvenue(w:number,d:number,entrance:THREE.Group,session:AvenueSession,asphalt?:THREE.Texture){
  const root=new THREE.Group();
  root.name="aurelia-avenue";
  const motion=session.site(w,d),z=motion.road.roadZ;
  const van=createCampusVan(),car=createRivieraCar(),shuttle=createBeachShuttle(),person=visitor(),crossing=landing(z);
  root.add(van.root,car.root,shuttle.root,person.root,crossing.base,crossing.signal,...roundabouts(w,d,asphalt));
  function pose(){
    const frame=motion.snapshot();
    for(const vehicle of [van,car,shuttle]){
      const v=vehicle===van?frame.van:vehicle===car?frame.car:frame.shuttle;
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

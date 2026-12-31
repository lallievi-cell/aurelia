import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { gate } from "./gate.generated.ts";
import { batchStaticTree } from "./staticBatch.ts";
import { Masonry, ring } from "./scenicMesh.ts";

/** Decorative site architecture only. All dimensions in campus world units. */
const P={ivory:"#F8F2E4",stone:"#DDD2BC",teal:"#248680",ink:"#284B4A",glass:"#7CC2CC",steel:"#B5C4C4",rubber:"#2E3A3C",wood:"#B57D4D",red:"#D9564A",amber:"#E5B24C",road:"#4B555E",white:"#FAF6EC",sage:"#66AD68",blue:"#3E84BA"};
type SiteBox={x:number;z:number;width:number;depth:number};
export function exteriorSitePlan(w:number,d:number){
  const roadZ=d/2+4.2,roadOuter=roadZ+2.7;
  const entrance={x:-5.8,z:d/2+.75,width:8.2,depth:1.36};
  const parking={x:8.5,z:roadOuter+8.1,width:12,depth:7.2};
  const driveway={x:5.8,z:(roadOuter+parking.z-parking.depth/2)/2,width:2.4,depth:parking.z-parking.depth/2-roadOuter};
  const utilities={x:-w/2-4.5,z:-2,width:6.4,depth:12.8};
  return {entrance,parking,driveway,utilities,roadZ};
}

class Kit{
  root=new THREE.Group();
  private materials=new Map<string,THREE.MeshStandardMaterial>();
  private geometries=new Map<string,THREE.BufferGeometry>();
  mat(color:string,roughness=.74,metalness=0){
    const key=[color,roughness,metalness].join(":");
    let m=this.materials.get(key);
    if(!m){m=new THREE.MeshStandardMaterial({color,roughness,metalness});this.materials.set(key,m);}
    return m;
  }
  geom(key:string,create:()=>THREE.BufferGeometry){
    let g=this.geometries.get(key);if(!g){g=create();this.geometries.set(key,g);}return g;
  }
  mesh(parent:THREE.Object3D,g:THREE.BufferGeometry,x:number,y:number,z:number,color:string,cast=true,roughness=.74,metalness=0){
    const m=new THREE.Mesh(g,this.mat(color,roughness,metalness));m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
  }
  box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,color:string,r=.035,cast=true,roughness=.74,metalness=0){
    const radius=Math.min(r,w*.2,h*.2,d*.2);
    const g=this.geom("b:"+[w,h,d,radius].join(","),()=>radius>0?new RoundedBoxGeometry(w,h,d,1,radius):new THREE.BoxGeometry(w,h,d));
    return this.mesh(parent,g,x,y,z,color,cast,roughness,metalness);
  }
  cyl(parent:THREE.Object3D,r:number,h:number,x:number,y:number,z:number,color:string,top=r,cast=true){
    return this.mesh(parent,this.geom("c:"+[r,top,h].join(","),()=>new THREE.CylinderGeometry(top,r,h,16)),x,y,z,color,cast);
  }
  sphere(parent:THREE.Object3D,r:number,x:number,y:number,z:number,color:string){
    return this.mesh(parent,this.geom("s:"+r,()=>new THREE.SphereGeometry(r,16,10)),x,y,z,color);
  }
  bar(parent:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,color:string){
    const d=b.clone().sub(a),p=a.clone().add(b).multiplyScalar(.5);
    const m=this.cyl(parent,r,d.length(),p.x,p.y,p.z,color);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
  }
  sign(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,heading:string,sub:string){
    this.box(parent,w,h,.10,x,y,z,P.teal,.035);
    // Browser-only generated lettering, no external texture. Geometry tests need no DOM.
    if(typeof document==="undefined")return;
    const canvas=document.createElement("canvas");canvas.width=768;canvas.height=192;
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const entrance=heading==="PHARMA CAMPUS";
    ctx.fillStyle=entrance?"#105156":P.teal;ctx.fillRect(0,0,768,192);
    ctx.strokeStyle=P.amber;ctx.lineWidth=4;ctx.strokeRect(12,12,744,168);
    if(entrance){
      for(const x of [49,561]){
        ctx.fillStyle=P.amber;ctx.fillRect(x,137,158,5);
      }
    }
    ctx.fillStyle=P.ivory;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font=entrance?"900 89px system-ui, sans-serif":"700 74px Georgia, serif";ctx.fillText(heading,384,entrance?74:76,690);
    ctx.font=entrance?"700 42px system-ui, sans-serif":"600 23px system-ui, sans-serif";ctx.fillText(sub,384,140,entrance?315:680);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    map.userData.aureliaOwnedTexture=true;
    const material=new THREE.MeshBasicMaterial({map});
    const label=new THREE.Mesh(new THREE.PlaneGeometry(w*.96,h*.90),material);label.name="aurelia-site-sign";label.position.set(x,y,z+.055);parent.add(label);
    return label;
  }
  finish(name:string){batchStaticTree(this.root,name+"-batch");this.root.name=name;this.root.userData={model:name};return this.root;}
}

// Map the top of the existing sill in local metres. The beige edge wraps
// around its bevel, leaving the full pedestrian opening free of geometry.
function tileEntrance(base:THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>){
  if(typeof document==="undefined")return;
  const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=160;
  const ctx=canvas.getContext("2d");if(!ctx)return;
  ctx.fillStyle="#b69d7c";ctx.fillRect(0,0,1024,160);
  for(let i=0;i<16;i++)for(let j=0;j<2;j++){
    ctx.fillStyle=(i+j)%2?"#f7e3c3":"#ecd6af";
    ctx.fillRect(64*i+1,80*j+1,62,78);
  }
  for(const z of [8,144]){
    ctx.fillStyle="#247571";ctx.fillRect(10,z,1004,8);
    ctx.fillStyle="#f1ba55";ctx.fillRect(16,z+3,992,2);
  }
  // Jade floor runner with inlaid arrows, aligned with the barrier.
  ctx.fillStyle="#248680";ctx.fillRect(484,5,80,150);
  ctx.fillStyle="#ffefcc";
  for(const x of [490,554])ctx.fillRect(x,5,4,150);
  for(const z of [22,62,102]){
    ctx.beginPath();ctx.moveTo(506,z+14);ctx.lineTo(524,z);ctx.lineTo(542,z+14);
    ctx.lineTo(542,z+25);ctx.lineTo(524,z+11);ctx.lineTo(506,z+25);ctx.fill();
  }
  const {position,uv}=base.geometry.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/8.05,.5-position.getZ(i)/1.30);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.userData.aureliaOwnedTexture=true;
  base.material.map=map;base.material.color.set(0xffffff);
}

type GateParts={
  arm:THREE.InstancedMesh;
  colors:THREE.BufferAttribute;
  lamps:number[];
  windows:number[];
};
const gates=new WeakMap<THREE.Group,GateParts>();
const standby=new THREE.Color("#ffb83d"),active=new THREE.Color("#4cffaf");
const daylight=new THREE.Color("#66adb7"),warmth=new THREE.Color("#fff3c9");

/** Lift the pedestrian arm about the card reader. Lights change only at handoff. */
export function setEntranceService(root:THREE.Group,lift:number,service:boolean){
  const parts=gates.get(root);if(!parts)return;
  const angle=THREE.MathUtils.clamp(lift,0,1);
  if(root.userData.lift!==angle){
    root.userData.lift=angle;
    parts.arm.rotation.z=angle*1.43;
  }
  if(root.userData.service===service)return;
  root.userData.service=service;
  const light=service?active:standby,glass=service?warmth:daylight;
  for(const i of parts.lamps)parts.colors.setXYZ(i,light.r,light.g,light.b);
  for(const i of parts.windows)parts.colors.setXYZ(i,glass.r,glass.g,glass.b);
  parts.colors.needsUpdate=true;
}

export function createEntrance(site:SiteBox){
  const k=new Kit(),p=k.root;p.position.set(site.x,-.12,site.z);
  tileEntrance(k.box(p,8.05,.14,1.30,0,.07,0,P.stone,.045,false));
  // One flat-shaded draw for the baked booth, canopy, card reader and plinth.
  const geometry=new THREE.BufferGeometry();
  const palette=gate.palette.map(hex=>new THREE.Color("#"+hex));
  const coords=new Float32Array(gate.index.length*3);
  const colors=new Float32Array(coords.length);
  const lamps:number[]=[],windows:number[]=[];
  gate.index.forEach((v,i)=>{
    for(let j=0;j<3;j++)coords[i*3+j]=gate.xyz[3*v+j]!/1000;
    const pigment=gate.paint[Math.floor(i/3)]!;
    palette[pigment]!.toArray(colors,i*3);
    // Keep the roof crest ivory. Only the canopy, plaque lamps, card
    // reader and inset glass change color in the single baked kiosk draw.
    const tone=gate.palette[pigment],y=coords[i*3+1];
    // The original oak slats sat flush against the front fascia. Extend
    // their back edges to support the plaque when seen from the campus.
    if(tone==="dd9052"&&coords[i*3]>0&&coords[i*3+2]<.24)coords[i*3+2]=-.20;
    if((tone==="f9fcdf"&&y<1.8)||(tone==="85dada"&&y<.7))lamps.push(i);
    if(tone==="66adb7")windows.push(i);
  });
  geometry.setAttribute("position",new THREE.BufferAttribute(coords,3));
  const tint=new THREE.BufferAttribute(colors,3);
  geometry.setAttribute("color",tint);
  geometry.computeVertexNormals();
  const kiosk=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65}));
  kiosk.name="portineria";
  kiosk.castShadow=kiosk.receiveShadow=true;
  p.add(kiosk);
  const label=k.sign(p,1.94,1.085,.254,2.72,.88,"PHARMA CAMPUS","PORTINERIA");
  if(label){
    const reverse=label.clone();
    reverse.name="aurelia-entrance-reverse";
    reverse.position.z=-.215;reverse.rotation.y=Math.PI;p.add(reverse);
  }
  for(const x of [-3.47,3.72]){
    k.box(p,.61,.38,.96,x,.33,0,P.ivory,.055);
    k.box(p,.51,.025,.86,x,.52,0,"#664839",0);
    for(let i=0;i<4;i++){
      const leaf=k.mesh(p,k.geom("laurel",()=>new THREE.IcosahedronGeometry(.20,1)),
        x+(i%2?.065:-.065),.62+.025*(i%3),-.29+.19*i,i%2?"#95c955":"#4fa56d");
      leaf.scale.y=1.22;
    }
  }
  // Diffuse grounding underneath freestanding pieces, independent of sun cascade.
  const positions:number[]=[],rgba:number[]=[],idx:number[]=[];
  for(const [x,w,d] of [[-3.47,.85,1.23],[-1.71,2.42,1.26],[-.33,.58,.64],[1.94,3.22,1.20],[3.72,.72,1.20]] as const){
    const base=positions.length/3;
    for(const [scale,opacity] of [[.62,.45],[1,0]] as const){
      for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]] as const){
        positions.push(x+u*w*.5*scale,.145,v*d*.5*scale);
        rgba.push(.035,.07,.07,opacity);
      }
    }
    idx.push(base,base+1,base+2,base,base+2,base+3);
    for(let i=0;i<4;i++){
      const a=base+i,b=base+(i+1)%4;
      idx.push(a,a+4,b+4,a,b+4,b);
    }
  }
  const shade=new THREE.BufferGeometry();
  shade.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  shade.setAttribute("color",new THREE.Float32BufferAttribute(rgba,4));
  shade.setIndex(idx);
  p.add(new THREE.Mesh(shade,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})));
  const root=k.finish("aurelia-entrance");
  // These batches differ only by instance tint and geometry. Reuse the same
  // neutral opaque surface across the barrier, planters and foliage.
  const neutral=k.mat("#ffffff");
  const arm=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,.11,.105),neutral,6);
  arm.name="aurelia-gate-arm";arm.position.set(-.22,.865,.12);
  arm.castShadow=arm.receiveShadow=true;
  const stripe=new THREE.Matrix4();
  for(let i=0;i<arm.count;i++){
    arm.setMatrixAt(i,stripe.makeTranslation((i+.5)*.11,0,0));
    arm.setColorAt(i,new THREE.Color(i%2?P.ivory:P.red));
  }
  arm.computeBoundingBox();arm.computeBoundingSphere();root.add(arm);
  gates.set(root,{arm,colors:tint,lamps,windows});
  setEntranceService(root,0,false);
  for(const node of root.children){
    if(node instanceof THREE.InstancedMesh && node.material instanceof THREE.MeshStandardMaterial
      && node.material.roughness===neutral.roughness && node.material.metalness===neutral.metalness
      && node.material.color.equals(neutral.color) && node.material!==neutral){
      node.material.dispose();
      node.material=neutral;
    }
  }
  return root;
}
/** Use one shared tapered cabin for the parked cars. Thin pillars lean
 * with the side glass and the two-tone lids echo the Riviera runabout. */
function parkedCabin(){
  const shell=new RoundedBoxGeometry(.922,.47,1.37,1,.088);
  const position=shell.getAttribute("position");
  for(let i=0;i<position.count;i++){
    const t=position.getY(i)/.47+.5;
    const z=position.getZ(i);
    position.setX(i,position.getX(i)*(1-t*.15));
    position.setZ(i,z*(1-t*.375)-t*.07);
  }
  shell.computeVertexNormals();
  return shell;
}

function car(k:Kit,parent:THREE.Object3D,x:number,z:number,color:string,van=false){
  const p=new THREE.Group();p.position.set(x,.16,z);p.rotation.y=Math.PI;parent.add(p);
  k.box(p,van?1.27:1.10,.44,van?2.36:2.07,0,.38,0,color,.12,true,.28,.16);
  if(van){
    k.box(p,1.23,.86,1.47,0,.88,-.36,P.ivory,.08);
    k.box(p,1.06,.54,.75,0,.75,.70,color,.10);
    k.box(p,.95,.29,.12,0,.91,1.08,"#34728a",.025,true,.16,.08);
    for(const x of [-.624,.624]){
      k.box(p,.018,.18,1.37,x,.93,-.36,P.teal,.005);
      k.box(p,.035,.42,.31,x*.85,.83,.68,"#34728a",.022,true,.16,.08);
    }
    k.box(p,1.04,.10,.035,0,.72,-1.11,P.teal,.008);
  }else{
    k.mesh(p,k.geom("parked-cabin",parkedCabin),0,.76,-.105,"#34728a",true,.25,.08);
    k.box(p,.83,.089,.924,0,.995,-.174,color===P.ivory?P.teal:P.ivory,.04,true,.28,.16);
    k.box(p,1.03,.15,.45,0,.59,.78,color,.055,true,.28,.16);
    for(const side of [-1,1]){
      const pillar=k.box(p,.03,.405,.057,side*.435,.767,-.15,color,.008);
      pillar.rotation.z=side*.145;
    }
  }
  const front=van?1.18:1.04;
  for(const x of [-.36,.36]){
    k.box(p,.20,.095,.045,x,.46,front+.012,P.white,.015);
    k.box(p,.19,.085,.045,x,.43,-front-.012,P.red,.012);
  }
  for(const x of [-.54,.54])for(const z of [-.65,.65]){
    k.cyl(p,.24,.14,x,.24,z,P.rubber).rotation.z=Math.PI/2;
    k.cyl(p,.12,.15,x,.24,z,P.steel).rotation.z=Math.PI/2;
  }
  k.box(p,.52,.085,.035,0,.34,front+.03,P.ink,.006);
}
/** Paint the turning aisle and the guest bay directly into the asphalt.
 * One local texture on the existing floor, no floating overlays. */
function visitorParking(deck:THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>,site:SiteBox){
  if(typeof document==="undefined")return;
  const canvas=document.createElement("canvas");
  canvas.width=768;canvas.height=460;
  const ctx=canvas.getContext("2d");if(!ctx)return;
  ctx.scale(canvas.width/site.width,canvas.height/site.depth);
  ctx.translate(site.width*.5,site.depth*.5);
  ctx.fillStyle="#46575f";ctx.fillRect(-6,-3.6,12,7.2);
  // A continuous pedestrian band connects the open bay to the entrance
  // crosswalk, and a dashed edge leaves room for the turn out of the bay.
  for(let i=0;i<22;i++){
    ctx.fillStyle=i%2?"#dfcdb5":"#e7d9c4";
    ctx.fillRect(-5.5+i*.5,-3.55,.477,.686);
  }
  ctx.fillStyle="#dea744";ctx.fillRect(-5.52,-2.875,11.04,.069);
  for(let i=0;i<9;i++){
    ctx.fillStyle="#ffecc6";ctx.fillRect(-3.78+i*.26,-2.87,.16,.069);
  }
  for(const x of [-4.5,-2.7,-.9,.9,2.7]){
    const shadow=ctx.createRadialGradient(x,1.51,.19,x,1.51,1.03);
    shadow.addColorStop(0,"#11212b");shadow.addColorStop(1,"rgba(17,33,43,0)");
    ctx.save();ctx.translate(0,-.678);ctx.scale(1,1.45);
    ctx.fillStyle=shadow;ctx.fillRect(x-.86,.5,1.72,2.11);ctx.restore();
    for(const s of [-1,1]){
      ctx.fillStyle="#f2bc54";ctx.fillRect(x+.56*s-.166,2.731,.332,.093);
    }
  }
  for(let x=-1.42;x<=3.84;x+=.57){
    ctx.fillStyle="#9fabb0";ctx.fillRect(x,-1.43,.31,.043);
  }
  ctx.fillStyle="#0c8184";ctx.fillRect(3.66,.102,1.68,2.758);
  ctx.lineWidth=.043;ctx.strokeStyle="#f5ecce";ctx.strokeRect(3.76,.204,1.48,2.441);
  ctx.fillStyle="#fff7db";ctx.font="900 1.12px sans-serif";
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("P",4.5,1.322);
  for(let t=0;t<5;t++)ctx.fillRect(4.06+t*.18,2.265,.107,.094);
  for(const dir of [-1,1]){
    ctx.save();ctx.translate(1.09,-1.41+dir*.655);ctx.rotate(dir>0?0:Math.PI);
    ctx.beginPath();ctx.moveTo(-.72,-.083);ctx.lineTo(.11,-.083);ctx.lineTo(.11,-.249);
    ctx.lineTo(.61,0);ctx.lineTo(.11,.249);ctx.lineTo(.11,.083);ctx.lineTo(-.72,.083);
    ctx.closePath();ctx.fill();ctx.restore();
  }
  const {position,uv}=deck.geometry.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/site.width,.5-position.getZ(i)/site.depth);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;texture.userData.aureliaOwnedTexture=true;
  // The unmarked drive uses the same base paint but has a different UV scale.
  deck.material=deck.material.clone();deck.material.map=texture;deck.material.color.setHex(0xffffff);
}

export function createParking(site:SiteBox,driveway:SiteBox){
  const k=new Kit(),p=k.root;p.position.set(site.x,-.22,site.z);
  visitorParking(k.box(p,site.width,.14,site.depth,0,.07,0,P.road,.065,false),site);
  // Access strip crosses the exterior promenade, not the playable tile grid.
  k.box(p,driveway.width,.16,driveway.depth,driveway.x-site.x,.10,driveway.z-site.z,P.road,.01,false);
  // Batch the pedestrian walkway, driveway crosswalk, bay stripes, stone edging, corner planters,
  // and sculpted laurel shrubs into one vertex-colored mesh (fewer draw calls than separate boxes).
  const trim=new Masonry();
  const walkX=driveway.x-site.x-driveway.width/2-.55;
  const dwZ=driveway.z-site.z;
  // Direct paved pedestrian path linking the parking walkway to the south road zebra approach.
  trim.box(walkX,.01,dwZ-.05,.95,.14,driveway.depth+.2,0xddd2bc);
  trim.box(walkX-.42,.01,dwZ-.05,.11,.15,driveway.depth+.2,0x248680);
  // Driveway zebra crosswalk + bay dividers + back line + open 6th-bay teal bar.
  for(let i=0;i<5;i++)trim.box(driveway.x-site.x-.84+i*.42,.182,dwZ-1.10,.30,.012,.78,0xfaf6ec);
  for(let i=0;i<=6;i++)trim.box(-5.4+i*1.8,.141,1.5,.055,.018,2.85,0xfaf6ec);
  trim.box(0,.141,.04,10.8,.018,.06,0xfaf6ec);
  trim.box(4.5,.142,2.75,1.30,.018,.065,0x248680);
  // Continuous warm stone edging around west, east and south sides.
  for(const x of [-5.7,5.7])trim.box(x,.075,0,.25,.19,7.05,0xddd2bc);
  trim.box(0,.075,3.52,11.65,.19,.24,0xddd2bc);
  // Corner planter beds with sculpted multi-lobe Mediterranean laurel shrubs.
  for(const sx of [-1,1]){
    const px=sx*5.75, pz=3.3;
    trim.box(px,0,pz,1.05,.34,.95,0xf8f2e4);
    trim.box(px,.32,pz,.86,.03,.76,0x664839);
    const shrubs:[number,number,number,number,number][]=[
      [px,.44,pz,.32,sx>0?0x5d9d5f:0x4a8f5d],
      [px-sx*.26,.41,pz-.14,.26,0x7fb858],
      [px+sx*.20,.39,pz+.16,.24,0x3f7e55],
    ];
    for(const [cx,cy,cz,r,col] of shrubs){
      const base=ring(cx,cy-.05,cz,r*.8,7);
      const mid=ring(cx,cy+.10,cz,r,7);
      const top=ring(cx,cy+.25,cz,r*.55,7);
      trim.band(0x3a6e4c,base,mid,.82);
      trim.band(col,mid,top,.92);
      for(let i=0;i<7;i++)trim.face(col,top[i],top[(i+1)%7],[cx,cy+.33,cz]);
    }
  }
  const trimMesh=trim.mesh();
  trimMesh.name="aurelia-parking-landscape";
  trimMesh.castShadow=false;trimMesh.receiveShadow=true;
  p.add(trimMesh);
  const colors=[P.teal,P.ivory,P.blue,P.red,P.sage];
  for(let i=0;i<5;i++)car(k,p,-4.5+i*1.8,1.5,colors[i]!,i===0);
  k.sign(p,4.45,1.14,-2.72,1.5,.50,"P","VISITATORI");
  k.box(p,.11,.95,.12,4.45,.56,-2.72,P.ink,.01);
  return k.finish("aurelia-parking");
}
export function createUtilityYard(site:SiteBox){
  const k=new Kit(),p=k.root;p.position.set(site.x,-.22,site.z);
  k.box(p,site.width,.24,site.depth,0,.12,0,P.stone,.055,false);
  // Original stylized utility silhouettes, deliberately not functional schematics.
  for(const z of [-4.25,-1.4]){
    k.cyl(p,.79,.16,-1.35,.32,z,P.ink);
    k.cyl(p,.72,2.65,-1.35,1.75,z,P.ivory);
    k.sphere(p,.72,-1.35,3.05,z,P.ivory);
    k.cyl(p,.76,.14,-1.35,1.12,z,P.teal);
    k.cyl(p,.76,.14,-1.35,2.35,z,P.teal);
    for(const x of [-1.57,-1.13])k.box(p,.055,2.65,.06,x,1.68,z+.77,P.steel,.008);
    for(let j=0;j<9;j++)k.box(p,.45,.042,.065,-1.35,.43+j*.29,z+.77,P.steel,.005);
  }
  k.box(p,2.1,1.5,2.1,1.35,.99,-3.3,P.ink,.08);
  k.box(p,2.0,.13,2.0,1.35,1.81,-3.3,P.teal,.04);
  for(let i=0;i<7;i++)k.box(p,.08,1.15,1.65,.39+i*.14,.98,-3.3,P.steel,.012);
  for(let i=0;i<3;i++)k.cyl(p,.09,.38,.78+i*.49,2.04,-3.3,P.amber,.065);
  for(const z of [1.1,3.8]){
    k.box(p,2.35,1.08,1.86,1.28,.82,z,P.ivory,.08);
    k.box(p,2.38,.10,1.90,1.28,1.42,z,P.teal,.04);
    for(let i=0;i<9;i++)k.box(p,.12,.68,.035,.36+i*.22,.84,z+.94,P.ink,.008);
    for(const x of [.73,1.83]){
      k.cyl(p,.38,.055,x,1.49,z,P.ink);
      for(let j=0;j<3;j++){
        const blade=k.box(p,.61,.025,.085,x,1.525,z,P.steel,.008);blade.rotation.y=j*Math.PI/3;
      }
      k.cyl(p,.09,.065,x,1.55,z,P.teal);
    }
  }
  // Decorative perimeter railing, open front; no gameplay utility connections.
  for(const x of [-3.03,3.03]){
    for(let i=0;i<5;i++)k.box(p,.09,.82,.09,x,.65,-5.9+i*2.9,P.ink,.015);
    k.box(p,.065,.065,11.8,x,.98,0,P.ink,.008);
    k.box(p,.05,.05,11.8,x,.55,0,P.ink,.008);
  }
  // Soft Mediterranean screening planters & organic hedges along outer west and north sides
  // (keeps SERVIZI sign visible) batched into a single vertex-colored mesh.
  const screen=new Masonry();
  screen.box(-3.48,-.08,0,.74,.28,10.6,0xf8f2e4);
  screen.box(-3.48,.19,0,.56,.03,10.4,0x664839);
  for(let i=0;i<7;i++){
    const cz=-4.3+i*1.43, h=i%2?.46:.54, col=i%2?0x4fa56d:0x66ad68;
    screen.box(-3.48,.20,cz,.52,h,1.18,col);
    screen.box(-3.48,.20+h,cz,.40,.08,.96,i%3===0?0x84bc5c:col);
  }
  screen.box(0,-.08,-6.58,5.6,.28,.66,0xf8f2e4);
  screen.box(0,.19,-6.58,5.4,.03,.48,0x664839);
  for(let i=0;i<4;i++){
    const cx=-1.95+i*1.30, h=i%2?.48:.40, col=i%2?0x66ad68:0x4fa56d;
    screen.box(cx,.20,-6.58,1.14,h,.46,col);
    screen.box(cx,.20+h,-6.58,.92,.07,.36,i%2?0x84bc5c:col);
  }
  const screenMesh=screen.mesh();
  screenMesh.name="aurelia-utilities-screen";
  screenMesh.castShadow=false;screenMesh.receiveShadow=true;
  p.add(screenMesh);
  k.sign(p,-.95,.89,5.95,2.7,.47,"SERVIZI","AREA TECNICA");
  k.box(p,.11,.78,.11,-.95,.53,5.95,P.ink,.01);
  return k.finish("aurelia-utilities");
}

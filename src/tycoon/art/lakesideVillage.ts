import * as THREE from "three";

import { Masonry, ring, type Point } from "./scenicMesh.ts";
const stone = 0xffedcc, clay = 0xc36a4c, slate = 0x30515c, copper = 0x37938b;

class Shade {
  positions: number[] = [];
  rgba: number[] = [];
  indices: number[] = [];

  pool(x:number,z:number,rx:number,rz:number,opacity=.34) {
    const start=this.positions.length/3, n=14;
    this.positions.push(x,.033,z);
    this.rgba.push(.02,.055,.085,opacity);
    for (const scale of [.57,1]) {
      for (const [dx,y,dz] of ring(0,.033,0,scale,n)) {
        this.positions.push(x+rx*dx,y,z+rz*dz);
        this.rgba.push(.02,.055,.085,scale<1 ? opacity*.74 : 0);
      }
    }
    for (let i=0;i<n;i++) {
      const j=start+1+i,k=start+1+(i+1)%n;
      this.indices.push(start,j,k,j,j+n,k+n,j,k+n,k);
    }
  }

  mesh() {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(this.positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(this.rgba,4));
    geo.setIndex(this.indices);
    return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,
    }));
  }
}

// Local +Z points towards campus. Windows and clock faces wrap around to the
// seafront as well, so turning the camera never exposes a blank back wall.
function facade(x:number,z:number,side:number) {
  const dx=[1,0,-1,0][side], dz=[0,-1,0,1][side];
  return (u:number,y:number,out=0):Point => [x+u*dx-out*dz,y,z+u*dz+out*dx];
}

function house(m:Masonry,s:Shade,x:number,w:number,id:number) {
  const [stucco,shutters,roof,cloth]=[
    [0xffc674,0x296963,0xcc674b,0x308e88],
    [0xf9997f,0x336271,0xaf5946,0xe55c48],
    [0x9bd5c5,0x275f5e,0xd66e46,0xeea735],
    [0xffdc9d,0x477965,0xc3573e,0xc7494b],
    [0xf3aa88,0x416682,0xa95645,0x498fa3],
  ][id%5];
  const floors=[2,3,2,2,3,2,3][id%7];
  const h=floors*1.72+.44, front=[.4,1.1,.65,1.38][id%4];
  const depth=4.5+id%3*.38, z=front-depth/2;
  s.pool(x-.25,z+1.18,w*.613,depth*.83,.51);
  m.box(x,0,z,w,h,depth,stucco,.74);
  m.box(x,0,z,w+.08,.25,depth+.08,0xbca994);
  m.box(x,1.88,z,w+.1,.105,depth+.1,stone);
  m.box(x,h-.16,z,w+.16,.17,depth+.16,0xffdbad);
  m.box(x,h,z,w+.36,.13,depth+.36,0x793f36);

  // Hipped tiled roofs with a highlighted ridge, courses and capped flue.
  const a=w/2+.18,b=depth/2+.18, ridge=a*.46, pitch=.92+(id%3)*.125;
  const course=(t:number): Point[] => {
    const half=a-(a-ridge)*t, y=h+.13+pitch*t, d=b*(1-t);
    return [[x+half,y,z+d],[x+half,y,z-d],[x-half,y,z-d],[x-half,y,z+d]];
  };
  for (let i=0;i<5;i++) {
    const lo=course(i/5), hi=course((i+1)/5);
    for (const k of [1,3]) m.face(roof,lo[k],lo[(k+1)%4],hi[(k+1)%4],hi[k],.84);
    for (const k of [0,2]) {
      if(i<4) m.face(roof,lo[k],lo[k+1],hi[k+1],hi[k],.85);
      else m.face(roof,lo[k],lo[k+1],hi[k]);
    }
  }
  m.box(x,h+.1+pitch,z,2*ridge+.12,.105,.18,0xed9366);
  const chimney=x+(id%2?1:-1)*.27*w, y=h+pitch+.43;
  m.box(chimney,h+.23,z-.45,.47,y-h-.23,.48,stucco);
  m.box(chimney,y,z-.45,.61,.13,.61,0x8e493c);
  m.box(chimney,y+.13,z-.45,.32,.07,.32,slate);
  if(id%3!==1){
    const side=id%3===2?-1:1;
    const px=x-(id%2?1:-1)*.12*w, py=h+pitch+.09, pz=z+side*1.68;
    m.box(px,h+.3,pz-.61*side,1.14,py-h-.3,1.22,stucco);
    m.box(px,py-.54,pz,.74,.48,.07,stone);
    m.box(px,py-.48,pz,.59,.37,.09,shutters);
    m.box(px,py-.48,pz,.047,.37,.115,stone);
    for (const dir of [-1,1]){
      const z0=pz-.665*side+.755*dir, z1=pz-.665*side-.755*dir;
      m.face(stucco,[px-dir*.65,py,z0],[px+dir*.65,py,z0],[px,py+.39,z0]);
      m.face(0x9b4435,[px,py+.39,z0],[px+dir*.68,py,z0],[px+dir*.68,py,z1],[px,py+.39,z1]);
    }
  }

  for(let side=0;side<4;side++){
    const wall=side%2?depth:w, count=wall>5.5?3:2;
    const point=facade(x,z,side), offset=(side%2?w:depth)/2;
    const panel=(cx:number,cy:number,width:number,height:number,tint:number,out=.015)=>{
      const u=cx-width/2,v=cx+width/2,l=offset+out;
      m.face(tint,point(u,cy,l),point(v,cy,l),point(v,cy+height,l),point(u,cy+height,l),.78);
    };
    for(let i=0;i<count;i++){
      const u=wall*((i+.5)/count-.5);
      if(side%2===0){
        panel(u,.22,1.39,1.51,stone,.055);
        panel(u,.22,1.16,1.4,slate,.075);
        panel(u,.57,.97,.92,0x67a8ad,.087);
        panel(u,.35,.055,1.24,stone,.094);
      }
      for(let f=1;f<floors;f++) {
        const base=2.26+1.72*(f-1);
        panel(u,base,.86,1.24,stone);
        panel(u,base+.09,.68,1.06,slate,.029);
        panel(u,base+.18,.53,.73,0x81b3bd,.043);
        panel(u,base+.04,.058,1.04,shutters,.056);
        for (const sign of [-1,1]) panel(u+.61*sign,base+.03,.3,1.13,shutters);
        panel(u,base-.052,1.02,.1,stone,.074);
        if(side%2===0 && (i+id+f+side)%3===0) {
          const [bx,by,bz]=point(u,base-.11,offset+.17);
          m.box(bx,by,bz,1.28,.19,.3,0x9f4f3b);
          m.box(bx,by+.19,bz,1.33,.16,.34,0x458151);
          for(const j of [-1,0,1]) {
            m.drum(bx+j*.39,by+.31,bz,.14,.13,j===0?0xffdb6a:0xff7080,.105,6);
          }
        }
      }
    }
  }

  const width=id%4===0?w*.63:w-.72;
  for(let i=0;i<9;i++){
    const x0=x-width/2+i*width/9, x1=x0+width/9, tint=i%2?0xfff0ce:cloth;
    m.face(tint,[x0,1.64,front+.97],[x1,1.64,front+.97],[x1,1.94,front+.07],[x0,1.94,front+.07]);
    m.face(tint,[x0,1.48,front+.97],[x1,1.48,front+.97],[x1,1.64,front+.97],[x0,1.64,front+.97]);
  }
}

function campanile(m:Masonry,s:Shade) {
  const x=-1.38,z=-2.87;
  s.pool(x-1,z+1.6,3.8,4.2,.43);
  m.box(x,0,z,3.02,6.32,3.02,0xffcb7a,.76);
  m.box(x,0,z,3.2,.52,3.2,0xdfa671);
  for(const height of [3.58,6.23,7.99]) m.box(x,height,z,3.45,.21,3.45,stone);
  for(const side of [0,1,2,3]){
    const p=facade(x,z,side);
    const opening=(y:number,r:number,h:number,out:number)=>{
      m.face(slate,p(-r,y,out),p(r,y,out),p(r,y+h,out),p(-r,y+h,out));
      for(let i=0;i<8;i++){
        const tip=(a:number)=>p(Math.cos(a*Math.PI/8)*r,y+h+Math.sin(a*Math.PI/8)*r,out);
        m.face(slate,p(0,y+h,out),tip(i),tip(i+1));
      }
    };
    opening(.14,.72,1.95,1.52);
    opening(6.39,.61,.8,1.38);
    const dial=(a:number,r:number,out:number)=>p(Math.cos(a)*r,5.02+Math.sin(a)*r,out);
    for(const [r,out,tint] of [[1.14,1.53,clay],[1.04,1.54,slate],[.91,1.55,0xfff6d7]]){
      for(let i=0;i<24;i++) m.face(tint,p(0,5.02,out),dial(i*Math.PI/12,r,out),dial((i+1)*Math.PI/12,r,out));
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      m.face(clay,dial(a-.062,.7,1.56),dial(a-.062,.86,1.56),dial(a+.062,.86,1.56),dial(a+.062,.7,1.56));
    }
    for(const [a,r] of [[.58,.81],[2.5,.57]]){
      m.face(slate,dial(a-1.57,.087,1.58),dial(a-.082,r,1.58),dial(a+.082,r,1.58),dial(a+1.57,.087,1.58));
    }
  }
  m.box(x,6.36,z,2.7,1.63,2.7,0xf4ab61);
  for (const i of [-1,1]) for(const j of [-1,1]){
    m.box(x+i*1.27,6.42,z+j*1.27,.39,1.61,.39,stone);
  }
  m.box(x,8.2,z,3.68,.15,3.68,slate);
  m.drum(x,8.35,z,1.84,.52,copper,1.34,8);
  m.drum(x,8.87,z,1.34,.73,0x458983,1.12,8);
  m.drum(x,9.6,z,1.12,1.05,copper,.21,8);
  m.drum(x,10.65,z,.087,.55,slate);
  m.drum(x,11.05,z,.26,.34,0xffbf43,.12);
}

function piazza(m:Masonry,s:Shade){
  const x=.74,z=1.09;
  m.box(0,0,-.8,8.2,.015,8.6,0xe5bd93);
  m.drum(x,.016,z,2.06,.008,0xb87e59,2.06,16);
  m.drum(x,.024,z,1.94,.008,stone,1.94,16);
  s.pool(x-.2,z+.25,2.05,1.96,.5);
  // Fountain with two lips and a sheet of falling water.
  m.drum(x,.032,z,1.53,.14,0xb6ac9c,1.53,16);
  m.drum(x,.17,z,1.28,.27,stone,1.45,16);
  m.drum(x,.44,z,1.26,.033,0x54b8bf,1.26,16);
  m.drum(x,.473,z,.45,.79,0xb0f2e7,.73,16);
  m.drum(x,1.26,z,.79,.078,stone,.79,16);
  m.drum(x,1.338,z,.69,.01,0x62c5cf,.69,16);
  m.drum(x,1.348,z,.19,.59,0xffe6bc,.09);
  m.drum(x,1.938,z,.19,.21,0xffb03a,.1);
  // Tables on the seafront terrace.
  for(const [cx,cz,col] of [[2,-3.96,0xe5594b],[2.87,-1.62,0x309895],[-2.81,1.02,0xe5594b]]){
    s.pool(cx-.23,cz+.38,1.51,1.25);
    m.drum(cx,0,cz,.052,1.9,slate);
    m.drum(cx,.57,cz,.45,.09,stone);
    const edge=ring(cx,1.74,cz,1.04,10);
    for(let i=0;i<10;i++) m.face(i%2?stone:col,edge[i],edge[(i+1)%10],[cx,2.21,cz],undefined,.78);
    for(const dir of [-1,1]){
      m.box(cx-.18,.06,cz+dir*.68,.36,.33,.32,clay);
      m.box(cx-.21,.39,cz+dir*.68,.42,.065,.37,stone);
    }
  }
}

/** Visual landmark only. Two merged meshes, no collision, light or ticking state.
 * Local origin on the paving, 15 units north of the building grid. */
export function createLakesideVillage(w:number,d:number): THREE.Group {
  const group=new THREE.Group(), m=new Masonry(), s=new Shade();
  group.name="aurelia-borgo";
  group.position.set(0,-.18,-d/2-15);
  const half=w/2-2.22, perSide=Math.floor((half-4.1)/5.25);
  if (perSide<1) return group;
  m.box(0,-.14,-.2,2*half,.14,11.64,0xdac6a7);
  m.box(0,0,4.04,half*2,.011,2.62,0xd6b48c);
  for(const z of [-5.8,2.83,5.24]){
    m.box(0,.011,z,2*half,.016,.18,stone);
  }
  for(let i=-Math.floor(half/2); i<=Math.floor(half/2); i++){
    m.box(i*2,.011,4.04,.04,.011,2.19,0xb79a7f);
  }
  m.box(0,-.14,5.77,3.2,.158,.3,stone);

  // The two cadastral widths get different house counts, not scaled props.
  const pitch=(half-4.55)/perSide;
  for(const sign of [-1,1]){
    for(let i=0;i<perSide;i++){
      const id=sign===1?i:i+7, cx=sign*(4.1+pitch*(i+.5));
      house(m,s,cx,pitch-.45,id);
      if(id%3!==0){
        const tx=cx-.27*pitch;
        s.pool(tx,-5.36,.94,.62,.48);
        m.drum(tx,0,-5.37,.11,.7,0x744938);
        m.drum(tx,.57,-5.37,.32,1.15,0x275f51,.5,8);
        m.drum(tx,1.72,-5.37,.5,2.1+(id%4)*.36,0x387d55,.1,8);
      }
      const x=cx+sign*pitch*.26,z=4.83;
      const a=1+(id%3)*.14;
      s.pool(x-.42,z-.13,1.55,.97,.38);
      m.box(x,0,z,.86,.27,.87,clay);
      m.box(x,.27,z,.98,.12,.98,stone);
      m.drum(x,.39,z,.105,.95,0x80563c);
      m.drum(x,1.16,z,.31,.7*a,0x398657,.84,8);
      m.drum(x,1.16+.7*a,z,.84,.64*a,0x5ca044,.65,8);
      m.drum(x,1.16+1.34*a,z,.65,.38*a,0x8dbb4d,.27,8);
    }
  }
  piazza(m,s);
  campanile(m,s);
  group.add(m.mesh(),s.mesh());
  return group;
}

import * as THREE from "three";

import { Masonry, ring, type Point } from "./scenicMesh.ts";
const stone = 0xffedcc, clay = 0xc36a4c, slate = 0x30515c, copper = 0x37938b;

class Shade {
  positions: number[] = [];
  rgba: number[] = [];
  indices: number[] = [];

  pool(x:number,z:number,rx:number,rz:number,opacity=.34) {
    const start=this.positions.length/3, n=10;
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
  const floors=[2,3,2,2,3,2,3,3,2,2,3,2][id%12];
  const h=floors*1.72+.44, front=[.4,1.1,.65,1.38][id%4];
  const depth=4.5+id%3*.38, z=front-depth/2;
  s.pool(x-.25,z+1.18,w*.613,depth*.83,.51);
  m.box(x,0,z,w,h,depth,stucco,.74);
  m.box(x,0,z,w+.08,.25,depth+.08,0xbca994);
  m.box(x,1.88,z,w+.1,.105,depth+.1,stone);
  m.box(x,h-.16,z,w+.16,.17,depth+.16,0xffdbad);
  m.box(x,h,z,w+.36,.13,depth+.36,0x793f36);

  // Three silhouettes break the row. The open pergola and arched loggia
  // are intentionally large enough to identify from the campus overview.
  const a=w/2+.18,b=depth/2+.18;
  const gable=id%4===0, terrace=id%4===2, pitch=gable?1.38:.97+(id%3)*.125;
  if(terrace){
    const deck=h+.13;
    m.box(x,deck,z,w,.06,depth,0xecc195);
    for(const dir of [-1,1]){
      m.box(x,deck,z+dir*(b-.18),w+.18,.36,.15,stone);
      m.box(x+dir*(a-.18),deck,z,.15,.36,depth,stone);
      for(const dz of [-1,1])m.box(x+dir*1.52,deck,z+dz*1.22,.13,1.56,.13,0x76513c);
      m.box(x+dir*1.52,deck+1.49,z,.13,.12,3,0x704332);
    }
    for(let i=0;i<6;i++)m.box(x,deck+1.61,z+(i-2.5)*.51,3.54,.12,.17,0x975336);
    for(const dir of [-1,1]){
      m.box(x+dir*1.06,deck+1.73,z+dir*.42,1.51,.21,1.89,0x48845a);
      m.box(x+dir*1.52,deck+.71,z+dir*1.22,.31,1.18,.29,0x356850);
      m.box(x+dir*1.31,deck+1.94,z+dir*.74,.97,.15,1.34,0x76a43c);
      for(const k of [-1,0,1])m.box(x+dir*(1.22+.29*k),deck+1.85,z+dir*1.32,.24,.28,.37,k?0xd54868:0xff9990);
    }
  }else if(gable){
    // Gables look both ways, with projecting eaves and attic vents.
    const tip=h+pitch+.19;
    for(const side of [0,2]){
      const end=facade(x,z,side), v=b-.18;
      m.face(stucco,end(-w/2,h+.13,v),end(w/2,h+.13,v),end(0,tip,v));
      const vent=(i:number,r:number,d:number)=>end(r*Math.cos(i*Math.PI/4),h+.67+r*Math.sin(i*Math.PI/4),v+d);
      for(const [r,d,col] of [[.375,.012,stone],[.265,.032,shutters]]){
        for(let i=0;i<8;i++)m.face(col,end(0,h+.67,v+d),vent(i,r,d),vent(i+1,r,d));
      }
      const point=(t:number,d:number,dy=0)=>end(a*t,tip-pitch*t+dy,d);
      for(let i=0;i<5;i++){
        const p=i/5, q=(i+1)/5;
        m.face(roof,point(q,b),point(q,-b),point(p,-b),point(p,b),.76);
      }
      for(const sign of [-1,1]){
        const left=Math.min(0,sign),right=Math.max(0,sign);
        const e=(t:number,u:number)=>end(t*a,tip-Math.abs(t)*pitch+u,b);
        m.face(stone,e(left,-.16),e(right,-.16),e(right,0),e(left,0));
      }
    }
    m.box(x,tip-.06,z,.18,.16,b*2+.16,0xfcac75);
  }else{
    const ridge=a*.46;
    const course=(t:number): Point[] => {
      const half=a-(a-ridge)*t, y=h+.13+pitch*t, d=b*(1-t);
      return [[x+half,y,z+d],[x+half,y,z-d],[x-half,y,z-d],[x-half,y,z+d]];
    };
    for(let i=0;i<5;i++){
      const lo=course(i/5), hi=course((i+1)/5);
      for(const k of [1,3])m.face(roof,lo[k],lo[(k+1)%4],hi[(k+1)%4],hi[k],.8);
      for(const k of [0,2])m.face(roof,lo[k],lo[k+1],hi[k+1],i<4?hi[k]:undefined,.81);
    }
    m.box(x,h+.1+pitch,z,2*ridge+.12,.105,.18,0xed9366);
    const chimney=x+(id%2?1:-1)*.27*w, y=h+pitch+.43;
    m.box(chimney,h+.23,z-.45,.47,y-h-.23,.48,stucco);
    m.box(chimney,y,z-.45,.61,.13,.61,0x8e493c);
    m.box(chimney,y+.13,z-.45,.32,.07,.32,slate);
    const direction=id%3===2?-1:1;
    const px=x-(id%2?1:-1)*.12*w, py=h+pitch+.09, pz=z+direction*1.68;
    m.box(px,h+.3,pz-.61*direction,1.14,py-h-.3,1.22,stucco);
    m.box(px,py-.54,pz,.74,.48,.07,stone);
    m.box(px,py-.48,pz,.59,.37,.09,shutters);
    m.box(px,py-.48,pz,.047,.37,.115,stone);
    for(const dir of [-1,1]){
      const z0=pz-.665*direction+.755*dir, z1=pz-.665*direction-.755*dir;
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
        if(!side && (id+i+f)%3===1){
          // A shallow loggia shadow and lapis balcony at the upstairs door.
          panel(u,base-.29,1.29,.21,0x844734,.095);
          m.box(x+u,base-.16,front+.23,1.61,.14,.53,stone);
          m.box(x+u,base+.43,front+.45,1.57,.072,.077,shutters);
          for(let bar=-3;bar<=3;bar++){
            panel(u+bar*.246,base-.025,.064,.47,0x184452,.464);
          }
          for(const dir of [-1,1])m.box(x+u+.735*dir,base+.43,front+.22,.075,.075,.45,shutters);
        }
        if(side%2===0 && (i+id+f+side)%3===0) {
          const [bx,by,bz]=point(u,base-.11,offset+.17);
          m.box(bx,by,bz,1.28,.19,.3,0x9f4f3b);
          m.box(bx,by+.19,bz,1.33,.16,.34,0x458151);
          for(const j of [-1,0,1]) {
            m.drum(bx+j*.39,by+.31,bz,.14,.13,j===0?0xffdb6a:0xff7080,.11,4);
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
    // The slate arch contains a lit belfry and carved sandstone voussoirs.
    for(const [y,rise,r,out] of [[.14,1.95,.72,1.535],[6.39,.8,.61,1.397]]){
      const arc=(i:number,radius:number)=>p(Math.cos(i*Math.PI/8)*radius,y+rise+Math.sin(i*Math.PI/8)*radius,out);
      for(let i=0;i<8;i++)m.face(i===3||i===4?0xffdda1:stone,arc(i,r),arc(i,r+.145),arc(i+1,r+.145),arc(i+1,r));
      for(const sign of [-1,1]){
        const left=sign*r-(sign<0?.145:0);
        m.face(stone,p(left,y,out),p(left+.145,y,out),p(left+.145,y+rise,out),p(left,y+rise,out));
      }
    }
    const bar=(u:number,y:number,w:number,h:number,l:number,c:number)=>{
      m.face(c,p(u-w/2,y,l),p(u+w/2,y,l),p(u+w/2,y+h,l),p(u-w/2,y+h,l));
    };
    for(const sign of [-1,1]){
      bar(sign*.33,.21,.6,1.77,1.559,0x965138);
      bar(sign*.33,.31,.44,1.54,1.565,0x6a382f);
      bar(sign*.11,1.05,.08,.14,1.576,0xffcb53);
    }
    bar(0,7.36,.1,.37,1.4,0xe29d3c);
    m.face(0xffc957,p(-.39,6.81,1.42),p(.39,6.81,1.42),p(.19,7.41,1.42),p(-.19,7.41,1.42),.72);
    bar(0,6.77,.84,.09,1.44,0xffdf8e);
    bar(0,6.65,.15,.13,1.44,0xf09236);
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
  // Copper lantern, standing seams and a forked pennant above the square.
  const profile=[[8.35,1.82],[8.65,1.49],[8.83,1.37],[9.46,1.29],[9.94,1.07],[10.49,.38],[10.63,.32]];
  for(let n=1;n<profile.length;n++){
    const [y0,r0]=profile[n-1],[y1,r1]=profile[n];
    const join=(i:number,r:number,y:number,a:number):Point=>[x+r*Math.sin(i*Math.PI/4+a),y,z+r*Math.cos(i*Math.PI/4+a)];
    for(let i=0;i<8;i++){
      m.face(n===2?0xf9bd59:i%2?copper:0x32817c,join(i,r0,y0,0),join(i+1,r0,y0,0),join(i+1,r1,y1,0),join(i,r1,y1,0),.74);
      m.face(0x71c8b2,join(i,r0+.022,y0,-.029),join(i,r0+.022,y0,.029),join(i,r1+.022,y1,.029),join(i,r1+.022,y1,-.029));
    }
  }
  m.drum(x,10.63,z,.36,.19,0xf3b24a,.31,8);
  m.drum(x,10.82,z,.061,1.21,slate);
  m.drum(x,12.03,z,.13,.14,0xffc549,.08,6);
  for(const direction of [0,1]){
    const a:Point=[x,11.1,z],b:Point=[x+1.57,10.92,z+.44],c:Point=[x+1.08,11.41,z+.31],d:Point=[x+1.57,11.75,z+.44],e:Point=[x,11.9,z];
    if(direction){m.face(0xf25149,e,c,b,a);m.face(0xf25149,e,d,c);}
    else{m.face(0xf25149,a,b,c,e);m.face(0xf25149,c,d,e);}
  }
}

function piazza(m:Masonry,s:Shade){
  const x=.74,z=1.09;
  m.box(0,0,-.8,8.2,.015,8.6,0xd49871);
  m.drum(x,.016,z,2.06,.008,0xb87e59,2.06,16);
  m.drum(x,.024,z,1.94,.008,stone,1.94,16);
  s.pool(x-.2,z+.25,2.05,1.96,.5);
  // Fountain with two lips and a sheet of falling water.
  const mosaic=(i:number,r:number):Point=>[x+r*Math.sin(i*Math.PI/16),.037,z+r*Math.cos(i*Math.PI/16)];
  for(let i=0;i<32;i+=2){
    m.face(i%4?slate:copper,mosaic(i,1.53),mosaic(i+1,1.89),mosaic(i+2,1.53));
  }
  m.drum(x,.032,z,1.53,.14,0xb6ac9c,1.53,16);
  m.drum(x,.17,z,1.28,.27,stone,1.45,16);
  m.drum(x,.44,z,1.26,.033,0x54b8bf,1.26,16);
  m.drum(x,.473,z,.27,.787,0xe7d2ac,.41,12);
  for(let i=0;i<8;i++){
    const a=2*Math.PI*i/8;
    const lip=(r:number,dy:number,edge:number):Point=>[x+r*Math.sin(a+edge),dy,z+r*Math.cos(a+edge)];
    m.face(0xa6e7ef,lip(1.05,.48,-.077),lip(1.05,.48,.077),lip(.86,1.14,.11),lip(.86,1.14,-.11));
    m.face(0xe4faf4,lip(.86,1.14,-.11),lip(.86,1.14,.11),lip(.72,1.35,.105),lip(.72,1.35,-.105));
  }
  m.drum(x,1.26,z,.79,.078,stone,.79,16);
  m.drum(x,1.338,z,.69,.01,0x62c5cf,.69,16);
  m.drum(x,1.348,z,.19,.59,0xffe6bc,.09);
  m.drum(x,1.938,z,.19,.21,0xffb03a,.1);
  m.drum(x,2.148,z,.12,.17,0xffda73,.27,8);
  m.drum(x,2.318,z,.27,.25,0xfdbc50,.055,8);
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
  m.box(0,0,4.04,half*2,.011,2.62,0xe4be92);
  for(const z of [3.05,5.02]){
    m.box(0,.017,z,2*half,.01,.095,copper);
  }
  for(const z of [-5.8,2.83,5.24]){
    m.box(0,.011,z,2*half,.016,.18,stone);
  }
  for(let i=-Math.floor(half/2); i<=Math.floor(half/2); i++){
    m.box(i*2,.011,4.04,.04,.01,1.87,0xb79a7f);
    const diamond=(u:number,v:number):Point=>[i*2+u,.029,4.03+v];
    m.face(slate,diamond(.25,0),diamond(0,-.32),diamond(-.25,0),diamond(0,.32));
    m.face(stone,[2*i+.14,.034,4.03],[i*2,.034,3.85],[2*i-.14,.034,4.03],[2*i,.034,4.21]);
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

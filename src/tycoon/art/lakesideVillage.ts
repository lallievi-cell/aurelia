import * as THREE from "three";

import { Masonry, ring, type Point } from "./scenicMesh.ts";
const stone = 0xffedcc, clay = 0xc36a4c, slate = 0x30515c, copper = 0x37938b;

class Shade {
  positions: number[] = [];
  rgba: number[] = [];
  indices: number[] = [];

  pool(x:number,z:number,rx:number,rz:number,opacity=.34,small=false) {
    const start=this.positions.length/3, n=small?8:10;
    this.positions.push(x,.033,z);
    this.rgba.push(.02,.055,.085,opacity);
    if(small){
      for(const [dx,y,dz] of ring(0,.033,0,1,n)){
        this.positions.push(x+rx*dx,y,z+rz*dz);
        this.rgba.push(.02,.055,.085,0);
      }
      for(let i=0;i<n;i++)this.indices.push(start,start+1+i,start+1+(i+1)%n);
      return;
    }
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

interface HouseOpts {
  front: number;
  depth: number;
  floors: number;
  style: "gable" | "terrace" | "hip";
  palette?: number;
}

function house(m:Masonry,s:Shade,x:number,w:number,id:number,opts:HouseOpts) {
  const [stucco,shutters,roof,cloth]=[
    [0xffc674,0x296963,0xcc674b,0x308e88],
    [0xf9997f,0x336271,0xaf5946,0xe55c48],
    [0x9bd5c5,0x275f5e,0xd66e46,0xeea735],
    [0xffdc9d,0x477965,0xc3573e,0xc7494b],
    [0xf3aa88,0x416682,0xa95645,0x498fa3],
  ][(opts.palette ?? id)%5];
  const floors=opts.floors;
  const h=floors*1.72+.44, front=opts.front;
  const depth=opts.depth, z=front-depth/2;
  s.pool(x-.25,z+1.18,w*.613,depth*.83,.51);
  m.box(x,0,z,w,h,depth,stucco,.74);
  m.box(x,0,z,w+.08,.25,depth+.08,0xbca994);
  m.box(x,1.88,z,w+.1,.105,depth+.1,stone);
  m.box(x,h-.16,z,w+.16,.17,depth+.16,0xffdbad);
  m.box(x,h,z,w+.36,.13,depth+.36,0x793f36);

  // Three silhouettes break the row. The open pergola and arched loggia
  // are intentionally large enough to identify from the campus overview.
  const a=w/2+.18,b=depth/2+.18;
  const gable=opts.style==="gable", terrace=opts.style==="terrace", pitch=gable?1.38:.97+(id%3)*.125;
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
      for(let i=0;i<16;i++) m.face(tint,p(0,5.02,out),dial(i*Math.PI/8,r,out),dial((i+1)*Math.PI/8,r,out));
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
  m.drum(x,.016,z,2.06,.008,0xb87e59,2.06,12);
  m.drum(x,.024,z,1.94,.008,stone,1.94,12);
  s.pool(x-.2,z+.25,2.05,1.96,.5);
  // Fountain with two lips and a sheet of falling water.
  const mosaic=(i:number,r:number):Point=>[x+r*Math.sin(i*Math.PI/12),.037,z+r*Math.cos(i*Math.PI/12)];
  for(let i=0;i<24;i+=2){
    m.face(i%4?slate:copper,mosaic(i,1.53),mosaic(i+1,1.89),mosaic(i+2,1.53));
  }
  m.drum(x,.032,z,1.53,.14,0xb6ac9c,1.53,12);
  m.drum(x,.17,z,1.28,.27,stone,1.45,12);
  m.drum(x,.44,z,1.26,.033,0x54b8bf,1.26,12);
  m.drum(x,.473,z,.27,.787,0xe7d2ac,.41,10);
  for(let i=0;i<8;i++){
    const a=2*Math.PI*i/8;
    const lip=(r:number,dy:number,edge:number):Point=>[x+r*Math.sin(a+edge),dy,z+r*Math.cos(a+edge)];
    m.face(0xa6e7ef,lip(1.05,.48,-.077),lip(1.05,.48,.077),lip(.86,1.14,.11),lip(.86,1.14,-.11));
    m.face(0xe4faf4,lip(.86,1.14,-.11),lip(.86,1.14,.11),lip(.72,1.35,.105),lip(.72,1.35,-.105));
  }
  m.drum(x,1.26,z,.79,.078,stone,.79,12);
  m.drum(x,1.338,z,.69,.01,0x62c5cf,.69,12);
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

function blossom(m:Masonry,x:number,y:number,z:number,r:number,col:number){
  const tip:Point=[x,y+r,z];
  const base=ring(x,y-.2*r,z,r,4);
  for(let i=0;i<4;i++)m.face(col,base[i],base[(i+1)%4],tip);
}

function foliagePuff(m:Masonry,x:number,y:number,z:number,r:number,dark:number,lit:number,seed:number) {
  const n=6, turn=seed*.7;
  const ringAt=(yy:number,rad:number):Point[]=>
    Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n+turn;
      const wobble=1+.12*Math.sin(i*2.3+seed);
      return [x+rad*wobble*Math.sin(a),yy,z+rad*wobble*Math.cos(a)];
    });
  const lo=ringAt(y-.28*r,r*.76);
  const mid=ringAt(y+.12*r,r);
  m.band(dark,lo,mid,.82);
  const apex:Point=[x+.05*r*Math.sin(seed),y+.76*r,z+.05*r*Math.cos(seed)];
  for(let i=0;i<n;i++)m.face(lit,mid[i],mid[(i+1)%n],apex);
}

// Compact sculpted Mediterranean olive/citrus tree (max horizontal reach <= 0.72 * scale).
function medOlive(m:Masonry,s:Shade,x:number,z:number,scale:number,seed:number,potted:boolean,accent=0) {
  let y0=0;
  if(potted){
    s.pool(x-.24,z+.14,1.02*scale,.78*scale,.40,true);
    m.drum(x,0,z,.29*scale,.30*scale,clay,.38*scale,7);
    m.drum(x,.30*scale,z,.41*scale,.09*scale,stone,.41*scale,7);
    y0=.39*scale;
  }else{
    s.pool(x-.30,z+.18,1.25*scale,1.02*scale,.44,true);
    m.drum(x,0,z,.48*scale,.05*scale,0x64503b,.38*scale,6);
    y0=.03*scale;
  }
  const leanX=.09*scale*Math.sin(seed*1.7), leanZ=.07*scale*Math.cos(seed*1.3);
  const trunkH=.90*scale;
  const t0=ring(x,y0,z,.115*scale,5), t1=ring(x+leanX,y0+trunkH,z+leanZ,.08*scale,5);
  m.band(0x744f38,t0,t1,.80);
  const cy=y0+trunkH+.16*scale, cx=x+leanX, cz=z+leanZ;
  const lobes:readonly [number,number,number,number,number,number][]=[
    [-.21,.02,.13,.43,0x3b764d,0x5b9657],
    [.22,.08,.08,.40,0x3b764d,0x649f5c],
    [.01,.05,-.21,.41,0x336846,0x538d53],
    [.02,.38,.02,.45,0x4c8551,0x87b86a],
  ];
  for(let i=0;i<lobes.length;i++){
    const [dx,dy,dz,r,dark,lit]=lobes[i];
    const ca=Math.cos(seed), sa=Math.sin(seed);
    const lx=cx+(dx*ca-dz*sa)*scale, lz=cz+(dx*sa+dz*ca)*scale;
    foliagePuff(m,lx,cy+dy*scale,lz,r*scale,dark,lit,seed+i*1.9);
  }
  if(accent){
    for(let i=0;i<3;i++){
      const a=seed+i*2.1;
      blossom(m,cx+.32*scale*Math.sin(a),cy+.19*scale,cz+.28*scale*Math.cos(a),.085*scale,accent);
    }
  }
}

// Slender swaying Tuscan cypress matching the G3.3 Blender palette.
function medCypress(m:Masonry,s:Shade,x:number,z:number,height:number,seed:number) {
  s.pool(x-.24,z+.20,.96,.78,.46,true);
  const bend=.14*Math.sin(seed*2.1), bendZ=.08*Math.cos(seed*1.7);
  m.drum(x,0,z,.12,.68,0x6e4733,.085,5);
  const tiers:readonly [number,number,number][]=[
    [.20,.44,0x1c5947],
    [.46,.47,0x2f7553],
    [.73,.30,0x4b935d],
  ];
  const pts=(t:number,r:number):Point[]=>{
    const sway=t*t;
    const cx=x+bend*sway, cz=z+bendZ*sway, yy=t*height;
    return Array.from({length:6},(_,i)=>{
      const a=i*Math.PI/3+seed*.8+t*1.1;
      const flute=1+.13*Math.cos(i*2+seed);
      return [cx+r*flute*Math.sin(a),yy,cz+r*flute*Math.cos(a)];
    });
  };
  let prev=pts(.13,.22);
  for(const [t,r,col] of tiers){
    const next=pts(t,r);
    m.band(col,prev,next,.84);
    prev=next;
  }
  const tip:Point=[x+bend,height,z+bendZ];
  for(let i=0;i<6;i++)m.face(0x7ab46a,prev[i],prev[(i+1)%6],tip);
}

function villageBench(m:Masonry,s:Shade,x:number,z:number) {
  s.pool(x-.14,z+.08,.96,.48,.40,true);
  for(const dx of [-.62,.62]){
    m.box(x+dx,0,z,.18,.39,.44,stone,.82);
  }
  m.box(x,.39,z,1.56,.085,.48,0xa96340);
  m.box(x,.475,z+.16,1.52,.22,.07,0x8f5036);
}

function terracottaPot(m:Masonry,s:Shade,x:number,z:number,accent:number,seed:number) {
  s.pool(x-.12,z+.08,.62,.52,.38,true);
  m.drum(x,0,z,.24,.30,clay,.34,6);
  m.drum(x,.30,z,.37,.08,stone,.37,6);
  foliagePuff(m,x,.49,z,.32,0x356f49,0x6ea05a,seed);
  for(let i=0;i<3;i++){
    const a=seed+i*2.09;
    blossom(m,x+.19*Math.sin(a),.61,z+.19*Math.cos(a),.085,accent);
  }
}

// Sunlit cobblestone alley ("vicolo") between house blocks with a low stone archway and climbing bougainvillea.
function vicolo(m:Masonry,s:Shade,cx:number,width:number,seed:number,arch:boolean) {
  m.box(cx,.012,-1.40,width,.010,8.40,0xc9b498);
  for(let z=-4.8;z<=2.0;z+=1.7){
    m.box(cx,.020,z,width-.18,.006,.24,0xdfd0b4);
  }
  m.box(cx,.012,-5.68,width+.10,.46,.26,stone,.82);
  m.box(cx,.472,-5.68,width+.16,.09,.32,0xe8d5b8);
  if(arch){
    const az=-.45, halfSpan=width/2;
    for(const dir of [-1,1]){
      const px=cx+dir*(halfSpan-.14);
      m.box(px,0,az,.28,2.55,.42,0xf3dfc0,.80);
      m.box(px,2.55,az,.34,.12,.48,stone);
    }
    const segs=4;
    for(let i=0;i<segs;i++){
      const t0=i/segs, t1=(i+1)/segs;
      const x0=cx-halfSpan+.10+t0*(width-.20);
      const x1=cx-halfSpan+.10+t1*(width-.20);
      const y0=2.62+.42*Math.sin(t0*Math.PI);
      const y1=2.62+.42*Math.sin(t1*Math.PI);
      const h=.26;
      const f0:Point=[x0,y0,az+.21], f1:Point=[x1,y1,az+.21];
      const f2:Point=[x1,y1+h,az+.21], f3:Point=[x0,y0+h,az+.21];
      const b0:Point=[x0,y0,az-.21], b1:Point=[x1,y1,az-.21];
      const b2:Point=[x1,y1+h,az-.21], b3:Point=[x0,y0+h,az-.21];
      const col=i===1||i===2?0xffdda1:stone;
      m.face(col,f0,f1,f2,f3);
      m.face(col,b1,b0,b3,b2);
      m.face(col,f3,f2,b2,b3);
      m.face(0xc3a884,b0,b1,f1,f0);
    }
    const vineSide=seed%2?1:-1;
    foliagePuff(m,cx+vineSide*(halfSpan-.24),2.78,az+.28,.34,0x37724c,0x67a057,seed+.4);
    foliagePuff(m,cx+vineSide*(halfSpan-.52),2.98,az+.32,.26,0xc73c68,0xef6a93,seed+1.3);
    terracottaPot(m,s,cx-vineSide*(halfSpan-.36),az+.88,seed%2?0xf2b53c:0xe65b4a,seed+.8);
  }
  s.pool(cx,-.45,width*.46,.8,.22,true);
}

interface WingBlock extends HouseOpts {
  width: number;
  gapAfter: number;
  alley?: boolean;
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

  // Staggered house clusters with sunlit pedestrian alleys ("vicoli").
  // Every house satisfies front <= 1.50 (awning clear of z=3.65) and front - depth <= -3.35 (solidly crosses z=-2.87).
  const expanded=perSide>=5;
  const wingPlan=(sign:number): WingBlock[] => {
    const east=sign===1;
    if(!expanded){
      return east ? [
        {width:5.10,front:1.44,depth:4.95,floors:3,style:"hip",palette:0,gapAfter:.38},
        {width:4.65,front:.26,depth:4.60,floors:2,style:"terrace",palette:2,gapAfter:2.04,alley:true},
        {width:4.55,front:1.18,depth:4.85,floors:2,style:"gable",palette:3,gapAfter:0},
      ] : [
        {width:4.95,front:.42,depth:4.70,floors:2,style:"gable",palette:1,gapAfter:.40},
        {width:4.80,front:1.40,depth:4.95,floors:3,style:"hip",palette:4,gapAfter:2.02,alley:true},
        {width:4.55,front:.62,depth:4.70,floors:2,style:"terrace",palette:0,gapAfter:0},
      ];
    }
    return east ? [
      {width:5.20,front:1.46,depth:5.00,floors:3,style:"hip",palette:0,gapAfter:.36},
      {width:4.70,front:.26,depth:4.62,floors:2,style:"terrace",palette:2,gapAfter:2.05,alley:true},
      {width:4.80,front:1.28,depth:4.90,floors:3,style:"gable",palette:3,gapAfter:.38},
      {width:5.05,front:.38,depth:4.68,floors:2,style:"hip",palette:1,gapAfter:1.92,alley:true},
      {width:4.85,front:1.08,depth:4.85,floors:2,style:"terrace",palette:4,gapAfter:0},
    ] : [
      {width:5.05,front:.36,depth:4.68,floors:2,style:"gable",palette:2,gapAfter:.38},
      {width:4.85,front:1.44,depth:5.02,floors:3,style:"hip",palette:1,gapAfter:2.04,alley:true},
      {width:4.95,front:.46,depth:4.72,floors:2,style:"terrace",palette:4,gapAfter:.36},
      {width:4.75,front:1.30,depth:4.90,floors:3,style:"gable",palette:0,gapAfter:1.96,alley:true},
      {width:4.80,front:.54,depth:4.70,floors:2,style:"hip",palette:3,gapAfter:0},
    ];
  };

  for(const sign of [-1,1]){
    const blocks=wingPlan(sign);
    let cursor=4.35;
    for(let i=0;i<blocks.length;i++){
      const b=blocks[i], id=(sign===1?i:i+7);
      const cx=sign*(cursor+b.width/2);
      house(m,s,cx,b.width,id,b);
      // Rear seafront planting tucked behind houses without uniform rhythm.
      if(i%2===0){
        const rx=cx-sign*(b.width*.24);
        medCypress(m,s,rx,-5.36,3.45+(id%3)*.42,id*1.3+.7);
      }else if(i===1){
        medOlive(m,s,cx+sign*.8,-5.35,1.04,id*2.1,false);
      }
      cursor+=b.width;
      if(b.alley){
        const alleyX=sign*(cursor+b.gapAfter/2);
        vicolo(m,s,alleyX,b.gapAfter,id,true);
        // Companion cypress framing the seafront corner of the alley overlook.
        medCypress(m,s,alleyX+sign*(b.gapAfter/2+.22),-5.42,3.15+(id%2)*.55,id*.9+2.4);
      }
      cursor+=b.gapAfter;
    }

    // Organic promenade sequence along z = 4.95..5.08 (strictly clear of z = 3.65 AND east bridge mouth).
    const maxSafeX=sign===1 ? half-2.75 : half-1.30;
    const spots:readonly [number,"olive"|"bench"|"pot"|"citrus"][] = expanded
      ? [
          [6.1,"olive"],[9.2,"bench"],[12.3,"pot"],[15.6,"olive"],
          [18.8,"bench"],[22.4,"citrus"],[25.6,"pot"],[29.2,"bench"],[32.1,"olive"],
        ]
      : [
          [6.2,"olive"],[9.4,"bench"],[12.8,"pot"],[16.0,"citrus"],[18.6,"bench"],
        ];
    for(let i=0;i<spots.length;i++){
      const [dist,kind]=spots[i];
      if(dist>maxSafeX)continue;
      const px=sign*dist, seed=i*1.7+(sign>0?.4:3.2);
      if(kind==="olive")medOlive(m,s,px,4.98,1.04+(i%2)*.10,seed,true);
      else if(kind==="citrus")medOlive(m,s,px,4.98,1.06,seed,true,i%2?0xffb52c:0xf26748);
      else if(kind==="bench")villageBench(m,s,px,5.08);
      else terracottaPot(m,s,px,4.95,i%2?0xe55d4a:0xf4ba3c,seed);
    }
  }

  // Welcoming stone threshold linking the Borgo promenade seamlessly to avenue.ts's NE footpath bridge.
  // Bridge deck in village local coords is y = -0.115 - (-0.18) = +0.065 (< 0.1) at local z = 4.40, width 1.86.
  const bx0=half-.68, bx1=half+.06, bz0=3.47, bz1=5.33;
  m.face(0xf0dfc2,[bx0,.013,bz1],[bx1,.065,bz1],[bx1,.065,bz0],[bx0,.013,bz0]);
  for(const dz of [bz0+.08,bz1-.08]){
    m.face(0x2f877f,[bx0,.015,dz+.06],[bx1,.067,dz+.06],[bx1,.067,dz-.06],[bx0,.015,dz-.06]);
  }
  terracottaPot(m,s,half-.56,2.86,0xe55d4a,4.1);
  if(expanded){
    // Frame the wider east terrace and north edge of the bridge mouth while leaving the arrival lane wide open.
    terracottaPot(m,s,half-2.25,5.02,0xf4ba3c,5.3);
    medOlive(m,s,half-1.35,-.85,1.02,7.3,false);
    terracottaPot(m,s,half-1.05,-3.20,0xf26748,6.4);
  }

  piazza(m,s);
  campanile(m,s);
  group.add(m.mesh(),s.mesh());
  return group;
}

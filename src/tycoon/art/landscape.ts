import { ScenicView } from "./scenicView.ts";
import { treeGeometry, treeShade, umbrellaPine } from "./park.ts";
import { islandElevation } from "./coastProfile.ts";
import { clearsRoundabouts, roadLayout } from "./roadNetwork.ts";
import * as THREE from "three";

/** Art-only site furniture: no tile ownership, route, collision, or utility effects. */
type Part="box"|"bed"|"pinus"|"trunk"|"crown"|"cypress"|"canopy"|"shade"|"bloom"|"disc"|"knoll"|"spires";
type Piece={part:Part;color:string;x:number;y:number;z:number;sx:number;sy:number;sz:number;angle:number;cast:boolean};
export type GardenPoint={x:number;z:number};
export type TreeKind="cypress"|"olive"|"flower"|"amber";

const P={
  wood:"#B57D4D",bark:"#72503B",ink:"#325251",stone:"#E3D7BE",curb:"#F0E8D6",soil:"#6B5844",
  path:"#DBD4C2",teal:"#248680",
  pine:"#2E6848",emerald:"#458B42",leaf:"#67AD4B",leafTop:"#88C95E",
  hedge:"#4E9456",hedgeTop:"#6EB369",
  rose:"#EA918B",blush:"#F6C1BA",cream:"#FFF1D6",
  amber:"#E4A143",amberDeep:"#D4873A",apricot:"#F2C263",
  marigold:"#F2BE42",lavender:"#9D8BD4",lampGlow:"#FFF4C4",
};

function seed(x:number,z:number){const a=Math.sin(x*12.9898+z*78.233)*43758.5453;return a-Math.floor(a);}

class Layout{
  pieces:Piece[]=[];
  add(part:Part,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,angle=0,cast=true){
    this.pieces.push({part,color,x,y,z,sx,sy,sz,angle,cast});
  }
  tree(x:number,y:number,z:number,kind:TreeKind,s=1,meadow=false,mature=y<0){
    const a=seed(x,z)*Math.PI*2;
    const field=mature;
    const spread=field?1.32:1;
    const umbrella=kind==="olive"&&seed(z,x)>.38;
    const shadow=(field?3.15:1.75)*s;
    this.add("shade","#122f32",x-.13*shadow,y+.012,z-.10*shadow,shadow,1,shadow,0,false);
    if(field)this.add("bed",seed(x*3,z)>.5?"#fff0c8":"#effff4",x,y,z,1.58*s,.42*s,1.46*s,a,false);
    else if(!meadow)this.add("disc",P.bark,x,y+.055*s,z,.34*s,.11*s,.34*s,0,false);
    // A flatter broadleaf crown needs a taller trunk on the mature trees.
    const stem=field&&kind==="olive"&&!umbrella?1.54*s:1.30*s;
    this.add("trunk",P.bark,x,y+stem/2,z,.23*s,stem,.23*s,a);
    if(kind==="cypress"){
      this.add("cypress","#489b7d",x,y+1.98*s,z,.96*s,3.04*s,.96*s,a);
    }else if(umbrella){
      const size=(field?2.36:meadow?1.97:1.75)*s;
      this.add("pinus",seed(x*3,z)>.5?"#fff1c9":"#d4f1ef",x,y+1.86*s,z,size,1.92*s,size,a);
    }else{
      const tint=kind==="flower"?"#ff8b89":kind==="amber"?"#efb03e":seed(x+31,z)>.45?"#a1ce6b":"#7bb560";
      const size=spread*s;
      const height=(kind==="olive"?1.25:1.56)*size;
      const cy=y+1.54*size;
      this.add("canopy",tint,x,cy,z,1.64*size,height,1.58*size,a);
      // Small clusters of blossom at the shoulders of the six sculpted
      // lobes. Match the tree’s local frame, never add a meadow batch.
      if(!meadow&&kind!=="olive"){
        for(const [u,v,w] of [[-.36,.214,.17],[.225,.288,.23],[.19,.252,-.379],[-.18,.472,.04]]){
          const dx=1.64*u*size,dz=1.58*w*size;
          const dot=kind==="amber"?"#fff1a0":"#ffe9d9";
          this.add("bloom",dot,x+dx*Math.cos(a)+dz*Math.sin(a),cy+v*height,z-dx*Math.sin(a)+dz*Math.cos(a),.22*s,.175*s,.22*s,a,false);
        }
      }
    }
  }
  promenade(x:number,z:number,length:number,width:number,alongX:boolean){
    // Joints and edge inlays share the non-casting box batch with the path.
    const inset=(offset:number,cross:number,long:number,wide:number,tint:string)=>{
      this.add("box",tint,x+(alongX?offset:cross),-.132,z+(alongX?cross:offset),
        alongX?long:wide,.007,alongX?wide:long,0,false);
    };
    this.add("box",P.path,x,-.22,z,alongX?length:width,.17,alongX?width:length,0,false);
    const count=Math.max(1,Math.round(length/1.35));
    for(let i=1;i<count;i++)inset(length*(i/count-.5),0,.025,width-.28,"#ab9e8d");
    for(const side of [-1,1]){
      inset(0,side*(width/2-.095),length,.115,"#4f817a");
      // Small brass inlays pick out stations along each stone walk.
      for(let i=1;i<count;i+=3)inset(length*(i/count-.5),side*(width/2-.24),.32,.14,"#d4a450");
    }
  }
  bench(x:number,y:number,z:number,a=0,s=1){
    this.add("shade","#302a23",x,y+.018,z,1.55*s,1,.85*s,a,false);
    const put=(color:string,lx:number,ly:number,lz:number,w:number,h:number,d:number)=>{
      this.add("box",color,x+(lx*Math.cos(a)+lz*Math.sin(a))*s,y+ly*s,z+(-lx*Math.sin(a)+lz*Math.cos(a))*s,w*s,h*s,d*s,a);
    };
    for(const v of [-.42,.42]){put(P.ink,v,.19,0,.09,.38,.38);put(P.ink,v,.40,-.18,.065,.66,.07);}
    for(let i=0;i<3;i++)put(P.wood,0,.40,-.135+i*.135,1.13,.07,.11);
    for(let i=0;i<2;i++)put(P.wood,0,.57+i*.13,-.19,1.13,.10,.055);
  }
  flowerbed(x:number,y:number,z:number,s=1,a=0){
    this.add("shade","#342d22",x,y+.016,z,1.27*s,1,.93*s,a,false);
    const rot=(lx:number,lz:number)=>[x+(lx*Math.cos(a)+lz*Math.sin(a))*s,z+(-lx*Math.sin(a)+lz*Math.cos(a))*s] as const;
    this.add("box",P.curb,x,y+.13*s,z,.88*s,.26*s,.62*s,a);
    this.add("box",P.soil,x,y+.266*s,z,.74*s,.02*s,.48*s,a,false);
    for(let i=0;i<3;i++){
      const [bx,bz]=rot((i-1)*.22,0);
      this.add("crown",i===1?P.hedgeTop:P.hedge,bx,y+.39*s,bz,.34*s,.28*s,.38*s,a);
    }
    const colors=[P.marigold,P.rose,P.lavender,P.cream];
    const pts=[[-.22,-.06],[.0,.08],[.21,-.05],[-.08,.11]] as const;
    pts.forEach(([lx,lz],i)=>{
      const [px,pz]=rot(lx,lz);
      this.add("bloom",colors[(i+Math.floor(seed(x,z)*4))%4]!,px,y+.53*s,pz,.13*s,.11*s,.13*s,0,false);
    });
  }
  hedge(x:number,y:number,z:number,length:number,alongX:boolean,s=1,flowers=true){
    const thick=.56*s,h=.46*s;
    this.add("box",P.hedge,x,y+h/2,z,alongX?length:thick,h,alongX?thick:length,0,true);
    const puffs=Math.max(2,Math.min(4,Math.round(length/(1.15*s))));
    for(let i=0;i<puffs;i++){
      const off=-length/2+(i+.5)*(length/puffs);
      const px=alongX?x+off:x,pz=alongX?z:z+off;
      this.add("crown",i%2?P.hedgeTop:P.leaf,px,y+h*.92,pz,alongX?.68*s:.54*s,.34*s,alongX?.54*s:.68*s,0,true);
      if(flowers){
        this.add("bloom",i%2?P.cream:P.rose,px+(alongX?.08*s:0),y+h*1.22,pz+(alongX?0:.08*s),.12*s,.10*s,.12*s,0,false);
      }
    }
  }
  shrub(x:number,y:number,z:number,s=1,blossom=false){
    const a=seed(x,z)*Math.PI*2;
    this.add("crown",P.emerald,x,y+.26*s,z,.76*s,.52*s,.68*s,a);
    this.add("crown",P.leafTop,x+Math.cos(a)*.22*s,y+.34*s,z+Math.sin(a)*.18*s,.52*s,.42*s,.50*s,a+.6);
    if(blossom){
      this.add("bloom",seed(z,x)>.5?P.marigold:P.rose,x-.14*s,y+.49*s,z+.12*s,.14*s,.12*s,.14*s,0,false);
      this.add("bloom",P.cream,x+.18*s,y+.47*s,z-.08*s,.12*s,.10*s,.12*s,0,false);
    }
  }
  bollard(x:number,y:number,z:number,s=1){
    this.add("trunk",P.ink,x,y+.25*s,z,.09*s,.50*s,.09*s);
    this.add("bloom",P.lampGlow,x,y+.52*s,z,.14*s,.11*s,.14*s,0,false);
  }
  lamp(x:number,y:number,z:number,a=0){
    this.add("shade","#162c2e",x,y+.018,z,.84,1,.78,0,false);
    this.add("disc",P.ink,x,y+.08,z,.32,.16,.32,0,true);
    this.add("disc",P.amber,x,y+.18,z,.205,.065,.205,0,true);
    const flag=(offset:number,height:number,w:number,h:number,depth:number,color:string)=>{
      this.add("box",color,x+offset*Math.cos(a),y+height,z-offset*Math.sin(a),w,h,depth,a,false);
    };
    flag(.33,2.38,.73,.042,.065,P.ink);
    flag(.38,1.93,.48,.86,.04,P.teal);
    flag(.38,1.53,.48,.063,.05,P.amber);
    flag(.38,1.96,.32,.102,.056,P.cream);
    flag(.38,1.96,.10,.32,.068,P.cream);
    this.add("trunk",P.ink,x,y+1.40,z,.13,2.72,.13);
    this.add("box",P.ink,x+.24*Math.cos(a),y+2.74,z-.24*Math.sin(a),.60,.08,.10,a);
    this.add("box",P.ink,x+.48*Math.cos(a),y+2.72,z-.48*Math.sin(a),.34,.08,.24,a);
    this.add("bloom",P.lampGlow,x+.48*Math.cos(a),y+2.59,z-.48*Math.sin(a),.24,.18,.24,0,false);
  }
}

/** Deterministic garden tile arrangement, strictly bounded within each 2.4x2.4 tile footprint. */
export function gardenLayout(points:readonly GardenPoint[]){
  const l=new Layout();
  for(const {x,z} of points){
    const variant=Math.floor(seed(x,z)*3);
    l.add("disc",P.stone,x-.36,.033,z+.32,.78,.065,.69,0,false);
    l.add("disc",P.stone,x+.28,.033,z+.32,.56,.065,.66,0,false);
    if(variant===0){
      l.tree(x+.24,0,z-.26,"olive",.68);
      l.bench(x-.12,0,z+.72,0,.78);
      l.flowerbed(x-.64,0,z-.48,.66);
    }else if(variant===1){
      l.tree(x-.22,0,z-.24,"flower",.68);
      l.flowerbed(x+.54,0,z+.12,.72);
      l.hedge(x-.54,0,z+.78,.94,true,.72,true);
      l.bollard(x+.82,0,z+.78,.80);
    }else{
      l.tree(x+.34,0,z-.30,"cypress",.68);
      l.bench(x-.14,0,z+.70,0,.76);
      l.shrub(x-.58,0,z-.42,.68,true);
      l.bollard(x+.78,0,z+.74,.80);
    }
  }
  return l.pieces;
}

export interface Field extends GardenPoint { width:number; depth:number; }

/** Irregular collars of thyme and limestone around the mature trees.
 * Replaces the old exposed cylinder in the non-shadowing perimeter batch. */
function treeBedGeometry(){
  const pos:number[]=[],colors:number[]=[],index:number[]=[];
  const point=(x:number,y:number,z:number,hex:string)=>{
    const tint=new THREE.Color(hex);
    pos.push(x,y,z);colors.push(tint.r,tint.g,tint.b);
    return pos.length/3-1;
  };
  point(0,.15,0,"#68503a");
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,r=.43+.045*Math.cos(3*a)+.02*Math.sin(5*a);
    point(Math.sin(a)*r,.014,Math.cos(a)*r,i%3?"#497237":"#749644");
    index.push(0,1+i,1+(i+1)%12);
  }
  for(const [x,z,count] of [[-.19,.06,5],[.09,-.22,5],[.19,.18,4]]){
    const base=point(x,.08,z,"#235546");
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+.53;
      const dx=Math.sin(a),dz=Math.cos(a);
      const left=point(x+.071*dx-.073*dz,.32,z+.071*dz+.073*dx,"#68a843");
      const tip=point(x+.204*dx,.71+.26*Math.cos(i*3),z+.204*dz,i%2?"#bfd858":"#84ca6f");
      const right=point(x+.071*dx+.073*dz,.32,z+.071*dz-.073*dx,"#638d4c");
      index.push(base,left,tip,base,tip,right);
    }
  }
  for(const [x,z,r] of [[-.013,.231,.083],[-.11,.29,.06],[.30,-.04,.073]]){
    const tip=point(x,.39,z,"#f1ce94");
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.5;
      point(x+r*Math.sin(a),.04,z+r*Math.cos(a),"#ad8e64");
      index.push(tip,tip+1+i,tip+1+(i+1)%4);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Grey-green rosettes sit at the base of each spike. The creases and
 * warm leaf tips read even in low quality mode without cast shadows. */
function herbGeometry(){
  const pos:number[]=[0,.18,0],colors:number[]=[.29,.49,.5],index:number[]=[];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,height=i%2?.34:.24,radius=i%2?.42:.49;
    for(const [delta,w,h] of [[-.40,.20,.071],[0,.24,height*.84],[.40,.20,.071],[.06,radius,height]]){
      pos.push(Math.sin(a+delta)*w,h,Math.cos(a+delta)*w);
      const shine=h/height;
      colors.push(.23+shine*1.1,.58+shine*.62,.84+shine*.42);
    }
    const p=i*4+1;
    index.push(0,p,p+1,0,p+1,p+2,p,p+3,p+1,p+1,p+3,p+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Low mounds of evergreen foliage, bright at the tips. */
function shrubGeometry(){
  const geo=new THREE.SphereGeometry(.5,8,4);
  const pos=geo.getAttribute("position"),colors:number[]=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const fold=Math.sin(9*x+2*z)*Math.cos(10*z-1);
    pos.setXYZ(i,x*(.92+.065*fold),y*(.95+.1*fold),z*(.92+.065*fold));
    const s=y+.5+.14*fold;
    colors.push(.09+1.36*s,.37+.87*s,.55+.54*s);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

/** Three flower heads per stem cluster with separate shades on the tips. */
function wildflowerGeometry(){
  const pos:number[]=[],colors:number[]=[],idx:number[]=[];
  const point=(x:number,y:number,z:number,shade:number)=>{
    pos.push(x,y,z);
    colors.push(shade,shade,shade);
  };
  const bud=(x:number,z:number,r:number,h:number)=>{
    const start=pos.length/3;
    point(x,0,z,.47);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      const j=start+i+1,k=start+(i+1)%6+1;
      point(x*1.14+r*Math.sin(a),(.44+.08*(i%2))*h,z*1.12+r*Math.cos(a),.85+.22*(i%2));
      idx.push(start,k,j,j,k,start+7);
    }
    point(x*1.34,h,z*1.30,1.75);
  };
  bud(-.224,-.09,.166,.79);
  bud(.15,-.17,.155,1);
  bud(.04,.194,.154,.68);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Copses follow the survey line of each unsold plot. Preserve clear ground
 * around its sign and remove all of its plants together on purchase. */
export function fieldLayout(fields:readonly Field[]){
  const l=new Layout();
  for(const {x,z,width,depth} of fields){
    if(Math.min(width,depth)<12)continue;
    const side=seed(x+31,z-67)>.5?1:-1;
    const palette=[["#b190f5","#ecd5ff"],["#ffbe39","#ffefac"],["#ff755c","#ffc4ab"]][Math.floor(seed(x+2,z-3)*3)];
    for(const dir of [-1,1]){
      const u=x+dir*(width/2-3.1),v=z+dir*side*(depth/2-3);
      const n=seed(u,v);
      const px=(i:number)=>u-dir*i,pz=(i:number)=>v-dir*side*i;
      const bend=.26+seed(v,u)*.64;
      l.add("shade","#48703b",px(.58),.003,pz(.56),4.16,1,3.28,-bend*side,false);
      l.add("shade","#48703b",px(1.97),.004,pz(1.4),3.32,1,2.38,bend*side,false);
      l.tree(u,.001,v,n<.42?"olive":n<.78?"cypress":"flower",.74+n*.24,true);
      if(n>.4)l.tree(px(2),.001,pz(.6),"olive",.67,true);
      const flowers=(a:number,b:number,s:number,light:boolean)=>{
        const tx=px(a),tz=pz(b);
        const angle=seed(tx,tz)*Math.PI*2;
        l.add("knoll",light?"#75b949":"#489352",tx,0,tz,1.13*s,.96*s,1.03*s,angle,false);
        l.add("spires",palette[Number(light)],tx,.14*s,tz,.84*s,.71*s,.84*s,angle,false);
      };
      for(let j=0;j<(n>.5?4:3);j++){
        const a=.38+j*.91+seed(j,v)*.38;
        flowers(a,1.17+bend*Math.sin(j)+.32*seed(j,u),1.25-.12*j,j===1);
      }
      flowers(-1.16,.22,.99,false);
      flowers(-.76,1.13,.77,true);
      if(width>=20){
        // A small satellite patch, offset along the long edge.
        const at=4.6+seed(v,n)*2.44;
        l.add("shade","#315438",px(at)+.22,.003,pz(.23)-.23,2.29,1,1.76,bend,false);
        flowers(at-.26,.38,.82,false);
        flowers(at+.51,.05,.59,true);
      }
    }
  }
  return l.pieces;
}

/** Outside the playable grid; strictly clear of south/east vehicle lanes, driveway, parking and west utility yard. */
export function perimeterLayout(w:number,d:number){
  const l=new Layout();
  const north=-d/2-2.3,south=d/2+8.05,east=w/2+8.05,west=-w/2-2.3;
  const roadInner=d/2+1.5,roadOuter=d/2+6.9;
  const eRoadInner=w/2+1.5,eRoadOuter=w/2+6.9;
  // Mostly evergreen with occasional blossom and citrus in small stands.
  const pick=(x:number,z:number)=>{
    const grove=seed(Math.floor(x/9),Math.floor(z/9));
    const tree=seed(x*1.3,z*1.7);
    return tree<.45?"olive":tree<.71?"cypress":grove<.58?"flower":"amber";
  };

  // 1. North boulevard (stops west of the East road lane)
  const nLen=w+3.2,nCx=-.4;
  l.promenade(nCx,north,nLen,1.65,true);
  l.add("box",P.curb,nCx,-.14,north-.88,nLen,.16,.14,0,false);
  l.add("box",P.curb,nCx,-.14,north+.88,nLen,.14,.12,0,false);
  for(let x=-w/2+1.2;x<=w/2-.8;x+=6){
    const idx=Math.round((x+w/2)/6);
    if(x>-4.7&&x<2.1)continue;
    if(idx%2===0){
      l.bench(x,-.13,north+.28,Math.PI,.96);
      l.flowerbed(x+2.0,-.13,north-.08,.90);
    }else{
      l.lamp(x,-.13,north-.55,0);
      l.hedge(x+2.2,-.32,north-1.30,2.2,true,.82,idx%3===1);
    }
  }

  // Helper so perimeter trees/shrubs follow coastal micro-relief without floating on convex hill chords.
  const ground=(x:number,z:number)=>{
    const y=islandElevation(w,d,x,z);
    return y-Math.min(.06,Math.max(0,(y+.32)*.08));
  };
  const net=roadLayout(w,d);
  const clearRb=(x:number,z:number,pad=1.35)=>clearsRoundabouts(w,d,x,z,pad);
  const hitsNeBridge=(x:number,z:number)=>x>w/2-2.6&&x<net.ne.x-net.ne.rCurb+.4&&Math.abs(z-net.ne.z)<1.95;
  const hitsParkingWalk=(x:number,z:number)=>x>2.8&&x<5.3&&z>roadOuter-.5&&z<roadOuter+5.2;

  // 2. North multi-row parkland grove (rich background backdrop)
  for(const rowZ of [-d/2-5.8,-d/2-10.2]){
    for(let x=-w/2-13.5;x<=w/2+14.0;x+=5.8){
      if(x>eRoadInner-1.8&&x<eRoadOuter+1.8)continue;
      const ox=(seed(x,rowZ)-.5)*1.5,oz=(seed(rowZ,x)-.5)*1.1;
      const tx=x+ox,tz=rowZ+oz;
      if(rowZ < -d/2-9 && Math.abs(tx)<w/2+1)continue;
      if(Math.abs(tx)<3.3)continue;
      if(tx>eRoadInner-1.6&&tx<eRoadOuter+1.6)continue;
      if(!clearRb(tx,tz,1.4)||hitsNeBridge(tx,tz))continue;
      l.tree(tx,ground(tx,tz),tz,pick(tx,tz),.95+seed(tz,tx)*.38,false,true);
      const sx=tx+1.7,sz=tz+1.1;
      if(seed(x+7,rowZ+3)>.48&&!(sx>eRoadInner-1.8&&sx<eRoadOuter+1.8)&&clearRb(sx,sz,1.0)&&!hitsNeBridge(sx,sz))l.shrub(sx,ground(sx,sz),sz,.85+seed(x,tz)*.35,seed(rowZ,tx)>.55);
    }
  }
  for(let x=-w/2-14.0;x<=w/2+14.0;x+=6.2){
    const ox=(seed(x+3,-d/2-14.8)-.5)*1.6,oz=(seed(-d/2-14.8,x)-.5)*1.0;
    const tx=x+ox,tz=-d/2-14.8+oz;
    if(Math.abs(tx)<w/2+1 || (tx>eRoadInner-1.8 && tx<eRoadOuter+1.8))continue;
    if(!clearRb(tx,tz,1.4)||hitsNeBridge(tx,tz))continue;
    l.tree(tx,ground(tx,tz),tz,pick(x,-d/2-14.8),1.05+seed(x,d)*.42,false,true);
  }

  // Garden steps link the village square to the northern walk.
  for(let i=0;i<6;i++)l.add("box",i%2?"#dfc8a9":"#f5dcbc",0,-.255,-d/2-3.68-i,3,.14,.98,0,false);
  for(const sign of [-1,1]){
    l.hedge(sign*1.92,-.32,-d/2-6.32,4.95,false,.94,true);
    l.lamp(sign*1.93,-.32,-d/2-3.65,sign>0?Math.PI:0);
  }

  // 3. West border segments (strictly clear of utility yard z in [-8.4, 4.4])
  for(const [z0,z1] of [[-d/2-1.4,-10.0],[6.4,d/2+1.2]] as const){
    if(z1-z0<2.0)continue;
    const len=z1-z0,cz=(z0+z1)/2;
    l.promenade(west,cz,len,1.65,false);
    l.add("box",P.curb,west-.88,-.14,cz,.14,.16,len,0,false);
    for(let z=z0+1.6;z<z1-1.2;z+=5.6){
      const tx=west-2.5;
      if(clearRb(tx,z,1.3))l.tree(tx,ground(tx,z),z,pick(west,z),.95+seed(z,west)*.28,false,true);
      if(Math.abs(z)%11<5.6)l.lamp(west-.45,-.13,z,Math.PI/2);
      else l.hedge(west-1.30,-.32,z,2.0,false,.80,true);
    }
  }
  // Far-west woodland grove behind utility yard (strictly clear of SW roundabout)
  for(const colX of [-w/2-10.8,-w/2-15.2]){
    for(let z=-d/2-2.0;z<=d/2+8.0;z+=6.0){
      const ox=(seed(colX,z)-.5)*1.2,oz=(seed(z,colX)-.5)*1.4;
      const tz=z+oz;
      const besideApron=colX<-w/2-14&&Math.abs(tz-d/2-4.2)<5;
      const besidePier=colX<-w/2-14&&Math.abs(tz)<3;
      const tx=colX+ox-(besideApron?2.2:0)+(besidePier?.72:0);
      if(tx>-w/2-13.2&&tz>roadInner-1.8&&tz<roadOuter+1.8)continue;
      if(!clearRb(tx,tz,1.4))continue;
      l.tree(tx,ground(tx,tz),tz,pick(colX,z),1.0+seed(z+2,colX)*.35,false,true);
      if(seed(z,colX+5)>.55){
        const sx=tx+1.2,sz=tz+1.4;
        if(clearRb(sx,sz,1.0)&&!(sx>-w/2-13.2&&sz>roadInner-1.8&&sz<roadOuter+1.8))l.shrub(sx,ground(sx,sz),sz,.85,true);
      }
    }
  }

  // 4. South outer promenade (split cleanly around parking/walkway and terminating at SW/SE roundabouts)
  const hitsEastRoad=(x:number,pad=1.6)=>x>eRoadInner-pad&&x<eRoadOuter+pad;
  const swStopX=net.sw.xJoin-.1;
  const seStopX=net.se.xIn-.1;
  for(const [x0,x1] of [[swStopX,3.1],[7.1,seStopX]] as const){
    if(x1-x0<1.0)continue;
    const len=x1-x0,cx=(x0+x1)/2;
    l.promenade(cx,south,len,1.5,true);
    l.add("box",P.curb,cx,-.14,south+.82,len,.14,.12,0,false);
  }
  for(let x=swStopX+2.0;x<=seStopX-1.0;x+=6.0){
    const inDriveway=x>2.3&&x<8.4;
    if(Math.abs(x)>2.95&&!inDriveway&&clearRb(x,south,.9)&&!hitsParkingWalk(x,south)){
      if(Math.round(Math.abs(x)/6)%2===0)l.lamp(x,-.13,south,Math.PI);
      else{
        l.bench(x,-.13,south+.25,0,.94);
        if(!hitsEastRoad(x+1.9,1.2)&&clearRb(x+1.9,south+.12,.9)&&x+1.9<seStopX-.8)l.flowerbed(x+1.9,-.13,south+.12,.82);
      }
    }
    const hitsParking=(tx:number)=>tx>-.3&&tx<17.3;
    if(!hitsParking(x)&&clearRb(x,south+2.3,1.35))l.tree(x,ground(x,south+2.3),south+2.3,pick(x,south),.96+seed(x,south)*.28,false,true);
    if(!hitsParking(x+2.4)&&clearRb(x+2.4,south+6.5,1.35))l.tree(x+2.4,ground(x+2.4,south+6.5),south+6.5,pick(x+2,south+6),1.05+seed(south,x)*.32,false,true);
  }

  // 5. East outer promenade & park belt (terminating cleanly at NE/SE roundabouts)
  const hitsSouthRoad=(z:number,pad=1.6)=>z>roadInner-pad&&z<roadOuter+pad;
  const neStopZ=net.ne.zJoin-.1;
  const seStopZ=net.se.zOut-.1;
  if(seStopZ-neStopZ>1.0){
    const len=seStopZ-neStopZ,cz=(neStopZ+seStopZ)/2;
    l.promenade(east,cz,len,1.5,false);
    l.add("box",P.curb,east+.82,-.14,cz,.12,.14,len,0,false);
  }
  for(let z=neStopZ+1.6;z<=seStopZ-1.2;z+=6.0){
    const idx=Math.round((z+d/2)/6);
    if(!hitsSouthRoad(z,1.4)&&clearRb(east,z,.9)){
      if(idx%2===0)l.lamp(east,-.13,z,-Math.PI/2);
      else{
        l.bench(east,-.13,z,-Math.PI/2,.95);
        if(!hitsSouthRoad(z+2.2,1.4)&&clearRb(east+.52,z+2.2,.9)&&z+2.2<seStopZ-1.0)l.hedge(east+.52,-.13,z+2.2,2.0,false,.80,idx%4===1);
      }
      if(clearRb(east+2.7,z,1.35))l.tree(east+2.7,ground(east+2.7,z),z,pick(east,z),.98+seed(east,z)*.28,false,true);
    }
    const tx=east+7,tz=z+2.6;
    if(clearRb(tx,tz,1.45))l.tree(tx,ground(tx,tz),tz,pick(east+7,z+2),1.06+seed(z,east+7)*.34,false,true);
    if(idx%2===1&&!hitsSouthRoad(z-1.5,1.4)&&clearRb(east+1.6,z-1.5,1.0))l.shrub(east+1.6,ground(east+1.6,z-1.5),z-1.5,.82,true);
  }

  // A staggered low understorey softens the regular roadside rows.
  for(const tree of l.pieces.filter(p=>p.part==="pinus"||p.part==="canopy"||p.part==="cypress")){
    const {x,z}=tree;
    const northBand=z<-d/2-4.8&&z>-d/2-7&&Math.abs(x)>4&&Math.abs(x)<w/2-1;
    const westBand=x<-w/2-9.5&&x>-w/2-14&&Math.abs(z)<d/2-2;
    const eastBand=x>w/2+10&&Math.abs(z)<d/2-2;
    if(northBand||westBand||eastBand){
      if(!clearRb(x-.06,z+.58,1.0))continue;
      const sy=ground(x-.06,z+.58);
      l.add("shade","#355f39",x-.06,sy+.01,z+.58,3.55,1,1.97,0,false);
      l.shrub(x-.73,ground(x-.73,z+.64),z+.64,1.35,true);
      if(seed(x,z)>.3)l.shrub(x+.6,ground(x+.6,z+.78),z+.78,.94,true);
    }
  }
  return l.pieces;
}

function geometry(part:Part):THREE.BufferGeometry{
  switch(part){
    case "box":return new THREE.BoxGeometry(1,1,1);
    case "trunk":return new THREE.CylinderGeometry(.38,.52,1,8);
    case "crown":return shrubGeometry();
    case "bed":return treeBedGeometry();
    case "pinus":return umbrellaPine();
    case "canopy":case "cypress":return treeGeometry(part);
    case "shade":return treeShade();
    case "knoll":return herbGeometry();
    case "spires":return wildflowerGeometry();
    case "bloom":return new THREE.SphereGeometry(.5,6,3);
    case "disc":return new THREE.CylinderGeometry(.5,.5,1,12);
  }
}

/** At most 12 draw batches. Instance colors carry the vibrant Two Point palette. */
export function createLandscape(pieces:readonly Piece[],name:string){
  const root=new THREE.Group();root.name=name;
  const buckets=new Map<string,Piece[]>();
  for(const p of pieces){const key=p.part+":"+p.cast;const list=buckets.get(key)??[];list.push(p);buckets.set(key,list);}
  const dummy=new THREE.Object3D();
  for(const list of buckets.values()){
    const first=list[0]!;
    const glowing=first.part==="bloom"&&!first.cast;
    const geo=geometry(first.part);
    const mat=first.part==="shade"
      ?new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,toneMapped:false})
      :glowing
      ?new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,emissive:0x261f0e,emissiveIntensity:.25})
      :new THREE.MeshStandardMaterial({color:0xffffff,roughness:.84,vertexColors:geo.hasAttribute("color")});
    const mesh=new THREE.InstancedMesh(geo,mat,list.length);
    mesh.name=name+":"+first.part+":"+first.cast;
    list.forEach((p,i)=>{
      dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx,p.sy,p.sz);dummy.rotation.set(0,p.angle,0);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(p.color));
    });
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.castShadow=first.cast;mesh.receiveShadow=true;root.add(mesh);
  }
  root.userData={pieces:pieces.length,batches:buckets.size};
  return root;
}

/** A complete overview uses the untouched static buffers. A second set of
 * instance attributes shares the same geometry and materials for close-ups.
 * Only one of the two sets is ever submitted. Neither allocates on zoom. */
export function landscapeVisibility(root:THREE.Group){
  const overview=new THREE.Box3();
  const batches=root.children.filter((m):m is THREE.InstancedMesh=>m instanceof THREE.InstancedMesh).map(full=>{
    const mesh=full.clone();
    mesh.name=full.name+":near";
    mesh.visible=false;
    root.add(mesh);
    const matrices=full.instanceMatrix.array;
    const colors=full.instanceColor!.array;
    const matrix=new THREE.Matrix4();
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    const bounds=Array.from({length:mesh.count},(_,i)=>{
      mesh.getMatrixAt(i,matrix);
      const b=mesh.geometry.boundingBox!.clone().applyMatrix4(matrix);
      // All casters are already present when the actual geometry fits.
      overview.union(b);
      // Retain potential shadow casters just outside a partial view.
      if(mesh.castShadow)b.expandByScalar(3.6);
      return b;
    });
    const order=Int32Array.from(bounds,(_,i)=>i);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    // Three checks instance uploads once per object per frame, and advances
    // its frame number *between* scene traversal and shadow rendering. A
    // shadow caster reused on the next traversal can therefore draw the
    // previous camera's matrices until the next render (indefinitely in pause).
    // Alternate object identities only after a shadow draw and a re-pack.
    // Share both GPU buffers. No second batch is submitted or copied.
    let active=mesh,shadowed=false;
    const alternate=mesh.castShadow ? new THREE.InstancedMesh(mesh.geometry,mesh.material,0) : null;
    if(alternate){
      alternate.name=mesh.name+":alternate";
      alternate.instanceMatrix=mesh.instanceMatrix;
      alternate.instanceColor=mesh.instanceColor;
      alternate.boundingSphere=mesh.boundingSphere;
      alternate.castShadow=alternate.receiveShadow=true;
      alternate.visible=false;
      alternate.onAfterShadow=mesh.onAfterShadow=()=>{shadowed=true;};
    }
    function show(count:number,dirty:boolean){
      if(dirty){
        if(shadowed&&alternate){
          active.visible=false;
          active=active===mesh?alternate:mesh;
          if(!active.parent)root.add(active);
        }
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor!.needsUpdate=true;
      }
      active.count=count;
      active.visible=count>0;
      shadowed=false;
    }
    return {full,mesh,matrices,colors,bounds,order,show};
  });
  const view=new ScenicView();
  return (camera:THREE.OrthographicCamera)=>{
    if(!view.changed(camera))return;
    // A tall viewport may span the whole island vertically and still miss
    // both sides. A partial overview follows the same shadow-safe path as a
    // close-up, including on the first frame after a quarter turn.
    const wide=(camera.top-camera.bottom)/camera.zoom>=65&&view.contains(overview);
    for(const {full,mesh,matrices,colors,bounds,order,show} of batches){
      full.visible=wide;
      if(wide){show(0,false);continue;}
      let count=0,dirty=false;
      for(let i=0;i<bounds.length;i++){
        if(!view.intersects(bounds[i]))continue;
        if(order[count]!==i){
          order[count]=i;
          for(let k=0;k<16;k++)mesh.instanceMatrix.array[count*16+k]=matrices[i*16+k];
          for(let k=0;k<3;k++)mesh.instanceColor!.array[count*3+k]=colors[i*3+k];
          dirty=true;
        }
        count++;
      }
      show(count,dirty);
    }
  };
}

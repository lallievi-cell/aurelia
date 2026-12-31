import { ScenicView } from "./scenicView.ts";
import { treeGeometry, treeShade, umbrellaPine } from "./park.ts";
import { islandElevation, coastMetrics } from "./coastProfile.ts";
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

const CYPRESS_TINTS=["#489573","#52a37c","#3e8568"] as const;
const PINE_TINTS=["#f5edd6","#e7f2d6","#d8ebd8"] as const;
const OLIVE_TINTS=["#6ba353","#7eb55c","#588d4e","#8cc067"] as const;
const FLOWER_TINTS=["#ee8f88","#f4a69b"] as const;

function seed(x:number,z:number){const a=Math.sin(x*12.9898+z*78.233)*43758.5453;return a-Math.floor(a);}

class Layout{
  pieces:Piece[]=[];
  add(part:Part,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,angle=0,cast=true){
    this.pieces.push({part,color,x,y,z,sx,sy,sz,angle,cast});
  }
  tree(x:number,y:number,z:number,kind:TreeKind,s=1,meadow=false,mature=y<0,forcePine?:boolean){
    const a=seed(x,z)*Math.PI*2;
    const h=seed(x*2.1+7,z*1.7-3);
    const field=mature;
    const spread=field?1.32:1;
    const umbrella=forcePine===true?true:forcePine===false?false:kind==="olive"&&seed(z,x)>.38;
    const shadow=(field?3.15:1.75)*s;
    this.add("shade","#122f32",x-.13*shadow,y+.012,z-.10*shadow,shadow,1,shadow,0,false);
    if(field)this.add("bed",seed(x*3,z)>.5?"#fff0c8":"#effff4",x,y,z,1.58*s,.42*s,1.46*s,a,false);
    else if(!meadow)this.add("disc",P.bark,x,y+.055*s,z,.34*s,.11*s,.34*s,0,false);
    // A flatter broadleaf crown needs a taller trunk on the mature trees.
    const stem=field&&kind==="olive"&&!umbrella?1.54*s:1.30*s;
    this.add("trunk",P.bark,x,y+stem/2,z,.23*s,stem,.23*s,a);
    if(kind==="cypress"&&!umbrella){
      const tint=CYPRESS_TINTS[Math.floor(h*CYPRESS_TINTS.length)]!;
      this.add("cypress",tint,x,y+1.98*s,z,.96*s,3.04*s,.96*s,a);
    }else if(umbrella){
      const size=(field?2.36:meadow?1.97:1.75)*s;
      const tint=PINE_TINTS[Math.floor(h*PINE_TINTS.length)]!;
      this.add("pinus",tint,x,y+1.86*s,z,size,1.92*s,size,a);
    }else{
      const tint=kind==="flower"
        ?FLOWER_TINTS[Math.floor(h*FLOWER_TINTS.length)]!
        :kind==="amber"
        ?"#e8b347"
        :OLIVE_TINTS[Math.floor(h*OLIVE_TINTS.length)]!;
      const size=spread*s;
      const height=(kind==="olive"?1.25:1.56)*size;
      const cy=y+1.54*size;
      this.add("canopy",tint,x,cy,z,1.64*size,height,1.58*size,a);
      // Small clusters of blossom at the shoulders of the sculpted domes.
      // Match the tree's local frame, never add a meadow batch.
      if(!meadow&&kind!=="olive"){
        for(const [u,v,w] of [[-.34,.20,.16],[.23,.27,.22],[.18,.24,-.36],[-.16,.44,.05]]){
          const dx=1.64*u*size,dz=1.58*w*size;
          const dot=kind==="amber"?"#fff1a6":"#ffe8dc";
          this.add("bloom",dot,x+dx*Math.cos(a)+dz*Math.sin(a),cy+v*height,z-dx*Math.sin(a)+dz*Math.cos(a),.20*s,.16*s,.20*s,a,false);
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

/** Low broad 3-lobed Mediterranean maquis cushions, deep cool green below and sunlit olive tips. */
function shrubGeometry(){
  const geo=new THREE.SphereGeometry(.5,8,4);
  const pos=geo.getAttribute("position"),colors:number[]=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const ang=Math.atan2(z,x);
    const lobes=1+.14*Math.cos(3*ang+.4)+.07*Math.sin(2*ang-.8);
    const flatY=y<0?y*.58:y*.84;
    const ridge=Math.sin(8*x+3*z)*Math.cos(9*z-2);
    const widen=y<0?1.12:0.96;
    pos.setXYZ(i,x*lobes*widen*(.94+.05*ridge),flatY*(.96+.08*ridge),z*lobes*widen*(.94+.05*ridge));
    const s=Math.max(0,Math.min(1,(y+.5)*.92+.12*ridge));
    colors.push(.10+1.18*s,.36+.86*s,.46+.52*s);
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
    // Harmonized Mediterranean wildflower palettes: lavender, golden broom, coral poppy.
    const palette=[["#a88de8","#e8d6ff"],["#f2be3c","#fff0a8"],["#eb745b","#ffc4ac"]][Math.floor(seed(x+2,z-3)*3)];
    for(const dir of [-1,1]){
      const jitX=seed(x+dir*11,z-7), jitZ=seed(z+dir*13,x+5);
      const inX=2.85+jitX*.75, inZ=2.75+jitZ*.68;
      const u=x+dir*(width/2-inX),v=z+dir*side*(depth/2-inZ);
      const n=seed(u,v);
      const px=(i:number)=>u-dir*i,pz=(i:number)=>v-dir*side*i;
      const bend=.24+seed(v,u)*.62;
      l.add("shade","#5a8244",px(.58),.003,pz(.56),4.05,1,3.18,-bend*side,false);
      l.add("shade","#658e4c",px(1.92),.004,pz(1.36),3.18,1,2.28,bend*side,false);
      const kind:TreeKind=n<.40?"olive":n<.74?"cypress":"flower";
      const usePine=kind==="olive"&&Math.min(width,depth)>=19&&jitX>.58;
      l.tree(u,.001,v,kind,.74+n*.22,true,false,usePine?true:undefined);
      if(n>.42)l.tree(px(1.95),.001,pz(.65),"olive",.66+jitZ*.08,true);
      const flowers=(a:number,b:number,s:number,light:boolean)=>{
        const tx=px(a),tz=pz(b);
        const angle=seed(tx,tz)*Math.PI*2;
        l.add("knoll",light?"#76b54f":"#4d9354",tx,0,tz,1.12*s,.94*s,1.02*s,angle,false);
        l.add("spires",palette[Number(light)],tx,.14*s,tz,.84*s,.70*s,.84*s,angle,false);
      };
      for(let j=0;j<(n>.5?4:3);j++){
        const a=.38+j*.88+seed(j,v)*.36;
        flowers(a,1.12+bend*Math.sin(j)+.30*seed(j,u),1.22-.12*j,j===1);
      }
      flowers(-1.05,.24,.96,false);
      flowers(-.68,1.08,.76,true);
      if(width>=20){
        const at=4.5+seed(v,n)*2.4;
        l.add("shade","#587d43",px(at)+.20,.003,pz(.22)-.22,2.22,1,1.72,bend,false);
        flowers(at-.24,.36,.82,false);
        flowers(at+.48,.06,.58,true);
      }
    }
  }
  return l.pieces;
}

/** Outside the playable grid; formal boulevards along the promenades paired with organic
 * Mediterranean groves (pines, olives, cypresses, maquis shrubs) and sunlit coastal clearings.
 * Strictly clear of roads, roundabouts, parking, utility yard, Borgo, Belvedere and west quay. */
export function perimeterLayout(w:number,d:number){
  const l=new Layout();
  const hw=w/2,hd=d/2;
  const north=-hd-2.3,south=hd+8.05,east=hw+8.05,west=-hw-2.3;
  const roadInner=hd+1.5,roadOuter=hd+6.9;
  const eRoadInner=hw+1.5,eRoadOuter=hw+6.9;
  const net=roadLayout(w,d);

  // 1. North boulevard (stops west of the East road lane)
  const nLen=w+3.2,nCx=-.4;
  l.promenade(nCx,north,nLen,1.65,true);
  l.add("box",P.curb,nCx,-.14,north-.88,nLen,.16,.14,0,false);
  l.add("box",P.curb,nCx,-.14,north+.88,nLen,.14,.12,0,false);
  for(let x=-hw+1.2;x<=hw-.8;x+=6){
    const idx=Math.round((x+hw)/6);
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
  const clearRb=(x:number,z:number,pad=1.45)=>clearsRoundabouts(w,d,x,z,pad);
  const hitsNeBridge=(x:number,z:number)=>x>hw-2.6&&x<net.ne.x-net.ne.rCurb+.4&&Math.abs(z-net.ne.z)<2.1;
  const hitsParkingWalk=(x:number,z:number)=>x>2.8&&x<5.3&&z>roadOuter-.5&&z<roadOuter+5.2;
  const hitsEastRoad=(x:number,pad=1.6)=>x>eRoadInner-pad&&x<eRoadOuter+pad;
  const hitsSouthRoad=(z:number,pad=1.6)=>z>roadInner-pad&&z<roadOuter+pad;
  const insideIsland=(x:number,z:number,margin:number)=>{
    const qx=Math.max(0,Math.abs(x)-(hw+3));
    const qz=Math.max(0,Math.abs(z)-(hd+3));
    const outer=Math.hypot(qx,qz);
    if(outer<.1)return true;
    return outer<=coastMetrics(w,d,x,z).radius-margin;
  };
  const isBlocked=(x:number,z:number,pad=1.0)=>{
    // Playable campus grid + immediate walks
    if(x>-hw-pad&&x<hw+pad&&z>-hd-pad&&z<hd+pad)return true;
    // South & East road decks
    if(x>=net.southDeck.x0-pad&&x<=net.southDeck.x1+pad&&Math.abs(z-net.roadZ)<2.7+pad)return true;
    if(z>=net.eastDeck.z0-pad&&z<=net.eastDeck.z1+pad&&Math.abs(x-net.roadX)<2.7+pad)return true;
    // Three roundabouts
    if(!clearRb(x,z,Math.max(1.25,pad)))return true;
    // Visitor parking + driveway + pedestrian walkway (actual bounds + safety margin)
    if(x>1.6&&x<15.8&&z>roadOuter+3.2&&z<roadOuter+13.0)return true;
    if(x>2.5&&x<8.0&&z>roadOuter-.6&&z<roadOuter+5.4)return true;
    // West utility yard + outer hedge planters
    if(x>-hw-9.6&&x<-hw-.4&&z>-10.4&&z<6.4)return true;
    // Borgo village plaza, buildings, north steps & NE footpath bridge
    if(x>-hw-1.2&&x<hw-1.2&&z<-hd-8.4&&z>-hd-22.8)return true;
    if(Math.abs(x)<3.2&&z<-hd-1.8&&z>-hd-10.2)return true;
    if(hitsNeBridge(x,z))return true;
    // SE Belvedere terrace & diagonal promenade
    if(x>hw+6.8&&z>hd+6.8)return true;
    // West quay promenade & ferry pier opening
    if(x<-hw-16.2&&Math.abs(z)<hd+1.4)return true;
    if(x<-hw-15.4&&Math.abs(z)<2.8)return true;
    return false;
  };
  const placedTrees:{x:number;z:number}[]=[];
  const placedShrubs:{x:number;z:number}[]=[];
  const canPlaceTree=(x:number,z:number,minGap=2.7,margin=2.9)=>{
    if(!insideIsland(x,z,margin))return false;
    if(isBlocked(x,z,1.3))return false;
    for(const t of placedTrees)if(Math.hypot(t.x-x,t.z-z)<minGap)return false;
    return true;
  };
  const canPlaceShrub=(x:number,z:number,margin=2.1)=>{
    if(!insideIsland(x,z,margin))return false;
    if(isBlocked(x,z,.85))return false;
    for(const t of placedTrees)if(Math.hypot(t.x-x,t.z-z)<1.25)return false;
    for(const s of placedShrubs)if(Math.hypot(s.x-x,s.z-z)<1.2)return false;
    return true;
  };
  const placeTree=(x:number,z:number,kind:TreeKind,scale:number,minGap=2.7,forcePine?:boolean,margin=2.9)=>{
    if(!canPlaceTree(x,z,minGap,margin))return false;
    // Slight jitter inside the valid zone never hits roads or coasts.
    placedTrees.push({x,z});
    l.tree(x,ground(x,z),z,kind,scale,false,true,forcePine);
    return true;
  };
  const placeShrub=(x:number,z:number,scale:number,blossom=false)=>{
    if(!canPlaceShrub(x,z))return false;
    placedShrubs.push({x,z});
    l.shrub(x,ground(x,z)-.03,z,scale,blossom);
    return true;
  };
  type GroveMember=readonly [dx:number,dz:number,kind:TreeKind,scale:number,forcePine?:boolean];
  const addGrove=(cx:number,cz:number,members:readonly GroveMember[],shrubs=3,blossomShrubs=false)=>{
    const placed:number[]=[];
    for(const [dx,dz,kind,scale,forcePine] of members){
      const px=cx+dx,pz=cz+dz;
      if(placeTree(px,pz,kind,scale,2.65,forcePine)){
        placed.push(px,pz);
      }
    }
    if(placed.length<2)return;
    // Soft organic shade & fuller maquis shrubs nestled beneath the grove edge (not uniform roadside dots).
    const sx=placed[0]!,sz=placed[1]!;
    if(insideIsland(sx+.3,sz+.4,2.0)&&!isBlocked(sx+.3,sz+.4,.7)){
      l.add("shade","#355f39",sx+.3,ground(sx+.3,sz+.4)+.012,sz+.4,4.6,1,2.9,seed(cx,cz)*Math.PI,false);
    }
    for(let i=0;i<shrubs;i++){
      const ang=seed(cx+i*3.7,cz-i*2.1)*Math.PI*2;
      const dist=1.8+seed(cz+i,cx)*2.2;
      const gx=cx+Math.cos(ang)*dist,gz=cz+Math.sin(ang)*dist;
      placeShrub(gx,gz,1.12+seed(gx,gz)*.44,blossomShrubs&&i===0);
    }
  };

  // Garden steps link the village square to the northern walk.
  for(let i=0;i<6;i++)l.add("box",i%2?"#dfc8a9":"#f5dcbc",0,-.255,-hd-3.68-i,3,.14,.98,0,false);
  for(const sign of [-1,1]){
    l.hedge(sign*1.92,-.32,-hd-6.32,4.95,false,.94,true);
    l.lamp(sign*1.93,-.32,-hd-3.65,sign>0?Math.PI:0);
  }

  // 2. Formal North promenade planting (light rhythm + focal blossom pair flanking the Borgo stairs)
  placeTree(-5.4,-hd-5.8,"flower",1.04,2.8,false);
  placeTree(5.4,-hd-5.8,"flower",1.00,2.8,false);
  for(let x=-hw+3.2;x<=hw-3.2;x+=9.2){
    if(Math.abs(x)<8.2)continue;
    const jx=(seed(x,-hd-5.8)-.5)*.6,jz=(seed(-hd-5.8,x)-.5)*.45;
    const tx=x+jx,tz=-hd-5.8+jz;
    const isPine=seed(x,11)>.55;
    placeTree(tx,tz,"olive",.96+seed(tz,tx)*.18,3.2,isPine);
  }

  // 3. West border segments (strictly clear of utility yard z in [-8.4, 4.4])
  for(const [z0,z1] of [[-hd-1.4,-10.0],[6.4,hd+1.2]] as const){
    if(z1-z0<2.0)continue;
    const len=z1-z0,cz=(z0+z1)/2;
    l.promenade(west,cz,len,1.65,false);
    l.add("box",P.curb,west-.88,-.14,cz,.14,.16,len,0,false);
    for(let z=z0+1.6;z<z1-1.2;z+=5.6){
      if(Math.abs(z)%11<5.6)l.lamp(west-.45,-.13,z,Math.PI/2);
      else l.hedge(west-1.30,-.32,z,2.0,false,.80,false);
    }
    // Well-spaced formal trees framing the west boulevard (keeps sightlines open to the pier).
    for(let z=z0+2.4;z<z1-1.8;z+=9.8){
      const tx=west-2.55;
      placeTree(tx,z,seed(z,west)>.70?"cypress":"olive",.94+seed(z,west)*.18,3.1,false);
    }
  }

  // 4. South formal boulevard (single neat avenue row; removes the old rigid double row)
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
  }
  for(let x=swStopX+3.2;x<=seStopX-2.8;x+=10.6){
    if(Math.abs(x)<3.2)continue;
    const isCypress=Math.round((x+hw)/10.6)%3===1;
    placeTree(x,south+2.35,isCypress?"cypress":"olive",.95+seed(x,south)*.18,3.2,isCypress?false:seed(south,x)>.65);
  }

  // 5. East formal boulevard (single neat avenue row; removes the old rigid double row)
  const neStopZ=net.ne.zJoin-.1;
  const seStopZ=net.se.zOut-.1;
  if(seStopZ-neStopZ>1.0){
    const len=seStopZ-neStopZ,cz=(neStopZ+seStopZ)/2;
    l.promenade(east,cz,len,1.5,false);
    l.add("box",P.curb,east+.82,-.14,cz,.12,.14,len,0,false);
  }
  for(let z=neStopZ+1.6;z<=seStopZ-1.2;z+=6.0){
    const idx=Math.round((z+hd)/6);
    if(!hitsSouthRoad(z,1.4)&&clearRb(east,z,.9)){
      if(idx%2===0)l.lamp(east,-.13,z,-Math.PI/2);
      else{
        l.bench(east,-.13,z,-Math.PI/2,.95);
        if(!hitsSouthRoad(z+2.2,1.4)&&clearRb(east+.52,z+2.2,.9)&&z+2.2<seStopZ-1.0)l.hedge(east+.52,-.13,z+2.2,2.0,false,.80,false);
      }
    }
  }
  for(let z=neStopZ+3.0;z<=seStopZ-2.8;z+=10.8){
    if(hitsSouthRoad(z,1.8))continue;
    const isCypress=Math.round((z+hd)/10.8)%3===0;
    placeTree(east+2.65,z,isCypress?"cypress":"olive",.96+seed(east,z)*.18,3.2,isCypress?false:seed(z,east)>.60);
  }

  // 6. Six organic Mediterranean groves alternating with sunlit coastal meadows.
  const large=w>60;

  // Grove 1: Pineta del Capo Nord-Ovest (crowning the rocky headland hill)
  addGrove(-hw-10.2,-hd-9.4,[
    [0,0,"olive",1.32,true],
    [-3.1,-2.2,"olive",1.18,true],
    [2.8,-2.8,"cypress",1.08,false],
    [-3.4,1.9,"olive",1.06,false],
    [1.4,2.8,"cypress",.96,false],
    [-0.9,-4.6,"olive",1.02,true],
    [-5.8,-0.4,"cypress",.88,false],
  ],5,false);
  addGrove(-hw-15.4,-hd-13.2,[
    [0,0,"olive",1.16,true],
    [2.9,-1.8,"cypress",1.02,false],
    [-2.4,2.2,"olive",.98,false],
    [1.6,2.8,"olive",.92,true],
  ],3,false);

  // Grove 2: Boschetto del Capo Sud-Ovest (frames the Lighthouse & SW roundabout; includes a canopy olive)
  addGrove(-hw-9.8,hd+12.2,[
    [0,0,"olive",1.20,false],
    [-3.2,-1.6,"olive",1.26,true],
    [3.0,1.4,"cypress",1.02,false],
    [-2.4,2.6,"olive",.94,true],
    [2.2,-2.2,"olive",.88,false],
  ],4,false);
  // Outer SW headland shoulder behind the dry-stone terrace wall
  addGrove(-hw-16.8,hd+9.2,[
    [0,0,"cypress",1.02,false],
    [2.4,-2.0,"olive",1.12,true],
    [-1.8,-2.8,"olive",.92,false],
  ],3,false);

  // Grove 3: Macchie costiere Sud (loose clusters west & east of Parking with wide cove clearings)
  addGrove(-hw*0.42,south+6.6,[
    [0,0,"olive",1.18,true],
    [2.9,1.2,"olive",1.00,false],
    [-2.8,1.5,"amber",.96,false],
    [1.2,-2.5,"cypress",.90,false],
  ],3,true);
  if(large){
    addGrove(-4.8,south+7.4,[
      [0,0,"olive",1.12,false],
      [3.1,-0.6,"cypress",.96,false],
      [-2.8,1.6,"flower",.94,false],
    ],2,true);
  }
  // Focal warm flowering/citrus cluster framing the SE Belvedere approach
  addGrove(hw+0.8,south+6.6,[
    [0,0,"flower",1.08,false],
    [-2.9,1.1,"olive",1.16,false],
    [2.8,-0.8,"amber",.96,false],
    [-0.6,-2.7,"cypress",.90,false],
  ],3,true);
  // Soft corner accent just east of the Visitor Parking lawn
  addGrove(19.0,south+5.8,[
    [0,0,"olive",1.10,false],
    [2.8,1.5,"flower",.92,false],
    [-0.8,2.9,"cypress",.88,false],
  ],2,true);

  // Grove 4: Boschetto del Capo Nord-Est (behind Piazzetta del Borgo toward the Windmill)
  addGrove(hw+11.2,-hd-9.8,[
    [0,0,"olive",1.28,true],
    [3.0,1.8,"olive",1.14,false],
    [-2.8,-2.4,"cypress",1.06,false],
    [2.6,-2.6,"olive",1.02,true],
    [-1.4,3.1,"flower",.92,false],
    [4.8,-0.4,"cypress",.86,false],
  ],5,false);
  addGrove(hw+14.8,-hd-3.4,[
    [0,0,"olive",1.14,true],
    [-2.4,2.0,"cypress",.96,false],
    [2.2,2.2,"olive",.94,false],
  ],3,false);

  // Grove 5: Macchie della Costa Est (open central seaside clearing facing sails & ferry)
  if(large){
    addGrove(east+6.8,-hd*0.48,[
      [0,0,"olive",1.24,true],
      [-1.8,2.9,"cypress",1.02,false],
      [2.6,1.6,"olive",1.04,false],
      [-1.2,-3.0,"olive",.90,false],
    ],3,false);
    addGrove(east+6.6,hd*0.50,[
      [0,0,"olive",1.18,false],
      [2.5,-1.8,"olive",1.22,true],
      [-1.8,-2.8,"cypress",.96,false],
      [1.2,2.9,"amber",.92,false],
    ],3,true);
  }else{
    addGrove(east+6.2,-hd*0.32,[
      [0,0,"olive",1.20,true],
      [2.0,2.4,"cypress",.98,false],
      [-1.6,-2.8,"olive",.96,false],
    ],3,false);
    addGrove(east+6.2,hd*0.36,[
      [0,0,"olive",1.12,false],
      [1.8,-2.4,"amber",.92,false],
      [-0.8,2.8,"cypress",.90,false],
    ],2,false);
  }

  // Grove 6: Boschetti della fascia Ovest (north & south of West Pier behind Utility Yard; each has a canopy olive)
  addGrove(-hw-11.8,-hd*0.48,[
    [0,0,"olive",1.20,false],
    [-2.8,1.8,"olive",1.22,true],
    [1.8,-2.8,"cypress",1.00,false],
    [-2.4,-2.6,"olive",.94,false],
  ],3,false);
  addGrove(-hw-11.8,hd*0.46,[
    [0,0,"olive",1.18,false],
    [-2.6,-1.8,"olive",1.14,true],
    [2.2,2.4,"cypress",.96,false],
    [-1.8,2.8,"olive",.92,false],
  ],3,false);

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

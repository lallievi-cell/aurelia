import * as THREE from "three";
import { softenShadowBorder } from "./campusLighting.ts";
import { grove } from "./grove.generated.ts";
import {
  ISLAND_BASE_Y,
  coastMetrics,
  islandElevation,
  clamp01,
  smoothstep,
} from "./coastProfile.ts";

/** Shared template, fresh GPU resources per batch (owned by the campus). */
export function treeGeometry(kind: keyof typeof grove){
  const {xyz,shade,index}=grove[kind];
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(xyz.map(n=>n/1000),3));
  const colors=shade.flatMap((value,i)=>{
    const u=xyz[3*i]/1000,v=xyz[3*i+1]/1000,w=xyz[3*i+2]/1000;
    const t=value/255;
    const breakUp=Math.sin(16*u+9*v)*Math.cos(14*w-7*v);
    const tips=.89+.29*breakUp;
    // Keep the undersides cool. Match alternating ridges of the Blender
    // cypress and break the flat colour on sunny fruit-tree crowns.
    return kind==="cypress"
      ?[.08+1.23*t*t*tips,.26+.94*t*tips,.37+.31*t]
      :[.19+1.06*t*tips,.26+.89*t*tips,.34+.43*t*tips];
  });
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Stone pines spread in overlapping fans on a forked trunk. The branches
 * belong to this instanced mesh so they always follow its yaw and culling. */
export function umbrellaPine(){
  const pos:number[]=[],shade:number[]=[],index:number[]=[];
  const point=(x:number,y:number,z:number,tint:THREE.Color,light=1)=>{
    pos.push(x,y,z);shade.push(tint.r*light,tint.g*light,tint.b*light);
    return pos.length/3-1;
  };
  const branch=(x:number,z:number,endY:number)=>{
    const start=new THREE.Vector3(0,-.48,0),end=new THREE.Vector3(x,endY,z);
    const axis=end.clone().sub(start).normalize();
    const u=new THREE.Vector3().crossVectors(axis,new THREE.Vector3(0,0,1)).normalize();
    const v=new THREE.Vector3().crossVectors(axis,u);
    const wood=new THREE.Color("#9d6242"),first=pos.length/3;
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      const d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
      const p=start.clone().addScaledVector(d,.038),q=end.clone().addScaledVector(d,.019);
      point(p.x,p.y,p.z,wood,.68);point(q.x,q.y,q.z,wood,1.12);
      const j=first+i*2,k=first+(i+1)%5*2;
      index.push(j,k,k+1,j,k+1,j+1);
    }
  };
  const fan=(x:number,z:number,y:number,w:number,d:number,h:number,twist:number,base:string)=>{
    const color=new THREE.Color(base);
    // Warm shoulders with shadow already painted under each skirt.
    const bottom=point(x,y-h*.8,z,new THREE.Color("#16443d"));
    const top=point(x-.04,y+h,z+.024,color,1.35);
    const n=10;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+twist;
      const rim=1-.075*Math.sin(3*a+twist);
      const xx=Math.sin(a)*w*rim,zz=Math.cos(a)*d*rim;
      point(x+xx,y+.028*Math.sin(a*2),z+zz,color,.39+.08*Math.sin(a*3));
      point(x+.73*xx-.013,y+.64*h+.027*Math.cos(a*3),z+.75*zz,color,1+.21*Math.sin(a*3+twist));
      const j=top+1+2*i,k=top+1+2*((i+1)%n);
      index.push(bottom,k,j,j,k,k+1,j,k+1,j+1,j+1,k+1,top);
    }
  };
  branch(-.27,.04,.16);branch(.19,.23,.15);branch(.20,-.2,.19);
  fan(-.233,.04,.12,.246,.243,.212,.12,"#559e62");
  fan(.18,.205,.135,.257,.244,.193,.94,"#6ab465");
  fan(.19,-.17,.179,.27,.25,.195,.5,"#5da655");
  fan(-.086,-.224,.207,.228,.226,.173,1.87,"#65a45b");
  fan(-.056,.02,.305,.296,.285,.188,2,"#8cbc5e");
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  mesh.setAttribute("color",new THREE.Float32BufferAttribute(shade,3));
  mesh.setIndex(index);
  mesh.computeVertexNormals();
  return mesh;
}

/** Soft contact plus a directional lobe, also present outside the shadow camera. */
export function treeShade(){
  const pos:number[]=[],rgba:number[]=[],indices:number[]=[];
  for(const [x,z,r,alpha] of [[0,0,.24,.63],[-.19,.15,.53,.58]] as const){
    const base=pos.length/3;
    pos.push(x,0,z);
    rgba.push(1,1,1,alpha);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      pos.push(x+r*Math.sin(a),0,z+r*Math.cos(a));
      rgba.push(1,1,1,0);
      indices.push(base,base+i+1,base+1+(i+1)%16);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(rgba,4));
  geo.setIndex(indices);
  return geo;
}

export const WATER=0x377f9b;

// Match campusLighting.ts sun direction (26, 42, -21) normalized for baked coastal shading.
const SUN_LEN=Math.hypot(26,42,-21);
const SUN_X=26/SUN_LEN, SUN_Y=42/SUN_LEN, SUN_Z=-21/SUN_LEN;

interface CoastSample{
  bx:number;bz:number;
  ux:number;uz:number;
  ox:number;oz:number;
  nx:number;nz:number;
  lipY:number;
  radius:number;
  rockiness:number;
  bankWidth:number;
  quayMask:number;
  theta:number;
}

function mixNum(a:number,b:number,t:number){return a+(b-a)*t;}
function mixCol(out:THREE.Color,a:THREE.Color,b:THREE.Color,t:number){
  out.setRGB(mixNum(a.r,b.r,t),mixNum(a.g,b.g,t),mixNum(a.b,b.b,t));
  return out;
}

/** Organic Mediterranean Riviera island: sandy coves, stratified rocky headlands,
 * gentle coastal hills, dry-stone terrace walls and clustered boulders.
 * Preserves exactly two meshes (`lawn` and `bank`) and keeps all playable/road ground flat at -0.32. */
export function parkIsland(w:number,d:number,grass:THREE.Texture){
  const group=new THREE.Group();
  group.name="campus-island";
  const cx=w*.5+3, cz=d*.5+3;

  // Build the rounded-rect inner base loop CCW in XZ (from +Y: +X -> -Z -> -X -> +Z)
  // so straight edges align exactly with the inner flat grid.
  const nxSeg=Math.max(12,Math.ceil((2*cx)/3.0));
  const nzSeg=Math.max(10,Math.ceil((2*cz)/3.0));
  const cornerSteps=20;
  const raw:CoastSample[]=[];
  const addPoint=(bx:number,bz:number,ux:number,uz:number)=>{
    // One fixed-point step aligns theta with the shoreline pixels sampled in lakeWater.ts.
    const m0=coastMetrics(w,d,bx+20*ux,bz+20*uz);
    const m=coastMetrics(w,d,bx+m0.radius*ux,bz+m0.radius*uz);
    const ox=bx+m.radius*ux, oz=bz+m.radius*uz;
    const lipY=islandElevation(w,d,ox,oz)-.025;
    raw.push({
      bx,bz,ux,uz,ox,oz,nx:ux,nz:uz,lipY,
      radius:m.radius,rockiness:m.rockiness,bankWidth:m.bankWidth,
      quayMask:m.quayMask,theta:m.theta,
    });
  };
  // East straight edge (z: +cz -> -cz, normal +X)
  for(let j=0;j<nzSeg;j++)addPoint(cx,cz-2*cz*j/nzSeg,1,0);
  // NE corner (angle: 0 -> -PI/2)
  for(let k=0;k<cornerSteps;k++){
    const a=-k*Math.PI/(2*cornerSteps);
    addPoint(cx,-cz,Math.cos(a),Math.sin(a));
  }
  // North straight edge (x: +cx -> -cx, normal -Z)
  for(let i=0;i<nxSeg;i++)addPoint(cx-2*cx*i/nxSeg,-cz,0,-1);
  // NW corner (angle: -PI/2 -> -PI)
  for(let k=0;k<cornerSteps;k++){
    const a=-Math.PI/2-k*Math.PI/(2*cornerSteps);
    addPoint(-cx,-cz,Math.cos(a),Math.sin(a));
  }
  // West straight edge (z: -cz -> +cz, normal -X)
  for(let j=0;j<nzSeg;j++)addPoint(-cx,-cz+2*cz*j/nzSeg,-1,0);
  // SW corner (angle: PI -> PI/2)
  for(let k=0;k<cornerSteps;k++){
    const a=Math.PI-k*Math.PI/(2*cornerSteps);
    addPoint(-cx,cz,Math.cos(a),Math.sin(a));
  }
  // South straight edge (x: -cx -> +cx, normal +Z)
  for(let i=0;i<nxSeg;i++)addPoint(-cx+2*cx*i/nxSeg,cz,0,1);
  // SE corner (angle: PI/2 -> 0)
  for(let k=0;k<cornerSteps;k++){
    const a=Math.PI/2-k*Math.PI/(2*cornerSteps);
    addPoint(cx,cz,Math.cos(a),Math.sin(a));
  }

  // Smooth outward shoreline normals from neighbor coastal points (prevents pinching in coves).
  const n=raw.length;
  for(let i=0;i<n;i++){
    const prev=raw[(i-1+n)%n]!, next=raw[(i+1)%n]!, s=raw[i]!;
    const tx=next.ox-prev.ox, tz=next.oz-prev.oz;
    const len=Math.hypot(tx,tz)||1;
    // Since loop goes +X -> -Z -> -X -> +Z, outward normal is (+tz, -tx)
    let nx=tz/len, nz=-tx/len;
    if(nx*s.ux+nz*s.uz<0){nx=-nx;nz=-nz;}
    s.nx=nx;s.nz=nz;
  }

  // --- 1. LAWN (direct world coordinates, vertex colors, smooth micro-elevation) ---
  const lPos:number[]=[], lUv:number[]=[], lCol:number[]=[], lIdx:number[]=[];
  const pushUpTri=(a:number,b:number,c:number)=>{
    const ax=lPos[a*3]!,az=lPos[a*3+2]!;
    const bx=lPos[b*3]!,bz=lPos[b*3+2]!;
    const ex=lPos[c*3]!,ez=lPos[c*3+2]!;
    // For upward (+Y) normal in right-handed XZ: (b-a).z*(c-a).x - (b-a).x*(c-a).z > 0
    const cross=(bz-az)*(ex-ax)-(bx-ax)*(ez-az);
    if(cross>=0)lIdx.push(a,b,c);else lIdx.push(a,c,b);
  };
  const tintLawn=(x:number,y:number,z:number,t:number,rock:number)=>{
    const patch=Math.sin(.095*x+.073*z)*Math.cos(.11*z-.06*x);
    const fine=Math.sin(.27*x-.19*z)*.5+.5;
    const rise=clamp01((y-ISLAND_BASE_Y)/1.05);
    const warmBeach=(1-rock)*smoothstep(.58,1,t);
    const edgeShade=smoothstep(0,.18,t);
    // Natural Mediterranean olive/meadow tones multiplied onto grassTexture().
    let r=.95+.07*patch+.09*rise+.075*warmBeach+.025*fine;
    let g=.97+.055*patch+.045*rise+.025*warmBeach+.02*fine;
    let b=.93+.035*patch-.03*rise-.05*warmBeach;
    const plinthAO=mixNum(.91,1,edgeShade);
    r*=plinthAO;g*=plinthAO;b*=plinthAO;
    return [clamp01(r*1.08),clamp01(g*1.08),clamp01(b*1.04)] as const;
  };
  const addLawnVertex=(x:number,y:number,z:number,t:number,rock:number)=>{
    const idx=lPos.length/3;
    lPos.push(x,y,z);
    lUv.push(x/12,-z/12);
    const [r,g,b]=tintLawn(x,y,z,t,rock);
    lCol.push(r,g,b);
    return idx;
  };

  // Flat central rectangle [-cx, cx] x [-cz, cz] sharing vertices with outer radial rings.
  const centerIdx=addLawnVertex(0,ISLAND_BASE_Y,0,0,0);
  const ringT=[0,.12,.24,.36,.48,.60,.72,.86,1] as const;
  const ringVerts:number[][]=ringT.map(()=>new Array<number>(n));
  for(let r=0;r<ringT.length;r++){
    const t=ringT[r]!;
    for(let i=0;i<n;i++){
      const s=raw[i]!;
      const x=s.bx+s.ux*s.radius*t;
      const z=s.bz+s.uz*s.radius*t;
      const y=r===ringT.length-1?s.lipY:islandElevation(w,d,x,z);
      ringVerts[r]![i]=addLawnVertex(x,y,z,t,s.rockiness);
    }
  }
  // Connect flat interior as a fan from (0,0) to t=0 (all coplanar at y=-0.32 -> exact flat surface).
  for(let i=0;i<n;i++){
    pushUpTri(centerIdx,ringVerts[0]![i]!,ringVerts[0]![(i+1)%n]!);
  }
  // Connect outer radial rings out to the organic coastline lip.
  for(let r=1;r<ringT.length;r++){
    const prev=ringVerts[r-1]!,curr=ringVerts[r]!;
    for(let i=0;i<n;i++){
      const next=(i+1)%n;
      pushUpTri(prev[i]!,curr[i]!,curr[next]!);
      pushUpTri(prev[i]!,curr[next]!,prev[next]!);
    }
  }
  const top=new THREE.BufferGeometry();
  top.setAttribute("position",new THREE.Float32BufferAttribute(lPos,3));
  top.setAttribute("uv",new THREE.Float32BufferAttribute(lUv,2));
  top.setAttribute("color",new THREE.Float32BufferAttribute(lCol,3));
  top.setIndex(lIdx);
  top.computeVertexNormals();
  const lawn=new THREE.Mesh(top,new THREE.MeshStandardMaterial({map:grass,vertexColors:true,roughness:.92}));
  lawn.receiveShadow=true;
  softenShadowBorder(lawn.material);
  group.add(lawn);

  // --- 2. BANK, STRATIFIED CLIFFS, DRY-STONE WALLS & CLUSTERED BOULDERS ---
  const pos:number[]=[],colors:number[]=[],idx:number[]=[];
  const tmp=new THREE.Color();
  const turfSun=new THREE.Color(0x95bc60), turfEdge=new THREE.Color(0x6f9645);
  const sandBank=new THREE.Color(0xcfad7e), sandTop=new THREE.Color(0xeac998);
  const sandBright=new THREE.Color(0xffebc2), sandWet=new THREE.Color(0xd2ad79);
  const sandSub=new THREE.Color(0x9d8663);
  const rockLight=new THREE.Color(0xd8c6a6), rockMid=new THREE.Color(0xb09e86);
  const rockDark=new THREE.Color(0x6c7d7c), rockWet=new THREE.Color(0x4c686e);

  const ringCount=9;
  const bankGrid:number[][]=Array.from({length:ringCount},()=>new Array<number>(n));

  for(let i=0;i<n;i++){
    const s=raw[i]!;
    const rock=s.rockiness;
    const bw=mixNum(s.bankWidth,2.78,s.quayMask);
    const swell=Math.sin(.23*s.ox+.19*s.oz)+.58*Math.cos(.47*s.oz-.31*s.ox)+.21*Math.sin(s.ox+s.oz);
    const bedWave=.08*Math.sin(i*1.9+s.theta*7)*rock;
    // Quay straight margin stays flush so stairs, retaining wall and boats meet seamlessly.
    const qOff=[0,.32,.52,.65,.92,1.0,1.25,2.19,2.78];
    const qY=[ISLAND_BASE_Y,-.54,-1.05,-1.12,-2.0,-2.14,-2.15,-2.22,-2.35];
    const sOff=[0,.09,.18,.26,.37,.63,.83,.97,1.10];
    const sY=[s.lipY,s.lipY-.16,-.92,-1.50,-2.06,-2.14,-2.20,-2.28,-2.38];
    const rOff=[0,.08,.18,.34,.55,.72,.86,.97,1.09];
    const rY=[s.lipY,s.lipY-.09,mixNum(s.lipY,-.92,.55)+bedWave,-1.32+bedWave,-1.78-bedWave*.5,-2.08,-2.19,-2.27,-2.38];

    const pts:[number,number,number][]=[];
    for(let k=0;k<ringCount;k++){
      const freeOff=mixNum(sOff[k]!,rOff[k]!,rock)*bw;
      const dist=mixNum(freeOff,qOff[k]!,s.quayMask)+Math.min(.65,Math.max(0,(k-4)*.14))*swell*(1-s.quayMask);
      const freeY=mixNum(sY[k]!,rY[k]!,rock);
      const y=mixNum(freeY,qY[k]!,s.quayMask);
      // Offset along smoothed shoreline normal to avoid self-intersection in concave coves.
      pts.push([s.ox+dist*s.nx,y,s.oz+dist*s.nz]);
    }

    for(let k=0;k<ringCount;k++){
      const [px,py,pz]=pts[k]!;
      // Approximate slope normal along the profile for baked directional sunlight.
      const prev=pts[Math.max(0,k-1)]!, next=pts[Math.min(ringCount-1,k+1)]!;
      const dr=Math.hypot(next[0]-prev[0],next[2]-prev[2])||1;
      const dy=prev[1]-next[1];
      const inv=1/Math.hypot(dy,dr);
      const vnx=s.nx*(dy*inv), vny=dr*inv, vnz=s.nz*(dy*inv);
      const ndl=clamp01(vnx*SUN_X+vny*SUN_Y+vnz*SUN_Z);
      const sun=.56+.52*ndl;
      const strata=1+.085*Math.sin(k*2.4+s.theta*11)*rock;

      if(k===0)mixCol(tmp,turfSun,turfEdge,rock*.45);
      else if(k===1)mixCol(tmp,turfEdge,rockMid,rock*.62);
      else if(k===2)mixCol(tmp,sandBank,rockLight,rock);
      else if(k===3)mixCol(tmp,sandBank,rockDark,rock*.92);
      else if(k===4)mixCol(tmp,sandTop,rockMid,rock*.9);
      else if(k===5)mixCol(tmp,sandBright,rockLight,rock*.78);
      else if(k===6)mixCol(tmp,sandBright,rockMid,rock*.72);
      else if(k===7)mixCol(tmp,sandWet,rockWet,rock*.78);
      else mixCol(tmp,sandSub,rockWet,rock*.85);

      const shade=sun*strata*(k<4?1+swell*.035:1+(.85-Math.abs(swell))*.045);
      // Cool sky bounce in shaded cliff shadows, warmer gleam on dry sand.
      const cool=(1-ndl)*rock*.065;
      bankGrid[k]![i]=pos.length/3;
      pos.push(px,py,pz);
      colors.push(clamp01(tmp.r*shade),clamp01(tmp.g*shade+cool*.4),clamp01(tmp.b*shade+cool));
    }
  }
  for(let k=1;k<ringCount;k++){
    for(let i=0;i<n;i++){
      const next=(i+1)%n;
      const p=bankGrid[k]![i]!, q=bankGrid[k]![next]!;
      const pUp=bankGrid[k-1]![i]!, qUp=bankGrid[k-1]![next]!;
      idx.push(pUp,p,q,pUp,q,qUp);
    }
  }

  // Helper for baked sculpted boulders oriented by sunlight.
  function boulder(x:number,yBase:number,z:number,r:number,phase:number,tall=1){
    const base=pos.length/3, sides=7;
    const warm=phase%2<1?0xdec8a7:0xbda891;
    const stoneCol=new THREE.Color(warm);
    for(let k=0;k<3;k++){
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides+phase;
        const rad=r*(1+.14*Math.cos(3*a+phase))*[1,.88,.50][k]!;
        const rise=k===0?-.36:k===1?.34*tall:(.82+.12*Math.sin(2*a))*tall;
        const vx=x+Math.cos(a)*rad, vz=z-Math.sin(a)*rad*.84;
        const ndl=clamp01(Math.cos(a)*SUN_X+SUN_Y*(k===2?.95:.35)-Math.sin(a)*SUN_Z);
        const f=(k===0?.42:k===1?.64+.28*ndl:.84+.22*ndl);
        pos.push(vx,yBase+r*rise,vz);
        colors.push(
          clamp01(stoneCol.r*f),
          clamp01(stoneCol.g*f+(k===0?.05:0)),
          clamp01(stoneCol.b*f+(k===0?.08:0))
        );
        if(k){
          const p=base+k*sides+j,q=base+k*sides+(j+1)%sides;
          idx.push(p-sides,q-sides,q,p-sides,q,p);
        }
      }
    }
    const p=base+2*sides;
    for(let j=1;j<sides-1;j++)idx.push(p,p+j,p+j+1);
  }

  // Organic boulder outcrops concentrated on rocky headlands with clear gaps (no beaded ring).
  const hash=(a:number,b:number)=>{
    const x=Math.sin(a*12.9898+b*78.233)*43758.5453;
    return x-Math.floor(x);
  };
  for(let i=0;i<n;i++){
    const s=raw[i]!;
    if(s.quayMask>.15)continue;
    if(s.ox>w*.5+21.5&&Math.abs(s.oz)<d*.5+1.5)continue;
    const isCape=s.rockiness>.36;
    const isShoulder=s.rockiness>.16&&s.rockiness<=.36&&hash(i,3.1)>.86;
    if(!isCape&&!isShoulder)continue;
    // Leave irregular open rock shelves between dramatic clusters.
    const cl=Math.sin(i*.47+s.theta*3.2);
    if(isCape&&cl<-.15)continue;
    const count=isCape?(cl>.45?3:2):1;
    for(let j=0;j<count;j++){
      const h1=hash(i,j*5.7+1.3),h2=hash(i*1.7,j*9.1+2.1);
      const phase=h1*Math.PI*2;
      const along=(h2-.5)*1.75;
      // Vary dramatically from low pebbles to broad limestone slabs.
      const big=j===0&&isCape&&cl>.35;
      const r=big?.68+.34*h1:isCape?.30+.34*h1:.24+.18*h2;
      const dist=s.bankWidth*(big?.74+.18*h2:.54+.42*h1);
      const bx=s.ox+dist*s.nx-along*s.nz;
      const bz=s.oz+dist*s.nz+along*s.nx;
      if(bx>w*.5+24.6&&Math.abs(bz)<d*.5+2)continue;
      const by=isCape?-2.10+.16*(h1-.5):-2.24;
      boulder(bx,by,bz,r,phase,big?1.12:.85+.35*h2);
    }
  }

  // Dry-stone terrace walls ("muretti a secco") baked into bank along the scenic capes.
  const wallDeep=new THREE.Color(0xb69c7c), wallTop=new THREE.Color(0xefe0c3);
  function terraceWall(pts:[number,number][],height=.56,thick=.46){
    for(let i=0;i<pts.length-1;i++){
      const [x0,z0]=pts[i]!,[x1,z1]=pts[i+1]!;
      const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);
      if(len<.15)continue;
      const nx=-dz/len*thick*.5,nz=dx/len*thick*.5;
      const y0=islandElevation(w,d,x0,z0)-.22;
      const y1=islandElevation(w,d,x1,z1)-.22;
      const top0=y0+.22+height,top1=y1+.22+height;
      const ndl=clamp01((-dz/len)*SUN_X+SUN_Y*.32+(dx/len)*SUN_Z);
      const faceShade=.74+.32*ndl;
      const base=pos.length/3;
      const addV=(x:number,y:number,z:number,c:THREE.Color,f:number)=>{
        pos.push(x,y,z);colors.push(clamp01(c.r*f),clamp01(c.g*f),clamp01(c.b*f));
      };
      addV(x0+nx,y0,z0+nz,wallDeep,faceShade*.84);
      addV(x1+nx,y1,z1+nz,wallDeep,faceShade*.84);
      addV(x1+nx,top1,z1+nz,wallTop,faceShade);
      addV(x0+nx,top0,z0+nz,wallTop,faceShade);
      addV(x0-nx,y0,z0-nz,wallDeep,.66);
      addV(x1-nx,y1,z1-nz,wallDeep,.66);
      addV(x1-nx,top1,z1-nz,wallTop,.92);
      addV(x0-nx,top0,z0-nz,wallTop,.92);
      idx.push(
        base,base+1,base+2,base,base+2,base+3,
        base+5,base+4,base+7,base+5,base+7,base+6,
        base+3,base+6,base+2,base+3,base+7,base+6
      );
      if(i===0)idx.push(base+4,base+3,base,base+4,base+7,base+3);
      if(i===pts.length-2)idx.push(base+1,base+5,base+6,base+1,base+6,base+2);
    }
  }
  const addArcWall=(centerTheta:number,span:number,radialFrac:number,steps=14)=>{
    const pts:[number,number][]=[];
    for(let i=0;i<=steps;i++){
      const target=centerTheta-span*.5+span*i/steps;
      let best=raw[0]!,bestD=Infinity;
      for(const s of raw){
        const diff=Math.abs(Math.atan2(Math.sin(s.theta-target),Math.cos(s.theta-target)));
        if(diff<bestD){bestD=diff;best=s;}
      }
      const px=best.bx+best.ux*best.radius*radialFrac;
      const pz=best.bz+best.uz*best.radius*radialFrac;
      if(!pts.length||Math.hypot(px-pts.at(-1)![0],pz-pts.at(-1)![1])>.2)pts.push([px,pz]);
    }
    terraceWall(pts,.52,.44);
  };
  // Scenic Mediterranean dry-stone walls right on the NW headland, SW light cape, and SE belvedere bluff.
  addArcWall(-2.38,.36,.92,16);
  addArcWall(2.48,.30,.92,14);
  addArcWall(0.72,.26,.93,12);

  // Rounded turning aprons close the old square asphalt cut ends (replaced in G3.2).
  for(const sign of [-1,1]){
    for(const east of [false,true]){
      const x=east?w/2+4.2:sign*(w/2+12);
      const z=east?sign*(d/2+12):d/2+4.2;
      const base=pos.length/3;
      for(const [k,[radius,tint]] of ([[0,0x414849],[2.67,0x414849],[2.7,0xd3c6b3],[2.92,0xd3c6b3]] as const).entries()){
        const col=new THREE.Color(tint);
        for(let i=0;i<=16;i++){
          const a=(east?0:-Math.PI/2)+i*Math.PI/16;
          pos.push(x+sign*radius*Math.cos(a),-.16,z+sign*radius*Math.sin(a));
          colors.push(col.r,col.g,col.b);
          const p=base+k*17+i;
          if(k&&i){
            idx.push(p-18,p,p-1);
            if(k>1)idx.push(p-18,p-17,p);
          }
        }
      }
    }
  }
  const bank=new THREE.BufferGeometry();
  bank.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  bank.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  bank.setIndex(idx);
  group.add(new THREE.Mesh(bank,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})));
  return group;
}


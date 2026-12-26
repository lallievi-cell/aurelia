import * as THREE from "three";
import { grove } from "./grove.generated.ts";

/** Shared template, fresh GPU resources per batch (owned by the campus). */
export function treeGeometry(kind: keyof typeof grove){
  const {xyz,shade,index}=grove[kind];
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(xyz.map(n=>n/1000),3));
  const colors=shade.flatMap(value=>{
    const t=value/255;
    return [.16+.96*t,.29+.76*t,.32+.43*t];
  });
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Soft contact plus a directional lobe, also present outside the shadow camera. */
export function treeShade(){
  const pos:number[]=[],rgba:number[]=[],indices:number[]=[];
  for(const [x,z,r,alpha] of [[.13,.10,.27,.54],[-.07,-.06,.42,.39]] as const){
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

export const WATER=0x519ca6;

/** Rounded model landscape. A grass top, bevelled bank, sand and ripples.
 * Keep the whole playable site on flat ground, including the exterior roads. */
export function parkIsland(w:number,d:number,grass:THREE.Texture){
  const group=new THREE.Group();
  group.name="campus-island";
  const outline:THREE.Vector2[]=[];
  for(let corner=0;corner<4;corner++){
    const cx=(corner===0||corner===3?1:-1)*(w/2+3);
    const cz=(corner<2?1:-1)*(d/2+3);
    for(let i=0;i<=12;i++){
      const a=(corner+i/12)*Math.PI/2;
      outline.push(new THREE.Vector2(cx+20*Math.cos(a),cz+20*Math.sin(a)));
    }
  }
  const top=new THREE.ShapeGeometry(new THREE.Shape(outline));
  const uv=top.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/12,uv.getY(i)/12);
  const lawn=new THREE.Mesh(top,new THREE.MeshStandardMaterial({map:grass,roughness:.92}));
  lawn.rotation.x=-Math.PI/2;
  lawn.position.y=-.32;
  lawn.receiveShadow=true;
  group.add(lawn);

  const pos:number[]=[],colors:number[]=[],idx:number[]=[];
  const rings=[
    [0,-.32,0x93bd60],[.32,-.54,0x719643],[.52,-1.05,0x486642],
    [.65,-1.12,0xcfac7e],[.92,-2,0xa88064],[1,-2.14,0x846650],
    [1.25,-2.15,0xe9c999],[2.65,-2.25,0xf6e3bc],[2.84,-2.26,0xe8fff2],
    [3.15,-2.27,0x9fe0c8],[5.4,-2.28,0x6ac5bd],[5.52,-2.28,0xc0ebe0],
    [5.68,-2.28,0x6ac5bd],[11,-2.29,WATER]
  ] as const;
  const n=outline.length;
  rings.forEach(([offset,y,color],k)=>{
    const tint=new THREE.Color(color);
    outline.forEach(({x,y:z},i)=>{
      const a=(Math.floor(i/13)+(i%13)/12)*Math.PI/2;
      pos.push(x+offset*Math.cos(a),y,-z-offset*Math.sin(a));
      colors.push(tint.r,tint.g,tint.b);
      if(k){
        const p=k*n+i,q=k*n+(i+1)%n;
        idx.push(p-n,p,q,p-n,q,q-n);
      }
    });
  });
  // Short glints outside the sandbar, in the same static draw as the shore.
  for(let i=1;i<=360;i++){
    const a=2.4*i;
    const r=1.12+((i*37)%109)/120;
    const x=(w/2+26)*Math.cos(a)*r,z=(d/2+26)*Math.sin(a)*r;
    if(Math.hypot(Math.max(0,Math.abs(x)-w/2-3),Math.max(0,Math.abs(z)-d/2-3))<29)continue;
    const v=pos.length/3, l=.32+(i%7)*.14;
    pos.push(x-l,-2.27,z,x,-2.27,z+.11,x+l,-2.27,z,x,-2.27,z-.11);
    for(let j=0;j<4;j++)colors.push(...new THREE.Color(j%2?0x9bd5ce:WATER).toArray());
    idx.push(v,v+1,v+2,v,v+2,v+3);
  }

  // Rounded turning aprons close the old square asphalt cut ends.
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

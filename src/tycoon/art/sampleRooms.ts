import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ART_PALETTE, ROOM_ART } from "./direction.ts";
import { createStarterAsset, type StarterAsset, type StarterAssetId, type AssetActivity } from "./starterAssets.ts";

export type SampleRoomKind="pilot"|"qc";
type Station={id:StarterAssetId;level:number;x:number;z:number};
const TILE=2.4;
/** Preview layout only. Never use as a gameplay slot, door, or navigation definition. */
export const SAMPLE_LAYOUT={
  pilot:{w:3,h:2,stations:[
    {id:"reattore",level:1,x:-2.4,z:-1.2},
    {id:"filtro-pilota",level:1,x:0,z:-1.2},
    {id:"cappa",level:1,x:2.4,z:-1.2},
  ]},
  qc:{w:2,h:2,stations:[
    {id:"bilancia",level:1,x:-1.2,z:-1.2},
    {id:"hplc",level:1,x:1.2,z:-1.2},
  ]},
} as const satisfies Record<SampleRoomKind,{w:number;h:number;stations:readonly Station[]}>;
export type SampleRoom=StarterAsset & {
  kind:SampleRoomKind;
  /** Camera-dependent presentation of walls, not connectivity. */
  setViewAngle(angle:number):void;
};
export function createSampleRoom(kind:SampleRoomKind):SampleRoom{
  const layout=SAMPLE_LAYOUT[kind],w=layout.w*TILE,d=layout.h*TILE;
  const root=new THREE.Group();root.name="art-preview-room:"+kind;
  const shell=new THREE.Group();root.add(shell);
  const assets:StarterAsset[]=[];
  const materials=new Map<string,THREE.MeshStandardMaterial>();
  const geometry=new Map<string,THREE.BufferGeometry>();
  const mat=(color:string,roughness=.82)=>{
    const key=color+":"+roughness;
    let m=materials.get(key);
    if(!m){m=new THREE.MeshStandardMaterial({color,roughness,emissiveIntensity:0});materials.set(key,m);}
    return m;
  };
  const b=(parent:THREE.Object3D,width:number,height:number,depth:number,x:number,y:number,z:number,color:string,bevel=.025)=>{
    const radius=Math.min(bevel,width*.18,height*.18,depth*.18);
    const key=[width,height,depth,radius].join(":");
    let g=geometry.get(key);
    if(!g){g=new RoundedBoxGeometry(width,height,depth,1,radius);geometry.set(key,g);}
    const m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const palette=ROOM_ART[kind];
  b(shell,w+.14,.20,d+.14,0,.10,0,"#839A93",.055);
  b(shell,w,.065,d,0,.2325,0,palette.floor,.018);
  // Fine seams: intentional low contrast, not checkerboard visual noise.
  for(let i=1;i<layout.w*2;i++){
    b(shell,.014,.006,d-.22,-w/2+i*TILE/2,.269,0,"#AEBFBA",.001);
  }
  for(let j=1;j<layout.h*2;j++){
    b(shell,w-.22,.006,.014,0,.269,-d/2+j*TILE/2,"#AEBFBA",.001);
  }
  // Entry threshold is decorative in this isolated sample, not a pathfinding claim.
  b(shell,1.08,.025,.18,0,.28,d/2-.17,palette.trim,.005);
  const walls=[new THREE.Group(),new THREE.Group(),new THREE.Group(),new THREE.Group()];
  walls.forEach(g=>shell.add(g));
  const wallH=1.80,wallT=.17,wallBottom=.265;
  // Build wall along local X, facing inward along +Z. Apply rotation/position as a group.
  function wall(index:number,length:number,x:number,z:number,rotation:number,door:boolean){
    const g=walls[index]!;g.position.set(x,wallBottom,z);g.rotation.y=rotation;
    const opening=door?1.12:0;
    const sections=door?[{center:-(length+opening)/4,size:(length-opening)/2},{center:(length+opening)/4,size:(length-opening)/2}]:[{center:0,size:length}];
    for(const s of sections){
      b(g,s.size,wallH,wallT,s.center,wallH/2,0,ART_PALETTE.ivory,.02);
      b(g,s.size,.32,.045,s.center,.20,.099,palette.trim,.008);
      b(g,s.size,.08,.23,s.center,wallH+.035,0,palette.trim,.012);
      b(g,s.size,.075,.05,s.center,.04,.108,"#758C87",.009);
    }
    if(door){
      b(g,opening+.16,.17,.24,0,wallH-.085,0,palette.trim,.02);
      for(const side of [-1,1])b(g,.08,wallH-.1,.22,side*(opening/2-.015),(wallH-.1)/2,0,palette.trim,.015);
      b(g,.65,.14,.08,0,wallH+.10,.12,palette.sign,.02);
      b(g,.34,.026,.015,0,wallH+.10,.167,ART_PALETTE.ivory,.004);
    }else{
      // Interior accent panels and shallow observation panels read clearly at iso scale.
      for(let j=0;j<Math.floor(length/2.2);j++){
        const px=-length/2+1.1+j*2.2;
        b(g,.82,.62,.055,px,1.02,.108,"#7D9F9F",.018);
        b(g,.73,.53,.025,px,1.02,.148,"#B9D7D1",.008);
        b(g,.015,.53,.025,px,1.02,.167,"#E6EDE0",.003);
      }
    }
  }
  wall(0,w,0,-d/2,0,false);
  wall(1,d,-w/2,0,Math.PI/2,false);
  wall(2,w,0,d/2,Math.PI,true);
  wall(3,d,w/2,0,-Math.PI/2,false);
  for(const s of layout.stations){
    const a=createStarterAsset(s.id,s.level);a.root.position.set(s.x,.265,s.z);root.add(a.root);assets.push(a);
    // Flat workstation outline, wholly within allocated presentation tile.
    b(shell,1.94,.008,1.44,s.x,.276,s.z,palette.trim,.006);
    b(shell,1.82,.009,1.32,s.x,.282,s.z,palette.floor,.006);
  }
  // Unobstructed foreground circulation area; no fictitious equipment or gameplay benefits.
  for(const x of [-.35,.35])b(shell,.035,.005,.48,x,.274,d/2-.48,palette.trim,.001);
  const normals=[[0,-1],[-1,0],[0,1],[1,0]] as const;
  function setViewAngle(a:number){
    const cx=Math.sin(a),cz=Math.cos(a);
    walls.forEach((g,i)=>{const n=normals[i]!;g.visible=n[0]*cx+n[1]*cz<.08;});
  }
  setViewAngle(Math.PI*.22);
  let disposed=false;
  return {root,kind,setViewAngle,pose(state:AssetActivity,t:number){if(!disposed)assets.forEach(a=>a.pose(state,t));},dispose(){
    if(disposed)return;disposed=true;root.removeFromParent();
    assets.forEach(a=>a.dispose());
    for(const g of geometry.values())g.dispose();
    for(const m of materials.values())m.dispose();
    geometry.clear();materials.clear();root.clear();
  }};
}

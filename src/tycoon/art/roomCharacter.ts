import * as THREE from "three";
import type { RoomType } from "../model";
export type CharacterFamily="office"|"logistics"|"cleanroom"|"research"|"utility"|"changing";
export type CharacterProfile={family:CharacterFamily;panel:string;base:string;frame:string;glass:string;windows:boolean};
const profiles:Record<CharacterFamily,CharacterProfile>={
  office:{family:"office",panel:"#F1E5D2",base:"#B89B7C",frame:"#6C6655",glass:"#A9C6C1",windows:true},
  logistics:{family:"logistics",panel:"#E3E1D2",base:"#89918A",frame:"#646D67",glass:"#A3B5AF",windows:false},
  cleanroom:{family:"cleanroom",panel:"#E4EDE9",base:"#8AA6A3",frame:"#537474",glass:"#9BBFBE",windows:true},
  research:{family:"research",panel:"#E6E9DB",base:"#9AAE99",frame:"#607B6B",glass:"#AAC7BE",windows:true},
  utility:{family:"utility",panel:"#DBDFD6",base:"#849391",frame:"#596E70",glass:"#9DADAE",windows:false},
  changing:{family:"changing",panel:"#E6E9DF",base:"#91A6A1",frame:"#5C7875",glass:"#9EBAB7",windows:false},
};
const families:Record<RoomType|"lounge",CharacterFamily>={
  hq:"office",regulatory:"office",lounge:"office",canteen:"office",warehouse:"logistics",quarantine:"logistics",cold:"logistics",shipping:"logistics",pack:"logistics",
  pilot:"cleanroom",plant:"cleanroom",sterile:"cleanroom",qc:"research",stability:"research",discovery:"research",preclinical:"research",
  phase1:"research",phase23:"research",power:"utility",water:"utility",gown:"changing"
};
export function roomCharacter(type:string):CharacterProfile|undefined{
  const family=Object.prototype.hasOwnProperty.call(families,type)?families[type as RoomType|"lounge"]:undefined;
  return family?profiles[family]:undefined;
}
type Detail={x:number;y:number;w:number;h:number;d:number;color:THREE.ColorRepresentation};
/** Coordinates in wall-local space; all pieces stay inside a single solid bay,
 * above the cutaway and in front of the interior wall face. No floor objects. */
export function characterDetails(p:CharacterProfile,bayWidth:number,height:number,window:boolean,accent:THREE.ColorRepresentation):Detail[]{
  if(bayWidth<.70||height<1.45)return [];
  const out:Detail[]=[];
  const add=(x:number,y:number,w:number,h:number,d:number,color:THREE.ColorRepresentation)=>{
    if(Math.abs(x)+w/2<=bayWidth/2-.055&&y-h/2>=.30&&y+h/2<=height-.045&&d<=.045)out.push({x,y,w,h,d,color});
  };
  const top=height-.105;
  add(0,top,bayWidth-.15,.045,.018,p.frame);
  // Below glazed apertures only, or across a solid panel.
  if(p.family==="office"){
    for(const x of [-.25,0,.25])add(x,.49,.09,.18,.022,p.base);
    if(!window){add(0,.98,Math.min(.62,bayWidth-.18),.45,.025,"#B89B7C");add(0,.98,Math.min(.55,bayWidth-.24),.38,.034,"#EFE3C8");}
  }else if(p.family==="logistics"){
    add(0,.50,bayWidth-.16,.075,.035,"#8C9185");
    for(const x of [-.24,.24])add(x,.96,.20,.24,.028,"#B69A62");
    add(0,.96,.08,.24,.035,p.frame);
  }else if(p.family==="cleanroom"){
    add(0,.51,Math.min(.48,bayWidth-.18),.13,.018,"#BACBC5");
    for(const x of [-.13,.13])add(x,.51,.055,.055,.035,p.frame);
    if(!window){add(0,1.08,.40,.26,.025,"#BCCBC8");for(let j=0;j<4;j++)add(0,1.00+j*.05,.29,.012,.035,p.frame);}
  }else if(p.family==="research"){
    add(0,.51,Math.min(.58,bayWidth-.18),.13,.023,"#B9C9C0");
    for(const x of [-.17,0,.17])add(x,.51,.075,.06,.035,accent);
    if(!window){add(0,1.04,.45,.36,.027,p.base);add(0,1.04,.36,.27,.036,"#E5E8D8");}
  }else if(p.family==="utility"){
    add(0,.78,bayWidth-.18,.06,.036,p.frame);
    add(0,1.05,bayWidth-.18,.045,.031,accent);
    for(const x of [-.24,.24])add(x,.91,.075,.39,.042,"#A6B4AE");
  }else{
    add(0,.52,bayWidth-.18,.065,.028,p.base);
    for(const x of [-.22,.22])add(x,.98,.12,.19,.035,accent);
  }
  return out;
}
/** One instanced draw per wall, not one draw per trim detail. */
export function createCharacterBatch(parts:readonly (Detail&{center:number;inside:number})[],geometry:THREE.BoxGeometry,material:THREE.MeshStandardMaterial){
  if(!parts.length)return null;
  const mesh=new THREE.InstancedMesh(geometry,material,parts.length);
  mesh.name="wall-character";const dummy=new THREE.Object3D();
  parts.forEach((p,i)=>{
    dummy.position.set(p.center+p.x,p.y,p.inside*(.08+p.d/2+.002));
    dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(p.color));
  });
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();mesh.receiveShadow=true;return mesh;
}

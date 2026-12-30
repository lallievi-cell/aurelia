import {BufferAttribute,Color,CylinderGeometry,Group,Mesh,MeshStandardMaterial,
  Quaternion,RingGeometry,SphereGeometry,Vector3,type BufferGeometry} from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries,mergeVertices} from "three/addons/utils/BufferGeometryUtils.js";
import type {CafeRoute} from "./cafeRoute.ts";

/** One vertex-coloured draw call for a small bistro set. The cup is owned
 * by the person carrying it. All positions are relative to the chair. */
export function createCafeTable({chair,table,angle}:Pick<CafeRoute,"chair"|"table"|"angle">){
  const root=new Group();
  root.name="aurelia-cafe-table";
  if(!chair||!table)return root;
  root.position.copy(chair);
  root.rotation.y=angle;
  const z=chair.distanceTo(table),parts:BufferGeometry[]=[];
  const iron=0x143e47,teal=0x247573,brass=0xe6a24b,walnut=0x884530;
  const seat=0xb73839,coral=0xf16451,cream=0xffebc6,ivory=0xfff8de;
  function paint(source:BufferGeometry,colour:number){
    const geometry=source.index?source.toNonIndexed():source;
    if(geometry!==source)source.dispose();
    const c=new Color(colour),rgb=new Float32Array(geometry.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    geometry.setAttribute("color",new BufferAttribute(rgb,3));
    geometry.deleteAttribute("uv");
    parts.push(geometry);
  }
  function disk(top:number,base:number,y:number,h:number,colour:number){
    paint(new CylinderGeometry(top,base,h,24).translate(0,y,z),colour);
  }
  const up=new Vector3(0,1,0),q=new Quaternion();
  function rod(x:number,y:number,a:number,u:number,v:number,b:number,r:number,colour:number){
    const axis=new Vector3(u-x,v-y,b-a);
    const pipe=new CylinderGeometry(r,r,axis.length(),8,1,true);
    pipe.applyQuaternion(q.setFromUnitVectors(up,axis.normalize()));
    paint(pipe.translate((x+u)/2,(y+v)/2,(a+b)/2),colour);
  }
  // Weighted cast foot, fluted collar and an enamel top with a brass edge.
  disk(.154,.187,.014,.028,iron);
  disk(.069,.16,.037,.023,teal);
  disk(.051,.068,.064,.035,brass);
  disk(.035,.047,.237,.32,iron);
  disk(.058,.04,.388,.031,brass);
  disk(.134,.055,.423,.04,teal);
  disk(.278,.244,.45,.028,walnut);
  disk(.292,.289,.469,.016,brass);
  disk(.291,.292,.486,.019,teal);
  disk(.277,.291,.502,.016,cream);
  paint(new RingGeometry(.244,.252,28).rotateX(-Math.PI/2).translate(0,.5105,z),brass);
  // A pair of coffee beans on the far edge leaves the near side free.
  for(const s of [-1,1]){
    const x=s*.039;
    paint(new SphereGeometry(1,10,6).scale(.031,.004,.05).rotateY(-s*.45).translate(x,.51,z+.145),walnut);
    rod(x-s*.015,.514,z+.178,x+s*.015,.514,z+.112,.004,brass);
  }
  // Splayed legs and a curved, upholstered back with cream piping.
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      rod(s*.201,.003,a*.16,s*.154,.19,a*.127,.017,iron);
      rod(s*.2,.007,a*.16,s*.194,.031,a*.154,.019,brass);
    }
    rod(s*.166,.177,-.141,s*.183,.529,-.197,.016,walnut);
    rod(s*.194,.069,-.143,s*.194,.069,.143,.012,iron);
  }
  paint(new RoundedBoxGeometry(.449,.043,.341,1,.019).translate(0,.161,0),walnut);
  paint(new RoundedBoxGeometry(.433,.043,.332,1,.019).translate(0,.196,0),seat);
  paint(new RoundedBoxGeometry(.427,.036,.323,1,.017).translate(0,.213,0),coral);
  for(const [w,h,d,y,b,c] of [
    [.462,.186,.06,.471,-.188,seat],[.445,.171,.053,.472,-.175,cream],[.423,.15,.049,.474,-.166,coral],
  ]){
    paint(new RoundedBoxGeometry(w,h,d,1,.023).rotateX(-.15).translate(0,y,b),c);
  }
  for(const x of [-.106,0,.106]){
    paint(new SphereGeometry(.016,8,4).scale(1,1,.42).translate(x,.475,-.14),ivory);
  }
  const merged=mergeGeometries(parts,false)!;
  const geometry=mergeVertices(merged);
  merged.dispose();
  for(const part of parts)part.dispose();
  const furniture=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.65}));
  furniture.castShadow=furniture.receiveShadow=true;
  root.add(furniture);
  return root;
}

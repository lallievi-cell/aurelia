import * as THREE from "three";
import type { RoomSide } from "../engine/wallPlan.ts";

/** One continuous L with a mitred corner. Keep both strips off the door wall.
 * Ends stop short of the adjoining wall and its possible off-centre entry. */
export function pilotStripe(width:number,depth:number,door?:RoomSide){
  const x=width/2-.38,z=depth/2-.38;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute([
    -x+.42,0,z, x,0,z, x,0,-z+.42, x-.08,0,-z+.42,
    x-.08,0,z-.08, -x+.42,0,z-.08
  ],3));
  geometry.setIndex([0,1,4,0,4,5,1,2,3,1,3,4]);
  const stripe=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xf4af41}));
  stripe.scale.set(door==="E"?-1:1,1,door==="S"?-1:1);
  stripe.name="pilot-floor-inlay";
  stripe.position.y=.163;
  return stripe;
}

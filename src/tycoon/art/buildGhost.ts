import * as THREE from "three";

/** A schematic 3D shell, not a furnished building. All dimensions come from RoomDef. */
export function createBuildGhost(width:number,depth:number,valid:boolean){
 const root=new THREE.Group();root.name="aurelia-build-ghost";
 const color=valid?0x43cba1:0xef6c61;
 const fill=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.32,depthWrite:false});
 const edge=new THREE.LineBasicMaterial({color,transparent:true,opacity:.95,depthTest:false});
 const base=new THREE.Mesh(new THREE.BoxGeometry(width*.97,.12,depth*.97),fill);base.position.y=.23;root.add(base);
 const box=new THREE.BoxGeometry(width*.97,1.5,depth*.97);
 const wire=new THREE.LineSegments(new THREE.EdgesGeometry(box),edge);box.dispose();wire.position.y=.98;wire.renderOrder=12;root.add(wire);
 const walls=new THREE.Mesh(new THREE.BoxGeometry(width*.97,1.5,depth*.97),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.09,depthWrite:false}));walls.position.y=.98;root.add(walls);
 root.userData={valid,width,depth};return root;
}

import * as THREE from "three";
import type { NetworkPath } from "./networkSignals.ts";
import type { StaffTrace } from "@/tycoon/engine/staffJourney";
import type { LineRoute } from "@/tycoon/engine/lineRoutes";
import { ROOM_TILE_SIZE as size } from "@/tycoon/engine/interiorGeometry";

// One draw call for the whole route, including its outline and direction marks.
// Draw on top of scenery so a cutaway wall cannot hide the last step.
export function lineRouteMarkers(route: LineRoute|StaffTrace|NetworkPath, cols: number, rows: number) {
  const vertices: number[] = [], colors: number[] = [];
  const border = new THREE.Color("#153746");
  const accent = new THREE.Color(({qc:"#4cf3df",supply:"#ffbc48",course:"#ffad59",break:"#9cef88",trip:"#60dfed",power:"#ffbf33",service:"#62f4d0",automation:"#d7afff"})[route.kind]);
  const white = new THREE.Color("#fffef1");
  const points = route.cells.map(p => ({x: p.c + .5 - cols/2, z: p.r + .5 - rows/2}));
  function point(x: number, z: number, color: THREE.Color) {
    vertices.push(x * size, .19, z * size);
    colors.push(color.r, color.g, color.b);
  }
  const personal="id" in route || route.kind==="service";
  for (const [radius, color] of [[personal ? .17 : .135,border],[personal ? .115 : .091,accent]] as const) {
    points.forEach(({x,z}, i) => {
      const next = points[i+1];
      if (next) {
        const dx = (next.z-z)*radius, dz = (x-next.x)*radius;
        point(x+dx,z+dz,color); point(x-dx,z-dz,color); point(next.x+dx,next.z+dz,color);
        point(next.x+dx,next.z+dz,color); point(next.x-dx,next.z-dz,color); point(x-dx,z-dz,color);
      }
      const r = i===0 || !next ? radius + .11 : radius;
      for(let j=0;j<20;j++){
        point(x,z,color);
        for (const k of [j,j+1]) point(x+r*Math.cos(k*Math.PI/10),z+r*Math.sin(k*Math.PI/10),color);
      }
    });
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1], b=points[i], dx=b.x-a.x, dz=b.z-a.z;
    for(const [length, width, color] of [[.2,.19,border],[.125,.105,white]] as const){
      // On a return journey avoid drawing two opposing arrowheads on one spot.
      const offset=personal ? .33 : .5;
      const x=a.x+offset*dx, z=a.z+offset*dz;
      point(x+dx*length,z+dz*length,color);
      for(const sign of [-1,1]) point(x-dx*length*.6+sign*width*dz,z-dz*length*.6-sign*width*dx,color);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  }));
  mesh.material.forceSinglePass=true;
  mesh.renderOrder=990;
  mesh.raycast=()=>{};
  return mesh;
}

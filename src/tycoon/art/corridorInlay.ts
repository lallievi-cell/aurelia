import * as THREE from "three";
import type { CorridorModule } from "./corridorArchitecture.ts";

type Patch = { piece:{ x:number; z:number; w:number; d:number }; cell:CorridorModule };
const STOP = 0, RUN = 1, TURN = 2, HUB = 3, SILL = 4;

/** The central tile and each short extension share a coordinate system.
 * Distances are relative to the 2.4-unit reference tile, not the camera. */
export function corridorPattern(cell:CorridorModule, sill=false) {
  const mask=cell.open&15;
  const x=Number(!!(mask&2))-Number(!!(mask&8));
  const z=Number(!!(mask&4))-Number(!!(mask&1));
  const kind=sill?SILL:!mask?STOP:mask===5||mask===10?RUN:
    x&&z?TURN:[1,2,4,8].includes(mask)?STOP:HUB;
  return kind===RUN ? [Number(mask===5),Number(mask===10),kind,Number(cell.reachable)] as const :
    [x,z,kind,Number(cell.reachable)] as const;
}

/** One material program for the linear paving, turning arcs and door plates.
 * The inserts sit under the route overlay, equipment and feet. No canvas,
 * texture atlas, per-frame update or additional pickable mesh is needed. */
export function setCorridorInlay(material:THREE.MeshStandardMaterial,geometry:THREE.BufferGeometry,
    patches:readonly Patch[],tile:number,sill:boolean){
  const frames=new Float32Array(patches.length*4);
  const modes=new Float32Array(patches.length*4);
  const scale=2.4/tile;
  patches.forEach(({piece:{x,z,w,d},cell},i)=>{
    frames.set([x*scale,z*scale,w*scale,d*scale],i*4);
    modes.set(corridorPattern(cell,sill),i*4);
  });
  geometry.setAttribute("pavingFrame",new THREE.InstancedBufferAttribute(frames,4));
  geometry.setAttribute("pavingMode",new THREE.InstancedBufferAttribute(modes,4));
  material.customProgramCacheKey=()=>"aurelia-corridor-inlay-1";
  material.onBeforeCompile=shader=>{
    const varyings="varying vec2 tileXZ; varying vec4 tileMode;\n";
    shader.vertexShader=varyings+"attribute vec4 pavingFrame; attribute vec4 pavingMode;\n"+
      shader.vertexShader.replace("#include <begin_vertex>",`$&
        tileXZ = pavingFrame.xy + position.xz * pavingFrame.zw;
        tileMode = pavingMode;
      `);
    shader.fragmentShader=varyings+shader.fragmentShader.replace("#include <color_fragment>",`$&
      vec2 ap = abs(tileXZ);
      float along = max(ap.x, ap.y);
      float across = min(ap.x, ap.y);
      float aa = max(.005, .55 * max(fwidth(tileXZ.x), fwidth(tileXZ.y)));
      float linked = tileMode.w;
      vec3 ivory = vec3(.97,.94,.79);
      vec3 jade = mix(vec3(.21,.156,.118),vec3(.014,.093,.119),linked);
      vec3 foil = mix(vec3(.46,.29,.145),vec3(1.,.51,.045),linked);
      vec3 enamel = diffuseColor.rgb;
      if(tileMode.z > 3.5) {
        // Recessed plate with a dark lip under the ivory entrance chevron.
        float inset = max(abs(along-.94)-.21,across-.48);
        float bevel = smoothstep(-aa,aa,inset);
        enamel *= .69 + .33*bevel + .14*smoothstep(.72,1.14,along);
        float keyline = 1.-smoothstep(.012-aa,.012+aa,abs(inset));
        enamel = mix(enamel,ivory,keyline*.53);
        float bolts=length(vec2(across-.392,abs(along-.94)-.098));
        enamel = mix(enamel,foil,1.-smoothstep(.035-aa,.035+aa,bolts));
        float hatch=abs(fract((tileXZ.x+tileXZ.y)*6.)-.5);
        enamel=mix(enamel,jade,(1.-linked)*.58*(1.-smoothstep(.14-aa*6.,.14+aa*6.,hatch)));
      } else {
        vec2 axis=tileMode.xy;
        // The guiding line runs into the same point on the next tile from
        // either direction. A turn follows a quarter circle around its inner
        // corner. A closed end rounds off just inside the coping.
        float path=across;
        if(tileMode.z<.5) {
          path = length(tileXZ - axis * max(dot(axis,tileXZ),0.));
        } else if(tileMode.z<1.5) {
          path = abs(dot(tileXZ,axis));
        } else if(tileMode.z<2.5) {
          // A short straight tangent at each end keeps the inside stripe
          // clear of the exposed paving in the corner.
          path = abs(length(max(vec2(1.)-tileXZ*axis,vec2(0.)))-1.);
        } else if(dot(axis,axis)>.5){
          // Remove the fourth arm of a three-way junction.
          path = min(abs(dot(tileXZ,axis)),length(tileXZ-axis*max(dot(axis,tileXZ),0.)));
        }
        // Cut stone strips, fine transverse joints and warm reflected edges.
        float seam=abs(fract(along/.8+.5)-.5)*.8;
        enamel *= 1.04-.12*smoothstep(.33,.74,path);
        enamel *= 1.-.13*(1.-smoothstep(.009-aa,.009+aa,seam));
        float line=1.-smoothstep(.051-aa,.051+aa,abs(path-.557));
        enamel=mix(enamel,jade,line*.62);
        float thread=1.-smoothstep(.025-aa,.025+aa,abs(path-.464));
        enamel=mix(enamel,ivory,thread*.92);
        if(tileMode.z>2.5) {
          // Brass rim and bevel around the Y or cross. The exit insets
          // themselves are real separate arms from the navigation mask.
          float r=length(tileXZ);
          enamel=mix(enamel,jade,1.-smoothstep(.524-aa,.524+aa,r));
          enamel=mix(enamel,foil,1.-smoothstep(.478-aa,.478+aa,r));
          vec3 center=jade*(1.55-.65*tileXZ.y);
          enamel=mix(enamel,center,1.-smoothstep(.407-aa,.407+aa,r));
          enamel=mix(enamel,ivory,.54*(1.-smoothstep(.017-aa,.017+aa,abs(r-.376))));
        }
      }
      diffuseColor.rgb = enamel;
    `);
  };
}

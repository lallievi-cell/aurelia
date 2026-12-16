import * as THREE from "three";
import type { QualityTier } from "./renderBudget";

/** V2.2: presentation-only lighting. No simulation or navigation dependencies. */
export const LIGHT_RIG = {
  sky:"#FFF8E8", ground:"#92A89A", hemisphere:1.10,
  sun:"#FFF0D7", sunIntensity:2.05,
  fill:"#C4E0DB", fillIntensity:.48,
  exposure:1.04,
} as const;

export const SHADOW_BUDGET = {
  low:{mapSize:0,intervalMs:0},
  balanced:{mapSize:1024,intervalMs:120},
  high:{mapSize:2048,intervalMs:50},
} as const satisfies Record<QualityTier,{mapSize:number;intervalMs:number}>;

export function createCampusLighting(scene:THREE.Scene){
  const hemisphere=new THREE.HemisphereLight(LIGHT_RIG.sky,LIGHT_RIG.ground,LIGHT_RIG.hemisphere);
  const sun=new THREE.DirectionalLight(LIGHT_RIG.sun,LIGHT_RIG.sunIntensity);
  sun.position.set(26,42,21);
  const d=42;
  Object.assign(sun.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:1,far:135});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.045;sun.shadow.radius=2;
  const fill=new THREE.DirectionalLight(LIGHT_RIG.fill,LIGHT_RIG.fillIntensity);
  fill.position.set(-25,18,-28);
  scene.add(hemisphere,sun,fill);
  let tier:QualityTier|null=null,dirty=true,lastShadow=-Infinity;
  return {
    configure(renderer:THREE.WebGLRenderer,next:QualityTier,force=false){
      const size=SHADOW_BUDGET[next].mapSize;
      if(tier===next&&!force)return;
      tier=next;dirty=true;
      if(sun.shadow.mapSize.x!==size&&size>0){
        sun.shadow.map?.dispose();sun.shadow.map=null;
        sun.shadow.mapSize.set(size,size);
      }
      if(!size){sun.shadow.map?.dispose();sun.shadow.map=null;}
      sun.castShadow=size>0;renderer.shadowMap.enabled=size>0;
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate=size>0;
      renderer.toneMappingExposure=LIGHT_RIG.exposure;
    },
    invalidate(){dirty=true;},
    beforeRender(renderer:THREE.WebGLRenderer,now:number,moving:boolean){
      if(!tier||!sun.castShadow)return;
      if(dirty||(moving&&now-lastShadow>=SHADOW_BUDGET[tier].intervalMs)){
        renderer.shadowMap.needsUpdate=true;dirty=false;lastShadow=now;
      }
    },
    dispose(){
      sun.shadow.map?.dispose();sun.shadow.map=null;
      scene.remove(hemisphere,sun,fill);
    },
  };
}

export type ContactFootprint={x:number;z:number;y:number;width:number;depth:number};
/** Small procedural opacity texture, not an external image or shader dependency. */
export function contactShadowPixels(size=32){
  const data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=((x+.5)/size)*2-1,dy=((y+.5)/size)*2-1;
    const r=Math.sqrt(dx*dx+dy*dy);
    const alpha=Math.max(0,1-r);
    const i=(y*size+x)*4;
    data[i]=255;data[i+1]=255;data[i+2]=255;data[i+3]=Math.round(255*alpha*alpha);
  }
  return data;
}
/** Single instanced translucent floor decal batch; no hit-test or new collision geometry. */
export class ContactShadows {
  private texture:THREE.DataTexture;
  private geometry=new THREE.PlaneGeometry(1,1);
  private material:THREE.MeshBasicMaterial;
  private mesh:THREE.InstancedMesh|null=null;
  private capacity=0;
  count=0;
  private parent:THREE.Object3D;
  constructor(parent:THREE.Object3D){
    this.parent=parent;
    this.texture=new THREE.DataTexture(contactShadowPixels(),32,32,THREE.RGBAFormat);
    this.texture.minFilter=THREE.LinearFilter;this.texture.magFilter=THREE.LinearFilter;
    this.texture.needsUpdate=true;
    this.geometry.rotateX(-Math.PI/2);
    this.material=new THREE.MeshBasicMaterial({color:"#304640",map:this.texture,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  update(points:readonly ContactFootprint[]){
    const valid=points.filter(p=>[p.x,p.y,p.z,p.width,p.depth].every(Number.isFinite)&&p.width>0&&p.depth>0);
    this.count=valid.length;
    if(!this.mesh||this.capacity<valid.length){
      if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();}
      this.capacity=Math.max(16,2**Math.ceil(Math.log2(Math.max(1,valid.length))));
      this.mesh=new THREE.InstancedMesh(this.geometry,this.material,this.capacity);
      this.mesh.name="aurelia-contact-shadows";this.mesh.frustumCulled=false;
      this.mesh.castShadow=false;this.mesh.receiveShadow=false;this.mesh.renderOrder=1;
      this.parent.add(this.mesh);
    }
    const matrix=new THREE.Matrix4();
    valid.forEach((p,i)=>{
      matrix.makeScale(p.width,1,p.depth);
      matrix.setPosition(p.x,p.y,p.z);
      this.mesh!.setMatrixAt(i,matrix);
    });
    this.mesh.count=valid.length;this.mesh.visible=valid.length>0;
    this.mesh.instanceMatrix.needsUpdate=true;
  }
  dispose(){
    if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();this.mesh=null;}
    this.capacity=0;this.count=0;
    this.geometry.dispose();this.material.dispose();this.texture.dispose();
  }
}

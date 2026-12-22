import * as THREE from "three";
import type { QualityTier } from "./renderBudget";
import {writeChangedInstance} from "./instanceUpdates.ts";

/** V2.2: presentation-only lighting. No simulation or navigation dependencies. */
export const LIGHT_RIG = {
  sky:"#FFF8E6", ground:"#4A695E", hemisphere:.52,
  sun:"#FFEEC6", sunIntensity:2.75,
  fill:"#9FD6D6", fillIntensity:.28,
  exposure:1.04,
  environmentIntensity:.26,
} as const;

export const SHADOW_BUDGET = {
  low:{mapSize:0,intervalMs:0},
  balanced:{mapSize:1024,intervalMs:120},
  high:{mapSize:2048,intervalMs:50},
} as const satisfies Record<QualityTier,{mapSize:number;intervalMs:number}>;

/** Lightweight high-contrast procedural daylight IBL focused on specular highlights for glass/metal. */
export function createCampusEnvironment(renderer:THREE.WebGLRenderer):THREE.WebGLRenderTarget{
  const pmrem=new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene=new THREE.Scene();
  const geometries:THREE.BufferGeometry[]=[];
  const materials:THREE.Material[]=[];

  const domeGeo=new THREE.SphereGeometry(18,16,12);
  const pos=domeGeo.getAttribute("position");
  const zenith=new THREE.Color("#3A8FD9");
  const horizon=new THREE.Color("#D8E8EE");
  const ground=new THREE.Color("#2D4538");
  const colors=new Float32Array(pos.count*3);
  const tmp=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const ny=pos.getY(i)/18;
    if(ny>=0){
      const t=Math.min(1,ny/0.55);
      tmp.copy(horizon).lerp(zenith,Math.pow(t,.85));
    }else{
      const t=Math.min(1,-ny/0.35);
      tmp.copy(horizon).lerp(ground,Math.pow(t,.75));
    }
    colors[i*3]=tmp.r;colors[i*3+1]=tmp.g;colors[i*3+2]=tmp.b;
  }
  domeGeo.setAttribute("color",new THREE.BufferAttribute(colors,3));
  const domeMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});
  envScene.add(new THREE.Mesh(domeGeo,domeMat));
  geometries.push(domeGeo);materials.push(domeMat);

  const panels:[number,number,number,number,number,string,number][]=[
    [10,14,8,3.2,3.2,"#FFF6D8",3.6],
    [0,15,0,5.0,5.0,"#CBEBFF",1.35],
    [-12,6,-10,4.5,3.0,"#9CE2DE",.95],
  ];
  for(const [x,y,z,w,h,hex,mult] of panels){
    const geo=new THREE.PlaneGeometry(w,h);
    const mat=new THREE.MeshBasicMaterial({color:new THREE.Color(hex).multiplyScalar(mult),side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);
    mesh.lookAt(0,0,0);
    envScene.add(mesh);
    geometries.push(geo);materials.push(mat);
  }

  const target=pmrem.fromScene(envScene,.02);
  pmrem.dispose();
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
  return target;
}

export type ShadowRegion={minX:number;maxX:number;minZ:number;maxZ:number};
/** Stable campus-space frustum; the sun direction is constant and does not follow the camera.
 * Include the whole occupied footprint, elevated geometry and a caster/receiver margin.
 */
export function campusShadowFrame(region:ShadowRegion,mapSize:number){
  const centerX=(region.minX+region.maxX)/2,centerZ=(region.minZ+region.maxZ)/2;
  const w=Math.max(0,region.maxX-region.minX)+10,d=Math.max(0,region.maxZ-region.minZ)+10;
  const length=Math.hypot(26,42,21),h=Math.hypot(26,21),sx=26/h,cz=21/h,sy=42/length,cy=h/length;
  const half=Math.max(12,(w*cz+d*sx)/2,((w*sx+d*cz)*sy+8*cy)/2)+1;
  const radius=Math.ceil(half*2)/2;
  const texel=2*radius/Math.max(1,mapSize);
  return {x:Math.round(centerX/texel)*texel,z:Math.round(centerZ/texel)*texel,radius};
}
export function createCampusLighting(scene:THREE.Scene){
  const hemisphere=new THREE.HemisphereLight(LIGHT_RIG.sky,LIGHT_RIG.ground,LIGHT_RIG.hemisphere);
  const sun=new THREE.DirectionalLight(LIGHT_RIG.sun,LIGHT_RIG.sunIntensity);
  sun.position.set(26,42,21);
  const d=42;
  Object.assign(sun.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:1,far:135});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.038;sun.shadow.radius=2.6;
  const fill=new THREE.DirectionalLight(LIGHT_RIG.fill,LIGHT_RIG.fillIntensity);
  fill.position.set(-25,18,-28);
  scene.add(hemisphere,sun,sun.target,fill);
  let tier:QualityTier|null=null,dirty=true,lastShadow=-Infinity;
  let region:ShadowRegion|null=null;
  let currentFrame:{x:number;z:number;radius:number}|null=null;
  let envTarget:THREE.WebGLRenderTarget|null=null;
  function updateFrame(){
    if(!region)return;
    const next=campusShadowFrame(region,tier?SHADOW_BUDGET[tier].mapSize||1024:1024);
    if(currentFrame&&next.x===currentFrame.x&&next.z===currentFrame.z&&next.radius===currentFrame.radius)return;
    currentFrame=next;
    sun.target.position.set(next.x,0,next.z);sun.target.updateMatrixWorld(true);
    sun.position.set(next.x+26,42,next.z+21);
    const r=next.radius;
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:Math.max(135,2*r+70)});
    sun.shadow.camera.updateProjectionMatrix();dirty=true;
  }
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
      if(size===0){
        scene.environment=null;
      }else if(typeof (renderer as unknown as {compile?:unknown}).compile==="function"){
        if(!envTarget||force){
          envTarget?.dispose();
          envTarget=createCampusEnvironment(renderer);
        }
        scene.environment=envTarget.texture;
        scene.environmentIntensity=LIGHT_RIG.environmentIntensity;
      }
      updateFrame();
    },
    setRegion(next:ShadowRegion){region=next;updateFrame();},
    getFrame(){return currentFrame;},
    invalidate(){dirty=true;},
    beforeRender(renderer:THREE.WebGLRenderer,now:number,moving:boolean){
      if(!tier||!sun.castShadow)return;
      if(dirty||(moving&&now-lastShadow>=SHADOW_BUDGET[tier].intervalMs)){
        renderer.shadowMap.needsUpdate=true;dirty=false;lastShadow=now;
      }
    },
    dispose(){
      if(envTarget){envTarget.dispose();envTarget=null;scene.environment=null;}
      sun.shadow.map?.dispose();sun.shadow.map=null;
      scene.remove(hemisphere,sun,sun.target,fill);
    },
  };
}

export type ContactFootprint={x:number;z:number;y:number;width:number;depth:number};
/** Small procedural opacity texture, not an external image or shader dependency. */
export function contactShadowPixels(size=32,falloff=2){
  const data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=((x+.5)/size)*2-1,dy=((y+.5)/size)*2-1;
    const r=Math.sqrt(dx*dx+dy*dy);
    const alpha=Math.max(0,1-r);
    const i=(y*size+x)*4;
    data[i]=255;data[i+1]=255;data[i+2]=255;data[i+3]=Math.round(255*Math.pow(alpha,Math.max(1,Math.min(4,falloff))));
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
  private name:string;
  count=0;
  matrixWrites=0;
  private readonly matrix=new THREE.Matrix4();
  private parent:THREE.Object3D;
  constructor(parent:THREE.Object3D,options:{name?:string;opacity?:number;falloff?:number;color?:string}={}){
    this.parent=parent;this.name=options.name??"aurelia-contact-shadows";
    this.texture=new THREE.DataTexture(contactShadowPixels(32,options.falloff??2),32,32,THREE.RGBAFormat);
    this.texture.minFilter=THREE.LinearFilter;this.texture.magFilter=THREE.LinearFilter;
    this.texture.needsUpdate=true;
    this.geometry.rotateX(-Math.PI/2);
    this.material=new THREE.MeshBasicMaterial({color:options.color??"#304640",map:this.texture,transparent:true,opacity:options.opacity??.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  update(points:readonly ContactFootprint[]){
    const valid=points.filter(p=>[p.x,p.y,p.z,p.width,p.depth].every(Number.isFinite)&&p.width>0&&p.depth>0);
    this.count=valid.length;
    if(!this.mesh||this.capacity<valid.length){
      if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();}
      this.capacity=Math.max(16,2**Math.ceil(Math.log2(Math.max(1,valid.length))));
      this.mesh=new THREE.InstancedMesh(this.geometry,this.material,this.capacity);
      this.mesh.name=this.name;this.mesh.frustumCulled=false;
      this.mesh.castShadow=false;this.mesh.receiveShadow=false;this.mesh.renderOrder=1;
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.parent.add(this.mesh);
    }
    const matrix=this.matrix;this.matrixWrites=0;
    valid.forEach((p,i)=>{
      matrix.makeScale(p.width,1,p.depth);
      matrix.setPosition(p.x,p.y,p.z);
      if(writeChangedInstance(this.mesh!,i,matrix))this.matrixWrites++;
    });
    this.mesh.count=valid.length;this.mesh.visible=valid.length>0;
    if(this.matrixWrites>0)this.mesh.instanceMatrix.needsUpdate=true;
  }
  dispose(){
    if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();this.mesh=null;}
    this.capacity=0;this.count=0;
    this.geometry.dispose();this.material.dispose();this.texture.dispose();
  }
}

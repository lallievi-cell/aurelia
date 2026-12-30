import * as THREE from "three";
import type { QualityTier } from "./renderBudget";
import {writeChangedInstance} from "./instanceUpdates.ts";

/** A warm, shallow bounce under faces and a cool strip on their lake side.
 * Keep the sum on white horizontal surfaces close to neutral, so pale coats
 * retain their colour when the four fixed lights are seen from any angle. */
export const LIGHT_RIG = {
  sky:"#9CCDFF", ground:"#FFDBB8", hemisphere:1.01,
  sun:"#FFE7BA", sunIntensity:3.08,shadowIntensity:.885,
  fill:"#AABEFF", fillIntensity:.66,
  rim:"#BED4FF", rimIntensity:1.11,
  exposure:.975,
} as const;

export const SHADOW_BUDGET = {
  low:{mapSize:0,intervalMs:0},
  balanced:{mapSize:1024,intervalMs:120},
  high:{mapSize:2048,intervalMs:50},
} as const satisfies Record<QualityTier,{mapSize:number;intervalMs:number}>;

export type ShadowRegion={minX:number;maxX:number;minZ:number;maxZ:number};

/** The lawn spans both sides of the directional shadow camera. Fade its
 * outer strip into the baked tree contacts instead of slicing foliage shadows
 * along a straight line. The sun is orthographic (shadow W = 1). The Three
 * shadow guard excludes this code entirely when shadow maps are disabled. */
export function softenShadowBorder(lawn:THREE.MeshStandardMaterial){
  lawn.onBeforeCompile=shader=>{
    const lighting=THREE.ShaderChunk.lights_fragment_begin.replace(
      "directionalLightShadow = directionalLightShadows[ i ];",
      `$&
      directionalLightShadow.shadowIntensity *= 1.0 - smoothstep(0.42, 0.5,
        max(abs(vDirectionalShadowCoord[ i ].x - 0.5), abs(vDirectionalShadowCoord[ i ].y - 0.5)));`
    );
    shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_begin>",lighting);
  };
}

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
/** Small linear panorama for polished equipment. A bright west window,
 * cooler divided glazing and amber light bouncing off the floor. Three
 * prefilters this once per context, without capturing the scene. */
export function finishPanorama(){
  const w=128,h=64,rgba=new Uint8Array(w*h*4);
  const ramp=THREE.MathUtils.smoothstep;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=(y+.5)/h,u=(x+.5)/w;
    const warm=1-ramp(Math.abs(u-.145),.055,.084);
    const cool=(1-ramp(Math.abs(u-.71),.079,.106))*ramp(Math.abs(u-.71),.009,.019);
    const window=ramp(v,.54,.58)*(1-ramp(v,.72,.76));
    const sky=ramp(v,.52,.92);
    const floor=1-ramp(v,.16,.49);
    const bounce=warm*(1-ramp(Math.abs(v-.36),0,.12));
    const i=4*(y*w+x);
    rgba[i]=Math.min(255,10+sky*74+floor*46+bounce*88+window*(221*warm+139*cool));
    rgba[i+1]=Math.min(255,19+sky*105+floor*29+bounce*52+window*(189*warm+188*cool));
    rgba[i+2]=Math.min(255,29+sky*134+floor*14+bounce*23+window*(142*warm+221*cool));
    rgba[i+3]=255;
  }
  const map=new THREE.DataTexture(rgba,w,h);
  map.mapping=THREE.EquirectangularReflectionMapping;
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function createCampusLighting(scene:THREE.Scene){
  const hemisphere=new THREE.HemisphereLight(LIGHT_RIG.sky,LIGHT_RIG.ground,LIGHT_RIG.hemisphere);
  const sun=new THREE.DirectionalLight(LIGHT_RIG.sun,LIGHT_RIG.sunIntensity);
  sun.position.set(26,42,-21);
  const d=42;
  Object.assign(sun.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:1,far:135});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.intensity=LIGHT_RIG.shadowIntensity;
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.03;sun.shadow.radius=2.6;
  const fill=new THREE.DirectionalLight(LIGHT_RIG.fill,LIGHT_RIG.fillIntensity);
  fill.position.set(-29,13,-21);
  const rim=new THREE.DirectionalLight(LIGHT_RIG.rim,LIGHT_RIG.rimIntensity);
  rim.position.set(-9,15,32);
  scene.add(hemisphere,sun,sun.target,fill,rim);
  let tier:QualityTier|null=null,dirty=true,lastShadow=-Infinity,posePending=false;
  let panorama:THREE.DataTexture|null=null;
  let reflections=false;
  const polished=new Set<THREE.MeshStandardMaterial>();
  function applyFinish(mat:THREE.MeshStandardMaterial){
    const map=reflections?(panorama??=finishPanorama()):null;
    if(mat.envMap===map)return;
    mat.envMap=map;
    mat.envMapIntensity=mat.transparent ? .30 : .72;
    mat.needsUpdate=true;
  }
  let region:ShadowRegion|null=null;
  let currentFrame:{x:number;z:number;radius:number}|null=null;
  function updateFrame(){
    if(!region)return;
    const next=campusShadowFrame(region,tier?SHADOW_BUDGET[tier].mapSize||1024:1024);
    if(currentFrame&&next.x===currentFrame.x&&next.z===currentFrame.z&&next.radius===currentFrame.radius)return;
    currentFrame=next;
    sun.target.position.set(next.x,0,next.z);sun.target.updateMatrixWorld(true);
    sun.position.set(next.x+26,42,next.z-21);
    const r=next.radius;
    Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:Math.max(135,2*r+70)});
    // Express the penumbra in campus units. A fixed number of texels
    // detached small casters as the occupied region grew.
    const pitch=2*r/Math.max(1,sun.shadow.mapSize.x);
    sun.shadow.radius=THREE.MathUtils.clamp(.085/pitch,1.0,3.4);
    sun.shadow.normalBias=THREE.MathUtils.clamp(.62*pitch,.012,.042);
    sun.shadow.camera.updateProjectionMatrix();dirty=true;
  }
  return {
    setEquipment(roots:readonly THREE.Object3D[]){
      polished.clear();
      for(const root of roots)root.traverse(o=>{
        if(!(o instanceof THREE.Mesh))return;
        const mat=o.material;
        if(mat instanceof THREE.MeshStandardMaterial&&(mat.metalness>=.4||(mat.transparent&&mat.roughness<.18)))polished.add(mat);
      });
      polished.forEach(applyFinish);
    },
    configure(renderer:THREE.WebGLRenderer,next:QualityTier,force=false){
      const size=SHADOW_BUDGET[next].mapSize;
      if(tier===next&&!force)return;
      tier=next;dirty=true;posePending=false;currentFrame=null;
      reflections=next!=="low"&&!!renderer.extensions?.has("EXT_color_buffer_float");
      polished.forEach(applyFinish);
      if(sun.shadow.mapSize.x!==size&&size>0){
        sun.shadow.map?.dispose();sun.shadow.map=null;
        sun.shadow.mapSize.set(size,size);
      }
      if(!size){sun.shadow.map?.dispose();sun.shadow.map=null;}
      sun.castShadow=size>0;renderer.shadowMap.enabled=size>0;
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate=size>0;
      renderer.toneMappingExposure=LIGHT_RIG.exposure;
      updateFrame();
    },
    setRegion(next:ShadowRegion){region=next;updateFrame();},
    getFrame(){return currentFrame;},
    invalidate(){dirty=true;},
    beforeRender(renderer:THREE.WebGLRenderer,now:number,moving:boolean){
      if(!tier||!sun.castShadow)return;
      // A paused scene can sleep indefinitely. If the last moving pose fell
      // between shadow ticks, resolve it once on the final rendered frame.
      if(moving)posePending=true;
      if(dirty||(posePending&&(!moving||now-lastShadow>=SHADOW_BUDGET[tier].intervalMs))){
        renderer.shadowMap.needsUpdate=true;dirty=false;lastShadow=now;posePending=false;
      }
    },
    dispose(){
      sun.shadow.map?.dispose();sun.shadow.map=null;
      polished.clear();panorama?.dispose();panorama=null;
      scene.remove(hemisphere,sun,sun.target,fill,rim);
    },
  };
}

export type ContactFootprint={x:number;z:number;y:number;width:number;depth:number};
/** Derive the soft fringe from actual rotated mesh bounds. Limit it
 * to the floor slab, including small props next to a cut-away wall. */
export function floorContact(room:ShadowRegion,box:ShadowRegion,station:boolean):ContactFootprint{
  function axis(min:number,max:number,lo:number,hi:number){
    const center=(min+max)/2;
    const span=Math.max(.01,max-min);
    const pad=station ? .47 : Math.min(.33,span*.52);
    const margin=(hi-lo)*.01;
    const left=Math.max(lo+margin,min-pad),right=Math.min(hi-margin,max+pad);
    return right>left?{center:(left+right)/2,size:right-left}:{center,size:0};
  }
  const x=axis(box.minX,box.maxX,room.minX,room.maxX);
  const z=axis(box.minZ,box.maxZ,room.minZ,room.maxZ);
  return {x:x.center,z:z.center,width:x.size,depth:z.size,y:.164};
}
// Plane V points towards -Z after rotation. Shift a small fraction of each
// decal opposite the key so even the low tier retains a sense of direction.
const SUN_RATIO=21/26;

/** Feet need a compact contact and a short soft tail in the same quad. */
export function contactShadowPixels(size=32,falloff=2){
  const data=new Uint8Array(size*size*4);
  const power=THREE.MathUtils.clamp(falloff,1,4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=((x+.5)/size)*2-1,dy=((y+.5)/size)*2-1;
    const contact=1-THREE.MathUtils.smoothstep(Math.hypot(dx,dy),.16,.94);
    const tail=1-THREE.MathUtils.smoothstep(Math.hypot(dx+.305,dy+.305*SUN_RATIO),.13,.66);
    const alpha=.77*contact**power+.23*tail**(.74*power);
    const i=(y*size+x)*4;
    data[i]=255;data[i+1]=255;data[i+2]=255;data[i+3]=Math.round(255*alpha);
  }
  return data;
}
/** A rounded base with a diffuse fringe in the direction opposite
 * the key light. Kept in one decal so low quality needs no extra pass. */
export function baseShadowPixels(size=64){
  const data=new Uint8Array(size*size*4);
  function field(dx:number,dy:number,base:number,edge:number){
    const d=Math.hypot(Math.max(0,Math.abs(dx)-base),Math.max(0,Math.abs(dy)-base));
    return 1-THREE.MathUtils.smoothstep(d,.06,edge);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)*2/size-1,v=(y+.5)*2/size-1;
    const contact=field(u,v,.435,.285);
    const diffuse=field(u+.19,v+.19*SUN_RATIO,.30,.48);
    const fringe=field(u,v,.30,.63);
    const i=4*(y*size+x);
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=Math.round(255*(.51*contact+.34*diffuse+.15*fringe));
  }
  return data;
}

function validFootprint(p:ContactFootprint){
  return p.width>0&&p.depth>0&&Number.isFinite(p.width)&&Number.isFinite(p.depth)
    &&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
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
  constructor(parent:THREE.Object3D,options:{name?:string;opacity?:number;falloff?:number;color?:string;base?:boolean}={}){
    this.parent=parent;this.name=options.name??"aurelia-contact-shadows";
    const size=options.base?64:32;
    const data=options.base?baseShadowPixels(size):contactShadowPixels(size,options.falloff??2);
    this.texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    this.texture.minFilter=THREE.LinearFilter;this.texture.magFilter=THREE.LinearFilter;
    this.texture.needsUpdate=true;
    this.geometry.rotateX(-Math.PI/2);
    this.material=new THREE.MeshBasicMaterial({color:options.color??"#304640",map:this.texture,transparent:true,opacity:options.opacity??.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  update(points:readonly ContactFootprint[]){
    // Staff footprints change every frame. Compact directly into the instance
    // buffer, counting in advance only when we may need to grow the batch.
    let required=0;
    if(points.length>this.capacity){
      for(let i=0;i<points.length;i++)if(validFootprint(points[i]))required++;
    }
    if(!this.mesh||this.capacity<required){
      if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();}
      this.capacity=Math.max(16,2**Math.ceil(Math.log2(Math.max(1,required))));
      this.mesh=new THREE.InstancedMesh(this.geometry,this.material,this.capacity);
      this.mesh.name=this.name;this.mesh.frustumCulled=false;
      this.mesh.castShadow=false;this.mesh.receiveShadow=false;this.mesh.renderOrder=1;
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.parent.add(this.mesh);
    }
    const matrix=this.matrix;this.matrixWrites=0;this.count=0;
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(!validFootprint(p))continue;
      matrix.makeScale(p.width,1,p.depth);
      matrix.setPosition(p.x,p.y,p.z);
      if(writeChangedInstance(this.mesh,this.count++,matrix))this.matrixWrites++;
    }
    this.mesh.count=this.count;this.mesh.visible=this.count>0;
    if(this.matrixWrites>0)this.mesh.instanceMatrix.needsUpdate=true;
  }
  dispose(){
    if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();this.mesh=null;}
    this.capacity=0;this.count=0;
    this.geometry.dispose();this.material.dispose();this.texture.dispose();
  }
}

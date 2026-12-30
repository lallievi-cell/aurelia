import * as THREE from "three";
import { LIGHT_RIG, finishPanorama } from "./campusLighting.ts";

/** Match the campus palette and equipment finishes. The card key is rotated
 * towards the front panels so labels stay legible in a small thumbnail. */
export function addPreviewLights(scene:THREE.Scene,span:number,room:boolean,accent?:string){
  const rig=LIGHT_RIG;
  const sun=new THREE.DirectionalLight(rig.sun,rig.sunIntensity);
  sun.position.set(span*.72,span*1.53,span*.91);
  sun.castShadow=true;
  const shadow=sun.shadow;
  shadow.mapSize.set(512,512);
  Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.1,far:span*5});
  shadow.camera.updateProjectionMatrix();
  shadow.intensity=rig.shadowIntensity;
  shadow.normalBias=room ? .023 : .012;
  shadow.bias=-.00018;
  shadow.radius=2;
  const fill=new THREE.DirectionalLight(rig.fill,rig.fillIntensity);
  fill.position.set(-4,2,2);
  const rim=new THREE.DirectionalLight(accent??rig.rim,accent?1.85:rig.rimIntensity);
  rim.position.set(-2,3,-4);
  scene.add(new THREE.HemisphereLight(rig.sky,rig.ground,rig.hemisphere),sun,fill,rim);
  return sun;
}

/** One reflection texture per live preview queue, never a new probe per card. */
export function previewReflections(){
  let panorama:THREE.DataTexture|undefined;
  return {
    apply(root:THREE.Object3D){
      const applyTo=(material:THREE.Material)=>{
        if(!(material instanceof THREE.MeshStandardMaterial)||material.envMap)return;
        if(material.metalness<.4&&!(material.transparent&&material.roughness<.18))return;
        panorama??=finishPanorama();
        material.envMap=panorama;
        material.envMapIntensity=material.transparent ? .36 : .94;
      };
      root.traverseVisible(node=>{
        if(!(node instanceof THREE.Mesh))return;
        if(Array.isArray(node.material))node.material.forEach(applyTo);
        else applyTo(node.material);
      });
    },
    dispose(){panorama?.dispose();panorama=undefined;},
  };
}

/** Project the visible silhouette in the idle pose. Geometry that is parked
 * off-stage or hidden by a level switch must not shrink the active model.
 * Instanced meshes store their transforms outside matrixWorld. */
export function silhouette(camera:THREE.OrthographicCamera,root:THREE.Object3D){
  camera.updateMatrixWorld();
  root.updateMatrixWorld(true);
  const box=new THREE.Box2(),p=new THREE.Vector2();
  const view=new THREE.Matrix4(),instance=new THREE.Matrix4(),combined=new THREE.Matrix4();
  root.traverseVisible(node=>{
    if(!(node instanceof THREE.Mesh))return;
    const pos=node.geometry.getAttribute("position");
    if(!pos)return;
    view.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld);
    const instanced=node instanceof THREE.InstancedMesh;
    const count=instanced?node.count:1;
    for(let n=0;n<count;n++){
      if(instanced)node.getMatrixAt(n,instance);
      const e=(instanced?combined.multiplyMatrices(view,instance):view).elements;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        p.set(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13]);
        box.expandByPoint(p);
      }
    }
  });
  return box;
}

export function frameModel(camera:THREE.OrthographicCamera,root:THREE.Object3D,base:THREE.Object3D){
  const box=silhouette(camera,root);
  if(box.isEmpty())return;
  const aspect=(camera.right-camera.left)/(camera.top-camera.bottom);
  const size=box.getSize(new THREE.Vector2());
  const modelSpan=Math.max(.56,size.y/.85,size.x/(.87*aspect));
  // Include the complete enamel edge on low or unusually wide devices.
  box.union(silhouette(camera,base));
  const center=box.getCenter(new THREE.Vector2()),outline=box.getSize(size);
  const half=Math.max(modelSpan,outline.y/.92,outline.x/(.92*aspect))*.5;
  camera.left=center.x-half*aspect;camera.right=center.x+half*aspect;
  camera.top=center.y+half;camera.bottom=center.y-half;
  camera.updateProjectionMatrix();
}

/** A rounded enamel base with a narrow edge, a darker inset and contact
 * under the model. The same geometry is used for individual and paired props. */
export function previewPedestal(dark:boolean){
  const top=new THREE.Color(dark?"#43767D":"#DCEDEA");
  const trim=new THREE.Color(dark?"#77D4BD":"#65B7B8");
  const edge=new THREE.Color(dark?"#214559":"#52959B");
  const shade=new THREE.Color(dark?"#1D4250":"#7BA3A4");
  const profile:[number,number,THREE.Color][]=[
    [.95,-.125,edge],[.99,-.10,edge],[1,-.068,trim],[1,-.038,trim],
    [.993,-.024,top],[.97,-.006,top],[.90,-.004,top],[.68,-.004,top.clone().lerp(shade,.27)],
    [.43,-.004,shade],[0,-.004,shade],
  ];
  const geometry=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),56);
  const colors=[];
  for(let n=0;n<geometry.attributes.position.count;n++){
    const c=profile[n%profile.length]![2];
    colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}));
  mesh.receiveShadow=true;
  return mesh;
}

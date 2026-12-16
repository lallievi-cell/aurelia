import * as THREE from "three";
import { STARTER_ASSETS,createStarterAsset,type StarterAssetId } from "./starterAssets";

export const PREVIEW_WIDTH=240;
export const PREVIEW_HEIGHT=180;
type PreviewMap=Partial<Record<StarterAssetId,string>>;
let pending:Promise<PreviewMap>|undefined;

/** One transient renderer for the entire starter catalog, no per-card context,
 * animation, save data or simulation dependency. Render only actual campus models.
 * Cache the encoded images for this page session. Failure leaves textual cards usable.
 */
export function catalogPreviews():Promise<PreviewMap>{
  if(typeof document==="undefined")return Promise.resolve({});
  if(!pending)pending=renderBatch().catch(()=>({}));
  return pending;
}
async function renderBatch():Promise<PreviewMap>{
  const images:PreviewMap={};
  let renderer:THREE.WebGLRenderer|undefined;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color("#E6EDE3");
  const base=new THREE.Mesh(new THREE.BoxGeometry(2.16,.11,1.98),new THREE.MeshStandardMaterial({color:"#EDE5D2",roughness:.88}));
  base.position.y=-.057;base.receiveShadow=true;scene.add(base);
  scene.add(new THREE.HemisphereLight("#FFF8E8","#92A89A",1.65));
  const sun=new THREE.DirectionalLight("#FFF0D7",2.35);
  sun.position.set(3.2,5,4);sun.castShadow=true;
  sun.shadow.mapSize.set(512,512);
  Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:16});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;
  scene.add(sun);
  const fill=new THREE.DirectionalLight("#C4E0DB",.65);fill.position.set(-4,2,-3);scene.add(fill);
  try{
    // Defer setup until after the first catalog paint.
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:"low-power"});
    renderer.setPixelRatio(1);renderer.setSize(PREVIEW_WIDTH,PREVIEW_HEIGHT,false);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const camera=new THREE.OrthographicCamera(-2,2,1.5,-1.5,.1,30);
    camera.position.set(4.2,3.2,5.0);camera.lookAt(0,.84,0);
    for(const id of Object.keys(STARTER_ASSETS) as StarterAssetId[]){
      // Yield between models to let the actual game service interaction.
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      if(renderer.getContext().isContextLost())break;
      const asset=createStarterAsset(id,1);
      try{
        asset.pose("idle",0);scene.add(asset.root);
        renderer.render(scene,camera);
        const image=renderer.domElement.toDataURL("image/png");
        if(image.startsWith("data:image/png;base64,")&&image.length>2000)images[id]=image;
      }finally{asset.root.removeFromParent();asset.dispose();}
    }
  }catch{
    // A device without a spare WebGL context can still buy every item.
    // Preserve thumbnails already captured; do not retry and create a context loop.
  }finally{
    base.geometry.dispose();base.material.dispose();sun.shadow.map?.dispose();
    if(renderer){renderer.dispose();renderer.forceContextLoss();}
    scene.clear();
  }
  return images;
}

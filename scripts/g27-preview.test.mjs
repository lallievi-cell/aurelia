import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {Box3,BoxGeometry,Mesh,OrthographicCamera,Vector3} from "three";
import {load} from "./aurelia-test-loader.mjs";

const alias=registerHooks({resolve(id,context,next){
  if(id.startsWith("@/tycoon/"))id=new URL("../src/"+id.slice(2)+".ts",import.meta.url).href;
  return next(id,context);
}});
const {frameRoomPreview}=await import("../src/tycoon/art/roomPreviewAsset.ts");
alias.deregister();

test("G2.7 · at every footprint the high lintel and base stay in frame at all three levels",t=>{
  const {ROOMS,roomSizeAllowed}=load("src/tycoon/model.ts");
  const sizes=new Set();
  for(const {type} of ROOMS)for(let w=1;w<=10;w++)for(let h=1;h<=10;h++){
    if(!roomSizeAllowed(type,{w,h})||sizes.has(w+"x"+h))continue;
    sizes.add(w+"x"+h);
    const x=w*1.2,z=h*1.2;
    const floor=new Mesh(new BoxGeometry(2*x+.46,.11,2*z+.46));
    floor.position.y=-.057;
    let zoom;
    for(const level of [1,2,3]){
      const camera=new OrthographicCamera(-4/3,4/3,1,-1,.1,100);
      const shell=new Box3(new Vector3(-x-.15,0,-z-.15),new Vector3(x+.15,1.96+.32*(level-1),z+.15));
      frameRoomPreview(camera,shell,floor);
      if(zoom!==undefined)assert.equal(camera.zoom,zoom);
      zoom=camera.zoom;
      const visible=shell.expandByObject(floor).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
      for(const v of [visible.min,visible.max]){
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.941,type+" level "+level);
        assert.ok(v.z>=-1&&v.z<=1);
      }
    }
    floor.geometry.dispose();
    floor.material.dispose();
  }
  assert.ok(sizes.size>0);
  t.diagnostic(sizes.size+" distinct sizes");
});

import test from "node:test";
import {Box3} from "three";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {load} from "./aurelia-test-loader.mjs";
import {ART_SCALE} from "../src/tycoon/art/direction.ts";
import {ROOM_EXAMPLES} from "../src/tycoon/art/roomExamples.ts";
import {finishDetail, roomFloorFinish} from "../src/tycoon/art/floorCharacter.ts";

// Only resolve the Vite alias for the canvas texture library. Keep the same
// Three module in the test as in the envelope, equipment and preview code.
const alias=registerHooks({resolve(id,context,next){
  if(id.startsWith("@/tycoon/"))id=new URL("../src/"+id.slice(2)+".ts",import.meta.url).href;
  return next(id,context);
}});
const {createRoomPreviewAsset}=await import("../src/tycoon/art/roomPreviewAsset.ts");
alias.deregister();

// The geometry and real Three textures are tested here. Browser captures
// cover the painted pixels and lighting in the studio.
function canvas(){
  const ctx={
    save(){},restore(){},scale(){},fillRect(){},fillText(){},arc(){},beginPath(){},closePath(){},
    moveTo(){},lineTo(){},translate(){},strokeRect(){},fill(){},stroke(){},ellipse(){},putImageData(){},
    createLinearGradient:()=>({addColorStop(){}}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  };
  return {getContext:()=>ctx};
}

test("G2.3 · shell and furnished cards use real door tiles, wall cutaways and surface detail",t=>{
  const {ROOMS}=load("src/tycoon/model.ts");
  const document=globalThis.document;
  globalThis.document={createElement:canvas};
  t.after(()=>{if(document)globalThis.document=document;else delete globalThis.document;});
  for(const def of ROOMS)for(const furnished of [false,true]){
    const {type,w,h}=def,asset=createRoomPreviewAsset(def,furnished);
    try{
      const shell=asset.root.getObjectByName("aurelia-room-envelope");
      const {door}=shell.userData;
      assert.equal(door.side,"S");
      assert.ok(Number.isInteger(door.offset/ART_SCALE.tileReference+w/2-.5));
      assert.deepEqual(shell.userData.cutaways,["E","S"]);
      const plaques=shell.getObjectsByProperty("name","aurelia-room-plaque");
      assert.deepEqual(plaques.map(p=>p.userData.side).sort(),["E","W"]);
      asset.setViewAngle(-3*Math.PI/4);
      assert.deepEqual(shell.userData.cutaways,["N","W"]);
      assert.ok(plaques.every(p=>p.parent.visible===(p.userData.side==="E")));
      const terminal=asset.root.getObjectByName("aurelia-bench-console");
      if(!furnished)assert.equal(!!terminal,!["hq","pilot","qc","warehouse","plant","discovery",
        "cafe","wellness","arcade","canteen","lounge","classroom"].includes(type),type);
      if(terminal){
        const bounds=new Box3().setFromObject(terminal,true);
        for(const id of ROOM_EXAMPLES[type]){
          const station=asset.root.getObjectByName(id);
          if(station)assert.ok(!bounds.intersectsBox(new Box3().setFromObject(station,true)),type+" "+id);
        }
      }
      const floor=asset.root.children.find(child=>child.geometry?.type==="BoxGeometry");
      const material=floor.material;
      assert.deepEqual(material.map.repeat.toArray(),[w,h]);
      assert.equal(material.aoMapIntensity,.92);
      const relief=finishDetail(roomFloorFinish(type,true).finish).relief;
      if(relief>0)assert.equal(material.bumpMap,material.map);
      if(["pilot","plant","discovery","qc","hq"].includes(type))assert.ok(material.lightMap,type);
      for(const id of ROOM_EXAMPLES[type])assert.equal(!!asset.root.getObjectByName(id),furnished,type+" "+id);
    }finally{
      asset.dispose();
      assert.equal(asset.root.children.length,0);
    }
  }
});

test("G2.3 · the entrance, sign band and threshold mat move together at the selected level",t=>{
  const document=globalThis.document;
  globalThis.document={createElement:canvas};
  t.after(()=>{if(document)globalThis.document=document;else delete globalThis.document;});
  const def={type:"pilot",w:3,h:3,anchors:3};
  for(const side of ["N","E","S","W",null]){
    const door=side?{side,offset:ART_SCALE.tileReference}:null;
    const asset=createRoomPreviewAsset(def,false,{level:2,door});
    try{
      const envelope=asset.root.getObjectByName("aurelia-room-envelope");
      assert.deepEqual(envelope.userData.door,door);
      assert.equal(envelope.userData.level,2);
      const mat=asset.root.getObjectByName("aurelia-tacky-mat");
      if(!door)assert.equal(mat,undefined);
      else{
        const axis=side==="N"||side==="S"?"x":"z";
        assert.equal(mat.position[axis],door.offset);
        for(const plaque of envelope.getObjectsByProperty("name","aurelia-room-plaque"))assert.notEqual(plaque.userData.side,side);
      }
    }finally{asset.dispose();}
  }
  const hq=createRoomPreviewAsset({type:"hq",w:2,h:2,anchors:2},true,{door:{side:"E",offset:-1.2}});
  try{
    hq.root.updateMatrixWorld(true);
    const mat=new Box3().setFromObject(hq.root.getObjectByName("aurelia-door-mat"),true);
    for(const id of ROOM_EXAMPLES.hq)assert.ok(!mat.intersectsBox(new Box3().setFromObject(hq.root.getObjectByName(id),true)),id);
  }finally{hq.dispose();}
});

import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {Box3,BoxGeometry,Mesh,OrthographicCamera} from "three";
import {load} from "./aurelia-test-loader.mjs";
import {ROOM_EXAMPLES} from "../src/tycoon/art/roomExamples.ts";
import {roomExampleAsset,placeRoomExample} from "../src/tycoon/art/roomExampleAsset.ts";
import {ART_SCALE} from "../src/tycoon/art/direction.ts";
import {roomFinishLevel} from "../src/tycoon/art/floorProgression.ts";

const alias=registerHooks({resolve(id,context,next){
  if(id.startsWith("@/tycoon/"))id=new URL("../src/"+id.slice(2)+".ts",import.meta.url).href;
  return next(id,context);
}});
const {createRoomPreviewAsset,frameRoomPreview}=await import("../src/tycoon/art/roomPreviewAsset.ts");
alias.deregister();
const {ROOMS,roomSizeAllowed}=load("src/tycoon/model.ts");
const tile=ART_SCALE.tileReference;
function canvas(){
  const ctx={
    save(){},restore(){},scale(){},fillRect(){},fillText(){},arc(){},beginPath(){},closePath(){},
    moveTo(){},lineTo(){},translate(){},strokeRect(){},fill(){},stroke(){},ellipse(){},putImageData(){},
    createLinearGradient:()=>({addColorStop(){}}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  };
  return {getContext:()=>ctx};
}
function stage(t){
  const original=globalThis.document;
  globalThis.document={createElement:canvas};
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
}
function assertStations(group,w,h){
  group.updateWorldMatrix(true,true);
  const boxes=[];
  for(const item of group.children){
    const box=new Box3().setFromObject(item,true);
    assert.ok(!box.isEmpty());
    assert.ok(Math.max(-box.min.x,box.max.x)<w*tile/2-.09,item.name+" x");
    assert.ok(Math.max(-box.min.z,box.max.z)<h*tile/2-.09,item.name+" z");
    for(const other of boxes)assert.ok(!other.intersectsBox(box),item.name);
    boxes.push(box);
  }
  return boxes;
}

test("G2.11 · all allowed room purchases keep example equipment on the floor, without stretching it",t=>{
  let count=0;
  const sizes=new Set();
  for(const def of ROOMS){
    const asset=roomExampleAsset(def);
    try{
      const positions=asset.root.children.map(item=>item.position.toArray());
      for(let w=2;w<=6;w++)for(let h=2;h<=6;h++){
        if(!roomSizeAllowed(def.type,{w,h}))continue;
        count++;
        sizes.add(w+"x"+h);
        placeRoomExample(asset.root,def,{w,h});
        assert.equal(asset.root.rotation.y,(w<h)!==(def.w<def.h)?Math.PI/2:0);
        const {x,y,z}=asset.root.scale;
        assert.ok(x===y&&y===z&&x>0&&x<=1);
        assert.deepEqual(asset.root.children.map(item=>item.position.toArray()),positions);
        assertStations(asset.root,w,h);
      }
    }finally{asset.dispose();}
  }
  assert.equal(ROOMS.length,33);
  t.diagnostic(count+" legal variants, "+sizes.size+" distinct footprints");
});

test("G2.11 · furnished previews turn with the purchase draft and preserve a free threshold",t=>{
  stage(t);
  for(const def of ROOMS){
    const {type}=def;
    const w=def.h,h=def.w+(def.w===def.h&&type!=="hq"?1:0);
    const asset=createRoomPreviewAsset({...def,w,h},true,{exampleSize:def});
    try{
      const sample=asset.root.getObjectByName(ROOM_EXAMPLES[type][0]).parent;
      assert.deepEqual(sample.children.map(child=>child.name),ROOM_EXAMPLES[type]);
      assert.equal(sample.rotation.y,type==="hq"?0:Math.PI/2,type);
      const boxes=assertStations(sample,w,h);
      const blockers=["aurelia-door-mat","aurelia-tacky-mat","aurelia-bench-console"].map(name=>asset.root.getObjectByName(name)).filter(Boolean);
      for(const block of blockers){
        const obstacle=new Box3().setFromObject(block,true);
        for(const box of boxes)assert.ok(!obstacle.intersectsBox(box),type+" "+block.name);
      }
    }finally{asset.dispose();}
  }
});

test("G2.11 · every room level fits the same camera and keeps the selected entrance in the empty shell",t=>{
  stage(t);
  let count=0;
  for(const def of ROOMS){
    const w=def.w*tile,h=def.h*tile;
    const door={side:"W",offset:(1-def.h)*tile/2};
    const base=new Mesh(new BoxGeometry(w+.46,.11,h+.46));
    base.position.y=-.057;
    const previous=[];
    for(let i=1;i<=3;i++){
      const level=roomFinishLevel(def.type,i);
      if(previous.includes(level))continue;
      previous.push(level);
      const asset=createRoomPreviewAsset(def,false,{level,door});
      try{
        const shell=asset.root.getObjectByName("aurelia-room-envelope");
        assert.deepEqual(shell.userData.door,door);
        assert.equal(shell.userData.level,level);
        for(const id of ROOM_EXAMPLES[def.type])assert.equal(asset.root.getObjectByName(id),undefined);
        const camera=new OrthographicCamera(-4/3,4/3,1,-1,.1,100);
        const bounds=new Box3().setFromObject(asset.root,true);
        frameRoomPreview(camera,bounds,base);
        const view=bounds.expandByObject(base).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
        for(const p of [view.min,view.max])assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<.941&&Math.abs(p.z)<1,def.type+" "+level);
        count++;
      }finally{asset.dispose();}
    }
    base.geometry.dispose();base.material.dispose();
  }
  t.diagnostic(count+" unique room levels");
});

test("G2.11 · installed rooms show the actual door, fitting, level, material, rotation and empty slots",async t=>{
  const {shift}=await import("./b13-shift.mjs");
  const {ownedRoomView}=load("src/tycoon/art/ownedRoomPreview.ts");
  const {roomDef,upgradeRoom,upgradeGear,placeRoom,buyRoomDecor,roomDecorLayout}=load("src/tycoon/model.ts");
  const {equipmentPose}=load("src/tycoon/engine/equipmentPlacement.ts");
  const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
  const {EQUIPMENT_WORLD_SCALE}=load("src/tycoon/engine/interiorGeometry.ts");
  const {rotated}=shift(),pilot=rotated.rooms.find(r=>r.type==="pilot").id;
  rotated.tech.push("reattore50");
  let game=upgradeGear(upgradeRoom(rotated,pilot),pilot,0);
  game=buyRoomDecor(game,pilot,"carrello-ordine");
  game=placeRoom(game,"discovery",0,5);
  const initial=structuredClone(game);
  stage(t);
  for(const room of game.rooms){
    const view=ownedRoomView(game,room);
    const {stations}=view.installed;
    const items=room.slots.flatMap(({item},i)=>item?[{item,i}]:[]);
    const {options,furniture}=roomDecorLayout(game,room);
    assert.deepEqual(view.door,options.door??null);
    assert.deepEqual(view.installed.furniture,furniture);
    assert.deepEqual(view.installed.occupied,options.occupied);
    assert.deepEqual(view.installed.extraDecor,room.decor);
    assert.equal(stations.length,items.length);
    assert.deepEqual(ownedRoomView({...game,cash:0,week:42},room),view);
    const asset=createRoomPreviewAsset({...roomDef(room.type),w:room.w,h:room.h},false,view);
    try{
      const shell=asset.root.getObjectByName("aurelia-room-envelope");
      assert.deepEqual(shell.userData.door??null,view.door);
      assert.equal(shell.userData.level,room.level);
      if(room.type==="pilot"){
        assert.equal(stations[0].level,2);
        assert.equal(stations[1].pose.turn,1);
        let found=false;
        asset.root.traverse(node=>{if(node.userData.ownedIndex===0)found=true;});
        assert.ok(found,"purchased cart");
      }
      for(const [index,{i,item}] of items.entries()){
        const {id,level,mat,pose}=stations[index];
        assert.equal(id,item.defId);
        assert.equal(level,item.level);
        assert.equal(mat,item.mat);
        assert.deepEqual(pose,equipmentPose(room,i,campusNavigation(game).doors.get(room.id)));
        const gear=asset.root.getObjectByName(id);
        const center=gear.getWorldPosition(gear.position.clone());
        assert.deepEqual(center.toArray(),[pose.x-room.w*tile/2,.16,pose.z-room.h*tile/2]);
        assert.equal(gear.rotation.y,-pose.turn*Math.PI/2);
        assert.equal(gear.scale.x,EQUIPMENT_WORLD_SCALE);
      }
      for(const id of ROOM_EXAMPLES[room.type]){
        if(!items.some(({item})=>item.defId===id))assert.equal(asset.root.getObjectByName(id),undefined);
      }
    }finally{asset.dispose();}
  }
  assert.deepEqual(game,initial);
});

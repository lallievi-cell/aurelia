import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createRoomEnvelope, cutawaySide, SHELL_SIDES} from "../src/tycoon/art/roomEnvelope.ts";
import {DECOR_CATALOG, decorZoneBlock} from "../src/tycoon/engine/roomComfort.ts";
import {
  createRoomDecor, attachWallDecor, createFloorDecorPreview, createWallDecorPreview,
  decorWallKind, decorFloorKind, planRoomDecor, planWallDecor, wallDecorCandidates,
} from "../src/tycoon/art/roomDecor.ts";
import {createStarterInterior, isStarterInterior, planInterior, interiorReservations} from "../src/tycoon/art/starterInteriors.ts";
import {serviceCounter} from "../src/tycoon/art/serviceCounter.ts";
import {fitCabinetBehindDecor} from "../src/tycoon/art/roomDecor.ts";
import {hospitalityInlays} from "../src/tycoon/art/hospitalityInlays.generated.ts";
import {scenarioArchive} from "../src/tycoon/art/marketProjector.generated.ts";
import {documentTray} from "../src/tycoon/art/verification.generated.ts";
import {orderBoard,signalMap} from "../src/tycoon/art/automation.generated.ts";
import {networkMap,serviceKeys} from "../src/tycoon/art/campusNetwork.generated.ts";
import {operationsInlays} from "../src/tycoon/art/operationsInlays.generated.ts";

const view=turn=>Math.PI/4+turn*Math.PI/2;
const rooms=["hq","pilot","plant","verification","qc","discovery","warehouse","automation","energycenter","power","workshop","classroom","hr","meeting","cafe","arcade","wellness","lounge","proto","devstudio"];
function options(item,turn){
  const roomType=rooms.find(r=>!decorZoneBlock(r,item));
  assert.ok(roomType,item.id);
  return {roomType,width:7.2,depth:7.2,height:1.65+.32*(turn%3),windows:turn!==2,
    accent:0x82c9bf,online:true,door:{side:SHELL_SIDES[turn],offset:0},
    occupied:[{x:0,z:-2.95,width:1.4,depth:.38}],extraDecor:[item.id]};
}
function owned(group){
  const props=group.getObjectsByProperty("type","Group").filter(g=>g.userData.ownedIndex===0);
  assert.equal(props.length,1);
  return props[0];
}
function checkGhost(ghost,mounted,kind){
  const name="atelier-"+kind;
  const mesh=ghost.root.getObjectByName(name),actual=mounted.getObjectByName(name);
  assert.ok(mesh?.isMesh&&actual?.isMesh,kind);
  for(const key of ["position","color"]){
    const src=actual.geometry.attributes[key].array;
    assert.deepEqual(mesh.geometry.attributes[key].array,src,kind);
  }
  assert.notEqual(mesh.geometry,actual.geometry);
  assert.ok(mesh.material.transparent&&!actual.material.transparent);
  let releases=0;
  mesh.geometry.addEventListener("dispose",()=>releases++);
  mesh.material.addEventListener("dispose",()=>releases++);
  const parent=new T.Group();
  parent.add(ghost.root);
  ghost.dispose();
  assert.equal(parent.children.length,0);
  assert.equal(releases,2);
}
test("B11 · 25 unique reliefs have valid colours, triangles and Blender budgets",()=>{
  const models=Object.entries({...operationsInlays,...hospitalityInlays,scenarioArchive,documentTray,orderBoard,signalMap,networkMap,serviceKeys});
  assert.equal(models.length,25);
  const kinds=new Set(DECOR_CATALOG.map(d=>decorWallKind(d.id)));
  for(const [kind,m] of models){
    assert.ok(kinds.has(kind),kind);
    assert.ok(m.index.length>0&&m.index.length<=4500,kind);
    assert.equal(m.paint.length*3,m.index.length);
    assert.ok(m.paint.every(i=>/^([0-9a-f]{6})$/i.test(m.palette[i])));
    const [a,b,c]=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
    for(let i=0;i<m.index.length;i+=3){
      a.fromArray(m.xyz,m.index[i]*3);
      b.fromArray(m.xyz,m.index[i+1]*3);
      c.fromArray(m.xyz,m.index[i+2]*3);
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>0,kind+" degenerate triangle "+i);
    }
  }
});
test("B11 · 49 wall models follow their actual bay, door, glazing, move cursor and cutaway",()=>{
  const items=DECOR_CATALOG.filter(d=>d.placement==="wall");
  assert.equal(items.length,49);
  for(const item of items)for(let turn=0;turn<4;turn++){
    const o=options(item,turn);
    const kind=decorWallKind(item.id);
    const side=SHELL_SIDES[(turn+1)%4];
    const slot=wallDecorCandidates(o,item.id).find(p=>p.side===side);
    assert.ok(slot,item.id+" "+side);
    o.manualPoses={0:{side,x:slot.x}};
    const placement=planWallDecor(o).find(p=>p.ownedIndex===0);
    assert.equal(placement.side,side);
    assert.notEqual(placement.side,o.door.side);
    assert.equal(placement.x,slot.x);
    const shell=createRoomEnvelope(o);
    attachWallDecor(shell.root,o);
    const g=owned(shell.root);
    shell.root.updateMatrixWorld(true);
    assert.equal(g.parent.name,"upper");
    assert.equal(g.parent.parent.name,"envelope-"+side);
    const box=new T.Box3().setFromObject(g,true);
    const axis=side==="N"||side==="S"?"x":"z";
    assert.ok(box.min[axis]>=slot.x-slot.width/2-1e-5&&box.max[axis]<=slot.x+slot.width/2+1e-5,item.id+" width");
    assert.ok(box.min.y>=.16+slot.y-slot.height/2-1e-5&&box.max.y<=.16+slot.y+slot.height/2+1e-5,item.id+" height");
    for(const pane of shell.glazing.filter(p=>p.side===side)){
      assert.ok(box.max[axis]<=pane.center-pane.width/2||box.min[axis]>=pane.center+pane.width/2||
        box.max.y<=.16+pane.sill||box.min.y>=.16+pane.head,item.id+" on window");
    }
    checkGhost(createWallDecorPreview(kind,o,turn%2===0),g,kind);
    for(let i=0;i<4;i++){
      shell.setViewAngle(view(i));
      assert.equal(g.parent.visible,!cutawaySide(side,view(i)));
    }
  }
});
test("B11 · 11 floor models retain the four saved rotations, clear furniture and never vanish with a wall",()=>{
  const items=DECOR_CATALOG.filter(d=>d.placement==="floor");
  assert.equal(items.length,11);
  for(const item of items)for(let turn=0;turn<4;turn++){
    const o=options(item,turn);
    o.manualPoses={0:{x:3.6,z:3.6,turn}};
    const placement=planRoomDecor(o).find(p=>p.ownedIndex===0);
    assert.equal(placement.x,0);assert.equal(placement.z,0);
    const shell=createRoomEnvelope(o);
    const {floorProps}=createRoomDecor(o);
    const g=floorProps.find(p=>p.userData.ownedIndex===0);
    shell.root.add(g);
    assert.ok(Math.abs(g.rotation.y+turn*Math.PI/2)<1e-5);
    const bounds=new T.Box3().setFromObject(g,true);
    assert.ok(bounds.min.z>-2.75&&bounds.max.z<2.75&&bounds.min.x>-2.75&&bounds.max.x<2.75,item.id);
    checkGhost(createFloorDecorPreview(item.id,o.roomType,turn%2===0),g,decorFloorKind(item.id));
    for(let i=0;i<4;i++){
      shell.setViewAngle(view(i));
      assert.ok(g.visible&&g.parent.visible);
    }
  }
});
test("B11 · a guest behind a neighbour lowers the obstructing side until they leave",()=>{
  const o=options(DECOR_CATALOG[0],0);
  const room=new T.Group();
  room.position.set(-14,0,9);
  const shell=createRoomEnvelope(o);
  room.add(shell.root);
  const lower=(turn,points)=>shell.setViewAngle(view(turn),points.map(([x,z])=>new T.Vector3(x-14,.16,z+9)));
  for(let turn=0;turn<4;turn++){
    lower(turn,[[0,0],[12,12],[-12,-12]]);
    assert.equal(shell.root.userData.cutaways.length,2);
    const x=Math.sign(Math.sin(view(turn))),z=Math.sign(Math.cos(view(turn)));
    const side=x>0?"W":"E";
    assert.ok(lower(turn,[[-4*x,0]]));
    assert.ok(shell.root.userData.cutaways.includes(side));
    assert.equal(shell.root.userData.cutaways.length,3);
    assert.equal(lower(turn,[[-4*x,0]]),false);
    lower(turn,[[-4*x,-4*z]]);
    assert.equal(shell.root.userData.cutaways.length,4);
    lower(turn,[[-4*x,5*z]]);
    assert.equal(shell.root.userData.cutaways.length,2);
    lower(turn,[[-4*x,0]]);
    assert.ok(lower(turn,[]));
    assert.equal(shell.root.userData.cutaways.length,2);
  }
});
test("B11 · all six fitted interiors give wall reliefs room without moving the front edge",()=>{
  for(const kind of ["hq","pilot","plant","verification","qc","warehouse","plant","discovery"]){
    const warehouse=kind==="warehouse", n=warehouse?3:2;
    const id=warehouse?"tabella-finestre":"poster-intuizioni";
    const host=new T.Group();
    host.position.set(-11,0,9);
    const o={roomType:kind,kind,width:n*2.4,depth:n*2.4,height:1.65,windows:true,online:true,
      accent:0x82c9bf,door:{side:"S",offset:0},occupied:interiorReservations(n,n,[]),extraDecor:[id]};
    const builtIn=isStarterInterior(kind);
    const {mesh,placement}=builtIn?{placement:planInterior(o),mesh:createStarterInterior(o)}:serviceCounter(kind,o,true,[]);
    const cabinet=builtIn?mesh.children[0]:mesh;
    assert.equal(placement.side,"N");
    const slot=wallDecorCandidates(o,id).find(s=>s.side==="N"&&Math.abs(s.x)<.001);
    assert.ok(slot,kind);
    o.manualPoses={0:{side:slot.side,x:slot.x}};
    const shell=createRoomEnvelope(o);
    attachWallDecor(shell.root,o);
    host.add(mesh,shell.root);
    host.updateMatrixWorld(true);
    const prop=new T.Box3().setFromObject(owned(shell.root),true);
    const before=new T.Box3().setFromObject(mesh,true);
    assert.ok(before.intersectsBox(prop),kind+" no longer reproduces the overlap");
    fitCabinetBehindDecor(shell.root,placement.side,cabinet);
    const after=new T.Box3().setFromObject(mesh,true);
    assert.ok(!after.intersectsBox(prop),kind);
    assert.ok(Math.abs(before.max.z-after.max.z)<1e-6&&after.min.z>before.min.z,kind);
    assert.ok(Math.abs(before.max.y-after.max.y)<1e-6);
    const scale=cabinet.scale.z;
    shell.setViewAngle(view(2));
    fitCabinetBehindDecor(shell.root,placement.side,cabinet);
    assert.equal(cabinet.scale.z,scale);
  }
});

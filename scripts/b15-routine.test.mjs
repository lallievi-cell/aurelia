import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Group,Vector3} from "three";
import {createRoomEnvelope,DOOR_WIDTH} from "../src/tycoon/art/roomEnvelope.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {welfareSeat} from "../src/tycoon/art/staffSeat.ts";
import {idleSegmentClear} from "../src/tycoon/art/staffIdleRoutes.ts";
import {isStaffStanceClear} from "../src/tycoon/art/staffStance.ts";
import {leisureSpots,leisureClear,poseLeisure} from "../src/tycoon/art/staffLeisure.ts";
import {planRoutine,roomInterests,sampleRoutine} from "../src/tycoon/art/staffRoutine.ts";

const point=(x,z)=>({x,z});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+" versus "+b);
const room={minX:-5,maxX:5,minZ:-5,maxZ:5};
const person={id:"p",role:"operator",roomId:"a",trait:"svelto",energy:95,morale:75};
const free={...person,roomId:null};
const plan=opts=>planRoutine({home:point(0,0),person,type:"pilot",room,blocks:[],reserved:[],claimed:new Set(),seed:.2,...opts});

test("B15 · idle viewpoints follow built windows on all four sides in an off-centre room",()=>{
 const bounds={minX:10,maxX:17.2,minZ:-9,maxZ:-4.2};
 for(const side of ["N","E","S","W"]){
  const door={side,offset:0};
  const shell=createRoomEnvelope({roomType:"hq",width:7.2,depth:4.8,height:1.65,windows:true,online:true,door,accent:"#778899"});
  const panes=shell.glazing,places=roomInterests(bounds,side,panes);
  assert.ok(panes.length>0);
  assert.equal(places.length,panes.length);
  assert.equal(new Set(places.map(p=>p.key)).size,panes.length);
  for(const [i,p] of panes.entries()){
   const {look,spots,kind}=places[i];
   assert.equal(kind,"view");
   const horizontal=p.side==="N"||p.side==="S";
   close(horizontal?look.x:look.z,(horizontal?13.6:-6.6)+p.center);
   close(horizontal?look.z:look.x,({N:-9,S:-4.2,E:17.2,W:10})[p.side]);
   if(p.side===side)assert.ok(Math.abs(p.center)>=DOOR_WIDTH/2+p.width/2-1e-6);
   assert.ok(isStaffStanceClear(spots[0],bounds,[]));
   close(Math.hypot(look.x-spots[0].x,look.z-spots[0].z),.72);
  }
  shell.setViewAngle(1.25*Math.PI);
  assert.deepEqual(roomInterests(bounds,side,shell.glazing),places);
  shell.root.traverse(o=>o.geometry?.dispose());
 }
 assert.deepEqual(roomInterests(bounds,"N",[]),[]);
});

test("B15 · personal routine follows the assignment, wait reason and real access",()=>{
 const at=(id,x,kind="station")=>({key:id,id,kind,spots:[point(x,0)],look:point(x,.5)});
 const places=[at("hplc",1),at("reattore",-1)];
 assert.equal(plan({places})[0].gear,"reattore");
 const qa={...person,role:"qa",trait:"preciso"};
 assert.equal(plan({places,type:"qc",person:qa})[0].gear,"hplc");
 const blocked={minX:.8,maxX:1.2,minZ:-.2,maxZ:.2};
 assert.equal(plan({places,type:"qc",person:qa,blocks:[blocked]})[0].gear,"reattore");
 const office=[at("agenda",1),at("avviso",-1,"notice")];
 assert.equal(plan({places:office,person:free,type:"hq",waitingFor:"orders"})[0].gear,"agenda");
 assert.equal(plan({places:office,person:qa,type:"hq",waitingFor:"quality"})[0].gear,"avviso");
 const glass=roomInterests(room,"S",[{side:"N",center:0}]);
 assert.equal(plan({places:glass,person:{...qa,energy:32}})[0].activity,"sleeves");
});

test("B15 · acceleration and braking stay on the reserved path and preserve the return time",()=>{
 const [v]=plan({places:[{key:"glass",kind:"view",look:point(4,0),spots:[point(3,0)]}]});
 const sample=t=>sampleRoutine([v],t,0,1,100);
 const start=1.35,travel=3/.83,arrive=start+travel,back=arrive+1.9,end=back+travel;
 const stride=t=>Math.abs(sample(t+.05).stop.point.x-sample(t).stop.point.x);
 for(const leg of [start,back]){
  const cruise=stride(leg+travel*.5);
  assert.ok(cruise>.03&&stride(leg)<cruise*.25&&stride(leg+travel-.05)<cruise*.25);
 }
 for(let t=0;t<=end+.5;t+=.025){
  const s=sample(t);
  assert.ok(s.stop.point.x>=0&&s.stop.point.x<=3&&s.stop.point.z===0);
  if(s.direction!==0)assert.equal(s.weight,0);
  assert.ok(s.progress>=0&&s.progress<=1);
 }
 close(sample(arrive).stop.point.x,3);
 close(sample(arrive+.95).progress,.5);
 close(sample(end).stop.point.x,0);
 assert.equal(sample(end+.1).direction,0);
});

function furniture(t,id,turn=0,x=0,z=0){
 const {asset}=batchEquipment(createProductionAsset(id));
 t.after(()=>asset.dispose());
 const root=asset.root;
 root.position.set(x,.16,z);
 root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
 root.rotation.y=-turn*Math.PI/2;
 root.updateMatrixWorld(true);
 const b=new Box3().setFromObject(root);
 const box={minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z};
 const seats=leisureSpots(id,root,box);
 return {key:id,id,kind:"rest",look:point(x,z),spots:[],furniture:{box,seats}};
}

test("B15 · all 13 leisure sockets match rotated furniture, with a clear approach and the correct pose",t=>{
 const rig=createStaffRig("operator","visitor"),actor=new Group();
 t.after(()=>rig.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()}));
 const scale=EQUIPMENT_WORLD_SCALE;
 for(const [id,count] of [["divano",2],["poltrona",1],["angolo-lettura",1],["tavolo-mensa",4],["tavolo-gioco",2],["cabinato",2],["banco-rapido",1]]){
  for(let turn=0;turn<4;turn++){
   const {box,seats}=furniture(t,id,turn,-.65,1.15).furniture;
   assert.equal(seats.length,count);
   for(const [i,seat] of seats.entries()){
    const s=welfareSeat(id,i),angle=-turn*Math.PI/2;
    const target=new Vector3(s.x,0,s.z).multiplyScalar(scale).applyAxisAngle(new Vector3(0,1,0),angle).add(new Vector3(-.65,.16,1.15));
    assert.equal(seat.index,i);
    close(seat.target.distanceTo(target),0);
    close(seat.height,s.y*scale);
    close(seat.yaw,angle+s.yaw);
    assert.ok(isStaffStanceClear(seat.approach,room,[box]));
    assert.ok(leisureClear(seat,box,room,[box],[]));
    for(const blend of [0,.5,1]){
     poseLeisure(rig,actor,seat,blend,2,.5);
     if(blend===.5 && s.y){
      // The middle of the access path is an upright step, not a half-seated slide.
      const distance=seat.approach.distanceTo(target);
      assert.ok(actor.position.distanceTo(target)<distance&&actor.position.distanceTo(seat.approach)<distance);
      assert.ok(rig.root.userData.seatBlend<.1);
     }else close(actor.position.distanceTo(seat.approach.clone().lerp(target,blend)),0);
    }
    const data=rig.root.userData;
    assert.equal(data.subject,id);
    assert.equal(data.player,i);
    assert.equal(data.workMotion,null);
    assert.equal(s.y?data.seatKind:data.counterKind,id);
    close(Math.cos(actor.rotation.y-seat.yaw),1);
   }
  }
 }
 assert.deepEqual(leisureSpots("reattore",actor,room),[]);
});

test("B15 · a wall, a second object or a crossing route blocks the final movement into the chair",t=>{
 const chair=furniture(t,"poltrona");
 const {box,seats:[seat]}=chair.furniture;
 const {approach,target}=seat;
 const narrow={...room,maxZ:approach.z+.2};
 const obstruction={minX:target.x-.1,maxX:target.x+.1,minZ:target.z-.1,maxZ:target.z+.1};
 const pedestrian=[point(target.x-1,target.z),point(target.x+1,target.z)];
 const home=point(2,0);
 for(const [bounds,blocks,reserved] of [[narrow,[box],[]],[room,[box,obstruction],[]],[room,[box],[pedestrian]]]){
  assert.equal(leisureClear(seat,box,bounds,blocks,reserved),false);
  const visits=plan({home,person:free,type:"lounge",room:bounds,places:[chair],blocks,reserved});
  assert.ok(visits.every(v=>!v.seat));
 }
});

test("B15 · two visitors can share one table without claiming the same seat or overlapping routes",t=>{
 const table=furniture(t,"tavolo-mensa"),{box}=table.furniture;
 const claimed=new Set(),places=[table];
 const visit=(x,reserved=[])=>plan({person:{...free,id:String(x)},home:point(x,-.5),type:"canteen",places,claimed,blocks:[box],reserved})[0];
 const a=visit(-3);
 assert.ok(a.seat);
 const reserved=[[...a.route,a.seat.target]];
 const b=visit(3,reserved);
 assert.ok(b.seat);
 assert.notEqual(a.seat.index,b.seat.index);
 for(const v of [a,b]){
  assert.ok(claimed.has(table.key+"@seat:"+v.seat.index));
  close(v.route.at(-1).x,v.seat.approach.x);
  close(v.route.at(-1).z,v.seat.approach.z);
  assert.equal(v.contact,false);
  const end=sampleRoutine([v],11.999,.8,.76,28,{round:0,duration:12});
  assert.equal(end.direction,0);
  assert.equal(end.weight,0);
  close(end.stop.point.x,v.route[0].x);
 }
 // Even without any reserved route, subsequent visitors approaching from
 // those same sides must use the other two chairs. No fifth claim is valid.
 const c=visit(-2.8),d=visit(2.8);
 assert.equal(new Set([a,b,c,d].map(v=>v.seat.index)).size,4);
 assert.ok(!visit(-2.7).seat);
 const path=[...b.route,b.seat.target];
 for(let i=1;i<path.length;i++){
  assert.ok(idleSegmentClear(path[i-1],path[i],room,i===path.length-1?[]:[box],reserved));
 }
 const read=furniture(t,"angolo-lettura",0,-1),play=furniture(t,"cabinato",0,1);
 for(const [trait,preferred] of [["calmo",read],["curioso",play]]){
  const visits=plan({person:{...free,trait},type:"lounge",home:point(0,2.5),places:[read,play],blocks:[read.furniture.box,play.furniture.box]});
  assert.equal(visits.filter(v=>v.seat).length,1);
  assert.equal(visits[0].gear,preferred.id);
 }
});

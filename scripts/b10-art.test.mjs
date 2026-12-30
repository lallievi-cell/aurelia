import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Raycaster,Vector3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {arcadePass,arcadePress,arcadeSteer,boardMove} from "../src/tycoon/art/arcadeMotion.ts";
import {welfareSeat} from "../src/tycoon/art/staffSeat.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {ROOM_EXAMPLES} from "../src/tycoon/art/roomExamples.ts";
import {TECHNOLOGY_PORTRAITS} from "../src/tycoon/art/technologyPortraits.ts";

const models=[
  ["espresso","espresso-body",["espresso-head"]],
  ["banco-rapido","quick-counter",["quick-tray"]],
  ["postazione-recupero","recovery-shell",[],["recovery-breeze"]],
  ["console-appuntamenti","appointment-body",[],["appointment-wheel"]],
  ["tavolo-gioco","game-board",["pawn-cyan","pawn-coral"]],
  ["cabinato","arcade-body",["stick-cyan","stick-coral","button-cyan","button-coral","pilot-cyan","pilot-coral","arcade-parcel"]],
];

function withModel(id,check){
  const {asset}=batchEquipment(createProductionAsset(id));
  try{
    check(asset,name=>asset.root.getObjectByName(name));
  }finally{asset.dispose()}
}

function close(actual,expected,label){
  assert.ok(Math.abs(actual-expected)<.001,label+" expected "+expected+", got "+actual);
}

function checkEnvelope(id,bounds,rotors){
  const extent=axis=>Math.max(-bounds.min[axis],bounds.max[axis])*EQUIPMENT_WORLD_SCALE;
  const ceil=n=>Math.ceil(n*100)/100;
  assert.deepEqual({
    width:ceil(2*(extent("x")+.025)),depth:ceil(2*(extent("z")+.025)),
    height:ceil(bounds.max.y*EQUIPMENT_WORLD_SCALE+.025),rotors,
  },EQUIPMENT_FOOTPRINTS[id][0],id);
}

for(const [id,body,slides,rotors=[]] of models){
  test("B10 · "+id+" keeps the moving parts, footprint and activity after instancing",()=>{
    withModel(id,({root,pose},find)=>{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      const moving=[...slides,...rotors].map(find);
      for(const name of slides)assert.ok(find(name)?.isGroup&&find(name).userData.slide,name);
      for(const name of rotors)assert.ok(find(name)?.isGroup&&!find(name).userData.slide,name);
      const positions=moving.map(()=>new Set()),bounds=new Box3();
      const transforms=()=>moving.map(o=>[...o.position.toArray(),o.rotation.y].join(","));
      for(let f=0;f<=96;f++){
        pose("working",f/24);
        root.updateMatrixWorld(true);
        bounds.expandByObject(root);
        transforms().forEach((value,i)=>positions[i].add(value));
      }
      positions.forEach((seen,i)=>assert.ok(seen.size>8,moving[i].name));
      checkEnvelope(id,bounds,rotors.length);
      for(const state of ["idle","offline","working"]){
        pose("working",.47);
        const previous=transforms();
        pose(state,1.15);
        root.updateMatrixWorld(true);
        if(state==="working")assert.notDeepEqual(transforms(),previous);
        else assert.deepEqual(transforms(),previous);
        for(const candidate of ["working","idle","offline"]){
          const sign=find(id+"-"+candidate);
          // The tabletop has no electricity or operating lamp. Players move the pawns.
          if(id==="tavolo-gioco"){assert.equal(sign,undefined);continue}
          assert.equal(sign.visible,candidate===state);
          const [front,rear]=sign.children;
          assert.ok(front.position.z>0&&rear.position.z<0);
          if(state==="working"&&candidate==="working")for(const symbol of [front,rear]){
            const {x,y,z}=symbol.position,side=Math.sign(z);
            const ray=new Raycaster(new Vector3(x,y,2*side),new Vector3(0,0,-side));
            const hit=ray.intersectObject(root,true).find(h=>h.object.parent.visible);
            assert.ok(hit?.object===symbol,id+" obstructed signal at z="+z);
          }
        }
      }
    });
  });
}

function height(root,x,z,from=2){
  const ray=new Raycaster(new Vector3(x,from,z),new Vector3(0,-1,0));
  return ray.intersectObject(root,true)[0]?.point.y;
}

test("B10 · opposite cushions and the two players' hand targets stay on the board",()=>{
  withModel("tavolo-gioco",({root,pose},find)=>{
    for(let i=0;i<2;i++){
      const s=i===0?-1:1;
      const {x,y,z,yaw}=welfareSeat("tavolo-gioco",i);
      assert.deepEqual([x,y,z,yaw],[0,.32,s*.58,i===0?0:Math.PI]);
      const pawn=find(i===0?"pawn-cyan":"pawn-coral");
      for(let f=0;f<=64;f++){
        const t=f/16;
        pose("working",t);
        root.updateMatrixWorld(true);
        const p=pawn.position;
        close(p.x,s*(.112+.112*boardMove(t,i)),"moving hand");
        close(p.z,s*.18,"playing lane");
        const box=new Box3().setFromObject(pawn);
        assert.ok(box.min.y<.764&&box.max.y>.764);
        if(f%8===0){
          close(height(root,x,z),y,"seat");
          close(height(root,-s*.17,s*.25),.67,"resting hand");
          close(height(root,p.x,p.z,.703),p.y,"piece support");
        }
      }
    }
  });
});

test("B10 · cabinet joysticks, action buttons and the parcel relay share the player clock",()=>{
  withModel("cabinato",({root,pose},find)=>{
    for(let f=0;f<=96;f++){
      const t=f/24;
      pose("working",t);
      root.updateMatrixWorld(true);
      for(const [i,color] of ["cyan","coral"].entries()){
        const {x,y,z,yaw}=welfareSeat("cabinato",i);
        assert.deepEqual([x,y,z,yaw],[i===0?-.34:.34,0,.74,Math.PI]);
        const stick=find("stick-"+color),button=find("button-"+color);
        close(stick.position.x,x-.168+.034*arcadeSteer(t,i),"grip");
        close(stick.position.z,.395,"grip depth");
        const ball=new Box3().setFromObject(stick);
        assert.ok(ball.min.y<1.142&&ball.max.y>1.142);
        close(button.position.x,x+.162,"button");
        close(button.position.z,.395,"button depth");
        close(new Box3().setFromObject(button).max.y,1.061-.021*arcadePress(t,i),"button press");
      }
      const left=find("pilot-cyan").position.x+.155,right=find("pilot-coral").position.x-.155;
      close(find("arcade-parcel").position.x,left+(right-left)*arcadePass(t),"handover");
    }
  });
});

test("B10 · counter and recovery anchors remain aligned through the service cycle",()=>{
  withModel("postazione-recupero",({root,pose},find)=>{
    assert.ok(find("recovery-seat"));
    for(const t of [0,.5,1.25]){
      pose("working",t);
      root.updateMatrixWorld(true);
      for(const x of [-.21,-.13,-.05])close(height(root,x,.28,.7),.32,"recovery seat");
    }
  });
  for(const [id,name,x] of [["espresso","espresso-head",0],["banco-rapido","quick-tray",-.23]]){
    withModel(id,({pose},find)=>{
      const part=find(name);
      for(const t of [0,.41,1.29]){
        pose("working",t);
        close(part.position.x,x,id+" service point");
      }
      if(id==="banco-rapido")close(welfareSeat(id,0).x,x,"tray alignment");
    });
  }
});

test("B10 · room examples and paired technology cards use all six models",()=>{
  for(const [room,tech,ids] of [
    ["arcade","socialita",["tavolo-gioco","cabinato"]],
    ["cafe","pause",["espresso","banco-rapido"]],
    ["wellness","recupero",["postazione-recupero","console-appuntamenti"]],
  ]){
    assert.deepEqual(ROOM_EXAMPLES[room],ids);
    assert.deepEqual(TECHNOLOGY_PORTRAITS[tech].props.map(p=>p.id),ids);
  }
});

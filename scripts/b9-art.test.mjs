import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Raycaster,Vector3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {welfareSeat} from "../src/tycoon/art/staffSeat.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {ROOM_EXAMPLES} from "../src/tycoon/art/roomExamples.ts";
import {TECHNOLOGY_PORTRAITS} from "../src/tycoon/art/technologyPortraits.ts";

const models=[
  ["banco-qualifiche","certificate-body","certificate-stamp"],
  ["postazione-tutor","tutor-body","tutor-pointer"],
  ["banco-coppie","pairs-body","pairs-cursors"],
  ["docente","lectern-body","lectern-slider"],
  ["lavagna-aula","chalkboard-body","chalkboard-eraser"],
  ["simulatore","simulator-body","simulator-targets"],
  ["caffe","coffee-kiosk","coffee-carriage"],
  ["bancone-mensa","canteen-counter","canteen-tray"],
  ["angolo-lettura","reading-nook"],
  ["poltrona","lounge-armchair"],
  ["divano","lounge-sofa"],
  ["tavolo-mensa","canteen-table"],
];

function checkFootprint(id,bounds){
  const extent=axis=>Math.max(-bounds.min[axis],bounds.max[axis])*EQUIPMENT_WORLD_SCALE;
  const ceil=n=>Math.ceil(n*100)/100;
  assert.deepEqual({
    width:ceil(2*(extent("x")+.025)),depth:ceil(2*(extent("z")+.025)),
    height:ceil(bounds.max.y*EQUIPMENT_WORLD_SCALE+.025),rotors:0
  },EQUIPMENT_FOOTPRINTS[id][0],id);
}

for(const [id,body,mechanism] of models){
  test("B9 · "+id+" retains the saved envelope and its activity after batching",()=>{
    const {asset}=batchEquipment(createProductionAsset(id));
    const {root}=asset;
    const find=name=>root.getObjectByName(name);
    try{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      const slides=[];
      root.traverse(node=>{if(node.userData.slide)slides.push(node.name)});
      assert.deepEqual(slides,mechanism?[mechanism]:[]);
      const bounds=new Box3();
      const poses=new Set();
      const part=mechanism&&find(mechanism);
      const transform=()=>root.children.map(o=>o.matrix.toArray().join(",")).join("/");
      for(let f=0;f<=96;f++){
        asset.pose("working",f/24);
        root.updateMatrixWorld(true);
        bounds.expandByObject(root);
        poses.add(transform());
        if(id==="postazione-tutor"||id==="banco-coppie"){
          const moving=new Box3().setFromObject(part);
          assert.ok(moving.max.z<-.32,id+" leaves both notebooks and seats clear");
        }
      }
      checkFootprint(id,bounds);
      if(mechanism)assert.ok(poses.size>8,mechanism);
      else assert.equal(poses.size,1);
      const stop=transform();
      for(const state of ["idle","offline","working"]){
        asset.pose(state,.47);
        root.updateMatrixWorld(true);
        if(mechanism&&state==="working")assert.notEqual(transform(),stop);
        else assert.equal(transform(),stop);
        for(const candidate of ["working","idle","offline"]){
          const sign=find(id+"-"+candidate);
          if(!mechanism){assert.equal(sign,undefined);continue}
          assert.equal(sign.visible,candidate===state);
          const [front,rear]=sign.children;
          assert.ok(front.position.z>0&&rear.position.z<0);
          // The plate and symbol must be in front of the casing on both sides.
          if(candidate==="working"&&state==="working")for(const symbol of [front,rear]){
            const {x,y,z}=symbol.position;
            const side=Math.sign(z);
            const ray=new Raycaster(new Vector3(x,y,2*side),new Vector3(0,0,-side));
            const hit=ray.intersectObject(root,true).find(h=>h.object.parent.visible);
            assert.ok(hit?.object===symbol,id+" obstructed signal at z="+z);
          }
        }
      }
    }finally{asset.dispose()}
  });
}

function surfaceTest(id,inspect){
  const {asset}=batchEquipment(createProductionAsset(id));
  try{
    const ray=new Raycaster();
    for(const t of [0,.5,1.5]){
      asset.pose("working",t);
      asset.root.updateMatrixWorld(true);
      inspect((x,z,from=1.6)=>{
        ray.set(new Vector3(x,from,z),new Vector3(0,-1,0));
        return ray.intersectObject(asset.root,true)[0]?.point.y;
      });
    }
  }finally{asset.dispose()}
}

test("B9 · both students can reach their sheets and the teacher keeps the chair and keyboard",()=>{
  for(const id of ["postazione-tutor","banco-coppie"])surfaceTest(id,height=>{
    for(const x of [-.4,.4])for(const dx of [-.09,0,.09]){
      assert.ok(Math.abs(height(x+dx,.48)-.32)<.001,id+" cushion");
      assert.ok(Math.abs(height(x+dx,.068)-.6985)<.001,id+" writing area");
      assert.equal(height(x+dx,.246,.64),undefined,id+" leg clearance");
    }
  });
  surfaceTest("docente",height=>{
    assert.ok(Math.abs(height(0,.36)-.4725)<.001);
    assert.ok(Math.abs(height(0,.07)-.82)<.01);
  });
});

test("B9 · all eight welfare anchors land on the corresponding cushions",()=>{
  for(const [id,count] of [["angolo-lettura",1],["poltrona",1],["divano",2],["tavolo-mensa",4]]){
    surfaceTest(id,height=>{
      for(let i=0;i<count;i++){
        const {x,y,z}=welfareSeat(id,i);
        for(const dx of [-.083,.083])assert.ok(Math.abs(height(x+dx,z)-y)<.002,id+" seat "+i);
      }
    });
  }
});

test("B9 · room and technology previews point to classroom and welfare models",()=>{
  for(const [room,ids] of Object.entries({
    classroom:["docente","lavagna-aula","simulatore"],canteen:["tavolo-mensa","bancone-mensa"],lounge:["divano","caffe"],
  }))for(const id of ids)assert.ok(ROOM_EXAMPLES[room].includes(id),room+" "+id);
  for(const [tech,ids] of Object.entries({
    benessere:["angolo-lettura"],specializzazione:["banco-qualifiche"],tutoraggio:["postazione-tutor"],
    didattica:["banco-coppie"],formazione:["docente","lavagna-aula"],
  }))assert.deepEqual(TECHNOLOGY_PORTRAITS[tech].props.map(p=>p.id),ids);
});

test("B9 · desk accessories and serving mechanisms retain their contact surfaces",()=>{
  surfaceTest("banco-qualifiche",height=>{
    assert.ok(Math.abs(height(-.16,.18)-.861)<.001,"document");
    assert.ok(Math.abs(height(.24,.19,.891)-.89)<.001,"stamp pad");
  });
  surfaceTest("lavagna-aula",height=>{
    assert.ok(Math.abs(height(.4,.151,.8)-.7175)<.001,"chalk tray");
  });
  surfaceTest("simulatore",height=>{
    for(const x of [-.33,.33])assert.ok(Math.abs(height(x,.27)-1.12)<.001,"joystick");
  });
  surfaceTest("caffe",height=>{
    assert.ok(Math.abs(height(0,.395,.36)-.347)<.001,"cup below spout");
  });
  surfaceTest("bancone-mensa",height=>{
    for(const x of [-.162,.162])assert.ok(Math.abs(height(x,0,.865)-.86)<.002,"tray rails");
  });
});

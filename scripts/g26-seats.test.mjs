import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Group,Raycaster,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {leisureSpots,poseLeisure} from "../src/tycoon/art/staffLeisure.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";

const assets=[
  ["angolo-lettura",6,1],["poltrona",5,1],["divano",4,2],
  ["tavolo-mensa",4,4],["bancone-mensa",9,0],["caffe",9,0],
  ["espresso",11,0],["banco-rapido",11,1],["cabinato",15,2],["tavolo-gioco",4,2],
];
const down=new Vector3(0,-1,0);

test("G2.6 · painted furniture stays selectable, within the original draw budget and disposable",()=>{
  for(const [id,budget] of assets){
    const {asset,stats}=batchEquipment(createProductionAsset(id));
    const {root}=asset;
    let triangles=0,released=0;
    const geometry=new Set();
    root.traverse(o=>{
      if(!o.isMesh)return;
      geometry.add(o.geometry);
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
    });
    for(const g of geometry)g.addEventListener("dispose",()=>released++);
    try{
      assert.ok(stats.drawParts<=budget,id+" extra calls");
      assert.ok(triangles<=7000,id+" geometry including folded view: "+triangles);
      for(const [i,state] of ["working","idle","offline","working"].entries()){
        root.rotation.y=i*Math.PI/2;
        root.position.set(1.6,.083,-2.1);
        asset.pose(state,i*.49);
        root.updateMatrixWorld(true);
        const box=new Box3().setFromObject(root);
        const from=box.getCenter(new Vector3());
        from.y=box.max.y+1;
        const hit=new Raycaster(from,down).intersectObject(root,true)[0];
        assert.ok(hit?.object.isMesh&&box.containsPoint(hit.point),id+" "+state);
      }
    }finally{
      asset.dispose();
      asset.dispose();
      assert.equal(released,geometry.size,id);
      assert.equal(root.children.length,0);
    }
  }
});

test("G2.6 · occupied cushions support each rotated visitor and leave both feet on the floor",async t=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  for(const [id,,count] of assets){
    if(!count)continue;
    const {asset}=batchEquipment(createProductionAsset(id));
    const {root}=asset;
    try{
      root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      root.position.set(1.2,.073,-2.3);
      for(let i=0;i<4;i++){
        root.rotation.y=i*Math.PI/2;
        const {min,max}=new Box3().setFromObject(root);
        const spots=leisureSpots(id,root,{minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z});
        assert.equal(spots.length,count,id);
        const people=spots.map((spot,index)=>{
          const label=id+"-"+index,role="operator",group=new Group();
          const rig=createStaffRig(role,label,"campus");
          if(spot.height){
            const from=spot.target.clone();
            from.y+=2;
            const hit=new Raycaster(from,down).intersectObject(root,true)[0];
            assert.ok(hit&&Math.abs(hit.point.y-spot.target.y-spot.height)<.001,label+" contact");
          }
          poseLeisure(rig,group,spot,1,1.3,.44);
          return {id:label,role,group,rig};
        });
        layer.update(people,0,false,1);
        for(const person of people){
          const actor=layer.instances.get(person.id);
          for(const side of ["L","R"]){
            const foot=actor.skeleton.getBoneByName("Foot"+side).getWorldPosition(new Vector3());
            const label=person.id+" turn "+i+" shoe "+side;
            assert.ok(Math.abs(foot.y-root.position.y-.086)<.002,label+" planted");
            assert.equal(new Raycaster(foot,down,0,.086).intersectObject(root,true).length,0,label+" clear");
          }
        }
        layer.update([],0,false,0);
      }
    }finally{asset.dispose()}
  }
});

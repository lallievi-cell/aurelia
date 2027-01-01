import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Raycaster,Vector3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {TECHNOLOGY_PORTRAITS} from "../src/tycoon/art/technologyPortraits.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {ROOM_EXAMPLES} from "../src/tycoon/art/roomExamples.ts";

const models=[
  ["dossier","dossier-body","dossier-drawer"],
  ["brevetti-desk","patent-body","patent-stamp"],
  ["colloqui","interview-body","interview-card"],
  ["candidature","candidate-body","candidate-scan"],
  ["tavolo-negoziale","negotiation-body","negotiation-pen"],
  ["terminale-accordi","agreements-body","agreements-seal"],
];
for(const [id,body,...mechanisms] of models)for(const [index,foot] of EQUIPMENT_FOOTPRINTS[id].entries()){
  test("B8 · "+id+" L"+(index+1)+" keeps painted surfaces, manual or automatic parts and two-sided status within the saved footprint",()=>{
    const {asset}=batchEquipment(createProductionAsset(id,index+1));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      if(id==="dossier"){
        const extra=["dossier-tray","dossier-crown"];
        extra.forEach((name,i)=>assert.equal(!!find(name),index>i));
      }
      const manual=id==="dossier"||id==="colloqui"||id==="tavolo-negoziale";
      const moving=mechanisms.map(name=>find(name));
      for(const [i,part] of moving.entries())assert.ok(part?.isGroup&&(part.userData.slide||part.name==="negotiation-pen"),mechanisms[i]);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const positions=moving.map(()=>new Set()),bounds=new Box3();
      const pose=()=>moving.map(part=>[...part.position.toArray(),part.rotation.y].join(","));
      for(let f=0;f<=96;f++){
        asset.pose("working",f/24);
        asset.root.updateMatrixWorld(true);
        bounds.expandByObject(asset.root);
        pose().forEach((value,i)=>positions[i].add(value));
      }
      positions.forEach((seen,i)=>assert.ok(manual?seen.size===1:seen.size>8,mechanisms[i]));
      if(id==="tavolo-negoziale"||id==="colloqui"){
        // Measure the actual vertices. A rotated bounding box would give the
        // wrong clearance for the pen lying across the folio.
        const object=new Box3().setFromObject(moving[0],true);
        const support=(id==="colloqui"?.7855:.776)*EQUIPMENT_WORLD_SCALE;
        assert.ok(Math.abs(object.min.y-support)<.002,id+" rests on the surface");
        if(id==="tavolo-negoziale")assert.ok(object.max.y-object.min.y<.06);
      }
      const extent=axis=>Math.max(-bounds.min[axis],bounds.max[axis]);
      const ceil=n=>Math.ceil(n*100)/100;
      assert.deepEqual({width:ceil(2*(extent("x")+.025)),depth:ceil(2*(extent("z")+.025)),
        height:ceil(bounds.max.y+.025),rotors:0},foot);
      for(const state of ["idle","offline","working"]){
        asset.pose("working",.47);
        const stop=pose();
        asset.pose(state,1.14);
        if(state==="working"&&!manual)assert.notDeepEqual(pose(),stop);
        else assert.deepEqual(pose(),stop);
        for(const candidate of ["idle","working","offline"]){
          const sign=find(id+"-"+candidate);
          assert.equal(sign.visible,candidate===state);
          assert.ok(sign.children[0].position.z>0&&sign.children[1].position.z<0);
        }
      }
    }finally{asset.dispose()}
  });
}

test("B8 · both chairs support the guest and leave clear space for feet and hands",()=>{
  for(const id of ["colloqui","tavolo-negoziale"]){
    const {asset}=batchEquipment(createProductionAsset(id));
    try{
      const ray=new Raycaster();
      const surface=(x,y,z)=>{
        ray.set(new Vector3(x,y,z),new Vector3(0,-1,0));
        return ray.intersectObject(asset.root,true)[0]?.point.y;
      };
      for(const t of [0,.5,1.5]){
        asset.pose("working",t);
        asset.root.updateMatrixWorld(true);
        for(const s of [-1,1]){
          for(const x of [-.09,.09]){
            assert.ok(Math.abs(surface(x,1,s*.49)-.417)<.002,id+" seat");
            assert.ok(Math.abs(surface(x,.3,s*.275)-.14)<.002,id+" plinth");
          }
          for(const x of [-.21,.21]){
            const top=surface(x,1.5,s*.16);
            assert.ok(top>=.739&&top<=.75,id+" clear writing surface");
          }
        }
      }
    }finally{asset.dispose()}
  }
});

test("B8 · room examples and office technologies use the matching models",()=>{
  for(const [room,ids] of Object.entries({
    regulatory:["dossier","brevetti-desk"],hr:["colloqui","candidature"],
    meeting:["tavolo-negoziale","terminale-accordi"]
  }))assert.deepEqual(ROOM_EXAMPLES[room],ids);
  for(const [tech,ids] of Object.entries({
    affari:["dossier"],brevetti:["brevetti-desk"],licenze:["brevetti-desk","dossier"],
    selezione:["colloqui","candidature"],partnership:["tavolo-negoziale","terminale-accordi"]
  }))assert.deepEqual(TECHNOLOGY_PORTRAITS[tech].props.map(p=>p.id),ids);
});

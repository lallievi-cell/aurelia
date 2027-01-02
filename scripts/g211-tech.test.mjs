import assert from "node:assert/strict";
import test from "node:test";
import {Box3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {createStarterAsset,hasStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {TECHNOLOGY_PORTRAITS,technologySamples} from "../src/tycoon/art/technologyPortraits.ts";
import {RESEARCH_STATION_ART,programArt} from "../src/tycoon/art/researchArt.ts";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {technologyDossier}=load("src/tycoon/engine/technologyDossier.ts");

test("G2.11 · every purchasable capability depicts its actual equipment and unlock level on both campus layouts",()=>{
  assert.equal(model.TECH.length,55);
  assert.deepEqual(Object.keys(TECHNOLOGY_PORTRAITS).sort(),model.TECH.map(t=>t.id).sort());
  for(const version of [1,2]){
    const game=model.newGame("Aurora","sintesi",version);
    const counts={parcel:0,room:0,equipment:0,upgrade:0,decor:0},concepts=[],upgrades=[];
    for(const {id} of model.TECH){
      const {unlocks}=technologyDossier(game,id);
      const samples=technologySamples(id,Object.freeze(unlocks));
      assert.equal(new Set(samples).size,Math.min(unlocks.length,2),id);
      assert.ok(samples.every(item=>unlocks.includes(item)),id);
      for(const item of unlocks){
        counts[item.kind]++;
        if(item.kind==="parcel"){
          const plot=model.campusParcels(game).find(p=>"parcel-"+p.id===item.id);
          const {cols,rows}=model.campusDimensions(game);
          assert.ok(plot&&plot.c1<=cols&&plot.r1<=rows&&plot.tech===id);
        }
        if(item.kind==="upgrade")upgrades.push(item.id);
      }
      const {props}=TECHNOLOGY_PORTRAITS[id];
      if(!unlocks.length){concepts.push(id);continue;}
      for(const p of props){
        const matches=unlocks.filter(x=>x.assetId===p.id&&(x.level??1)===(p.level??1));
        assert.equal(matches.length,1,id+" / "+p.id);
        if(p===props[0])assert.ok(samples.includes(matches[0]),id+" primary image missing from folded sheet");
      }
    }
    assert.deepEqual(counts,{parcel:3,room:27,equipment:100,upgrade:2,decor:58});
    assert.deepEqual(concepts.sort(),["continuo","licenze","piattaforma"]);
    assert.deepEqual(upgrades.sort(),["upgrade-reattore-2","upgrade-reattore-3"]);
  }
});

test("G2.11 · multi-room, mixed-level and multi-prop sheets feature the purchase shown on the node",()=>{
  const game=model.newGame("Aurora","sintesi",2);
  for(const [id,expected] of Object.entries({
    analitica:["room-quarantine","gear-hplc"],
    "scenari-mercato":["gear-proiettore-comparativo","decor-archivio-ipotesi"],
    specialistiche:["room-verification","gear-stazione-specialistica"],
    scoperta:["room-discovery","gear-lcms"],
    packaging:["room-pack","gear-blister"],
    scaleup:["upgrade-reattore-3","gear-sintetizzatore"],
    reattore50:["upgrade-reattore-2"],
    ricevimento:["gear-pianificatore","decor-tabella-finestre"],
    socialita:["room-arcade","gear-tavolo-gioco"],
  })){
    const {unlocks}=technologyDossier(game,id);
    assert.deepEqual(technologySamples(id,unlocks).map(x=>x.id),expected,id);
  }
});

test("G2.11 · eleven research stations have distinct silhouettes and paired models remain separate",()=>{
  const expected={
    discovery:["banco"],lead:["banco","lcms"],preclinical:["saggi"],patent:["brevetti-desk"],
    phase1:["pharmacy","letti"],phase2:["unitdose"],phase3:["unitdose","tmf"],
    dossier:["dossier"],review:["tmf"],approved:["pharmacy"],launched:["serial"],
  };
  assert.deepEqual(Object.keys(RESEARCH_STATION_ART).sort(),Object.keys(expected).sort());
  for(const [stage,{props}] of Object.entries(RESEARCH_STATION_ART)){
    assert.deepEqual(props.map(p=>p.id),expected[stage]);
    const boxes=[];
    for(const p of props){
      assert.equal(p.level??1,1);
      const asset=hasStarterAsset(p.id)?createStarterAsset(p.id,1):createProductionAsset(p.id,1);
      try{
        asset.root.position.set(p.x??0,0,p.z??0);
        asset.root.scale.setScalar(p.scale??1);
        asset.root.rotation.y=p.rotation??0;
        const bounds=new Box3().setFromObject(asset.root);
        assert.ok(!bounds.isEmpty()&&boxes.every(box=>!box.intersectsBox(bounds)),stage+" / "+p.id);
        boxes.push(bounds);
      }finally{asset.dispose();}
    }
  }
  const styles=new Set();
  for(const modality of ["chimica","biologico"]){
    for(let i=0;i<60;i++){
      const code="AUR-"+i;
      const style=programArt(code,modality);
      assert.equal(style.modality,modality);
      assert.deepEqual(style,programArt(code,modality));
      styles.add(modality+":"+style.color);
    }
  }
  assert.equal(styles.size,12);
});

// node --experimental-strip-types scripts/g25-clearance.mjs
// Test the five shots at 12 Hz, including the end of each two-second segment.
// This checks head triangles against the rendered equipment, not free space
// for walking, not other wardrobes and not all possible positions in a room.
import assert from "node:assert/strict";
import {Box3,Group,Matrix4,Ray,Triangle,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {shots,fps} from "./g25-scenes.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {staffAttire} from "../src/tycoon/art/staffAttire.ts";
import {poseWorkContact,workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {createStarterAsset,STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset,PRODUCTION_ASSETS} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";

const ray=new Ray(), hit=new Vector3();
function crosses(p,q,triangle){
  ray.origin.copy(p);
  const length=ray.direction.subVectors(q,p).length();
  if(!length)return false;
  ray.direction.divideScalar(length);
  return ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,hit)
    && p.distanceTo(hit)<=length;
}
function intersects({a,b,c},other){
  return crosses(a,b,other)||crosses(b,c,other)||crosses(c,a,other);
}

// Include glasses, hair, eye controls and other visible head accessories
// in the merged skin. Read the deformed positions after the work IK pass.
function headSurface(skin){
  const {skinIndex,skinWeight,position}=skin.geometry.attributes;
  const vertices=[];
  const extent=new Box3();
  for(let i=0;i<position.count;i++){
    let k=0;
    for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
    const bone=skin.skeleton.bones[skinIndex.getComponent(i,k)].name;
    if(!/Head|Gaze|Eyelid/i.test(bone))continue;
    const vertex=skin.getVertexPosition(i,new Vector3()).applyMatrix4(skin.matrixWorld);
    vertices[i]=vertex;
    extent.expandByPoint(vertex);
  }
  const faces=[], indices=skin.geometry.index;
  for(let i=0;i<indices.count;i+=3){
    const a=vertices[indices.getX(i)], b=vertices[indices.getX(i+1)], c=vertices[indices.getX(i+2)];
    if(a&&b&&c)faces.push({tri:new Triangle(a,b,c),box:new Box3().setFromPoints([a,b,c])});
  }
  assert.ok(faces.length,"Empty head geometry");
  return {faces,extent};
}

function check(machine,skin,tag){
  const {faces,extent}=headSurface(skin);
  const matrix=new Matrix4(), face=new Triangle(), box=new Box3();
  let checked=0;
  machine.traverseVisible(node=>{
    if(!node.isMesh)return;
    const {index,attributes:{position}}=node.geometry;
    const read=(point,i)=>point.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix);
    for(let n=0;n<(node.isInstancedMesh?node.count:1);n++){
      if(node.isInstancedMesh){
        node.getMatrixAt(n,matrix);
        matrix.premultiply(node.matrixWorld);
      }else matrix.copy(node.matrixWorld);
      for(let i=0;i<(index?.count??position.count);i+=3){
        checked++;
        read(face.a,i);
        read(face.b,i+1);
        read(face.c,i+2);
        box.makeEmpty().expandByPoint(face.a).expandByPoint(face.b).expandByPoint(face.c);
        if(!extent.intersectsBox(box))continue;
        for(const candidate of faces){
          if(!box.intersectsBox(candidate.box))continue;
          if(intersects(candidate.tri,face)||intersects(face,candidate.tri)){
            assert.fail(tag+" head intersects "+node.name+" at "+hit.toArray().join(","));
          }
        }
      }
    }
  });
  assert.ok(checked,"Empty equipment geometry");
}

await loadAsset();
const scene=new Group(), layer=new StaffGlbLayer(scene);
try{
  assert.ok(await layer.load());
  for(const {id,actor,role} of shots){
    layer.update([],0,false,0);
    const station=STARTER_ASSETS[id]??PRODUCTION_ASSETS[id];
    const group=new Group(), rig=createStaffRig(role,actor,staffAttire(station.room),"",station.room==="workshop");
    const agent={id:actor,role,group,rig};
    group.add(rig.root);
    const {asset}=batchEquipment(STARTER_ASSETS[id]?createStarterAsset(id):createProductionAsset(id));
    try{
      const machine=asset.root;
      machine.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const home=workContactApproach(id,machine);
      assert.ok(home);
      for(let i=0;i<=120;i++){
        asset.pose("working",i/60);
        assert.ok(poseWorkContact(rig,group,home,machine,id,i/60,false));
        layer.update([agent],i?1/60:0,false,1);
        if(i%(60/fps))continue;
        scene.updateMatrixWorld(true);
        machine.updateMatrixWorld(true);
        const meshes=[];
        layer.instances.get(actor).root.traverseVisible(n=>{if(n.isSkinnedMesh)meshes.push(n);});
        assert.equal(meshes.length,1);
        check(machine,meshes[0],id+" "+actor+" t="+i/60);
      }
      console.log(id,actor,2*fps+1,"samples");
    }finally{asset.dispose();}
  }
}finally{layer.dispose();}

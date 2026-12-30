import assert from "node:assert/strict";
import test from "node:test";
import {Group,Vector3} from "three";
import {createRoomEnvelope,floorSight} from "../src/tycoon/art/roomEnvelope.ts";

function scene(){
  const shell=createRoomEnvelope({width:4.8,depth:4.8,height:1.5,accent:"#326963",online:true,windows:true});
  const room=new Group();
  room.position.set(-25,0,-12);
  room.add(shell.root);
  return {shell,point:(x,z)=>new Vector3(x,.16,z).add(room.position)};
}

test("B14 · a neighbouring wall reveals the edge of a rotated draft even when its centre is clear",()=>{
  const {shell,point}=scene();
  for(let turn=0;turn<4;turn++){
    const angle=Math.PI/4+turn*Math.PI/2;
    const sx=Math.sign(Math.sin(angle)),sz=Math.sign(Math.cos(angle));
    for(const axis of ["x","z"]){
      const p=axis==="x"?point(-sx*4.65,0):point(0,-sz*4.65);
      const side=axis==="x"?(sx>0?"W":"E"):(sz>0?"N":"S");
      const wide=axis==="x"?0:1;
      const hidden=()=>shell.root.userData.cutaways.includes(side);
      shell.setViewAngle(angle,[p]);
      assert.equal(hidden(),false);
      shell.setViewAngle(angle,[],floorSight(p,2,.48,1-wide));
      assert.equal(hidden(),false);
      const floor=floorSight(p,2,.48,wide);
      assert.equal(shell.setViewAngle(angle,[],floor),true);
      assert.equal(hidden(),true);
      assert.equal(shell.root.userData.cutaways.length,3);
      assert.equal(shell.setViewAngle(angle,[],floor),false);
      assert.equal(shell.setViewAngle(angle,[]),true);
      assert.equal(hidden(),false);
      assert.equal(shell.root.userData.cutaways.length,2);
    }
  }
});

test("B14 · corners, visitors and cancelling selection restore precisely the obstructing sides",()=>{
  const {shell,point}=scene();
  const view=(guests,mark)=>{
    shell.setViewAngle(Math.PI/4,guests,mark);
    return shell.root.userData.cutaways.slice().sort().join("");
  };
  const draft=(x,z)=>floorSight(point(x,z),2,2,0);
  assert.equal(view([],draft(0,0)),"ES");
  assert.equal(view([],draft(-4.65,5.5)),"ES");
  assert.equal(view([],draft(-4.65,-4.65)),"ENSW");
  assert.equal(view([point(-3,0)],draft(0,-4.65)),"ENSW");
  assert.equal(view([point(-3,0)]),"ESW");
  assert.equal(view([]),"ES");
});

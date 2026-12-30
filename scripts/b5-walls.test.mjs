import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createRoomEnvelope, SHELL_SIDES, WALL_THICKNESS} from "../src/tycoon/art/roomEnvelope.ts";
import {finishingBorder} from "../src/tycoon/art/finishingBorder.ts";
import {glazedWidth} from "../src/tycoon/engine/wallPlan.ts";
import {wallDecorCandidates} from "../src/tycoon/engine/decorPlan.ts";

for(const [name,rooms] of [["B5",["proto","devstudio","preclinical"]],["B6",["phase1","phase23"]],["B7",["power","water","workshop"]],["B10",["cafe","wellness","arcade"]],["B9",["canteen","lounge","classroom"]],["B8",["regulatory","hr","meeting"]]]){
  test(name+" · doors, wall mounts, glazing and floor inlays stay clear at every level and angle",()=>{
    const ray=new THREE.Raycaster();
    for(const roomType of rooms)for(const level of [1,2,3])for(const side of SHELL_SIDES){
      const square=roomType==="preclinical",solid=["water","power","workshop"].includes(roomType);
      const plan={roomType,level,width:["power","water","regulatory","lounge","cafe"].includes(roomType)?4.8:roomType==="phase23"?9.6:7.2,depth:square||roomType==="phase23"?7.2:4.8,height:1.65+.32*(level-1),
        door:{side,offset:level===1?1.2:0},accent:"#15858A",windows:true,online:true,occupied:[]};
      const border=finishingBorder(roomType,plan.width,plan.depth,side);
      const shell=createRoomEnvelope(plan);
      const materials=new Set();
      try{
        if(solid)assert.equal(shell.glazing.length,0);
        else assert.ok(shell.glazing.length>=8);
        for(const pane of shell.glazing){
          assert.ok(pane.width>0&&pane.sill>.65&&pane.head<1.26);
        }
        const positions=border.geometry.getAttribute("position");
        assert.ok(positions.count>0);
        for(let i=0;i<positions.count;i++){
          const x=positions.getX(i),z=positions.getZ(i);
          const margin={N:z+plan.depth/2,E:plan.width/2-x,S:plan.depth/2-z,W:plan.width/2+x};
          assert.ok(Math.min(...Object.values(margin))>.27);
          assert.ok(margin[side]>.65,"clear entrance wall");
        }
        const mounts=wallDecorCandidates(plan,"orologio-dischi");
        assert.ok(mounts.length>0);
        for(const s of SHELL_SIDES){
          const upper=shell.root.getObjectByName("envelope-"+s).getObjectByName("upper");
          const inside=s==="N"||s==="E"?1:-1;
          const depth=(x,y)=>{
            ray.set(new THREE.Vector3(x,y,.3*inside),new THREE.Vector3(0,0,-inside));
            return ray.intersectObjects(upper.children.filter(m=>!m.isInstancedMesh),false)[0]?.point.z*inside;
          };
          if(s===side){
            for(const dx of [-.61,0,.61])assert.ok(Number.isNaN(depth(plan.door.offset+dx,1)));
            continue;
          }
          const spots=mounts.filter(p=>p.side===s);
          for(const p of spots)for(const x of [-p.width/2,0,p.width/2])for(const y of [-p.height/2,0,p.height/2]){
            // Shared window piers have a 16 mm vertical cover at their centre.
            const seam=!solid&&x===0?.016:0;
            assert.ok(Math.abs(depth(p.x+x,p.y+y)-WALL_THICKNESS/2-seam)<1e-5,roomType+" wall mount "+p.x+" at "+x+"/"+y);
          }
          const length=s==="N"||s==="S"?plan.width:plan.depth;
          const pitch=length/Math.ceil(length/2.4);
          const first=-length/2+pitch*.5,paneWidth=glazedWidth(pitch);
          if(solid)assert.ok(depth(first+pitch/2-.394,.924)>WALL_THICKNESS/2+.05);
          else if(name==="B9"||name==="B10")assert.ok(depth(first,.96)>.13);
          else if(roomType==="regulatory")assert.ok(depth(first,1.008)>.15);
          else if(roomType==="hr")assert.ok(depth(first,.96)>.145);
          else if(roomType==="meeting")assert.ok(depth(first+.055*paneWidth,.898)>.19);
          else if(roomType==="phase1")assert.ok(depth(first-.03*paneWidth,1.12)>.12);
          else if(roomType==="phase23")assert.ok(depth(first+.125*paneWidth,.96)>.13);
          else if(square)assert.ok(depth(first,.96)>WALL_THICKNESS/2+.065);
          else if(roomType==="proto")assert.ok(depth(first+.206,1.058)>.132);
          else assert.ok(depth(first,1.13)>.15);
        }
        for(const i of [1,3,5,7]){
          shell.setViewAngle(i*Math.PI/4);
          assert.equal(SHELL_SIDES.filter(s=>shell.root.getObjectByName("envelope-"+s).getObjectByName("upper").visible).length,2);
        }
      }finally{
        shell.root.traverse(o=>{if(o.isMesh){if(o.isInstancedMesh)o.dispose();o.geometry.dispose();materials.add(o.material)}});
        for(const m of materials)m.dispose();
        border.geometry.dispose();border.material.dispose();
      }
    }
  });
}

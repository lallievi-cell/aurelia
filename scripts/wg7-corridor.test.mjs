import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import {CORRIDOR_SIDES,corridorPieces,createCorridorArchitecture} from "../src/tycoon/art/corridorArchitecture.ts";
import {ROOM_DOOR_WIDTH,ROOM_TILE_SIZE} from "../src/tycoon/engine/interiorGeometry.ts";

const halfTile=ROOM_TILE_SIZE/2;
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,`${actual} ≠ ${expected}`);
const doorTints={1:"#D56651",2:"#6E459F",4:"#118842",8:"#2470BB"};

test("WG7 · sills match room apertures and point inwards even at a four-door crossing",()=>{
  for(let open=0;open<16;open++)for(let doors=0;doors<16;doors++){
    if((doors&open)!==doors)continue;
    for(const reachable of [true,false]){
      const pieces=corridorPieces({c:0,r:0,open,doors,reachable,doorTints});
      for(const {bit,dc,dr} of CORRIDOR_SIDES){
        const along=p=>dc*p.x+dr*p.z;
        const across=p=>dr*p.x-dc*p.z;
        const sills=pieces.filter(p=>p.kind==="threshold"&&along(p)>0);
        const chevron=pieces.filter(p=>p.kind==="marker"&&p.yaw!==undefined&&along(p)>.68&&Math.abs(across(p))<.4);
        assert.equal(sills.length,doors&bit?1:0);
        assert.equal(chevron.length,doors&bit?2:0);
        if(!sills.length)continue;
        const sill=sills[0];
        assert.equal(sill.color,doorTints[bit]);
        close(across(sill),0);
        close(dc?sill.d:sill.w,ROOM_DOOR_WIDTH);
        close(along(sill)+(dc?sill.w:sill.d)/2,halfTile);
        assert.ok(sill.y+sill.h/2<=.17);
        for(const bar of chevron){
          const dx=Math.cos(bar.yaw)*bar.w/2,dz=-Math.sin(bar.yaw)*bar.w/2;
          const tips=[{x:bar.x-dx,z:bar.z-dz},{x:bar.x+dx,z:bar.z+dz}].sort((a,b)=>along(a)-along(b));
          assert.ok(Math.abs(across(tips[1]))<.01,"tip meets the centreline towards the door");
          assert.ok(Math.abs(across(tips[0]))>.2,"base opens towards the corridor");
          assert.ok(bar.y+bar.h/2<=.17);
        }
      }
    }
  }
});

test("WG7 · each junction medallion marks just its real exits, disconnected walks use different stone",()=>{
  for(let open=0;open<16;open++){
    const module={c:1,r:1,open,doors:0};
    const on=corridorPieces({...module,reachable:true});
    const off=corridorPieces({...module,reachable:false});
    assert.notEqual(on.find(p=>p.kind==="inlay").color,off.find(p=>p.kind==="inlay").color);
    if(CORRIDOR_SIDES.filter(s=>open&s.bit).length<3)continue;
    for(const {dc,dr,bit} of CORRIDOR_SIDES){
      const arms=on.filter(p=>p.kind==="marker"&&p.x*dc+p.z*dr>.17&&p.x*dc+p.z*dr<.4&&Math.abs(p.x*dr-p.z*dc)<.01);
      assert.equal(arms.length,open&bit?1:0);
    }
  }
});

test("WG7 · rendered floor faces stay flush and the cap stays clear on all 16 masks",()=>{
  const modules=Array.from({length:16},(_,i)=>({c:i%4,r:Math.floor(i/4),open:i,doors:i,reachable:true}));
  const root=createCorridorArchitecture(modules,4,4);
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3();
  let triangles=0;
  try{
    assert.ok(root.children.length<=7);
    for(const mesh of root.children){
      const {geometry,count}=mesh;
      triangles+=count*(geometry.index?.count??geometry.attributes.position.count)/3;
      for(let i=0;i<count;i++){
        mesh.getMatrixAt(i,matrix);
        for(let j=0;j<geometry.attributes.position.count;j++){
          v.fromBufferAttribute(geometry.attributes.position,j).applyMatrix4(matrix);
          assert.ok(v.y>=-1e-6&&v.y<=.28);
          if(mesh.name==="corridor-threshold")close(v.y,.167);
          if(mesh.name==="corridor-inlay")close(v.y,.164);
          if(v.y>.17){
            const axisDistance=n=>Math.abs(n-(Math.floor(n/ROOM_TILE_SIZE)+.5)*ROOM_TILE_SIZE);
            assert.ok(Math.max(axisDistance(v.x),axisDistance(v.z))>.96);
          }
        }
      }
    }
    assert.ok(triangles<=modules.length*280);
  }finally{
    root.children.forEach(m=>{m.dispose();m.geometry.dispose();m.material.dispose();});
  }
});

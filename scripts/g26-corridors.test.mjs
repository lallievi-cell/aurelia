import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { CORRIDOR_SIDES, corridorPieces, createCorridorArchitecture } from "../src/tycoon/art/corridorArchitecture.ts";
import { corridorPattern } from "../src/tycoon/art/corridorInlay.ts";

const tints={1:"#3856BA",2:"#96A637",4:"#5C3977",8:"#D5506E"};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);
const release=root=>root.children.forEach(m=>{m.geometry.dispose();m.material.dispose();m.dispose();});
const cell=(open,doors,reachable)=>({c:open%4,r:open>>2,open,doors,reachable,doorTints:tints});

test("G2.6 · straight guides, curved inside corner, T and cross signs match the graph in each rotation",()=>{
  // The straight direction is measured across the route. A T's vector
  // identifies the branch opposite the closed side.
  const patterns=[
    [0,0,0],[0,-1,0],[1,0,0],[1,-1,2],
    [0,1,0],[1,0,1],[1,1,2],[1,0,3],
    [-1,0,0],[-1,-1,2],[0,1,1],[0,-1,3],
    [-1,1,2],[-1,0,3],[0,1,3],[0,0,3],
  ];
  for(const [open,expected] of patterns.entries())for(const reachable of [true,false]){
    assert.deepEqual(corridorPattern(cell(open,0,reachable)),[...expected,+reachable]);
    assert.deepEqual(corridorPattern(cell(open,open,reachable)),[...expected,+reachable]);
  }
});

test("G2.6 · each door extends its own department colour without crossing a sill or a medallion",()=>{
  let combinations=0;
  for(let open=0;open<16;open++)for(let doors=0;doors<16;doors++){
    if((doors&open)!==doors)continue;
    for(const reachable of [true,false]){
      combinations++;
      const pieces=corridorPieces(cell(open,doors,reachable));
      for(const {bit,dc,dr} of CORRIDOR_SIDES){
        const matching=pieces.filter(p=>p.color===tints[bit]);
        if(!(doors&bit)){assert.equal(matching.length,0);continue;}
        assert.equal(matching.length,2);
        const mark=matching.find(p=>p.kind==="marker");
        const plate=matching.find(p=>p.kind==="threshold");
        const project=p=>p.x*dc+p.z*dr;
        const radius=p=>(dc?p.w:p.d)/2;
        close(mark.x*dr-mark.z*dc,0);
        assert.ok(project(mark)-radius(mark)>.524);
        assert.ok(project(mark)+radius(mark)<project(plate)-radius(plate));
        assert.ok(mark.y+mark.h/2<=.17);
      }
    }
  }
  assert.equal(combinations,162);
});

test("G2.6 · instanced paving uses local tile coordinates on centres, branches and thresholds at any scale",()=>{
  const modules=Array.from({length:16},(_,i)=>cell(i,i,i%2===0));
  for(const tile of [2.4,3.2]){
    const root=createCorridorArchitecture(modules,4,4,tile);
    try{
      assert.equal(root.children.length,7);
      const triangles=root.children.reduce((sum,m)=>sum+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
      assert.ok(triangles<=2400,`Exceeded budget for 16 four-sided configurations: ${triangles}`);
      for(const name of ["inlay","threshold"]){
        const mesh=root.getObjectByName("corridor-"+name);
        const {pavingFrame:frame,pavingMode:mode}=mesh.geometry.attributes;
        for(const attribute of [frame,mode]){
          assert.equal(attribute.count,mesh.count);
          assert.equal(attribute.itemSize,4);
          assert.ok(attribute.isInstancedBufferAttribute);
        }
        let i=0;
        for(const mod of modules)for(const p of corridorPieces(mod,tile)){
          if(p.kind!==name)continue;
          const matrix=new T.Matrix4();mesh.getMatrixAt(i,matrix);
          const origin=new T.Vector3((mod.c-1.5)*tile,0,(mod.r-1.5)*tile);
          for(const [x,z] of [[-.5,-.5],[.5,.5]]){
            const corner=new T.Vector3(x,.5,z).applyMatrix4(matrix).sub(origin);
            close(frame.getX(i)+frame.getZ(i)*x,corner.x*2.4/tile);
            close(frame.getY(i)+frame.getW(i)*z,corner.z*2.4/tile);
          }
          assert.equal(mode.getW(i),+mod.reachable);
          assert.equal(mode.getZ(i)===4,name==="threshold");
          i++;
        }
        assert.equal(i,mesh.count);
      }
    }finally{release(root);}
  }
});

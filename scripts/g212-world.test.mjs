import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {registerHooks} from "node:module";
import {cameraOffset} from "../src/tycoon/art/cameraMath.ts";
import {createLandscape,perimeterLayout,landscapeVisibility} from "../src/tycoon/art/landscape.ts";
import {parkIsland} from "../src/tycoon/art/park.ts";
import {createRoadDetails} from "../src/tycoon/art/roadDetails.ts";
import {createCampusPromenade} from "../src/tycoon/art/campusPromenade.ts";
import {exteriorVisibility} from "../src/tycoon/art/exteriorVisibility.ts";
import {createLakefront} from "../src/tycoon/art/lakefront.ts";
import {createBelvedere} from "../src/tycoon/art/belvedere.ts";

// Replay the original non-indexed builders through the very same factories.
// This also catches accidental welding of normal, colour or opacity seams.
const raw=registerHooks({resolve(id,context,next){
  if(id==="./scenicFaces.ts")return {shortCircuit:true,url:"data:text/javascript,export function indexScenicFaces(){}"};
  return next(id,context);
}});
const unindexedQuay=await import("../src/tycoon/art/lakefront.ts?plain");
const unindexedTerrace=await import("../src/tycoon/art/belvedere.ts?plain");
raw.deregister();

function dispose(root){
  root.traverse(m=>{
    if(!m.isMesh)return;
    if(m.isInstancedMesh)m.dispose();
    m.geometry.dispose();
    m.material.map?.dispose();
    m.material.dispose();
  });
}

test("G2.12 · exact indexed reuse on lakefront and terrace including washes and flat normals",t=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    let before=0,after=0;
    for(const [make,base] of [[createLakefront,unindexedQuay.createLakefront],[createBelvedere,unindexedTerrace.createBelvedere]]){
      const built=make(w,d),plain=base(w,d);
      t.after(()=>{dispose(built);dispose(plain)});
      for(const [i,mesh] of built.children.entries()){
        const {attributes,index}=mesh.geometry;
        const original=plain.children[i].geometry;
        assert.ok(!original.index&&index);
        assert.equal(index.count,original.attributes.position.count);
        after+=index.array.byteLength;
        assert.deepEqual(Object.keys(attributes),Object.keys(original.attributes));
        for(const [name,attr] of Object.entries(attributes)){
          const ref=original.attributes[name];
          assert.equal(attr.itemSize,ref.itemSize);
          const unpacked=new Float32Array(ref.array.length);
          for(let j=0;j<index.count;j++)for(let k=0;k<attr.itemSize;k++)
            unpacked[j*attr.itemSize+k]=attr.array[index.getX(j)*attr.itemSize+k];
          // Exact numeric equality, including matching zero normals regardless of sign.
          assert.ok(unpacked.every((v,k)=>v===ref.array[k]),mesh.name+" "+name);
          assert.equal(attr.array.byteLength,attr.array.buffer.byteLength);
          before+=ref.array.byteLength;after+=attr.array.byteLength;
        }
      }
    }
    t.diagnostic(w+" × "+d+" district geometry incl. index, bytes "+before+" → "+after);
    assert.ok(after<before*.82);
  }
});

// Check the actual projected triangles against the clip volume, independent
// of the cell bounds used for visibility. Includes triangles crossing the view
// with all three corners outside the canvas.
const volume=new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1));
function assertOutside(mesh,clip){
  const {index,attributes:{position}}=mesh.geometry;
  const triangle=new T.Triangle(),transform=new T.Matrix4(),instance=new T.Matrix4();
  const copies=mesh.isInstancedMesh?mesh.count:1;
  for(let n=0;n<copies;n++){
    transform.multiplyMatrices(clip,mesh.matrixWorld);
    if(mesh.isInstancedMesh){mesh.getMatrixAt(n,instance);transform.multiply(instance)}
    const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(transform);
    for(let i=0;i<(index?.count??position.count);i+=3){
      vertex(triangle.a,i);vertex(triangle.b,i+1);vertex(triangle.c,i+2);
      if(volume.intersectsTriangle(triangle))assert.fail("visible triangle hidden by "+(mesh.name||mesh.parent.name));
    }
  }
}

for(const [w,d] of [[48,38.4],[76.8,57.6]])test("G2.12 · cull the shore and roads, then restore every on-screen triangle on "+w,t=>{
  const roots=[parkIsland(w,d,new T.Texture()),createCampusPromenade(w,d),createRoadDetails(w,d)];
  const edges=new T.InstancedMesh(new T.BoxGeometry(.4,.1,9),new T.MeshStandardMaterial(),2);
  edges.setMatrixAt(0,new T.Matrix4().makeTranslation(w/2+1.5,0,9));
  edges.setMatrixAt(1,new T.Matrix4().makeTranslation(-w/2-1.5,0,-9));
  roots.push(edges);
  t.after(()=>roots.forEach(dispose));
  const cull=exteriorVisibility(...roots);
  const clip=new T.Matrix4(),frustum=new T.Frustum();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,500);
  let calls=0,triangles=0,wasCalls=0,wasTriangles=0;
  function frame(aspect,span,angle,x,z){
    const shift=cameraOffset(angle);
    Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2});
    camera.position.set(x+shift.x*4,.8+shift.y*4,z+shift.z*4);
    camera.lookAt(x,.8,z);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    cull(camera);
    for(const root of roots)root.traverse(m=>{
      if(!m.isMesh||!frustum.intersectsObject(m))return;
      const n=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
      wasCalls++;wasTriangles+=n;
      if(!m.visible){assertOutside(m,clip);return}
      calls++;triangles+=n;
    });
  }
  for(const [c,r] of [[4.65,1.15],[5.85,2.6],[3.8,5.25]])
    for(const aspect of [390/844,1280/800])for(const zoom of [6.5,26,52])
      for(const degrees of [45,-45,-135,135])frame(aspect,zoom,degrees*Math.PI/180,(c+.5)*2.4-w/2,(r+.5)*2.4-d/2);
  t.diagnostic("72 views of park, promenade, road paint and instance pair. Calls "+wasCalls+" → "+calls+
    ", triangles "+wasTriangles+" → "+triangles);
  assert.ok(calls<wasCalls&&triangles<wasTriangles*.85);
  for(const aspect of [.44,1.6])for(let i=0;i<12;i++)
    frame(aspect,12+i*1.5,.51*i,(w/2+10)*Math.cos(.71*i),(d/2+10)*Math.sin(.71*i));
  frame(1,6.5,0,0,0);
  assert.equal(roots[0].children[1].visible,false);
  assert.equal(edges.visible,false);
  frame(2,240,.42,0,0);
  for(const root of roots)root.traverse(m=>assert.ok(m.visible));
});

test("G2.12 · portrait overviews keep the crown, its projected shadow and the right instance after a turn",t=>{
  for(const [w,d] of [[48,38.4],[76.8,57.6]]){
    const root=createLandscape(perimeterLayout(w,d),"perimeter");
    t.after(()=>dispose(root));
    const full=root.children.slice(),cull=landscapeVisibility(root);
    const camera=new T.OrthographicCamera(-1,1,1,-1,.1,500);
    const left=new T.Matrix4(),right=new T.Matrix4(),clip=new T.Matrix4();
    const frustum=new T.Frustum(),leftTint=new T.Color(),rightTint=new T.Color();
    const instances=full.map(mesh=>Array.from({length:mesh.count},(_,i)=>{
      mesh.getMatrixAt(i,left);
      const b=mesh.geometry.boundingBox.clone().applyMatrix4(left);
      if(mesh.castShadow){
        // Furthest point projected onto the lawn from the campus sun.
        const h=Math.max(0,b.max.y+.32);
        b.min.x-=26*h/42;b.max.z+=21*h/42;b.min.y=Math.min(-.32,b.min.y);
      }
      return b;
    }));
    let oldTriangles=0,newTriangles=0;
    for(const span of [64.9,65,70,95,280])for(const degrees of [45,-45,-135,135]){
      const {x,y,z}=cameraOffset(degrees*Math.PI/180);
      const half=span/2,wide=span===280?1.6:390/844;
      Object.assign(camera,{left:-half*wide,right:half*wide,top:half,bottom:-half});
      camera.position.set(x*4,y*4,z*4);camera.lookAt(0,0,0);
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      cull(camera);
      for(const [group,mesh] of full.entries()){
        const candidates=root.children.filter(m=>m.visible&&m.geometry===mesh.geometry);
        assert.ok(candidates.length<=1,"one visible buffer per original batch");
        const active=candidates[0];
        let cursor=0;
        for(const [i,b] of instances[group].entries()){
          if(!frustum.intersectsBox(b))continue;
          assert.ok(active,"missing batch "+mesh.name);
          mesh.getMatrixAt(i,left);mesh.getColorAt(i,leftTint);
          let found=false;
          while(cursor<active.count){
            active.getMatrixAt(cursor,right);active.getColorAt(cursor++,rightTint);
            if(left.equals(right)&&leftTint.equals(rightTint)){found=true;break}
          }
          assert.ok(found,mesh.name+" shadow or visible instance missing at "+span+" / "+degrees);
        }
        if(span===70){
          const cost=mesh.geometry.index.count/3;
          oldTriangles+=cost*mesh.count;newTriangles+=cost*(active?.count??0);
        }
        if(active?.castShadow)active.onAfterShadow();
        if(span===280)assert.equal(active,mesh);
      }
    }
    t.diagnostic(w+" × "+d+" perimeter at span 70, average triangles over four angles "+oldTriangles/4+" → "+newTriangles/4);
    assert.ok(newTriangles<oldTriangles*.65);
  }
});

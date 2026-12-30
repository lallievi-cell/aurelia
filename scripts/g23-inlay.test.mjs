import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { load } from "./aurelia-test-loader.mjs";
import { ART_SCALE } from "../src/tycoon/art/direction.ts";
import { applyRoomInlay, roomMotif } from "../src/tycoon/art/roomInlay.ts";

const { ROOMS, roomSizeAllowed } = load("src/tycoon/model.ts");

function canvas(t) {
  const before = Object.getOwnPropertyDescriptors(globalThis);
  const strokes = [];
  globalThis.Path2D = class {
    constructor(path) { this.path = path; }
  };
  globalThis.document = {createElement() {
    return {getContext() {
      return {save(){}, restore(){}, translate(){}, scale(){}, stroke(p){strokes.push(p.path);}};
    }};
  }};
  t.after(() => {
    for (const key of ["Path2D", "document"]) {
      if (before[key]) Object.defineProperty(globalThis, key, before[key]);
      else delete globalThis[key];
    }
  });
  return strokes;
}

function install(type, w, d) {
  const material = new THREE.MeshStandardMaterial();
  const geometry = new THREE.BoxGeometry(.98*w,.16,.98*d);
  const uv = geometry.attributes.uv.array.slice();
  applyRoomInlay(material,geometry,type,w,d);
  assert.deepEqual(geometry.attributes.uv.array,uv,"the tile shader keeps its UVs");
  return {material,geometry,dispose(){material.dispose();geometry.dispose();}};
}

test("G2.3 · one unstretched inlay on top, clear of the walls on every legal room size", t => {
  const strokes = canvas(t);
  const types = ROOMS.map(r=>r.type);
  assert.deepEqual(Object.keys(roomMotif).sort(),[...types].sort());
  assert.equal(new Set(Object.values(roomMotif)).size,types.length);
  let count=0;
  for (const type of types) {
    for (let w=1;w<=6;w++) for (let h=1;h<=6;h++) {
      if (!roomSizeAllowed(type,{w,h})) continue;
      const width=w*ART_SCALE.tileReference,depth=h*ART_SCALE.tileReference;
      const floor=install(type,width,depth);
      const {inlayUv,position,normal}=floor.geometry.attributes;
      let top=0;
      for(let i=0;i<position.count;i++){
        const u=inlayUv.getX(i),v=inlayUv.getY(i);
        if (normal.getY(i)>.99){
          const x=position.getX(i)/(u-.5),z=position.getZ(i)/(.5-v);
          assert.ok(Math.abs(x-z)<.00001 && x>0 && x<=Math.min(width,depth)-1.2,type+" "+w+"×"+h);
          top++;
        }else assert.equal(Math.abs(u)+Math.abs(v),0);
      }
      assert.equal(top,4);
      assert.equal(strokes.at(-1),roomMotif[type]);
      floor.dispose();
      count++;
    }
  }
  t.diagnostic(count+" legal floor sizes");
});

test("G2.3 · map and catalogue share a texture until their last material is disposed", t => {
  canvas(t);
  const compile = floor => {
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    floor.material.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes("vInlayUv = inlayUv"));
    assert.ok(shader.fragmentShader.includes("texture2D(inlayMap"));
    return shader.uniforms.inlayMap.value;
  };
  const campus=install("qc",7.2,4.8), preview=install("qc",4.8,4.8), other=install("pilot",7.2,4.8);
  const first=compile(campus);
  assert.equal(first,compile(preview));
  assert.notEqual(first,compile(other));
  let disposals=0;
  first.addEventListener("dispose",()=>disposals++);
  preview.dispose();
  preview.dispose();
  other.dispose();
  assert.equal(disposals,0);
  campus.dispose();
  assert.equal(disposals,1);
});

import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Matrix4,Texture,Vector3} from "three";
import {createAvenue} from "../src/tycoon/art/avenue.ts";
import {createAvenueMotion,createAvenueSession} from "../src/tycoon/art/avenueMotion.ts";
import {createEntrance,exteriorSitePlan} from "../src/tycoon/art/exteriorArchitecture.ts";

const maps=[[48,38.4],[76.8,57.6]];
const vehicles=["van","car","shuttle"];

test("G2.8 · the beach shuttle yields to walkers and stays clear of the service van on both loops",t=>{
  for(const [w,d] of maps)for(const period of [0,2,37]){
    const sim=createAvenueMotion(w,d);
    let last=sim.snapshot(),crossings=0,stops=0,between=Infinity,walker=Infinity,stationary=0;
    for(let i=0;i<60*360;i++){
      if(period&&i%(period*60)===0)sim.request(i/60);
      sim.advance(1/60);
      const frame=sim.snapshot(),p=frame.pedestrian;
      if(p.walking&&!last.pedestrian.walking)crossings++;
      if(frame.service&&!last.service)stops++;
      if(frame.service)assert.equal(frame.van.speed,0);
      if(vehicles.some(name=>!frame[name].speed))stationary++;else stationary=0;
      assert.ok(stationary<60*8,"queue failed to clear");
      for(let k=0;k<vehicles.length;k++){
        const name=vehicles[k],v=frame[name],next=frame[vehicles[(k+1)%3]];
        between=Math.min(between,Math.hypot(v.x-next.x,v.z-next.z));
        walker=Math.min(walker,Math.hypot(p.x-v.x,p.z-v.z));
        if(p.walking&&Math.abs(v.z-sim.road.roadZ)<2)assert.ok(Math.abs(v.x)>4.79);
        if(!v.speed)assert.ok(v.brake);
        assert.ok(last[name].speed-v.speed<.09,"sudden stop");
        assert.ok(v.distance>=last[name].distance);
      }
      last=frame;
    }
    assert.ok(between>2.65&&walker>2.3);
    assert.ok(crossings>20&&last.shuttle.distance>4*sim.road.length);
    assert.ok(period?stops>=4:stops===0);
    t.diagnostic([w,period,crossings,stops,between.toFixed(3),walker.toFixed(3)].join(" / "));
  }
});

test("G2.8 · the three vehicles retain wheel transforms on pause, including when a tab is rebuilt",()=>{
  for(const [w,d] of maps){
    const session=createAvenueSession(),entrance=createEntrance(exteriorSitePlan(w,d).entrance);
    const asphalt=new Texture();
    asphalt.repeat.set(16,2);
    const view=createAvenue(w,d,entrance,session,asphalt);
    const groups=[view.root,entrance];
    try{
      const shuttle=view.root.getObjectByName("aurelia-beach-shuttle");
      const wheels=view.root.getObjectsByProperty("name","aurelia-wheels");
      assert.equal(wheels.length,3);
      assert.ok(wheels.every(m=>m.isInstancedMesh&&m.count===4));
      const size=new Box3().setFromObject(shuttle,true).getSize(new Vector3());
      assert.ok(size.x<1.32&&size.z<2.72);
      const moving=shuttle.getObjectByName("aurelia-wheels");
      view.advance(3.8);
      const before=view.evidence();
      assert.notEqual(before.shuttle.steering,0);
      const matrix=new Matrix4();
      for(let i=0;i<4;i++){
        moving.getMatrixAt(i,matrix);
        const center=new Vector3().setFromMatrixPosition(matrix);
        assert.ok(Math.abs(center.y-.95*.216)<1e-6);
        const axle=new Vector3(1,0,0).transformDirection(matrix);
        assert.equal(Math.sign(axle.x),Math.sign(center.x),"hub faces outward");
        assert.ok(Math.abs(Math.atan(-axle.z/axle.x)-(center.z>0?before.shuttle.steering:0))<1e-6);
      }
      const versions=wheels.map(m=>m.instanceMatrix.version);
      view.advance(0);view.advance(-1);
      assert.deepEqual(view.evidence(),before);
      assert.deepEqual(wheels.map(m=>m.instanceMatrix.version),versions);
      const resumed=createAvenue(w,d,entrance,session);
      groups.push(resumed.root);
      assert.deepEqual(resumed.evidence(),before);
      assert.deepEqual(resumed.root.getObjectByName(shuttle.name).getObjectByName(moving.name).instanceMatrix.array,moving.instanceMatrix.array);

      let calls=0,triangles=0;
      view.root.traverse(m=>{
        if(!m.isMesh)return;
        calls++;
        const copies=m.isInstancedMesh?m.count:1;
        triangles+=copies*(m.geometry.index?.count??m.geometry.getAttribute("position").count)/3;
      });
      assert.ok(calls<=26&&triangles<8600,calls+" calls, "+triangles+" triangles");
      // UV continuity at each straight/turn seam in the real road texture.
      const surface=view.root.getObjectByName("aurelia-apron-asphalt");
      assert.equal(surface.material.map,asphalt);
      const {normal,position,uv}=surface.geometry.attributes;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),z=position.getZ(i);
        const east=Math.abs(x-w/2-4.2)<2.7;
        const u=east?2*(.5+(x-w/2-4.2)/5.4):16*(.5+x/(w+24));
        const v=east?16*(.5-z/(d+24)):2*(.5-(z-d/2-4.2)/5.4);
        assert.ok(Math.abs(uv.getX(i)*16-u)<1e-5&&Math.abs(uv.getY(i)*2-v)<1e-5);
        assert.ok(normal.getY(i)>.999);
      }
      const apron=view.root.getObjectByName("aurelia-turning-aprons");
      const pos=apron.geometry.getAttribute("position");
      const tips=new Set();
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i);
        const a=Math.hypot(Math.abs(x)-w/2-12,z-d/2-4.2);
        const b=Math.hypot(x-w/2-4.2,Math.abs(z)-d/2-12);
        const r=Math.min(a,b);
        tips.add(a<b?(x<0?"W":"E"):(z<0?"N":"S"));
        assert.ok(r<3.15,"road return outside its reservation");
        if(pos.getY(i)>-.15)assert.ok(r>2.66,"raised stone intruding on lane");
      }
      assert.equal(tips.size,4);
    }finally{
      asphalt.dispose();
      const g=new Set(),m=new Set();
      for(const root of groups)root.traverse(o=>{
        if(!o.isMesh)return;
        if(o.isInstancedMesh)o.dispose();
        g.add(o.geometry);m.add(o.material);
      });
      for(const resource of [...g,...m])resource.dispose();
    }
  }
});

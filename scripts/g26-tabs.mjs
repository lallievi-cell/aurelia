// Compare the real map across tab changes. --baseline records the old
// remount without applying the persistence assertions to the old bundle.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { verifyContinuity } from "./g26-continuity.mjs";
import { shift } from "./b13-shift.mjs";

const out=process.argv[2]??"test-results/g26-tabs";
const baseline=process.argv.includes("--baseline");
const errors=[], report=[];
const desktop=process.argv.includes("--desktop");
const game=shift().idle;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:desktop?{width:1280,height:800}:{width:390,height:844},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1});
  page.setDefaultTimeout(180000);
  page.on("pageerror",err=>{errors.push(err.message);console.error(err.message);});
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body,/window\.probe=this/,"Missing camera probe");
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const dock=page.getByTestId("campus-command-dock");
  const click=name=>dock.getByRole("button",{name,exact:true}).click();
  const map=page.getByTestId("campus-scene").locator("canvas");
  async function ready(){
    await map.waitFor({state:"visible"});
    await page.waitForFunction(()=>window.probe?.renderer.domElement.isConnected&&window.probe.renderedFrames>0&&
      window.probe.staffAgents.length>=3&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  }
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  console.log("loaded",desktop?"desktop":"mobile");
  await ready();
  console.log("ready");
  await page.evaluate(()=>{
    window.poseSnapshot=()=>{
      const c=window.probe;
      return c.staffAgents.map(a=>{
        const d=a.rig.root.userData;
        const inst=c.staffGlb.instances.get(a.id);
        const joints=inst.skeleton.bones.flatMap(b=>[...b.position,...b.quaternion,...b.scale].map(v=>Math.round(v*1e6)));
        const chair=d.workContact?.id==="scrivania"&&c.officeDesks[0]?.getObjectByName("executive-chair");
        return {id:a.id,chair:chair?[chair.position.z,chair.rotation.y]:null,body:a.group.uuid,skin:inst.clone.uuid,clip:inst.currentClip,contact:d.workContact?.id,action:d.intention,
          seat:d.seatedActivity,feet:a.group.position.toArray(),carry:inst.carry,hand:inst.occupiedHand,phase:inst.walkPhase,joints};
      });
    };
    window.arrange=()=>{
      const c=window.probe;
      c.stopCameraMotion();
      window.originalCanvas=c.renderer.domElement;
      c.setPlayback(true,1);
      const names=new Map(c.currentGame.staff.map(s=>[s.id,s.name]));
      let found=false;
      for(let i=0;i<320;i++){
        c.updateAnimations(.1,c.workTime+.1);
        c.staffGlb.update(c.staffAgents.map(a=>({...a,name:names.get(a.id)})),.1,false,1);
        const desk=c.staffAgents.find(a=>a.rig.root.userData.workContact?.id==="scrivania");
        if(desk?.rig.root.userData.workContact.weight>.99){
          c.camTarget.copy(desk.group.position);c.camTarget.y=.8;
          c.setZoomSpan(innerWidth<600?5.8:4.7);
          c.updateCameraPosition();
          found=true;break;
        }
      }
      if(!found)throw Error("No seated employee at the desk");
      c.setPlayback(false,1);c.frameDirty=true;
      return c.renderedFrames;
    };
  });
  const first=await page.evaluate(()=>window.arrange());
  await page.waitForFunction(n=>window.probe.renderedFrames>n,first);
  const snapshot=()=>page.evaluate(()=>window.poseSnapshot());
  const snap=async name=>page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:90000});
  const before=await snapshot();
  assert.ok(before.some(p=>p.contact==="scrivania"&&p.clip==="Sit_Work"));
  assert.ok(before.some(p=>p.clip==="Walk"));
  console.log("before",before.map(p=>[p.id,p.clip,p.contact]));
  await snap("01-campus");
  const tabs=baseline?["Staff"]:["Staff","Ricerca","Tecnologie","Contratti","Bilancio","Staff"];
  for(const name of tabs){
    await click(name);
    await map.waitFor({state:"hidden"});
    if(!baseline)await page.waitForFunction(()=>window.originalCanvas.dataset.suspended==="true");
    const hidden=await page.evaluate(()=>({parked:window.probe.animFrameId===null,
      overflow:document.documentElement.scrollWidth>innerWidth,
      attached:window.originalCanvas.isConnected,
      suspended:window.originalCanvas.dataset.suspended,frames:window.probe.renderedFrames}));
    if(!report.length)await snap("02-staff");
    if(!baseline){
      assert.ok(hidden.attached&&hidden.parked&&hidden.suspended==="true");
      assert.equal(hidden.overflow,false);
      assert.equal(await page.evaluate(()=>window.probe.renderedFrames),hidden.frames);
    }
    await click("Campus");
    await ready();
    if(!baseline)await page.waitForFunction(n=>window.probe.renderedFrames>n,hidden.frames);
    const after=await snapshot();
    const same=await map.evaluate(el=>window.originalCanvas===el);
    const changes=after.map((p,i)=>({id:p.id,clip:p.clip,contact:p.contact,identity:p.body===before[i].body&&p.skin===before[i].skin,
      changedValues:p.joints.filter((n,k)=>n!==before[i].joints[k]).length}));
    report.push({name,same,hidden,changes});
    console.log("return",name,same,JSON.stringify(changes));
    await writeFile(out+"/tabs.json",JSON.stringify(report,null,2));
    if(report.length===1)await snap("03-return");
    if(!baseline){
      assert.ok(same);
      assert.equal(await map.count(),1);
      assert.deepEqual(changes.map(r=>[r.identity,r.changedValues]),before.map(()=>[true,0]));
      assert.deepEqual(after,before);
    }
  }
  if(!baseline){
    // Leave the simulation running. The scene must catch up on return,
    // with the same agents, without rendering into a hidden canvas.
    const week=await page.evaluate(()=>window.probe.currentGame.week);
    await page.getByRole("button",{name:"Fai scorrere le settimane",exact:true}).click();
    await click("Staff");
    await map.waitFor({state:"hidden"});
    await page.waitForFunction(()=>window.originalCanvas.dataset.suspended==="true");
    const parked=await page.evaluate(()=>window.probe.renderedFrames);
    const latest=await page.waitForFunction(n=>{
      const save=JSON.parse(localStorage.getItem("aurelia-cdmo-v1")||"null");
      return save?.week>n&&save.week;
    },week,{timeout:45000});
    const newWeek=await latest.jsonValue();
    assert.equal(await page.evaluate(()=>window.probe.renderedFrames),parked);
    await click("Campus");
    await page.waitForFunction(({parked,newWeek})=>{
      const c=window.probe;
      return c.currentGame.week>=newWeek&&c.renderedFrames>parked&&c.playbackRate>0;
    },{parked,newWeek});
    const live=await snapshot();
    assert.deepEqual(live.map(a=>a.body),before.map(a=>a.body));
    assert.ok(live.some((a,i)=>a.joints.some((v,j)=>v!==before[i].joints[j])));
    assert.ok(await map.evaluate(el=>window.originalCanvas===el));
    console.log("running",week,newWeek,live.map(a=>a.clip));
    await snap("04-running");
    await verifyContinuity(page,game);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}

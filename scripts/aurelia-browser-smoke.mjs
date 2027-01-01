import { revealTools } from "./campus-tools.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const expanded=process.env.AURELIA_EXPANDED==="1";
const url = new URL(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/");
if(expanded)url.searchParams.delete("campus");else url.searchParams.set("campus","legacy");
const dir = expanded?"test-results/aurelia-expanded-browser":"test-results/aurelia-browser";
const saveKey = "aurelia-cdmo-v1";
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const results=[];
const profiles=[
  {name:"desktop",viewport:{width:1366,height:768},deviceScaleFactor:1},
  {name:"mobile",viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true},
];
const read = page => page.evaluate(key=>JSON.parse(localStorage.getItem(key)||"null"),saveKey);
async function checkScene(page){
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor({state:"visible",timeout:60000});
  await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');return c&&c.width>0&&c.height>0;});
  assert.equal(await page.getByText("Accelerazione 3D non disponibile",{exact:true}).count(),0,"3D must not fall back");
}
async function waitCameraSettled(page, roomId, datasetKey, minCount) {
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(
    ({ id, key, min }) => {
      const c = document.querySelector('[data-testid="campus-scene"] canvas');
      const camera = JSON.parse(c?.dataset.renderStats || "{}").camera;
      const raw = c?.dataset[key];
      const items = raw ? JSON.parse(raw) : [];
      return camera?.focusedRoomId === id && !camera.moving && items.length >= min;
    },
    { id: roomId, key: datasetKey, min: minCount },
    { timeout: 30000 },
  );
  // Confirm ResizeObserver/camera projection stayed stable across 2 consecutive animation frames.
  let prev = "";
  for (let i = 0; i < 20; i++) {
    const snap = await page.evaluate(
      (key) => new Promise((resolve) => requestAnimationFrame(() => {
        const c = document.querySelector('[data-testid="campus-scene"] canvas');
        const camera = JSON.parse(c?.dataset.renderStats || "{}").camera;
        resolve(JSON.stringify({ moving: !!camera?.moving, raw: c?.dataset[key] || "" }));
      })),
      datasetKey,
    );
    const parsed = JSON.parse(snap);
    if (!parsed.moving && parsed.raw && snap === prev) break;
    prev = snap;
  }
}
async function checkStaffAgents(page){
  const g=await read(page);
  await page.waitForFunction(expected=>{
    const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
    const raw=canvas?.dataset.staffAgents;if(!raw)return false;
    const rows=JSON.parse(raw);
    return rows.length===expected.length&&new Set(rows.map(r=>r.id)).size===rows.length&&expected.every(s=>rows.some(r=>r.id===s.id&&r.roomId===(s.roomId??"corridor")&&r.meshId));
  },g.staff.map(({id,roomId})=>({id,roomId})));
  return JSON.parse(await page.getByTestId("campus-scene").locator("canvas").getAttribute("data-staff-agents"));
}
async function checkArrivedStaffStances(page){
 const g=await read(page);
 const expected=g.staff.flatMap(s=>{
  const m=g.staffMotion?.[s.id],room=g.rooms.find(r=>r.id===s.roomId);
  return m?.state==="arrived"&&room&&g.tiles[m.cell.r]?.[m.cell.c]?.roomId===room.id?[{id:s.id,role:s.role,roomId:room.id}]:[];
 });
 assert.ok(expected.some(s=>s.role==="operator"),"delivered lot must have an arrived operator");
 await page.waitForFunction(expected=>{
  const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
  const agents=JSON.parse(canvas?.dataset.staffAgents||"[]");
  return expected.every(s=>agents.some(a=>a.id===s.id&&a.physicalRoomId===s.roomId&&a.stance?.clear&&a.settled&&Math.hypot(a.position.x-a.stance.x,a.position.z-a.stance.z)<.04));
 },expected,{timeout:15000});
 return expected;
}
async function checkLayout(page,label){
  const layout=await page.evaluate(()=>{
    const rect=document.querySelector('[data-testid="game-stage"]').getBoundingClientRect();
    const root=document.documentElement;
    return {width:innerWidth,height:innerHeight,scrollWidth:root.scrollWidth,scrollHeight:root.scrollHeight,stageHeight:rect.height};
  });
  assert.ok(layout.scrollWidth<=layout.width+2,label+": horizontal page overflow "+JSON.stringify(layout));
  assert.ok(layout.scrollHeight<=layout.height+2,label+": vertical page overflow "+JSON.stringify(layout));
  assert.ok(layout.stageHeight>=100,label+": campus squeezed out");
  return layout;
}
async function run(profile){
  const {name,...options}=profile;
  const context=await browser.newContext(options);
  const page=await context.newPage();
  page.setDefaultTimeout(25000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",msg=>{if(msg.type()==="error"&&/ThreeCampus initialization error/i.test(msg.text()))errors.push(msg.text());});
  const result={profile:name,completed:false,steps:[],errors};
  const snap=async label=>{
    console.log("AURELIA_CAPTURE",name,label);
    // A real frame is required after mount; screenshots remain a hard gate.
    if(expanded&&await page.getByTestId("campus-scene").locator("canvas").isVisible()){
      await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const r=JSON.parse(c?.dataset.renderStats||"{}");return r.campus?.cols===32&&r.frames>0;},{},{timeout:60000});
    }
    await page.screenshot({path:dir+"/"+name+"-"+label+".png",animations:"disabled",timeout:expanded?90000:30000});
  };
  const next=()=>page.getByTestId("campus-next-action").click();
  async function openLand(id){
    await revealTools(page);
    await page.getByRole("button",{name:"Panoramica terreni",exact:true}).click();
    await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.camera?.moving===false&&s.camera.zoom>60&&Math.abs(s.camera.x)<.1&&Math.abs(s.camera.z)<.1;});
    const canvas=page.getByTestId("campus-scene").locator("canvas");
    const point=await canvas.evaluate((el,id)=>JSON.parse(el.dataset.parcelTargets||"[]").find(p=>p.id===id),id);
    assert.ok(point,"missing parcel projection "+id);
    await canvas.click({position:{x:point.x,y:point.y}});
    const dossier=page.getByTestId("parcel-dossier");
    await dossier.waitFor();
    assert.equal(await dossier.getAttribute("data-parcel"),id);
    return dossier;
  }
  const staffManagement=async()=>{const staff=page.getByTestId("staff-console");await staff.waitFor({state:"visible"});if(await staff.getAttribute("data-view")==="deck")await staff.getByTestId("personnel-management").click();};
  async function build(type){
    await next();
    const inspector=page.getByTestId("campus-inspector");
    await page.getByTestId("change-project").click();
    await inspector.getByRole("button",{name:/^Stanza/}).click();
    await inspector.getByTestId("build-room-"+type).click();
    if(expanded&&type==="qc"){
      const size=inspector.getByTestId("room-size-editor");
      await size.waitFor();
      const before=await read(page);
      await size.getByRole("button",{name:"Aumenta larghezza",exact:true}).click();
      assert.match(await size.getByTestId("pilot-size-value").innerText(),/3 × 2/);
      await page.waitForFunction(()=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}");return p.type==="qc"&&p.w===3&&p.h===2;});
      assert.equal((await read(page)).cash,before.cash);
      await size.getByRole("button",{name:"Ruota stanza",exact:true}).click();
      assert.match(await size.getByTestId("pilot-size-value").innerText(),/2 × 3/);
      await size.getByRole("button",{name:"Dimensioni iniziali",exact:true}).click();
      assert.match(await size.getByTestId("pilot-size-value").innerText(),/2 × 2/);
      result.steps.push("qc-shell-dimensions","qc-shell-rotation","qc-shell-reset");
      await size.getByRole("button",{name:"Aumenta larghezza",exact:true}).click();
      await size.getByRole("button",{name:"Aumenta larghezza",exact:true}).click();
      await size.getByRole("button",{name:"Aumenta profondità",exact:true}).click();
      assert.match(await size.getByTestId("pilot-size-value").innerText(),/4 × 3/);
      result.steps.push("large-qc-shell");
    }
    await inspector.getByTestId("confirm-room-build").click();
    assert.ok((await read(page)).rooms.some(r=>r.type===type),"room must be created by UI");
    result.steps.push("build-"+type);
  }
  async function equip(type,gear){
    await next();
    const inspector=page.getByTestId("campus-inspector");
    if(expanded&&type==="qc"){
      const before=await read(page),room=before.rooms.find(r=>r.type==="qc");
      await inspector.getByTestId("jump-room-layout-section").click();
      const editor=inspector.getByTestId("room-door-editor");
      await editor.waitFor();
      const original=await editor.getAttribute("data-active");
      const alternative=editor.locator('button[data-active="false"][data-testid^="door-option-"]').first();
      await alternative.waitFor();
      const [side,offset]=((await alternative.getAttribute("data-testid")).replace("door-option-","")).split("-");
      await alternative.click();
      assert.equal((await read(page)).cash,before.cash);
      assert.equal((await read(page)).rooms.find(r=>r.id===room.id).doorPreference,undefined);
      await editor.getByTestId("confirm-room-door").click();
      const chosen=await read(page);
      assert.deepEqual(chosen.rooms.find(r=>r.id===room.id).doorPreference,{side,offset:Number(offset)});
      assert.equal(chosen.week,before.week);assert.equal(chosen.cash,before.cash);
      assert.deepEqual(chosen.jobs,before.jobs);
      assert.equal(await editor.getAttribute("data-active"),side+":"+offset);
      const position=(Number(offset)+.5-(side==="N"||side==="S"?room.w:room.h)/2)*2.4;
      result.steps.push("manual-room-door-confirmed");
      await page.waitForFunction(({id,side,position})=>{
       const stats=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");
       return stats.roomEnvelopes?.some(e=>e.roomId===id&&e.door?.side===side&&Math.abs(e.door.offset-position)<.01);
      },{id:room.id,side,position},{timeout:60000}).catch(async error=>{
        result.doorEvidence=await page.getByTestId("campus-scene").locator("canvas").evaluate(el=>({stats:JSON.parse(el.dataset.renderStats||"{}"),error:el.dataset.renderError,suspended:el.dataset.suspended,contextLost:el.getContext("webgl2")?.isContextLost()}));
        result.expectedDoor={id:room.id,side,position};throw error;
      });
      result.entranceClearance=await page.getByTestId("campus-scene").locator("canvas").evaluate((el,id)=>JSON.parse(el.dataset.renderStats||"{}").roomEnvelopes?.find(e=>e.roomId===id)?.entranceClearance,room.id);
      assert.equal(result.entranceClearance?.valid,true,"actual 3D doorway bounds must be auditable");
      await snap("manual-room-door");
      await editor.getByTestId("reset-room-door").click();
      assert.equal(await editor.getAttribute("data-active"),original);
      assert.equal((await read(page)).rooms.find(r=>r.id===room.id).doorPreference,undefined);
      result.steps.push("manual-room-door","room-door-3d-match","automatic-door-reset");
      await inspector.getByTestId("jump-room-equipment-section").click();
    }
    await inspector.getByTestId("gear-slot-0").click();
    await inspector.getByTestId("install-gear-"+gear).click();
    if(expanded&&type==="pilot"){
      const before=await read(page),pilot=before.rooms.find(r=>r.type==="pilot");
      await inspector.getByTestId("place-gear-manually").click();
      const editor=inspector.getByTestId("equipment-layout-editor"),plan=editor.locator("svg.aurelia-equipment-plan");
      await editor.getByTestId("toggle-placement-plan").click();
      await plan.waitFor();await plan.scrollIntoViewIfNeeded();
      const tap=async(x,z)=>{await plan.scrollIntoViewIfNeeded();const p=await plan.evaluate((el,p)=>{const a=new DOMPoint(p.x,p.z).matrixTransform(el.getScreenCTM());return {x:a.x,y:a.y};},{x,z});await page.mouse.click(p.x,p.y);};
      await tap(.1,.1);
      assert.ok(await editor.getByTestId("confirm-equipment-move").isDisabled());
      assert.equal((await read(page)).cash,before.cash);
      await editor.getByRole("button",{name:"Annulla",exact:true}).click();
      assert.equal((await read(page)).rooms.find(r=>r.id===pilot.id).slots[0].item,null);
      await inspector.getByTestId("install-gear-"+gear).click();
      await inspector.getByTestId("place-gear-manually").click();
      await editor.getByTestId("toggle-placement-plan").click();
      await plan.waitFor();
      await tap(4.8,3.6);
      await editor.getByTestId("rotate-equipment").click();
      assert.equal(await editor.getAttribute("data-valid"),"true");
      assert.equal((await read(page)).cash,before.cash);
      await editor.getByTestId("confirm-equipment-move").click();
      const installed=await read(page);
      assert.deepEqual(installed.rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,{x:4.8,z:3.6,turn:1});
      const transactions=installed.pendingCash.slice(before.pendingCash.length);
      assert.equal(transactions.filter(e=>e.kind==="capex").length,1);
      assert.equal(installed.cash,before.cash+transactions.reduce((sum,e)=>sum+e.amount,0));
      assert.equal(installed.week,before.week);
      await page.waitForFunction(id=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.manualEquipment||"[]").some(o=>o.roomId===id&&o.index===0&&Math.abs(o.yaw+Math.PI/2)<.001),pilot.id,{timeout:60000});
      await snap("manual-equipment-purchase");
      await inspector.getByTestId("gear-slot-0").click();
      await inspector.getByTestId("reset-equipment-layout").click();
      assert.equal((await read(page)).rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,undefined);
      result.steps.push("manual-purchase-cancel-no-debit","manual-purchase-single-debit","manual-purchase-rendered");
    }else await inspector.getByTestId("confirm-gear-install").click();
    assert.ok((await read(page)).rooms.find(r=>r.type===type).slots.some(s=>s.item?.defId===gear));
    result.steps.push("equip-"+gear);
    if(expanded&&type==="pilot"){
      const before=await read(page),pilot=before.rooms.find(r=>r.type==="pilot");
      const heading=inspector.getByTestId("gear-slot-0");
      if(await heading.getAttribute("aria-pressed")!=="true")await heading.click();
      await inspector.getByTestId("start-equipment-move").click();
      const editor=inspector.getByTestId("equipment-layout-editor"),plan=editor.locator("svg.aurelia-equipment-plan");
      await editor.getByTestId("toggle-placement-plan").click();
      await plan.waitFor();await plan.scrollIntoViewIfNeeded();
      const tap=async(x,z)=>{const target=await plan.evaluate((el,p)=>{const matrix=el.getScreenCTM();const pt=new DOMPoint(p.x,p.z).matrixTransform(matrix);return {x:pt.x,y:pt.y};},{x,z});await page.mouse.click(target.x,target.y);};
      await tap(.1,.1);
      assert.equal(await editor.getAttribute("data-valid"),"false");
      assert.ok(await editor.getByTestId("confirm-equipment-move").isDisabled());
      await editor.getByTestId("toggle-placement-plan").click();
      const canvas=page.getByTestId("campus-scene").locator("canvas");
      await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentMovePreview||"{}").valid===false);
      await revealTools(page);
      await page.getByRole("button",{name:"Inquadra stanza 3D",exact:true}).click();
      await waitCameraSettled(page, pilot.id, "equipmentMoveTargets", 1);
      const targets=await canvas.evaluate(el=>JSON.parse(el.dataset.equipmentMoveTargets||"[]"));
      const target=targets.find(t=>Math.abs(t.x-6)<.01&&Math.abs(t.z-3.6)<.01);
      assert.ok(target);
      const rect=await canvas.boundingBox();
      const end={x:rect.x+target.screenX,y:rect.y+target.screenY};
      assert.equal(await canvas.evaluate((el,p)=>document.elementFromPoint(p.x,p.y)===el,end),true,"focused placement tile must be exposed, not covered by HUD");
      if(name==="mobile")await page.touchscreen.tap(end.x,end.y);
      else{
       const start=targets.find(t=>Math.abs(t.x-3.6)<.01&&Math.abs(t.z-3.6)<.01);
       await page.mouse.move(rect.x+start.screenX,rect.y+start.screenY);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:5});await page.mouse.up();
      }
      await page.waitForFunction(()=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentMovePreview||"{}");return p.valid&&Math.abs(p.pose.x-6)<.11&&Math.abs(p.pose.z-3.6)<.11;},{},{timeout:20000});
      assert.equal(await editor.getAttribute("data-valid"),"true");
      assert.equal((await read(page)).rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,undefined);
      result.steps.push("scene-equipment-draft","scene-plan-draft-synchronized");
      await snap("equipment-scene-preview");
      await editor.getByTestId("toggle-placement-plan").click();
      await plan.waitFor();await plan.scrollIntoViewIfNeeded();
      await tap(4.8,3.6);
      await editor.getByTestId("rotate-equipment").click();
      assert.equal(await editor.getAttribute("data-valid"),"true");
      assert.equal((await read(page)).rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,undefined);
      await editor.getByTestId("confirm-equipment-move").click();
      const after=await read(page);
      await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentMovePreview);
      assert.deepEqual(after.rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,{x:4.8,z:3.6,turn:1});
      assert.equal(after.cash,before.cash);assert.equal(after.week,before.week);assert.deepEqual(after.jobs,before.jobs);
      await page.waitForFunction(id=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.manualEquipment||"[]").some(o=>o.roomId===id&&o.index===0&&Math.abs(o.yaw+Math.PI/2)<.001),pilot.id,{timeout:60000});
      await snap("manual-equipment-moved");
      await inspector.getByTestId("reset-equipment-layout").click();
      assert.equal((await read(page)).rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,undefined);
      result.steps.push("manual-move-invalid-preview","manual-move-confirmed","manual-move-3d-match","manual-layout-reset");
    }
  }
  async function assign(role,type){
    await next();
    await page.getByTestId("campus-inspector").getByTestId("assign-"+role).first().click();
    const g=await read(page);
    assert.ok(g.staff.some(s=>s.role===role&&s.roomId===g.rooms.find(r=>r.type===type).id));
    result.steps.push("assign-"+role);
  }
  try{
    await page.goto(url.href,{waitUntil:"domcontentloaded"});
    await page.getByTestId("menu-new-game").click();
    if(expanded){
      await page.getByRole("button",{name:"Inizia da L’officina",exact:true}).click();
      assert.equal((await read(page)).scenario.id,"officina");
    }else{
      await page.getByTestId("foundation-customize").click();
      await page.getByRole("button",{name:"Apri il campus",exact:true}).click();
      assert.equal((await read(page)).scenario,undefined);
    }
    const marketSeed=(await read(page)).marketSeed;
    assert.ok(Number.isSafeInteger(marketSeed)&&marketSeed>=0&&marketSeed<=0xffffffff,"new game needs its own market");
    await checkScene(page);
    if(!expanded){const legacy=await read(page);assert.equal(legacy.layoutVersion??1,1);assert.equal(legacy.tiles.length,16);assert.ok(legacy.tiles.every(r=>r.length===20));}
    if(expanded){
      const initial=await read(page);
      assert.equal(initial.layoutVersion,2);
      assert.equal(initial.tiles.length,24);assert.ok(initial.tiles.every(r=>r.length===32));
      await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.campus?.cols===32&&s.campus.rows===24;});
      await revealTools(page);
      await page.getByRole("button",{name:"Panoramica terreni",exact:true}).click();
      await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.camera?.moving===false&&s.camera.zoom>60&&Math.abs(s.camera.x)<.1&&Math.abs(s.camera.z)<.1;});
      result.overview=JSON.parse(await page.getByTestId("campus-scene").locator("canvas").getAttribute("data-render-stats"));
      assert.ok(result.overview.calls<900,"expanded terrain must not render each locked cell separately: "+result.overview.calls);
      await snap("expanded-overview");
      const land=await openLand("logistica");
      assert.ok(await land.getByTestId("buy-parcel").isDisabled());
      assert.equal(await land.getByTestId("parcel-select-fondazione").getAttribute("data-state"),"owned");
      await land.getByTestId("parcel-select-scienza").click();
      assert.equal(await land.getAttribute("data-parcel"),"scienza");
      assert.ok(await land.getByTestId("buy-parcel").isDisabled());
      await land.getByTestId("parcel-select-logistica").click();
      assert.equal(await land.getAttribute("data-parcel"),"logistica");
      assert.equal((await read(page)).cash,initial.cash);
      await snap("expanded-land-locked");
      await page.getByTestId("campus-inspector").getByRole("button",{name:"Chiudi",exact:true}).click();
      await revealTools(page);
      await page.getByRole("button",{name:"Ricentra vista 3D",exact:true}).click();
      await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.camera?.moving===false&&s.camera.zoom<60;});
      assert.equal(await page.getByRole("button",{name:"Vista 2D",exact:true}).count(),0,"legacy 2D map toggle must be removed");
      await checkScene(page);
      result.steps.push("expanded-overview","3d-only-no-2d-toggle");
    }
    const crest=page.locator(".aurelia-crest img");
    await crest.waitFor({state:"visible"});
    await page.waitForFunction(()=>{const img=document.querySelector(".aurelia-crest img");return img?.complete&&img.naturalWidth>0&&img.naturalHeight>0;});
    result.steps.push("crest-image-loaded");
    const initialAgents=await checkStaffAgents(page);
    assert.equal((await read(page)).stats.batches,0);
    result.initialLayout=await checkLayout(page,name+" initial");
    await snap("01-new-campus");
    await page.getByRole("button",{name:"Guida e risorse"}).click();
    await page.getByTestId("guide-visibility").click();
    assert.equal((await read(page)).guideHidden,true);
    assert.equal(await page.getByTestId("campus-next-action").count(),0);
    await page.getByRole("button",{name:"Guida e risorse"}).click();
    await page.getByTestId("guide-visibility").click();
    assert.equal((await read(page)).guideHidden,false);
    result.steps.push("guide-hide-reopen");
    await build("pilot");
    await equip("pilot","reattore");
    await assign("operator","pilot");
    const assignedAgents=await checkStaffAgents(page);
    for(const a of initialAgents)assert.equal(assignedAgents.find(r=>r.id===a.id)?.meshId,a.meshId,"staff mesh must survive room construction and assignment");
    for(const a of initialAgents){
      assert.equal(a.rigVersion,13,"updated rig must be rendered");
      assert.ok(a.identity?.skin&&a.identity?.hair&&a.identity?.body&&a.identity?.face,"rendered staff identity must exist");
      assert.deepEqual(assignedAgents.find(r=>r.id===a.id)?.identity,a.identity,"identity survives room/attire changes");
    }
    result.steps.push("persistent-staff-agents");
    await build("qc");
    await equip("qc","bilancia");
    await next();
    await staffManagement();
    await page.getByTestId("hire-qa").first().click();
    await page.getByTestId("confirm-campus-action").click();
    assert.ok((await read(page)).staff.some(s=>s.role==="qa"));
    result.steps.push("hire-qa");
    await assign("qa","qc");
    await page.getByTestId("campus-inspector").getByTestId("unassign-qa").click();
    assert.equal((await read(page)).staff.some(s=>s.role==="qa"&&s.roomId),false);
    await assign("qa","qc");
    await checkStaffAgents(page);
    result.steps.push("qc-recovery");
    await next();
    const board=page.getByTestId("contracts-console");
    await board.waitFor({state:"visible"});
    assert.equal(await board.getAttribute("data-view"),"board");
    const token=board.getByTestId("board-offer").filter({hasText:"Primo ordine"}).first();
    const offerId=await token.getAttribute("data-offer-id");
    assert.ok(offerId,"introductory order id missing");
    const drawer=board.getByTestId("contract-board-drawer");
    assert.equal(await drawer.getByTestId("offer-pilota").getAttribute("data-offer-id"),offerId);
    await drawer.getByTestId("compare-offers").click();
    await drawer.waitFor({state:"detached"});
    const other=board.getByTestId("board-offer").nth(1);
    await other.click();
    await drawer.getByTestId("lose-first-order").waitFor();
    await page.keyboard.press("Escape");
    assert.ok((await read(page)).offers.some(o=>o.id===offerId));
    await token.click();
    const offer=board.getByTestId("contract-board-drawer").getByTestId("offer-pilota");
    await offer.getByTestId("contract-readiness").getByText("Pronto da accettare",{exact:true}).waitFor({state:"visible"});
    await offer.getByTestId("sign-offer").click();
    await board.getByTestId("contract-arrival").waitFor({state:"visible"});
    assert.match(await board.getByTestId("contract-arrival").innerText(),/In coda|Produzione|Controllo qualità/);
    assert.ok((await read(page)).jobs.some(j=>j.id===offerId));
    await board.getByTestId("board-job").and(page.locator(`[data-job-id="${offerId}"]`)).waitFor({state:"visible"});
    result.steps.push("sign-order","board-order-visible");
    await board.getByTestId("board-lines").click();
    const dispatch=board.getByTestId("contract-dispatch");
    await dispatch.getByTestId("dispatch-job-select").selectOption(offerId);
    const line=dispatch.getByTestId("dispatch-line").filter({has:page.getByTestId("dispatch-pin").filter({hasText:"Usa solo questa linea"})}).first();
    const roomId=await line.getAttribute("data-room-id");
    assert.ok(roomId,"compatible line missing");
    await line.getByTestId("dispatch-pin").click();
    assert.equal((await read(page)).jobs.find(j=>j.id===offerId)?.prefer,roomId);
    await dispatch.getByTestId("dispatch-auto").click();
    assert.equal((await read(page)).jobs.find(j=>j.id===offerId)?.prefer??null,null);
    await page.keyboard.press("Escape");
    result.steps.push("dispatch-pin-and-clear");
    await board.getByRole("button",{name:"Gestione",exact:true}).click();
    await page.getByTestId("production-overview").getByText("Ordini in coda",{exact:true}).waitFor({state:"visible"});
    await page.getByTestId("production-overview").getByText("Nessun ordine bloccato.",{exact:true}).waitFor({state:"visible"});
    result.steps.push("production-overview");
    await snap("02-order");
    // On a slow software renderer, checking the scene while running at 4×
    // can finish the lot before the test has even tried to pause it.
    await next();
    await page.getByRole("button",{name:"Metti in pausa",exact:true}).click();
    await checkScene(page);
    const paused = await read(page);
    const pausedWeek = paused.week;
    assert.equal(paused.stats.batches,0,"pause the first order before delivery");
    const speed = page.getByTestId("simulation-speed");
    await speed.click();
    await speed.click();
    assert.equal(await speed.getAttribute("aria-label"),"Velocità 4×");
    await page.waitForTimeout(2800);
    assert.equal((await read(page)).week,pausedWeek,"paused clock cannot advance");
    result.steps.push("pause");
    await page.getByRole("button",{name:"Staff",exact:true}).click();
    await staffManagement();
    await page.getByTestId("staff-qa").getByRole("button",{name:"Panchina",exact:true}).click();
    for(let i=0;i<4;i++)await page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
    const held=await read(page);
    assert.equal(held.stats.batches,0,"no payout without staffed QC");
    assert.equal(held.jobs.find(j=>j.id===offerId).step,"rilascio");
    await assign("qa","qc");
    result.steps.push("held-lot-recovered");
    await next();
    const deliveryFeedback=page.getByTestId("campus-feedback").filter({hasText:"Lotto consegnato"});
    await deliveryFeedback.waitFor({state:"visible",timeout:60000});
    assert.equal(await deliveryFeedback.getAttribute("data-kind"),"delivery");
    assert.ok((await deliveryFeedback.locator(".aurelia-feedback-detail").innerText()).includes("Incassati +"));
    assert.equal(await deliveryFeedback.getAttribute("data-milestone"),"first-delivery");
    let g=await read(page);
    const firstReport=g.productionReport;
    assert.ok(firstReport.deliveries.length>0);
    const clientReceipt=await deliveryFeedback.getByTestId("first-delivery-client").innerText();
    assert.ok(clientReceipt.includes("Settimana "+firstReport.week));
    for(const d of firstReport.deliveries)assert.ok(clientReceipt.includes(d.client));
    await snap("03-first-delivery-certificate");
    await deliveryFeedback.getByTestId("first-delivery-growth").click();
    await page.getByTestId("first-improvements").waitFor({state:"visible"});
    assert.equal((await read(page)).cash,g.cash,"opening growth must not purchase anything");
    assert.equal((await read(page)).week,g.week,"opening growth must not advance time");
    await page.getByRole("button",{name:"Chiudi guida",exact:true}).click();
    assert.equal(await page.locator('[data-milestone="first-delivery"]').count(),0);
    await page.getByRole("button",{name:"Fai scorrere le settimane",exact:true}).waitFor({state:"visible",timeout:5000});
    assert.ok(g.stats.batches>0,"first lot must be delivered through UI");
    assert.ok(g.lastWeekSummary.transactions.some(x=>x.kind==="batches"&&x.amount>0),"lot pays immediately");
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
    assert.ok([g.api,g.solvent,g.eccipient,g.vials].every(n=>n>=0));
    result.steps.push("first-payout","delivery-feedback","first-delivery-auto-pause");
    result.firstPayoutWeek=g.week;
    result.batches=g.stats.batches;
    result.cash=g.cash;
    await page.getByRole("button",{name:"Contratti",exact:true}).click();
    const deliveryBoard=page.getByTestId("contracts-console");
    if(await deliveryBoard.getAttribute("data-view")==="management")await deliveryBoard.getByRole("button",{name:"Torna alla bacheca",exact:true}).click();
    // After the first release the narrow board keeps the receipt instead of
    // duplicating the report shortcut above the offers.
    const receipt = deliveryBoard.getByTestId("board-delivery");
    const reportShortcut = deliveryBoard.getByTestId("board-deliveries");
    const compact = name === "mobile" && g.offers.length > 0;
    if (compact) {
      assert.equal(await deliveryBoard.getAttribute("data-choosing-second"), "true");
      assert.equal(await reportShortcut.isVisible(), false);
    }
    const reportTrigger = compact ? receipt : reportShortcut;
    await reportTrigger.click();
    const deliveryDeck=deliveryBoard.getByTestId("contract-deliveries");
    await deliveryDeck.waitFor({state:"visible"});
    const report=g.productionReport;
    assert.ok(report?.deliveries.length>0,"first payout must have a delivery report");
    assert.equal(await deliveryDeck.getByTestId("delivery-ticket").count(),report.deliveries.length);
    assert.equal(Number(await deliveryDeck.getByTestId("delivery-cash").getAttribute("data-amount")),report.deliveries.filter(l=>l.paidNow).reduce((n,l)=>n+l.amount,0));
    assert.equal(Number(await deliveryDeck.getByTestId("delivery-terms").getAttribute("data-amount")),report.deliveries.filter(l=>!l.paidNow).reduce((n,l)=>n+l.amount,0));
    await page.keyboard.press("Escape");
    await deliveryDeck.waitFor({state:"hidden"});
    await page.waitForFunction(el => document.activeElement === el, await reportTrigger.elementHandle());
    result.steps.push("actual-delivery-report");
    await page.getByRole("button",{name:"Campus",exact:true}).click();
    await checkScene(page);
    // The map unmounts while the contracts board is open. The dispatch
    // must still belong to the paid week once the canvas is recreated.
    await page.waitForFunction(week=>{
      const c=document.querySelector('[data-testid="campus-scene"] canvas');
      return JSON.parse(c?.dataset.renderStats||"{}").avenue?.lastWeek===week;
    },firstReport.week,{timeout:30000});
    result.steps.push("gate-dispatch-after-contracts");
    await snap("03-first-payout");
    await next();
    await page.getByTestId("first-improvements").waitFor({state:"visible"});
    const improvement=name==="desktop"?"speed":"quality";
    await snap("04-first-choice");
    await page.getByTestId("first-upgrade-"+improvement).click();
    g=await read(page);
    assert.equal(g.firstImprovement,improvement);
    assert.ok(g.rooms.some(r=>r.slots.some(s=>improvement==="speed"?s.item?.defId==="filtro-pilota":s.item?.defId==="bilancia"&&s.item.level===2)));
    result.steps.push("upgrade-"+improvement);
    await page.getByRole("button",{name:"Tecnologie",exact:true}).click();
    const atlas=page.getByTestId("technology-console");
    await atlas.getByRole("group",{name:"Vista tecnologie"}).getByRole("button",{name:"Catalogo",exact:true}).click();
    await page.getByTestId("unlock-research").click();
    assert.ok((await read(page)).tech.includes("scoperta"));
    await page.getByTestId("research-priority-knowledge").click();
    g=await read(page);
    assert.equal(g.researchPriority,"knowledge");
    await snap("05-research");
    result.steps.push("research-unlock","research-priority");
    await page.getByRole("button",{name:"Campus",exact:true}).click();
    if(expanded)await page.reload({waitUntil:"domcontentloaded"});
    else{
      // The public default must not reinterpret a historical 20×16 save.
      const publicUrl=new URL(url);publicUrl.searchParams.delete("campus");
      await page.goto(publicUrl.href,{waitUntil:"domcontentloaded"});
    }
    await checkScene(page);
    await checkStaffAgents(page);
    const restored=await read(page);
    assert.equal(restored.marketSeed,marketSeed,"reload keeps the original market");
    assert.equal(restored.layoutVersion??1,expanded?2:1);
    assert.equal(restored.tiles.length,expanded?24:16);
    assert.deepEqual(restored.owned,g.owned);
    assert.deepEqual(restored.rooms.map(r=>[r.id,r.c,r.r,r.w,r.h]),g.rooms.map(r=>[r.id,r.c,r.r,r.w,r.h]));
    assert.equal(restored.cash,g.cash);
    assert.equal(restored.stats.batches,g.stats.batches);
    assert.equal(restored.week,g.week);
    assert.equal(restored.jobs.length,g.jobs.length);
    assert.equal(restored.firstImprovement,g.firstImprovement);
    assert.equal(await page.locator('[data-milestone="first-delivery"]').count(),0,"saved milestone must not replay");
    assert.equal(restored.researchPriority,"knowledge");
    assert.ok(restored.tech.includes("scoperta"));
    result.arrivedStaff=await checkArrivedStaffStances(page);
    result.steps.push("reload","arrived-staff-clear-of-equipment");
    await snap("06-staff-stance");
    if(expanded){
      assert.equal(restored.layoutVersion,2);assert.equal(restored.tiles.length,24);
      const land=await openLand("logistica");
      assert.ok(await land.getByTestId("buy-parcel").isEnabled());
      await snap("expanded-land-ready");
      await land.getByTestId("buy-parcel").click();
      await page.getByTestId("campus-confirm").waitFor();
      assert.equal((await read(page)).cash,restored.cash);
      assert.ok(!(await read(page)).owned.includes("logistica"));
      await page.getByTestId("confirm-campus-action").click();
      const purchased=await read(page);
      assert.ok(purchased.owned.includes("logistica"));
      assert.equal(purchased.pendingCash.filter(e=>e.kind==="capex").at(-1).amount,-120000);
      assert.equal(purchased.week,restored.week);
      await page.reload({waitUntil:"domcontentloaded"});
      await checkScene(page);
      assert.ok((await read(page)).owned.includes("logistica"));
      result.steps.push("land-requirements","land-purchased","land-save-reload");
      // The room was built through the real construction UI; grant only the
      // research prerequisite in this isolated post-delivery test fixture.
      const qcFixture=await read(page),qc=qcFixture.rooms.find(r=>r.type==="qc"),qa=qcFixture.staff.find(s=>s.role==="qa"&&s.roomId===qc.id);
      assert.equal(qc.w*qc.h,12);assert.ok(qcFixture.stats.batches>0&&qa);
      for(const tech of ["gmp","analitica"])if(!qcFixture.tech.includes(tech))qcFixture.tech.push(tech);
      await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:saveKey,value:qcFixture});
      await page.reload({waitUntil:"domcontentloaded"});await checkScene(page);
      await page.getByRole("button",{name:"Staff",exact:true}).click();
      await staffManagement();
      await page.getByTestId("staff-qa").getByTestId("inspect-staff-"+qa.id).click();
      await page.getByTestId("staff-inspector-room").click();
      const qi=page.getByTestId("campus-inspector");
      await qi.getByTestId("jump-room-equipment-section").click();
      const qlayout=qi.getByTestId("qc-capacity-dossier");
      assert.ok(await qlayout.isVisible());
      await qi.getByTestId("gear-slot-0").click();
      await qi.getByTestId("start-equipment-move").click();
      const edit=qi.getByTestId("equipment-layout-editor"),plan=edit.locator("svg.aurelia-equipment-plan");
      await edit.getByTestId("toggle-placement-plan").click();
      await plan.waitFor();
      const tapQC=async(x,z)=>{await plan.scrollIntoViewIfNeeded();const p=await plan.evaluate((el,p)=>{const a=new DOMPoint(p.x,p.z).matrixTransform(el.getScreenCTM());return {x:a.x,y:a.y};},{x,z});await page.mouse.click(p.x,p.y);};
      await tapQC(4.8,3.6);
      await edit.getByTestId("rotate-equipment").click();
      assert.equal(await edit.getAttribute("data-valid"),"true");
      await edit.getByTestId("confirm-equipment-move").click();
      const beforeQC=await read(page);
      await qlayout.getByTestId("enable-qc-capacity").click();
      const activated=await read(page),qr=activated.rooms.find(r=>r.id===qc.id);
      assert.equal(qr.qcFlexibleStations,true);assert.equal(qr.slots.length,4);
      assert.equal(activated.cash,beforeQC.cash);assert.equal(activated.week,beforeQC.week);
      assert.deepEqual(qr.slots[0],beforeQC.rooms.find(r=>r.id===qc.id).slots[0]);
      await qi.getByTestId("gear-slot-1").click();
      await qi.getByTestId("install-gear-bilancia").click();
      await qi.getByTestId("place-gear-manually").click();
      await edit.getByTestId("toggle-placement-plan").click();
      await plan.waitFor();
      await tapQC(7.2,5.7);
      assert.equal(await edit.getAttribute("data-valid"),"true");
      assert.equal((await read(page)).cash,activated.cash);
      await edit.getByTestId("confirm-equipment-move").click();
      const upgraded=await read(page);
      assert.equal(upgraded.cash,activated.cash-12000);
      assert.equal(upgraded.week,activated.week);
      assert.equal(upgraded.rooms.find(r=>r.id===qc.id).slots.filter(s=>s.item?.defId==="bilancia").length,2);
      await page.waitForFunction(id=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.manualEquipment||"[]").some(o=>o.roomId===id&&o.index===1&&Math.abs(o.floorPose.x-7.2)<.01),qc.id,{timeout:60000});
      await snap("large-qc-two-benches");
      await qi.getByTestId("jump-room-development-section").click();
      const expand=qi.getByTestId("expand-furnished-room");
      assert.ok(await expand.isEnabled(),"furnished QC can expand without resetting gear");
      await expand.click();
      const grown=await read(page),oldQc=upgraded.rooms.find(r=>r.id===qc.id),newQc=grown.rooms.find(r=>r.id===qc.id);
      assert.equal(newQc.w,oldQc.w+1);assert.deepEqual(newQc.slots,oldQc.slots);
      assert.equal(grown.cash,upgraded.cash-31500);assert.equal(grown.week,upgraded.week);
      await snap("furnished-qc-expanded");
      result.steps.push("furnished-qc-expanded-without-reset");
      await qi.getByTestId("jump-room-layout-section").click();
      const resize=qi.getByTestId("room-resize-editor");
      await resize.getByRole("button",{name:"Ridimensiona perimetro"}).click();
      // Test the actual world-space handle rather than relying exclusively on panel controls.
      const resizeCanvas=page.getByTestId("campus-scene").locator("canvas");
      await revealTools(page);
      await page.getByRole("button",{name:"Inquadra stanza 3D",exact:true}).click();
      await waitCameraSettled(page, qc.id, "roomResizeHandles", 4);
      const handles=await resizeCanvas.evaluate(el=>JSON.parse(el.dataset.roomResizeHandles||"[]"));
      const east=handles.find(h=>h.edge==="E"),west=handles.find(h=>h.edge==="W"),bounds=await resizeCanvas.boundingBox();
      assert.ok(east&&west&&bounds);
      const start={x:bounds.x+east.x,y:bounds.y+east.y};
      const end={x:start.x+(west.x-east.x)/newQc.w,y:start.y+(west.y-east.y)/newQc.w};
      // Both camera profiles must expose the handle itself. Use actual touch events on mobile.
      assert.equal(await resizeCanvas.evaluate((el,p)=>document.elementFromPoint(p.x,p.y)===el,start),true,"focused resize handle must be exposed");
      if(name==="mobile"){
        const cdp=await context.newCDPSession(page);
        try{
          await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});
          for(let i=1;i<=5;i++)await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:start.x+(end.x-start.x)*i/5,y:start.y+(end.y-start.y)*i/5}]});
          await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        }finally{await cdp.detach();}
      }else{
        await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:5});await page.mouse.up();
      }
      await page.waitForFunction(({id,w})=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.roomResizePreview||"{}");return p.roomId===id&&p.w===w&&p.valid===true;},{id:qc.id,w:oldQc.w},{timeout:20000});
      assert.equal((await read(page)).cash,grown.cash,"scene drag is not a transaction");
      assert.deepEqual((await read(page)).rooms.find(r=>r.id===qc.id),newQc);
      await resize.getByRole("button",{name:"Ripristina",exact:true}).click();
      await page.waitForFunction(w=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.roomResizePreview||"{}").w===w,newQc.w);
      await resize.getByTestId("resize-E-minus").click();
      await page.waitForFunction(w=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.roomResizePreview||"{}").w===w,oldQc.w);
      result.steps.push("scene-wall-drag-"+name,"scene-inspector-resize-synchronized");
      assert.equal((await read(page)).cash,grown.cash,"draft is not a transaction");
      await snap("qc-resize-preview");
      const confirmResize=resize.getByTestId("confirm-room-resize");
      assert.ok(await confirmResize.isEnabled(),"previous furnished footprint must remain valid");
      await confirmResize.click();
      await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.roomResizePreview);
      const resized=await read(page),resizedQC=resized.rooms.find(r=>r.id===qc.id);
      assert.equal(resizedQC.w,oldQc.w);assert.equal(resizedQC.h,oldQc.h);
      assert.deepEqual(resizedQC.slots,newQc.slots);assert.equal(resizedQC.expanded,true);
      assert.equal(resized.cash,grown.cash);assert.equal(resized.week,grown.week);
      await snap("qc-resize-confirmed");
      result.steps.push("furnished-qc-resize-confirmed");
      await page.reload({waitUntil:"domcontentloaded"});await checkScene(page);
      const qcReload=(await read(page)).rooms.find(r=>r.id===qc.id);
      assert.equal(qcReload.qcFlexibleStations,true);assert.equal(qcReload.slots.length,4);assert.equal(qcReload.slots[1].item.defId,"bilancia");
      result.steps.push("qc-capacity-activated","qc-double-bench-purchase","qc-capacity-save-reload");

      // Compatibility fixture only: the player-facing placement transaction is a later gate.
      const positioned=await read(page),pilot=positioned.rooms.find(r=>r.type==="pilot"),item=pilot.slots[0].item;
      assert.equal(item.defId,"reattore");item.floorPose={x:4.8,z:3.6,turn:1};
      await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:saveKey,value:positioned});
      await page.reload({waitUntil:"domcontentloaded"});await checkScene(page);
      await page.waitForFunction(({id,x,z})=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const objects=JSON.parse(c?.dataset.manualEquipment||"[]");return objects.some(o=>o.roomId===id&&o.index===0&&Math.abs(o.localX-x)<.001&&Math.abs(o.localZ-z)<.001&&Math.abs(o.yaw+Math.PI/2)<.001);},{id:pilot.id,x:4.8-pilot.w*1.2,z:3.6-pilot.h*1.2},{timeout:60000});
      assert.deepEqual((await read(page)).rooms.find(r=>r.id===pilot.id).slots[0].item.floorPose,item.floorPose);
      await snap("equipment-pose-fixture");
      result.steps.push("stored-equipment-pose-rendered");
      // Isolated running-path fixture, after the normal first-lot flow.
      // Set an arriving operator and a reserved multi-lot production order.
      const walking=await read(page),worker=walking.staff.find(s=>s.role==="operator"&&s.roomId===pilot.id),hq=walking.rooms.find(r=>r.type==="hq");
      assert.ok(worker&&hq);
      const offer=walking.offers.find(o=>o.tier==="pilota")??walking.offers[0];
      assert.ok(offer);
      walking.jobs=[{...offer,id:"fixture-running-manual-layout",tier:"pilota",intro:false,batches:5,status:"active",done:0,roomId:pilot.id,prefer:pilot.id,progress:0,due:walking.week+50,scrap:0,lateHit:false,penalScrap:false,step:"reazione",materialsReserved:true}];
      walking.staffMotion[worker.id]={cell:{c:hq.c,r:hq.r},target:null,state:"idle",remaining:[],traversed:[{c:hq.c,r:hq.r}]};
      await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:saveKey,value:walking});
      // Only this synthetic last trip uses a controlled browser clock. A slow
      // software GPU must not consume several production weeks during one walk.
      const {load}=await import("./aurelia-test-loader.mjs");
      const weekMs=load("src/tycoon/balance.ts").BALANCE.session.weekMs;
      await page.clock.install();
      await page.reload({waitUntil:"domcontentloaded"});await checkScene(page);
      await page.waitForFunction(id=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffAgents||"[]").some(a=>a.id===id&&a.pose==="walking"),worker.id,{timeout:30000});
      // The final approach can begin and end between Playwright round trips.
      // Observe before Play and validate the same sample that satisfied the wait.
      const sample=await page.getByTestId("campus-scene").locator("canvas").evaluateHandle((canvas,id)=>{
        const state={agent:null};
        const observer=new MutationObserver(()=>{
          const a=JSON.parse(canvas.dataset.staffAgents||"[]").find(row=>row.id===id);
          const route=a?.localWalk?.route;
          if(a?.stationIndex==null||!route||route.length<2)return;
          const distance=Math.hypot(route[0].x-route.at(-1).x,route[0].z-route.at(-1).z);
          if(!Number.isFinite(distance)||distance<=.1)return;
          state.agent=a;
          observer.disconnect();
        });
        observer.observe(canvas,{attributes:true,attributeFilter:["data-staff-agents"]});
        return state;
      },worker.id);
      await page.getByRole("button",{name:"Fai scorrere le settimane",exact:true}).click({timeout:60000});
      // Let the first weekly timer fire, then advance real RAF callbacks in
      // bounded steps. Stay inside that shift, including at desktop resolution.
      await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+weekMs+50));
      for(let elapsed=0;elapsed<weekMs-200;elapsed+=200){
        await page.clock.fastForward(200);
        result.runningInteriorRoute=await sample.evaluate(state=>state.agent);
        if(result.runningInteriorRoute)break;
      }
      await sample.dispose();
      assert.equal((await read(page)).week,walking.week+1,"the reserved shift must still be the first");
      assert.ok(result.runningInteriorRoute,"no non-trivial station approach during the reserved shift");
      assert.equal(result.runningInteriorRoute.roomId,pilot.id);
      const waypoints=result.runningInteriorRoute.localWalk.route;
      assert.ok(waypoints.every((p,i)=>!i||Math.abs(p.x-waypoints[i-1].x)<1e-6||Math.abs(p.z-waypoints[i-1].z)<1e-6||waypoints.length===2),"path turns remain orthogonal");
      if(await page.getByRole("button",{name:"Metti in pausa",exact:true}).count())await page.getByRole("button",{name:"Metti in pausa",exact:true}).click();
      await page.clock.resume();
      result.steps.push("manual-room-running-station-approach");
      await snap("manual-room-running-staff");
      assert.deepEqual(errors,[],"uncaught expanded browser errors");
      result.completed=true;console.log("AURELIA_EXPANDED_BROWSER",JSON.stringify(result));return result;
    }
    // Real UI welfare purchases; only the energy test fixture below changes saved values.
    await page.getByRole("button",{name:"Staff",exact:true}).click();
    await staffManagement();
    await page.getByTestId("staff-needs").first().waitFor({state:"visible"});
    const welfarePanel=page.getByTestId("staff-comfort");
    const openWelfarePanel=async()=>{
      await welfarePanel.waitFor({state:"visible"});
      if(await welfarePanel.getAttribute("open")===null)await welfarePanel.locator("summary").click();
      await welfarePanel.getByTestId("welfare-metrics").waitFor({state:"visible"});
    };
    await openWelfarePanel();
    await page.getByTestId("staff-console").getByRole("button",{name:"Torna alla squadra",exact:true}).click();
    await page.getByTestId("personnel-welfare").click();
    const preferred=name==="desktop"?"lounge":"canteen";
    const type=await page.getByTestId("welfare-deck-build-"+preferred).isEnabled()?preferred:"lounge";
    const shortcut=page.getByTestId("welfare-deck-build-"+type);
    assert.ok(await shortcut.isEnabled(),"starter campus must have a connected welfare site");
    await shortcut.click();
    const welfareInspector=page.getByTestId("campus-inspector");
    await welfareInspector.getByRole("button",{name:/^Stanza/}).click();
    await welfareInspector.getByTestId("build-room-"+type).click();
    await welfareInspector.getByTestId("confirm-room-build").click();
    const welfareRoom=(await read(page)).rooms.find(r=>r.type===type);
    assert.ok(welfareRoom);
    const openWelfare=async()=>{
      await page.getByRole("button",{name:"Staff",exact:true}).click();
      const staff=page.getByTestId("staff-console");
      if(await staff.getAttribute("data-view")==="management")await staff.getByRole("button",{name:"Torna alla squadra",exact:true}).click();
      if(await staff.getAttribute("data-view")==="deck")await staff.getByTestId("personnel-welfare").click();
      await staff.getByTestId("welfare-deck-room-"+welfareRoom.id).click();
      await welfareInspector.getByTestId("welfare-service").waitFor({state:"visible"});
    };
    for(const [index,id] of (type==="lounge"?["divano","caffe"]:["tavolo-mensa","bancone-mensa"]).entries()){
      await openWelfare();
      await welfareInspector.getByTestId("gear-slot-"+index).click();
      await welfareInspector.getByTestId("install-gear-"+id).click();
      await welfareInspector.getByTestId("confirm-gear-install").click();
      assert.equal((await read(page)).rooms.find(r=>r.id===welfareRoom.id).slots[index].item.defId,id);
    }
    await openWelfare();
    await snap("welfare-furnished");
    result.steps.push("welfare-purchase-"+type,"welfare-equipment","staff-needs");
    result.finalLayout=await checkLayout(page,name+" reload");
    if(name==="mobile"){
      await page.setViewportSize({width:844,height:390});
      await checkScene(page);
      result.landscapeLayout=await checkLayout(page,"landscape");
      await snap("04-landscape");
    }
    // Isolated fixture in this test context: replay a new arrival via a manual,
    // paused week without relying on the continuous animation loop.
    const arrival=await read(page),operator=arrival.staff.find(s=>s.role==="operator"&&s.roomId);
    const hq=arrival.rooms.find(r=>r.type==="hq");
    assert.ok(operator&&hq);
    arrival.staffMotion[operator.id]={cell:{c:hq.c,r:hq.r},target:null,state:"idle",remaining:[],traversed:[{c:hq.c,r:hq.r}]};
    await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:saveKey,value:arrival});
    await page.reload({waitUntil:"domcontentloaded"});
    await checkScene(page);
    // normalize() replans motion in memory; localStorage is not rewritten on load.
    // Read the actual renderer snapshot before a command commits the normalized game.
    await page.waitForFunction(id=>{
      const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
      return JSON.parse(canvas?.dataset.staffAgents||"[]").some(a=>a.id===id&&a.pose==="walking");
    },operator.id,{timeout:15000});
    const beforeArrival=await checkStaffAgents(page);
    assert.equal(beforeArrival.find(a=>a.id===operator.id).physicalRoomId,hq.id,"assignment alone cannot teleport operator");
    await page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
    await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)||"null")?.staffMotion?.[id]?.state==="arrived",{key:saveKey,id:operator.id});
    await checkArrivedStaffStances(page);
    await snap("07-paused-arrival");
    result.steps.push("paused-week-staff-arrival-visible");
    // Select the same employee from roster, focus on the actual 3D model,
    // close the inspector, and select again by a real canvas pointer.
    await page.getByRole("button",{name:"Staff",exact:true}).click();
    const personnel=page.getByTestId("staff-console");
    if(await personnel.getAttribute("data-view")==="management")await personnel.getByRole("button",{name:"Torna alla squadra",exact:true}).click();
    await personnel.getByTestId("personnel-token-"+operator.id).click();
    await personnel.getByTestId("personnel-dossier").getByRole("button",{name:"Inquadra nel campus",exact:true}).click();
    const staffSheet=page.getByTestId("staff-inspector");
    await staffSheet.waitFor({state:"visible"});
    assert.equal(await staffSheet.getAttribute("data-staff-id"),operator.id);
    const selectedState=await read(page);
    const selectedPerson=selectedState.staff.find(s=>s.id===operator.id);
    const selectedPosition=selectedState.staffMotion?.[operator.id]?.cell;
    assert.ok(selectedPosition,"arrived worker must have a recorded position");
    const actualRoom=selectedState.tiles[selectedPosition.r]?.[selectedPosition.c]?.roomId??"";
    assert.equal(await staffSheet.getByTestId("staff-physical-room").getAttribute("data-room-id"),actualRoom);
    assert.equal(await staffSheet.getByTestId("staff-assigned-room").getAttribute("data-room-id"),selectedPerson.roomId??"");
    assert.equal(await staffSheet.getByTestId("staff-context-hero").getByTestId("personnel-portrait-"+operator.id).count(),1);
    result.steps.push("staff-roster-inspection","staff-context-location");
    const staffCanvas=page.getByTestId("campus-scene").locator("canvas");
    await page.waitForFunction(id=>document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.selectedStaff===id,operator.id);
    await page.waitForFunction(id=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.camera?.focusedStaffId===id&&s.camera.moving===false&&!!s.camera.safeRect;},operator.id,{timeout:15000});
    const beforeFocus=JSON.parse(await staffCanvas.getAttribute("data-render-stats")||"{}").frames??0;
    await revealTools(page);
    await page.getByRole("button",{name:"Inquadra dipendente 3D",exact:true}).click();
    await page.waitForFunction(before=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.frames>before&&s.camera?.moving===false;},beforeFocus);
    const framing=JSON.parse(await staffCanvas.getAttribute("data-staff-framing")||"null");
    assert.ok(framing?.id===operator.id&&Number.isFinite(framing.headToGroundPx)&&framing.headToGroundPx>0,"focused character must have measurable screen size");
    result.staffFraming={beforeRotation:framing};
    const focusAngle=JSON.parse(await staffCanvas.getAttribute("data-render-stats")||"{}").camera.angle;
    await revealTools(page);
    await page.getByRole("button",{name:"Ruota 3D a destra",exact:true}).click();
    await page.waitForFunction(({id,angle})=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.camera?.focusedStaffId===id&&s.camera.moving===false&&Math.abs(Math.cos(s.camera.angle-angle))<.05&&!!s.camera.safeRect;},{id:operator.id,angle:focusAngle},{timeout:15000});
    const rotatedFraming=JSON.parse(await staffCanvas.getAttribute("data-staff-framing")||"null");
    assert.ok(rotatedFraming?.id===operator.id&&rotatedFraming.headToGroundPx>0);
    result.staffFraming.afterRotation=rotatedFraming;
    await snap("07b-character-focus");
    const statusBadges=JSON.parse(await staffCanvas.getAttribute("data-staff-status-badges")||"[]");
    assert.equal(statusBadges.length,1,"normal map shows only the selected staff status");
    assert.equal(statusBadges[0].id,operator.id);
    assert.ok(["walking","blocked","idle","waiting","ready","working","support","resting"].includes(statusBadges[0].pose));
    assert.ok(Number.isFinite(statusBadges[0].x)&&Number.isFinite(statusBadges[0].y));
    result.steps.push("staff-selection-focus","staff-focus-rotation","staff-world-status");
    await page.getByRole("button",{name:"Chiudi scheda",exact:true}).click();
    await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');return !c?.dataset.selectedStaff&&JSON.parse(c?.dataset.renderStats||"{}").camera?.focusedStaffId===null;});
    await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffStatusBadges||"[]").length===0);
    // A real worker may be occluded at the original camera angle. Try the
    // displayed head/chest/marker and rotate the camera if none is visible.
    // Success still requires a genuine pointer selection of this exact ID.
    result.staffPickAttempts=[];
    for(let view=0;view<4&&!await staffSheet.isVisible();view++){
      if(view>0){
        const prior=JSON.parse(await staffCanvas.getAttribute("data-render-stats")||"{}").frames??0;
        await page.keyboard.press("e");
        await page.waitForFunction(before=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.frames>before&&s.camera?.moving===false;},prior);
      }
      for(const kind of ["head","chest","marker"]){
        const point=await staffCanvas.evaluate((c,{id,kind})=>JSON.parse(c.dataset.staffTargets||"[]").find(p=>p.id===id&&p.kind===kind),{id:operator.id,kind});
        assert.ok(point&&Number.isFinite(point.x)&&Number.isFinite(point.y));
        const available=await staffCanvas.evaluate((canvas,p)=>{const r=canvas.getBoundingClientRect();return document.elementFromPoint(r.left+p.x,r.top+p.y)===canvas;},point);
        if(!available)continue;
        if(name==="mobile")await staffCanvas.tap({position:{x:point.x,y:point.y}});
        else await staffCanvas.click({position:{x:point.x,y:point.y}});
        result.staffPickAttempts.push({view,kind,point,hit:await staffCanvas.getAttribute("data-last-staff-pick")});
        if(await staffSheet.isVisible()){if(await staffSheet.getAttribute("data-staff-id")===operator.id)break;await page.getByRole("button",{name:"Chiudi scheda",exact:true}).click();}
        else if(await page.getByTestId("campus-inspector").isVisible())await page.getByRole("button",{name:/^Chiudi/}).click();
      }
    }
    await staffSheet.waitFor({state:"visible"});
    assert.equal(await staffSheet.getAttribute("data-staff-id"),operator.id);
    assert.equal(await staffSheet.getByTestId("staff-inspector-pose").count(),1);
    const mapPortrait=staffSheet.getByTestId("personnel-portrait-"+operator.id);
    await page.waitForFunction(id=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const p=document.querySelector('[data-testid="staff-inspector"] [data-testid="personnel-portrait-'+id+'"]');const a=JSON.parse(c?.dataset.staffAgents||"[]").find(a=>a.id===id);return !!a&&!!p&&p.dataset.attire===a.attire&&p.dataset.staffIdentity===JSON.stringify(a.identity);},operator.id,{timeout:15000});
    await mapPortrait.locator("img").waitFor({state:"visible",timeout:20000});
    result.steps.push("staff-portrait-live-identity");
    await checkLayout(page,name+" staff inspector");
    await snap("08-staff-inspector");
    result.steps.push("staff-canvas-picking");
    assert.deepEqual(errors,[],"uncaught browser errors");
    result.completed=true;
    console.log("AURELIA_BROWSER",JSON.stringify(result));
    return result;
  }catch(err){
    result.failure=String(err);
    await snap("failure").catch(()=>{});
    console.error("AURELIA_BROWSER_FAILURE",JSON.stringify(result));
    return result;
  }finally{
    await context.close();
  }
}
try{
  for(const profile of profiles)results.push(await run(profile));
  await writeFile(dir+"/report.json",JSON.stringify(results,null,2));
  assert.ok(results.every(r=>r.completed),"browser flow failed; inspect report and screenshots");
}finally{
  await browser.close();
}

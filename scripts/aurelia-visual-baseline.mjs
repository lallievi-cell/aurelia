import { revealTools } from "./campus-tools.mjs";
// V0.1: independent visual evidence, never a hardware performance certification.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

// Retain the version-1 high-density art fixture coordinates; the default v2 is covered by expanded browser smoke.
const legacyUrl=new URL(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/");legacyUrl.searchParams.set("campus","legacy");const url=legacyUrl.href;
const dir = "test-results/aurelia-visual";
const saveKey = "aurelia-cdmo-v1";
const samplesMs = 3000;
const report = { revision: process.env.AURELIA_REVISION || process.env.GITHUB_SHA || "unknown",
  url, browserMode: "headless Chromium / ANGLE SwiftShader (software GPU, not real-device FPS)",
  samplesMs, profiles: [] };
await mkdir(dir, {recursive:true});
const browser = await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
report.browserVersion=browser.version();
const profiles=[
  {name:"desktop",viewport:{width:1440,height:900},deviceScaleFactor:1},
  {name:"portrait",viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true},
  {name:"landscape",viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true},
];
const read=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||"null"),saveKey);
async function capture(page,result,label){
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor({state:"visible",timeout:60000});
  await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');return c&&c.width>0&&c.height>0;});
  assert.equal(await page.getByText("Accelerazione 3D non disponibile",{exact:true}).count(),0);
  // Let shader compilation and pending layout settle before measuring.
  await page.waitForTimeout(1000);
  const metrics=await page.evaluate(async duration=>{
    const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
    const stage=document.querySelector('[data-testid="game-stage"]');
    if(!canvas||!stage)throw Error("Missing campus canvas or stage");
    const box=canvas.getBoundingClientRect(), sr=stage.getBoundingClientRect();
    const inspector=document.querySelector('[data-testid="campus-inspector"]')?.getBoundingClientRect();
    const clippedArea=r=>Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))*Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));
    const overlap=inspector?Math.max(0,Math.min(innerWidth,box.right,inspector.right)-Math.max(0,box.left,inspector.left))*Math.max(0,Math.min(innerHeight,box.bottom,inspector.bottom)-Math.max(0,box.top,inspector.top)):0;
    const intervals=[];
    await new Promise(resolve=>{
      let first=null,last=null;
      function frame(t){
        if(first===null)first=t;
        if(last!==null)intervals.push(t-last);
        last=t;
        if(t-first>=duration){resolve();return;}
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    const sorted=intervals.slice().sort((a,b)=>a-b);
    const pct=p=>sorted.length?Number(sorted[Math.min(sorted.length-1,Math.ceil(p*sorted.length)-1)].toFixed(2)):null;
    return {viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},canvas:{cssWidth:box.width,cssHeight:box.height,pixelWidth:canvas.width,pixelHeight:canvas.height},
      stageHeight:sr.height,stageWidth:sr.width,canvasViewportShare:clippedArea(box)/(innerWidth*innerHeight),
      canvasShareMinusInspector:Math.max(0,clippedArea(box)-overlap)/(innerWidth*innerHeight),
      overflow:{x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight},
      raf:{count:intervals.length,p50:pct(.50),p95:pct(.95),p99:pct(.99),over33ms:intervals.filter(x=>x>33.33).length}};
  },samplesMs);
  // rAF interval is a responsiveness proxy, not GPU render time or actual device FPS.
  assert.ok(metrics.canvas.cssWidth>0&&metrics.canvas.cssHeight>0);
  assert.ok(metrics.raf.count>0);
  assert.ok(metrics.overflow.x<=2&&metrics.overflow.y<=2,"Page overflow: "+JSON.stringify(metrics.overflow));
  const game=await read(page);
  const stats=JSON.parse(await canvas.getAttribute("data-render-stats")||"null");
  assert.ok(stats&&stats.frames>0&&stats.terrainBuilds>=1&&stats.calls>0,"render instrumentation must reflect a drawn scene");
  const agents=JSON.parse(await canvas.getAttribute("data-staff-agents")||"[]");
  assert.ok(agents.length>0&&agents.every(a=>a.rigVersion===13&&a.identity?.skin&&a.identity?.hair&&a.identity?.body&&a.identity?.face&&["walking","blocked","idle","waiting","ready","working","support","resting"].includes(a.rigPose)),"all live staff use the articulated rig");
  assert.ok(stats.roomLabels.visible.length<=stats.roomLabels.total);
  assert.equal(new Set(stats.roomLabels.visible).size,stats.roomLabels.visible.length);
  metrics.renderer=stats;
  const corridorCount=game.tiles.flat().filter(t=>t.corridor&&!t.roomId).length;
  assert.equal(stats.corridors?.modules,corridorCount,"rendered corridor modules follow saved layout");
  assert.equal(stats.corridors.masks.reduce((sum,n)=>sum+n,0),corridorCount,"all modules classified");
  assert.ok(stats.corridors.batches<=7,"corridor architecture is batched");
  assert.ok(stats.corridors.thresholds<=game.rooms.length,"only authoritative room entrances");
  assert.equal(stats.roomEnvelopes?.length,game.rooms.length,"live room envelope per saved room");
  assert.ok(stats.roomEnvelopes.every(e=>e.sides===4&&e.cutaways.length===2),"four wall kits with two visible upper walls at diagonal");
  assert.equal(stats.roomEnvelopes.filter(e=>e.door!==null).length,stats.corridors.thresholds,"doors and corridor thresholds agree");
  assert.ok(stats.roomEnvelopes.every(e=>typeof e.character==="string"&&e.detailCount>0),"all live rooms have distinct wall character and flush detail");
  const expectedFamily={hq:"office",meeting:"office",regulatory:"office",lounge:"office",wellness:"office",arcade:"office",hr:"office",cafe:"office",canteen:"office",classroom:"office",warehouse:"logistics",quarantine:"logistics",cold:"logistics",shipping:"logistics",pack:"logistics",pilot:"cleanroom",plant:"cleanroom",sterile:"cleanroom",verification:"research",qc:"research",stability:"research",discovery:"research",preclinical:"research",phase1:"research",phase23:"research",proto:"research",devstudio:"research",automation:"utility",energycenter:"utility",workshop:"utility",power:"utility",water:"utility",gown:"changing"};
  assert.deepEqual(stats.roomEnvelopes.map(e=>e.character).sort(),game.rooms.map(r=>expectedFamily[r.type]).sort(),"room families match actual saved campus at every stage");
  const starterRooms=game.rooms.filter(r=>["hq","warehouse","pilot","qc"].includes(r.type));
  assert.deepEqual(stats.interiors.map(i=>i.roomId).sort(),starterRooms.map(r=>r.id).sort(),"starter interiors attached to live rooms");
  for(const interior of stats.interiors){
    const room=starterRooms.find(r=>r.id===interior.roomId);
    assert.equal(interior.kind,room.type);
    if(interior.placement){
      const b=interior.placement.bounds;
      assert.ok(Math.abs(b.x)+b.width/2<=room.w*1.2-.16+1e-6);
      assert.ok(Math.abs(b.z)+b.depth/2<=room.h*1.2-.16+1e-6);
    }
  }
  assert.ok(stats.interiors.some(i=>i.placement),"at least one safe starter furnishing visible");
  const expectedFloor={hq:"timber",meeting:"timber",regulatory:"timber",lounge:"timber",wellness:"timber",arcade:"terrazzo",hr:"timber",cafe:"terrazzo",canteen:"terrazzo",classroom:"timber",warehouse:"industrial",shipping:"industrial",pack:"industrial",quarantine:"industrial",pilot:"resin",plant:"resin",sterile:"resin",cold:"resin",verification:"terrazzo",qc:"terrazzo",discovery:"terrazzo",preclinical:"terrazzo",stability:"terrazzo",proto:"terrazzo",devstudio:"terrazzo",phase1:"vinyl",phase23:"vinyl",gown:"vinyl",automation:"rubber",energycenter:"rubber",workshop:"rubber",power:"rubber",water:"rubber"};
  assert.deepEqual(stats.floors.map(f=>f.roomId).sort(),game.rooms.map(r=>r.id).sort(),"all live room floors reported");
  for(const f of stats.floors)assert.equal(f.finish,expectedFloor[game.rooms.find(r=>r.id===f.roomId).type],"correct functional floor finish");
  assert.equal(stats.roomSigns.length,game.rooms.length*2,"two architectural signs per room");
  for(const room of game.rooms){
    const signs=stats.roomSigns.filter(s=>s.roomId===room.id);
    assert.equal(signs.length,2);
    assert.equal(signs.filter(s=>s.visible).length,1,"exactly one wall plaque visible at diagonal");
    assert.ok(signs.every(s=>s.code&&s.label));
  }
  const installedCount=game.rooms.reduce((n,r)=>n+r.slots.filter(s=>s.item).length,0);
  assert.equal(stats.contactShadows,installedCount,"one contact footprint for each installed workstation");
  assert.equal(typeof stats.shadowMap,"boolean","shadow budget must be reported");
  assert.equal(stats.staffContactShadows,game.staff.length,"one grounded shadow per staff member");
  assert.ok(stats.staffBatch.parts>=game.staff.length*24&&stats.staffBatch.batches<=12,"live articulated personnel use bounded instanced batches");
  assert.ok(stats.staffBatch.matrixWrites>=0&&stats.staffBatch.matrixWrites<=stats.staffBatch.matrixChecks&&stats.staffBatch.matrixChecks<=stats.staffBatch.parts);
  assert.ok(stats.staffBatch.uploadedBuckets>=0&&stats.staffBatch.uploadedBuckets<=stats.staffBatch.batches);
  assert.ok(stats.staffShadowMatrixWrites>=0&&stats.staffShadowMatrixWrites<=stats.staffContactShadows);
  assert.ok(stats.equipmentBatch.sourceParts>stats.equipmentBatch.drawParts&&stats.equipmentBatch.batches>0,"installed equipment reduces repeated draw submissions");
  assert.ok(stats.productionEffects.active>=0&&stats.productionEffects.active<=12,"bounded event effects");
  assert.ok(stats.shadowFrame&&stats.shadowFrame.radius>=12&&Number.isFinite(stats.shadowFrame.x)&&Number.isFinite(stats.shadowFrame.z),"occupied-campus shadow frame");
  const gardenCount=game.tiles.flat().filter(t=>t.ground==="garden"&&!t.roomId&&!t.corridor).length;
  assert.ok(stats.landscape?.perimeter?.pieces>150&&stats.landscape.perimeter.batches<=12,"perimeter batches must be present");
  assert.ok(stats.landscape.gardens.batches<=12);
  assert.deepEqual(stats.architecture,["aurelia-entrance","aurelia-parking","aurelia-utilities"]);
  assert.equal(stats.siteSigns,3,"all exterior signs must exist in the rendered scene");
  assert.equal(stats.landscape.gardens.pieces===0,gardenCount===0,"garden scene matches active garden tiles");
  const known=new Set(["proiettore-comparativo","stazione-specialistica","banco-esiti","selettore-linea","console-automatica","ripetitore-linea","banco-supervisione","console-rete","ripartitore","terminale-manutenzioni","banco-prototipi","comparatore","banco-prove","simulatore-mercato","armadio-campioni","postazione-recupero","console-appuntamenti","tavolo-gioco","cabinato","analizzatore-rapido","autoverifica","pianificatore","agenda","colloqui","candidature","espresso","banco-rapido","banco-qualifiche","tabellone-turni","postazione-tutor","banco-coppie","quadro-consumi","banco-riparazioni","armadio-ricambi","carrello-diagnostico","angolo-lettura","lavagna-idee","smistatore","carrello-compatto","carrello-modulare","archivio-ricerca","poltrona","divano","caffe","tavolo-mensa","bancone-mensa","reattore","filtro-pilota","cappa","bilancia","hplc","reattore-gmp","bioreattore","isolatore","filtro","cip","riempimento","fill-sterile","lcms","micro","climatica","saggi","scaffale","freezer","trasformatore","generatore","pw","wfi","blister","astuccio","serial","hvac","hvacb","sintetizzatore","toss","freezer-campioni","monitor-1","letti","monitor-2","scrivania","sala","armadietti","badge","gabbia","registro","baia","gdp","dossier","brevetti-desk","transpallet","accettazione","allarme","ipc","vestizione","archivio-stab","banco","pharmacy","unitdose","biostat","pv","imp","tmf"]);
  const expected=game.rooms.flatMap(r=>r.slots.flatMap(s=>s.item&&known.has(s.item.defId)?[{id:s.item.defId,level:s.item.level}]:[]));
  const rendered=JSON.parse(await canvas.getAttribute("data-starter-assets")||"[]");
  const normalize=xs=>xs.map(({id,level})=>id+":"+level).sort();
  assert.deepEqual(normalize(rendered),normalize(expected),"every installed starter object must have a live model");
  assert.ok(rendered.every(x=>["idle","working","offline"].includes(x.activity)));
  if(label==="02-furnished-inspector"){
    assert.ok(rendered.some(x=>x.id==="reattore"));
    assert.ok(rendered.some(x=>x.id==="bilancia"));
  }
  const shot= result.name+"-"+label+".png";
  await page.screenshot({path:dir+"/"+shot,animations:"disabled",timeout:60000});
  result.captures.push({label,screenshot:shot,renderedStarterAssets:rendered,rooms:game.rooms.map(r=>({type:r.type,c:r.c,r:r.r,w:r.w,h:r.h,items:r.slots.flatMap(s=>s.item?[s.item.defId]:[])})),week:game.week,metrics});
}
async function run(profile){
  const {name,...options}=profile;
  const result={name,complete:false,captures:[],errors:[]};
  const context=await browser.newContext(options);
  const page=await context.newPage();
  page.setDefaultTimeout(30000);
  page.on("pageerror",err=>result.errors.push(err.message));
  page.on("console",msg=>{if(msg.type()==="error"&&/ThreeCampus initialization error|WebGL context lost/i.test(msg.text()))result.errors.push(msg.text());});
  const stats=async()=>JSON.parse(await page.getByTestId("campus-scene").locator("canvas").getAttribute("data-render-stats")||"null");
  const next=()=>page.getByTestId("campus-next-action").click();
  const staffManagement=async()=>{const staff=page.getByTestId("staff-console");await staff.waitFor({state:"visible"});if(await staff.getAttribute("data-view")==="deck")await staff.getByTestId("personnel-management").click();};
  const inspector=()=>page.getByTestId("campus-inspector");
  async function build(type){
    await next();
    await page.getByTestId("change-project").click();
    await inspector().getByRole("button",{name:/^Stanza/}).click();
    await inspector().getByTestId("build-room-"+type).click();
    await inspector().getByTestId("confirm-room-build").click();
    assert.ok((await read(page)).rooms.some(r=>r.type===type));
  }
  async function equip(type,gear){
    await next();
    await inspector().getByTestId("gear-slot-0").click();
    await inspector().getByTestId("install-gear-"+gear).click();
    await inspector().getByTestId("confirm-gear-install").click();
    assert.ok((await read(page)).rooms.find(r=>r.type===type).slots.some(s=>s.item?.defId===gear));
  }
  async function assign(type,role){
    await next();
    await inspector().getByTestId("assign-"+role).first().click();
    const g=await read(page);
    assert.ok(g.staff.some(s=>s.role===role&&s.roomId===g.rooms.find(r=>r.type===type).id));
  }
  try{
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.getByTestId("menu-new-game").click();
    await page.getByRole("button",{name:"Inizia da L’officina",exact:true}).click();
    await capture(page,result,"01-starter");
    await build("pilot");
    await page.waitForTimeout(1000);
    const beforeEquip=await stats();
    await equip("pilot","reattore");
    await assign("pilot","operator");
    await page.waitForTimeout(1000);
    const afterEquip=await stats();
    assert.equal(afterEquip.terrainBuilds,beforeEquip.terrainBuilds,"equipping or staffing a room must not rebuild terrain");
    assert.ok(afterEquip.sceneBuilds>beforeEquip.sceneBuilds);
    await build("qc");
    await equip("qc","bilancia");
    await next();
    await staffManagement();
    await page.getByTestId("hire-qa").first().click();
    await page.getByTestId("confirm-campus-action").click();
    await assign("qc","qa");
    await capture(page,result,"02-furnished-inspector");
    const focusBefore=await stats();
    await revealTools(page);
    await page.getByRole("button",{name:"Inquadra stanza 3D",exact:true}).click();
    await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null");return s?.camera.focusedRoomId&&!s.camera.moving;});
    const focused=await stats();
    assert.equal(focused.sceneBuilds,focusBefore.sceneBuilds,"focus does not rebuild campus");
    assert.equal(focused.selectionRoomId,focused.camera.focusedRoomId,"selection brackets follow the actual selected room");
    assert.ok(focused.camera.safeRect.right>focused.camera.safeRect.left);
    assert.ok(focused.camera.safeRect.bottom>focused.camera.safeRect.top);
    await capture(page,result,"02b-focused-room");
    await revealTools(page);
    await page.getByRole("button",{name:"Ruota 3D a destra",exact:true}).click();
    await page.waitForFunction(angle=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null");return s&&!s.camera.moving&&Math.abs(Math.atan2(Math.sin(s.camera.angle-angle),Math.cos(s.camera.angle-angle))+Math.PI/2)<.01;},focused.camera.angle);
    const focusedRotated=await stats();
    assert.equal(focusedRotated.camera.focusedRoomId,focused.camera.focusedRoomId);
    assert.equal(focusedRotated.sceneBuilds,focused.sceneBuilds);
    await capture(page,result,"02c-focused-rotated");
    await revealTools(page);
    await page.getByRole("button",{name:"Ricentra vista 3D",exact:true}).click();
    await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null");return s&&!s.camera.moving&&!s.camera.focusedRoomId;});

    await next();
    const board=page.getByTestId("contracts-console");
    await page.getByTestId("compare-offers").click();
    await board.getByTestId("board-offer").filter({hasText:"Primo ordine"}).first().click();
    const offer=board.getByTestId("contract-board-drawer").getByTestId("offer-pilota");
    await offer.getByTestId("contract-readiness").getByText("Pronto da accettare",{exact:true}).waitFor({state:"visible"});
    await offer.getByTestId("sign-offer").click();
    await page.getByRole("button",{name:"Campus",exact:true}).click();
    // Reload gives a consistent paused layout without inspector selection.
    await page.reload({waitUntil:"domcontentloaded"});
    await capture(page,result,"03-furnished-paused");
    const paused=await stats();
    await page.waitForTimeout(1200);
    const still=await stats();
    assert.equal(still.frames,paused.frames,"paused idle scene must not redraw");
    await page.keyboard.press("e");
    await page.waitForFunction(angle=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const x=JSON.parse(c?.dataset.renderStats||"null");return x&&!x.camera.moving&&Math.abs(Math.atan2(Math.sin(x.camera.angle-angle),Math.cos(x.camera.angle-angle))+Math.PI/2)<.01;},still.camera.angle);
    await page.waitForTimeout(900);
    const rotated=await stats();
    assert.ok(rotated.frames>still.frames,"camera rotation must invalidate paused frame");
    assert.equal(rotated.sceneBuilds,still.sceneBuilds,"camera rotation must not rebuild scene");
    const angleDelta=Math.atan2(Math.sin(rotated.camera.angle-still.camera.angle),Math.cos(rotated.camera.angle-still.camera.angle));
    assert.ok(Math.abs(angleDelta+Math.PI/2)<.01,"quarter-turn must end at the correct angle");
    // Verify the live renderer from the remaining quadrants, not just the model factory.
    const expectedCut=a=>["N","E","S","W"].filter(side=>({N:-Math.cos(a),E:Math.sin(a),S:Math.cos(a),W:-Math.sin(a)})[side]>.055);
    const checkWalls=(s)=>assert.ok(s.roomEnvelopes.every(e=>JSON.stringify(e.cutaways)===JSON.stringify(expectedCut(s.camera.angle))),"all live walls follow camera quadrant");
    checkWalls(still);checkWalls(rotated);
    const rotations=[still,rotated];
    await page.screenshot({path:dir+"/"+name+"-04-cutaway.png",animations:"disabled",timeout:60000});
    for(let i=0;i<3;i++){
      const prior=await stats();
      await page.keyboard.press("e");
      await page.waitForFunction(angle=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const x=JSON.parse(c?.dataset.renderStats||"null");return x&&!x.camera.moving&&Math.abs(Math.atan2(Math.sin(x.camera.angle-angle),Math.cos(x.camera.angle-angle))+Math.PI/2)<.01;},prior.camera.angle);
      const nextAngle=await stats();
      checkWalls(nextAngle);
      assert.equal(nextAngle.sceneBuilds,still.sceneBuilds,"cutaway changes must retain scene");
      rotations.push(nextAngle);
      if(i<2)await page.screenshot({path:dir+"/"+name+"-0"+(5+i)+"-cutaway.png",animations:"disabled",timeout:60000});
    }
    result.cutawayRotations=rotations.map(s=>({angle:s.camera.angle,walls:s.roomEnvelopes}));
    // Wheel anchor regression: off-center pointer remains over the same ground point.
    const cv=page.getByTestId("campus-scene").locator("canvas");
    const box=await cv.boundingBox();assert.ok(box);
    const beforeZoom=await stats();
    await cv.dispatchEvent("wheel",{clientX:box.x+box.width*.65,clientY:box.y+box.height*.52,deltaY:-120,bubbles:true,cancelable:true});
    await page.waitForFunction(before=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null");return s&&s.frames>before.frames&&s.camera.zoom<before.camera.zoom;},beforeZoom,{timeout:15000});
    const zoomed=await stats();
    assert.ok(zoomed.camera.zoom<beforeZoom.camera.zoom,"wheel zoom");
    assert.ok(Math.hypot(zoomed.camera.x-beforeZoom.camera.x,zoomed.camera.z-beforeZoom.camera.z)>.02,"off-center zoom pans to keep anchor");
    assert.equal(zoomed.sceneBuilds,beforeZoom.sceneBuilds);
    result.cameraChecks={beforeZoom,zoomed};
    result.rendererChecks={beforeEquip,afterEquip,paused,still,rotated};
    // Isolated advanced-campus art fixture: never alter an actual player save.
    // Use real room footprints and slot IDs, with deliberately disconnected rooms.
    if(name==="desktop"){
      const fixture=await read(page);
      if(!fixture.owned.includes("produzione"))fixture.owned.push("produzione");
      for(const [type,c,items] of [["plant",0,[{defId:"reattore-gmp",level:3},{defId:"filtro",level:1},{defId:"cip",level:1},{defId:"riempimento",level:1},{defId:"hvac",level:1}]],["sterile",5,[{defId:"bioreattore",level:3},{defId:"isolatore",level:1},{defId:"fill-sterile",level:1},{defId:"hvacb",level:1}]]]){
        const id="visual-fixture-"+type,r=8,w=4,h=3;
        assert.ok(fixture.tiles.slice(r,r+h).every(row=>row.slice(c,c+w).every(t=>!t.roomId&&!t.corridor)));
        fixture.rooms.push({id,type,c,r,w,h,level:3,expanded:false,halt:0,slots:Array.from({length:6},(_,i)=>({item:items[i]??null}))});
        for(let rr=r;rr<r+h;rr++)for(let cc=c;cc<c+w;cc++)fixture.tiles[rr][cc].roomId=id;
      }
      if(!fixture.owned.includes("scienza"))fixture.owned.push("scienza");
      for(const [type,c,r,w,h,slots,item,expanded] of [
        ["discovery",14,0,3,2,3,{defId:"lcms",level:3},false],
        ["stability",18,0,2,2,2,{defId:"climatica",level:1},false],
        ["qc",14,3,3,2,3,{defId:"micro",level:3},true],
        ["preclinical",17,3,3,3,4,{defId:"saggi",level:3},false]
      ]){
        const id="visual-fixture-"+type;
        assert.ok(fixture.tiles.slice(r,r+h).every(row=>row.slice(c,c+w).every(t=>!t.roomId&&!t.corridor)));
        fixture.rooms.push({id,type,c,r,w,h,level:1,expanded,halt:0,slots:Array.from({length:slots},(_,i)=>({item:i===0?item:null}))});
        for(let rr=r;rr<r+h;rr++)for(let cc=c;cc<c+w;cc++)fixture.tiles[rr][cc].roomId=id;
      }
      if(!fixture.owned.includes("logistica"))fixture.owned.push("logistica");
      for(const [type,c,r,w,h,slots,items] of [
        ["warehouse",8,0,3,2,3,[{defId:"scaffale",level:3,mat:"api"},{defId:"scaffale",level:2,mat:"solvent"},{defId:"scaffale",level:1,mat:"eccipient"}]],
        ["cold",12,0,2,2,2,[{defId:"freezer",level:3}]],
        ["power",9,8,2,2,2,[{defId:"trasformatore",level:3},{defId:"generatore",level:3}]],
        ["water",12,8,2,2,2,[{defId:"pw",level:1},{defId:"wfi",level:1}]],
        ["pack",9,11,3,2,3,[{defId:"blister",level:3},{defId:"astuccio",level:1},{defId:"serial",level:1}]]
      ]){
        const id="visual-fixture-"+type;
        assert.ok(fixture.tiles.slice(r,r+h).every(row=>row.slice(c,c+w).every(t=>!t.roomId&&!t.corridor)));
        fixture.rooms.push({id,type,c,r,w,h,level:1,expanded:false,halt:0,slots:Array.from({length:slots},(_,i)=>({item:items[i]??null}))});
        for(let rr=r;rr<r+h;rr++)for(let cc=c;cc<c+w;cc++)fixture.tiles[rr][cc].roomId=id;
      }
      for(const [type,items] of [["discovery",[{defId:"sintetizzatore",level:1}]],["preclinical",[{defId:"toss",level:1},{defId:"freezer-campioni",level:1}]]]){
        const room=fixture.rooms.find(r=>r.id==="visual-fixture-"+type);
        items.forEach((item,i)=>{room.slots[i+1].item=item;});
      }
      if(!fixture.owned.includes("clinica"))fixture.owned.push("clinica");
      for(const [type,c,r,w,h,slots,items] of [
        ["phase1",14,8,3,2,3,[{defId:"monitor-1",level:3},{defId:"letti",level:1}]],
        ["phase23",16,11,4,3,6,[{defId:"monitor-2",level:3}]]
      ]){
        const id="visual-fixture-"+type;
        assert.ok(fixture.tiles.slice(r,r+h).every(row=>row.slice(c,c+w).every(t=>!t.roomId&&!t.corridor)));
        fixture.rooms.push({id,type,c,r,w,h,level:1,expanded:false,halt:0,slots:Array.from({length:slots},(_,i)=>({item:items[i]??null}))});
        for(let rr=r;rr<r+h;rr++)for(let cc=c;cc<c+w;cc++)fixture.tiles[rr][cc].roomId=id;
      }
      const headquarters=fixture.rooms.find(r=>r.type==="hq");
      assert.ok(headquarters?.slots[1]);headquarters.slots[1].item={defId:"sala",level:1};
      for(const [type,c,r,items] of [
        ["gown",0,12,[{defId:"armadietti",level:1},{defId:"badge",level:1}]],
        ["quarantine",8,3,[{defId:"gabbia",level:1},{defId:"registro",level:1}]],
        ["shipping",10,3,[{defId:"baia",level:1},{defId:"gdp",level:1}]],
        ["regulatory",14,6,[{defId:"dossier",level:3},{defId:"brevetti-desk",level:1}]]
      ]){
        const id="visual-fixture-"+type,w=2,h=2;
        assert.ok(fixture.tiles.slice(r,r+h).every(row=>row.slice(c,c+w).every(t=>!t.roomId&&!t.corridor)));
        fixture.rooms.push({id,type,c,r,w,h,level:1,expanded:false,halt:0,slots:items.map(item=>({item}))});
        for(let rr=r;rr<r+h;rr++)for(let cc=c;cc<c+w;cc++)fixture.tiles[rr][cc].roomId=id;
      }
      await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:saveKey,value:fixture});
      await page.reload({waitUntil:"domcontentloaded"});
      await capture(page,result,"07-advanced-equipment");
      const advanced=result.captures.at(-1).renderedStarterAssets;
      for(const id of ["reattore-gmp","bioreattore","isolatore","filtro","cip","riempimento","fill-sterile","lcms","micro","climatica","saggi","scaffale","freezer","trasformatore","generatore","pw","wfi","blister","astuccio","serial","hvac","hvacb","sintetizzatore","toss","freezer-campioni","monitor-1","letti","monitor-2","armadietti","badge","gabbia","registro","baia","gdp","dossier","brevetti-desk"])assert.ok(advanced.some(a=>a.id===id&&a.activity==="offline"),"dedicated installed model uses disconnected state: "+id);
      for(const id of ["scrivania","sala"])assert.ok(advanced.some(a=>a.id===id),"dedicated HQ asset rendered: "+id);
      // Reuse the isolated advanced fixture rather than inflate the campus further.
      for(const [type,assignments] of [
        ["warehouse",[[0,"transpallet"],[1,"accettazione"]]],
        ["cold",[[1,"allarme"]]],["plant",[[5,"ipc"]]],["sterile",[[4,"vestizione"]]],
        ["stability",[[1,"archivio-stab"]]],["discovery",[[2,"banco"]]],
        ["phase1",[[2,"pharmacy"]]],["phase23",[[1,"unitdose"],[2,"biostat"],[3,"pv"],[4,"imp"],[5,"tmf"]]]
      ]){
        const room=fixture.rooms.find(r=>r.id==="visual-fixture-"+type);
        for(const [index,defId] of assignments){assert.ok(room?.slots[index]);room.slots[index].item={defId,level:1};}
      }
      await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:saveKey,value:fixture});
      await page.reload({waitUntil:"domcontentloaded"});
      await capture(page,result,"08-final-accessories");
      const accessories=result.captures.at(-1).renderedStarterAssets;
      for(const id of ["transpallet","accettazione","allarme","ipc","vestizione","archivio-stab","banco","pharmacy","unitdose","biostat","pv","imp","tmf"])assert.ok(accessories.some(a=>a.id===id&&a.activity==="offline"),"dedicated accessory rendered: "+id);
    }
    assert.deepEqual(result.errors,[]);
    result.complete=true;
  }catch(err){
    result.failure=String(err);
    await page.screenshot({path:dir+"/"+name+"-failure.png",timeout:15000}).catch(()=>{});
  }finally{await context.close();}
  return result;
}
try{
  for(const p of profiles)report.profiles.push(await run(p));
  await writeFile(dir+"/report.json",JSON.stringify(report,null,2));
  console.log("AURELIA_VISUAL",JSON.stringify(report));
  assert.ok(report.profiles.every(p=>p.complete),"Visual capture failed; inspect report and screenshots");
}finally{await browser.close();}

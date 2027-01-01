import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { VETERAN_PERKS, xpForSkill } = load("src/tycoon/staff_xp.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { researchDossier } = load("src/tycoon/engine/researchDossier.ts");
const { staffCareer } = load("src/tycoon/engine/staffCareer.ts");
const { nextRandom } = load("src/tycoon/engine/foundation.ts");
const { game: pilot, errors } = setupPilot(m.newGame("Veterani", "sintesi", 2));
assert.deepEqual(errors, []);
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `actual ${actual}, expected ${expected}`);
const reload = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const room = (g, type) => g.rooms.find((r) => r.type === type);
const employee = (g, role) => g.staff.find((s) => s.role === role);
const stage = (value) => ({
  id: "p", code: "AUR-140", stage: value, indication: "Oncologia", progress: 0,
  waiting: false, modality: "chimica", patented: false, reviewLeft: 0, authority: null,
});
const kit = {
  discovery: ["banco"], phase1: ["pharmacy", "letti"], phase23: ["unitdose", "tmf"],
  regulatory: ["dossier"], hq: ["scrivania", "sala"],
};
const home = {
  operator: "pilot", qa: "qc", scientist: "discovery",
  clinical: "phase1", regulatory: "regulatory", commercial: "hq",
};
const trait = {
  operator: "svelto", qa: "calmo", scientist: "curioso",
  clinical: "chiaro", regulatory: "preciso", commercial: "chiaro",
};

// Controlled saves isolate one perk while keeping room connectivity, power,
// the staff member's skill and the ordinary trait the same in both runs.
function campus(role, type = home[role]) {
  let g = structuredClone(pilot);
  g.cash = 2_000_000;
  let site = room(g, type);
  if (!site) {
    g.tech.push("scoperta");
    g = m.placeRoom(g,"discovery",0,5);
    site = g.rooms.at(-1);
    site.type = type;
  }
  if (kit[type]) site.slots = kit[type].map((defId)=>({item:{defId,level:1}}));
  let member = employee(g,role);
  if (!member) {
    member = { ...g.staff[0], role, id:"specialist" };
    g.staff.push(member);
  }
  Object.assign(member,{roomId:site.id,skill:5,trait:trait[role],xp:800});
  assert.ok(m.roomOnline(g, site),type);
  assert.deepEqual(m.powerReport(g).off,[]);
  // Walk the newly assigned specialist to the room before measuring a perk.
  return ["regulatory","clinical","scientist"].includes(role) ? m.tick(g) : g;
}

function veteran(g, role, id) {
  const member = employee(g,role);
  member.veteran = { ...VETERAN_PERKS[role].find((item) => item.id === id) };
  assert.equal(m.veteranStatus(g,member)?.active, true, id);
  return member;
}

const forecast = (g) => m.contractForecast(g,{ ...g.offers.find(o=>!o.intro), quality:60 }).risk;
const reaction = (g) => m.roomProductionCapacity(g,room(g,"pilot")).reaction;
const pace = (phase) => (g) => m.labPace(g,stage(phase)).speed;
const risk = (g) => m.trialRisk(g,stage("phase1"));
const inspection = (g) => {
  // Select an inspection week using the same public calendar as the simulation.
  const save = structuredClone(g);
  save.nextEvent = 17;
  while (Math.floor(m.roll(save.nextEvent * 29) * 8) !== 1) save.nextEvent++;
  save.week = save.nextEvent - 1;
  save.lastEventWeek = save.week;
  save.stats.batches = 2;
  save.quality = 35;
  const after = m.tick(save);
  assert.ok(room(after,"pilot").halt > 0);
  return after.ledger.at(-1).expenses.penalties;
};

const effects = {
  op_zero_waste: [forecast,(v)=>v-.02],
  op_turbo: [reaction,(v)=>v*1.02],
  qa_falcon: [m.coverage,(v)=>v+2],
  qa_bulletproof: [inspection,()=>40_000],
  sci_breakthrough: [m.scienceRate,(v)=>v*1.10],
  sci_de_risk: [risk,(v)=>v*.90],
  clin_fast_track: [pace("phase1"),(v)=>v*1.10],
  clin_patient_care: [risk,(v)=>v-.02],
  reg_direct_line: [(g)=>m.reviewDuration(g,10),(v)=>v-1],
  reg_ironclad: [pace("dossier"),(v)=>v*1.12],
  com_closer: [m.sellerCut,(v)=>v+.04],
  com_network: [m.deskCap,()=>5],
};

for (const [role, perks] of Object.entries(VETERAN_PERKS)) {
  for (const perk of perks) {
    test(`PE01 · ${perk.id} · effetto singolo, assenza, fermo, ricarica e doppione`, () => {
      const [measure, expected] = effects[perk.id];
      const g = campus(role);
      const plain = measure(g);
      if (perk.id === "qa_bulletproof") assert.equal(plain, 80_000);
      if (perk.id === "com_network") assert.equal(plain, 4);
      const person = veteran(g,role,perk.id);
      close(measure(g), expected(plain));
      person.veteran.name = "Nome storico";
      person.veteran.note = "Promessa superata";
      const restored = reload(g);
      assert.deepEqual(employee(restored,role).veteran,perk);
      close(measure(restored), expected(plain));
      for (const mode of ["bench","wrong-room","course","recovery","halt","fault","low-skill"]) {
        const off = structuredClone(g);
        const absent = employee(off,role);
        const site = room(off,home[role]);
        if (mode === "bench") absent.roomId = null;
        if (mode === "wrong-room") absent.roomId = room(off,"warehouse").id;
        if (mode === "course") absent.course = { id:"course" };
        if (mode === "recovery") absent.recovery = { id:"recovery" };
        if (mode === "halt") site.halt = 3;
        if (mode === "fault") site.fault = 2;
        if (mode === "low-skill") Object.assign(absent,{skill:4,xp:0});
        assert.ok(!m.veteranStatus(off,absent)?.active,mode);
        // A course or recovery on an assigned worker is only a status probe,
        // never send an incomplete course record to the calendar.
        if (mode === "course" || mode === "recovery") continue;
        const withInactive = measure(off);
        delete absent.veteran;
        close(measure(off), withInactive);
      }
      g.staff.push({...person,id:"second"});
      const stacked = measure(g);
      delete g.staff.at(-1).veteran;
      close(measure(g), stacked);
      close(stacked, expected(plain));
    });
  }
}

test("PE01 · una promozione sul campo conferisce una sola specialità e la conserva al livello 6",()=>{
  const g = campus("qa");
  const qa = employee(g,"qa");
  Object.assign(qa,{skill:4,xp:xpForSkill(4)-12});
  const career = staffCareer(g,qa);
  assert.equal(career.remaining,12);
  const promoted = m.tick(g);
  const expert = employee(promoted,"qa");
  assert.equal(expert.skill,5);
  assert.equal(expert.salary,career.nextSalary);
  assert.ok(VETERAN_PERKS.qa.some(p=>p.id===expert.veteran.id));
  assert.ok(m.veteranStatus(promoted,expert).active);
  assert.equal(qa.veteran,undefined);
  expert.xp = xpForSkill(5)-12;
  const senior = employee(m.tick(reload(promoted)),"qa");
  assert.equal(senior.skill,6);
  assert.deepEqual(senior.veteran,expert.veteran);
  const invalid = {...senior,veteran:{id:"op_turbo"}};
  assert.equal(m.veteranStatus(g,invalid),null);
});

test("PE01 · i tempi stimati di esame coincidono con l’invio e non cambiano a domanda inviata",()=>{
  const g = campus("regulatory");
  g.pipeline = [{...stage("dossier"),waiting:true}];
  const ordinary = researchDossier(g,g.pipeline[0]).authorities;
  const officer = veteran(g,"regulatory","reg_direct_line");
  const accelerated = researchDossier(g,g.pipeline[0]).authorities;
  for (const [i,row] of accelerated.entries()) {
    assert.equal(row.duration,Math.max(3,ordinary[i].duration-1));
  }
  const ema = accelerated.find(a=>a.id==="ema");
  const sent = m.advanceProgram(g,"p","ema");
  assert.equal(sent.pipeline[0].reviewLeft,ema.duration);
  const gone = m.assign(sent,officer.id,null);
  assert.equal(m.tick(gone).pipeline[0].reviewLeft,ema.duration-1);
  room(g,"regulatory").slots[0].item.level = 2;
  assert.equal(m.reviewDuration(g,6),3);
});

test("PE01 · gli studi clinici e il dossier avanzano esattamente al ritmo indicato",()=>{
  for (const [type,phase] of [["phase1","phase1"],["phase23","phase2"],["phase23","phase3"],["regulatory","dossier"]]) {
    const role = type==="regulatory" ? "regulatory" : "clinical";
    const g = campus(role,type);
    g.pipeline = [stage(phase)];
    const speed = pace(phase)(g);
    const bonus = role==="clinical" ? 1.10 : 1.12;
    veteran(g,role,role==="clinical"?"clin_fast_track":"reg_ironclad");
    const estimate = researchDossier(g,g.pipeline[0]).pace;
    close(estimate.speed, speed*bonus);
    close(m.tick(g).pipeline[0].progress,estimate.speed);
    if (role==="clinical") {
      const wrong = stage(type==="phase1"?"phase2":"phase1");
      const baseline = m.trialRisk(g,wrong);
      veteran(g,role,"clin_patient_care");
      close(m.trialRisk(g,wrong),baseline);
    }
  }
});

// Choose a deterministic roll strictly between the two displayed risks.
// Using the real draw catches previews that disagree with the actual simulation.
function between(low,high) {
  assert.ok(high>low);
  for (let rngState=1;rngState<=20000;rngState++) {
    const value = nextRandom({rngState},1);
    if (Math.abs(value-(high+low)/2) < (high-low)/5) return rngState;
  }
  assert.fail("Nessuna estrazione intermedia");
}

test("PE01 · rischio clinico percentuale e in punti si applicano anche all’esito reale",()=>{
  for (const [role,id] of [["clinical","clin_patient_care"],["scientist","sci_de_risk"]]) {
    const g = campus(role,role==="clinical"?"phase23":"discovery");
    g.pipeline = [{...stage("phase3"),waiting:true}];
    const ordinary = researchDossier(g,g.pipeline[0]).risk;
    const better = structuredClone(g);
    veteran(better,role,id);
    const improved = researchDossier(better,better.pipeline[0]).risk;
    close(improved,role==="clinical"?ordinary-.02:ordinary*.90);
    better.rngState = g.rngState = between(improved,ordinary);
    assert.equal(m.advanceProgram(g,"p").pipeline[0].stage,"failed");
    assert.equal(m.advanceProgram(better,"p").pipeline[0].stage,"dossier");
  }
});

test("PE01 e PE09 · conoscenza e velocità di ricerca restano due vantaggi distinti",()=>{
  const g = campus("scientist");
  const scientist = employee(g,"scientist");
  // Neutral control isolates Preciso from the other normal trait, Curioso.
  delete scientist.trait;
  const base = m.scienceRate(g);
  const measured = m.tick(g).science;
  veteran(g,"scientist","sci_breakthrough");
  close(m.tick(g).science-measured,base*.10);
  g.pipeline = [stage("discovery")];
  const normal = pace("discovery")(g);
  assert.equal(m.scienceRate(g),0);
  scientist.trait = "preciso";
  close(pace("discovery")(g),normal*1.04);
  close(m.tick(g).pipeline[0].progress,normal*1.04);
  delete scientist.veteran;
  close(pace("discovery")(g),normal*1.04);
});

test("PE01 · il 2% di ritmo accelera il lavoro effettivo senza aumentare la capacità del controllo",()=>{
  const g = campus("operator");
  const accepted = m.acceptOffer(g,g.offers.find(o=>o.intro).id);
  const enhanced = structuredClone(accepted);
  const op = veteran(enhanced,"operator","op_turbo");
  const capacity = (state)=>m.roomProductionCapacity(state,room(state,"pilot"));
  close(capacity(enhanced).filtration,capacity(accepted).filtration*1.02);
  close(m.qcCapacity(enhanced),m.qcCapacity(accepted));
  const baseline = m.tick(accepted);
  const actual = m.tick(enhanced);
  assert.equal(actual.jobs[0].step,"filtro");
  assert.equal(baseline.jobs[0].step,"filtro");
  const workTime = actual.productionReport.staffWorkTime[op.id];
  close(actual.jobs[0].progress - baseline.jobs[0].progress,
    workTime * (capacity(enhanced).filtration-capacity(accepted).filtration));
});

function readyToRelease(g) {
  const order = m.acceptOffer(g,g.offers.find(o=>o.intro).id);
  Object.assign(order.jobs[0],{status:"active",step:"rilascio",roomId:room(order,"pilot").id,
    progress:.98,materialsReserved:true,intro:false,quality:60});
  return order;
}

test("PE01 e PE09 · scarto, copertura e risultato del controllo corrispondono alla previsione",()=>{
  const g = campus("operator");
  const qa = employee(g,"qa");
  const covered = m.coverage(g);
  qa.trait = "preciso";
  close(m.coverage(g),covered-1);
  qa.trait = "calmo";
  for (const [role,id] of [["operator","op_zero_waste"],["qa","qa_falcon"]]) {
    const accepted = readyToRelease(g);
    const improved = structuredClone(accepted);
    employee(improved,role).skill = employee(accepted,role).skill = 5;
    veteran(improved,role,id);
    const forecastRisk = state => m.contractForecast(state,state.jobs[0]).risk;
    const lo = forecastRisk(improved);
    const hi = forecastRisk(accepted);
    accepted.rngState = improved.rngState = between(lo,hi);
    assert.equal(m.tick(accepted).productionReport.scrapped,1);
    assert.equal(m.tick(improved).productionReport.scrapped,0);
  }
});

test("PE01 · il rinnovo delle offerte usa la capienza e il compenso nuovi senza cambiare quelli già pattuiti",()=>{
  const g = campus("commercial");
  g.week = 3;
  const previous = g.offers.map(o=>[o.id,o.pay]);
  const ordinary = m.tick(g);
  assert.equal(ordinary.offers.length,4);
  const expanded = structuredClone(g);
  veteran(expanded,"commercial","com_network");
  assert.equal(m.tick(expanded).offers.length,5);
  const closer = structuredClone(g);
  veteran(closer,"commercial","com_closer");
  close(m.sellerCut(closer,false),m.sellerCut(g,false));
  const improved = m.tick(closer);
  for (const [id,pay] of previous) {
    assert.equal(improved.offers.find(o=>o.id===id).pay,pay);
  }
  const fresh = ordinary.offers.find(o=>!previous.some(([id])=>id===o.id));
  const better = improved.offers.find(o=>o.id===fresh.id);
  const predicted = fresh.basePay*(1+.04/m.sellerCut(g));
  assert.ok(Math.abs(predicted-better.basePay)<=1);
  const job = readyToRelease(g);
  job.rngState = 1;
  const enhanced = structuredClone(job);
  veteran(enhanced,"commercial","com_closer");
  const delivered = state=>m.tick(state).productionReport.deliveries[0].amount;
  assert.ok(delivered(job)>0);
  assert.equal(delivered(job),delivered(enhanced));
});

test("PE09 · il commerciale chiaro recupera fiducia solo per una consegna dopo uno scarto",()=>{
  const run = (scrap,withSalesRoom,trait)=>{
    const g = campus("commercial");
    if (!withSalesRoom) room(g,"hq").slots[1].item = null;
    employee(g,"commercial").trait = trait;
    const job = readyToRelease(g);
    job.jobs[0].scrap = scrap;
    job.rngState = 1;
    const client = state=>state.clients.find(c=>c.id===job.jobs[0].clientId);
    const after = m.tick(job);
    assert.equal(after.jobs.length,0);
    return client(after).trust-client(job).trust;
  };
  assert.equal(run(1,true,"chiaro"),3);
  assert.equal(run(1,true,"negoziatore"),2);
  assert.equal(run(1,false,"chiaro"),2);
  assert.equal(run(0,true,"chiaro"),8);
});

test("PE01 · i bonus rispettano le soglie minime di scarto e rischio clinico",()=>{
  const op = campus("operator");
  veteran(op,"operator","op_zero_waste");
  op.quality = 100;
  const simple = {...op.offers.find(o=>!o.intro),quality:1};
  close(m.contractForecast(op,simple).risk,.02);
  const clinic = campus("clinical");
  veteran(clinic,"clinical","clin_patient_care");
  clinic.quality = 100;
  clinic.mastered = ["clinica3"];
  const low = {...stage("phase1"),productProfile:"broad",indication:"Infezioni"};
  close(m.trialRisk(clinic,low),.03);
  close(m.trialRisk(clinic,stage("dossier")),0);
});

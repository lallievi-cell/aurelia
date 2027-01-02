import { stoppedLine } from "@/tycoon/engine/turnNews";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { introUpgrades } from "@/tycoon/engine/session";
import { bookedRoomNotice } from "@/tycoon/engine/staffVacancies";
import { verificationStatus, researchArrival, difficultyProfile, wellnessService, meetingService, prototypeService, devStudioService, marketStudyStatus, serviceBlock, classroomService, canPlace, deskLines, gearOn, loungeSeats, releaseReady, roomOnline, staffIn, roomDef, productionStatus,
  waitingProgram, type Game, type Room, type RoomType, type BriefTab } from "@/tycoon/model";

export type CampusHint={title:string; detail:string; action:string; tab:BriefTab; roomId?:string; staffRoomId?:string;
  cell?:{c:number;r:number}; suggestedRoom?: "pilot"|"qc"; intent?:"play"|"upgrade"|"power"; jobId?:string; gearId?:"reattore"|"bilancia"; tone:"next"|"warning"|"good"; step?:number};

function buildCell(g:Game,type:"pilot"|"qc"){
  const connected=campusNavigation(g).reachable;
  const def=roomDef(type);
  const preferred=type==="pilot"?{c:4,r:0}:{c:4,r:3};
  const cells=[preferred,...g.tiles.flatMap((row,r)=>row.map((_,c)=>({c,r})))];
  return cells.find(({c,r})=>{
    if(canPlace(g,type,c,r))return false;
    for(let i=0;i<def.w;i++){
      if(connected.has(`${c+i},${r-1}`)||connected.has(`${c+i},${r+def.h}`))return true;
    }
    for(let i=0;i<def.h;i++){
      if(connected.has(`${c-1},${r+i}`)||connected.has(`${c+def.w},${r+i}`))return true;
    }
    return false;
  });
}
/** Suggest a legal connected lounge site close to the current production crew. */
export function loungeBuildCell(g:Game,type:"lounge"|"canteen"|"cafe"|"wellness"|"arcade"|"meeting"|"proto"|"devstudio"|"classroom"|"automation"|"verification"="lounge"){
  if(g.stats.batches===0&&type!=="automation"&&type!=="verification")return undefined;
  const connected=campusNavigation(g).reachable,def=roomDef(type);
  const crew=g.staff.filter(s=>s.roomId&&(s.role==="operator"||s.role==="qa"));
  const distance=(c:number,r:number)=>crew.reduce((sum,s)=>{
    const room=g.rooms.find(p=>p.id===s.roomId);
    return sum+(room?(Math.abs(c+def.w/2-room.c-room.w/2)+Math.abs(r+def.h/2-room.r-room.h/2))*(s.role==="operator"?2:1):0);
  },0);
  const candidates=g.tiles.flatMap((row,r)=>row.map((_,c)=>({c,r}))).filter(({c,r})=>{
    if(canPlace(g,type,c,r))return false;
    for(let i=0;i<def.w;i++)if(connected.has(`${c+i},${r-1}`)||connected.has(`${c+i},${r+def.h}`))return true;
    for(let i=0;i<def.h;i++)if(connected.has(`${c-1},${r+i}`)||connected.has(`${c+def.w},${r+i}`))return true;
    return false;
  });
  return candidates.sort((a,b)=>distance(a.c,a.r)-distance(b.c,b.r)||a.r-b.r||a.c-b.c)[0];
}
function hint(title:string,detail:string,action:string,tab:BriefTab,step:number,tone:CampusHint["tone"]="next",roomId?:string):CampusHint{
  return {title,detail,action,tab,step,tone,roomId};
}
function buildHint(g:Game,type:"pilot"|"qc",step:number):CampusHint{
  const cell=buildCell(g,type);
  const name=type==="pilot"?"il locale pilota":"il laboratorio QC";
  return {...hint("Costruisci "+name,cell?"Controlla il prezzo prima di confermare.":"Libera spazio o estendi un corridoio collegato.","Costruisci","map",step),cell,suggestedRoom:type};
}
export function roomIssue(g:Game,room:Room):{title:string;detail:string;tone:CampusHint["tone"];missing?:"gear"|"power"|"staff"}{
  if(!roomOnline(g,room))return {title:"Stanza scollegata",detail:"Collegala alla direzione con un corridoio.",tone:"warning"};
  if(room.fault)return {title:"Guasto tecnico",detail:"Apri la linea per ripararla. Ripristino gratuito fra "+room.fault+" sett.",tone:"warning"};
  if(room.halt>0)return {title:"In pausa",detail:`Riparte tra ${room.halt===1?"1 settimana":room.halt+" settimane"}.`,tone:"warning"};
  if(room.type==="meeting"){
    const svc=meetingService(g,room);
    if(!svc.ready)return {title:"Sala non pronta",detail:svc.reason??"Completa dotazioni e assegna un commerciale.",tone:"warning"};
    if(svc.active)return {title:"Accordo attivo",detail:`${svc.active.clientName} · ${svc.active.delivered}/${svc.active.targetBatches} lotti entro sett. ${svc.active.dueWeek}.`,tone:"good"};
    return {title:"Sala incontri pronta",detail:"Scegli un cliente partner e le clausole dell’accordo.",tone:"good"};
  }
  if(room.type==="proto"){
    const svc=prototypeService(g,room);
    if(!svc.ready)return {title:"Laboratorio non pronto",detail:svc.reason??"Completa dotazioni e assegna uno scienziato.",tone:"warning"};
    if(svc.study&&!svc.study.done)return {title:"Confronto in corso",detail:`Analisi costi/tempi per ${svc.study.programCode}.`,tone:"good"};
    if(svc.study?.done)return {title:"Preventivi pronti",detail:`Scegli Economico o Rapido per ${svc.study.programCode}.`,tone:"good"};
    return {title:"Prototipazione pronta",detail:"Avvia un confronto su un progetto R&S attivo.",tone:"good"};
  }
  if(room.type==="devstudio"){
    if(g.marketStudy?.roomId===room.id){
      const {block}=marketStudyStatus(g);
      return block?{title:"Confronto sospeso",detail:block,tone:"warning"}:
        {title:"Confronto prezzi",detail:"Lo Studio prepara le stime per sei settimane.",tone:"good"};
    }
    const svc=devStudioService(g,room);
    if(!svc.ready)return {title:"Studio non pronto",detail:svc.reason??"Completa dotazioni e assegna uno scienziato.",tone:"warning"};
    if(svc.study&&!svc.study.done)return {title:"Valutazione in corso",detail:`Analisi commerciale per ${svc.study.programCode}.`,tone:"good"};
    if(svc.study?.done)return {title:"Profilo pronto",detail:`Scegli Mercato ampio o Nicchia per ${svc.study.programCode}.`,tone:"good"};
    return {title:"Studio prodotti pronto",detail:"Seleziona una molecola dalla preclinica in avanti.",tone:"good"};
  }
  if(room.type==="wellness"){
    const {guest,block,returnWeek}=wellnessService(g,room);
    if(block)return {title:"Centro non pronto",detail:block,tone:"warning"};
    return {title:guest?"Seduta in corso":"Centro pronto",detail:guest?guest.name+" · rientro previsto sett. "+returnWeek:"Prenota un recupero per un dipendente affaticato.",tone:"good"};
  }
  if(room.type==="arcade"){
    const seats=loungeSeats(g).filter(s=>s.roomId===room.id);
    if(!seats.length)return {title:"Manca un gioco attivo",detail:"Installa un Tavolo da gioco o un Cabinato cooperativo alimentato.",tone:"warning"};
    const used=Object.values(g.productionReport?.staffLoungeVisits??{}).filter(v=>v.roomId===room.id&&v.partnerId).length;
    return {title:"Sala giochi pronta",detail:`${seats.length} posti a coppie · ${Math.floor(used/2)} partite nell’ultimo turno.`,tone:"good"};
  }
  if(room.type==="hr"||room.type==="cafe"){
    const block=serviceBlock(g,room);
    if(block)return {title:"Servizio in attesa",detail:block,tone:"warning"};
    return room.type==="hr"?{title:room.vacancy?"Ricerca in corso":"Ufficio pronto",detail:room.vacancy?"Colloqui al prossimo cambio turno.":"Scegli un ruolo per cercare due candidati.",tone:"good"}:
      {title:"Caffetteria pronta",detail:"Un posto per le pause brevi dei reparti vicini.",tone:"good"};
  }
  if(room.type==="classroom"){
    const {block,student,rate,partner}=classroomService(g,room);
    if(block)return {title:"Aula non pronta",detail:block,tone:"warning"};
    return {title:student?"Aula occupata":"Aula libera",detail:student?student.name+(partner?" e "+partner.name:"")+" · "+student.course!.modules+"/2 moduli":rate===2?"Corso in una lezione.":"Corso in due lezioni.",tone:"good"};
  }
  if(room.type==="canteen"){
    const food=room.slots.some((s,i)=>s.item?.defId==="bancone-mensa"&&gearOn(g,room.id,i));
    const seats=loungeSeats(g).filter(s=>s.roomId===room.id);
    if(!food)return {title:"Mensa non disponibile",detail:"Installa o alimenta il bancone ristoro (1 kW).",tone:"warning"};
    if(!seats.length)return {title:"Mancano i tavoli",detail:"Installa un tavolo con sedute: offre quattro posti.",tone:"warning"};
    const used=Object.values(g.productionReport?.staffLoungeVisits??{}).filter(v=>v.roomId===room.id).length;
    return {title:"Mensa pronta",detail:`${seats.length} posti · ${used} pause registrate nell’ultima settimana.`,tone:"good"};
  }
  if(room.type==="lounge"){
    const seats=loungeSeats(g).filter(s=>s.roomId===room.id);
    if(!seats.length)return {title:"Mancano posti per il riposo",detail:"Scegli una poltrona per una persona o un divano per due.",tone:"warning"};
    const reader=seats.find(s=>s.reading);
    if(reader)return {title:"Sala relax pronta",detail:`Lettura · +${reader.readingBonus} morale. Il caffè accelera solo poltrona e divano.`,tone:"good"};
    const info=seats.some(s=>s.recovery===115)?"Poltrona · recupero +15% sul divano base.":"Recupero durante le pause.";
    const coffee=seats.some(s=>s.recovery===120);
    const note=coffee?"Caffè attivo.":room.slots.some(s=>s.item?.defId==="caffe")?"Caffè senza corrente.":room.slots.some(s=>!s.item)?"Il caffè accelera il recupero.":"";
    return {title:"Sala relax pronta",detail:coffee?"Caffè attivo · recupero +20% sul divano base.":`${info} ${note}`.trim(),tone:"good"};
  }
  if(room.type==="verification"&&room.verificationPaused)return {title:"Delega sospesa",detail:"I lotti specialistici tornano al laboratorio.",tone:"next"};
  const machines:Partial<Record<RoomType,string[]>>={verification:["stazione-specialistica"],pilot:["reattore"],plant:["reattore-gmp"],sterile:["bioreattore"],qc:["bilancia","hplc","analizzatore-rapido"],discovery:["banco"]};
  const required=machines[room.type];
  if(required){
    const installed=room.slots.map((s,i)=>({s,i})).filter(({s})=>s.item&&required.includes(s.item.defId));
    if(!installed.length)return {missing:"gear",title:"Manca l'attrezzatura",detail:room.type==="verification"?"Installa la Stazione specialistica.":room.type==="qc"?"Installa la postazione «Bilancia e pH» per controllare i lotti.":room.type==="discovery"?"Installa il Banco chimico.":"Installa il macchinario di produzione.",tone:"warning"};
    if(!installed.some(({i})=>gearOn(g,room.id,i)))return {missing:"power",title:"Attrezzatura spenta",detail:"Controlla corrente e collegamenti del campus.",tone:"warning"};
  }
  const role=roomDef(room.type).role;
  if(role&&staffIn(g,room.id,role).length===0){
    const notice=bookedRoomNotice(g,room)??{title:"Manca il personale",detail:"Assegna un dipendente adatto a questa stanza."};
    return {missing:"staff",...notice,tone:"warning"};
  }
  const arrival=researchArrival(g,room);
  if(arrival)return {title:arrival.title,detail:arrival.detail,tone:arrival.blocked?"warning":"next"};
  const job=g.jobs.find(j=>j.roomId===room.id&&j.status==="active");
  if(job){const status=productionStatus(g,job);return {title:status.label,detail:status.detail,tone:status.blocked?"warning":"good"};}
  if(room.type==="verification"){
    const state=verificationStatus(g);
    return {title:state.block??(state.waiting.length?"Controlli specialistici":"Sala pronta"),detail:state.waiting.map(j=>j.client).join(", ")||"Nessun lotto specialistico da controllare.",tone:state.block?"next":"good"};
  }
  if(room.type==="qc"){const waiting=g.jobs.filter(j=>j.status==="active"&&j.step==="rilascio"&&productionStatus(g,j).roomId===room.id).length;return {title:waiting===1?"Un lotto da controllare":waiting?"Lotti da controllare":"Controllo pronto",detail:waiting===1?"Un lotto in attesa nel campus.":waiting?`${waiting} lotti in attesa nel campus.`:"Può controllare i lotti in arrivo.",tone:"good"};}
  if(room.type==="discovery")return {title:"Ricerca attiva",detail:"Lo scienziato lavora alla priorità scelta.",tone:"good"};
  if(required)return {title:"Pronta per lavorare",detail:"Accetta un ordine compatibile per avviare la produzione.",tone:"good"};
  return {title:"Stanza operativa",detail:"Collegata e disponibile.",tone:"good"};
}
function productionBlock(s:ReturnType<typeof productionStatus>,step=0){
  if(s.issue==="cash")return hint(s.label,s.detail,"Bilancio","world",step,"warning");
  return hint(s.label,s.detail,s.roomId?"Vai alla stanza":"Ordini",s.roomId?"map":"deals",step,"warning",s.roomId??undefined);
}

// During setup an empty station is expected. Reserve warnings for a real fault.
function setupHint(g:Game,room:Room):CampusHint|null{
  const pilot=room.type==="pilot",role=pilot?"operator":"qa",step=pilot?2:5;
  const tone=g.jobs.length?"warning":"next";
  const open=pilot?"Apri pilota":"Apri laboratorio";
  const issue=roomIssue(g,room);
  if(!roomOnline(g,room))return hint(issue.title,issue.detail,open,"map",pilot?1:4,"warning",room.id);
  if(room.fault||room.halt>0)return hint(issue.title,issue.detail,open,"map",step,"warning",room.id);
  if(issue.missing==="gear"){
    const gearId=pilot?"reattore":"bilancia";
    return {...hint(pilot?"Installa il reattore":"Prepara il controllo","Nella stanza scegli "+(pilot?"il reattore da banco.":"la bilancia."),open,"map",step,tone,room.id),gearId};
  }
  if(issue.missing==="power")return {...hint(issue.title,issue.detail,"Energia","map",step,"warning"),intent:"power"};
  if(issue.missing==="staff"){
    if(bookedRoomNotice(g,room))return hint(issue.title,issue.detail,open,"map",step,tone,room.id);
    const free=g.staff.find(s=>s.role===role&&!s.roomId&&!s.booking&&!s.course&&!s.recovery);
    const who=pilot?"un operatore":"un analista";
    if(!free)return {...hint("Assumi "+who,pilot?"Assumi dal pilota o confronta i profili.":"Assumi dal laboratorio o confronta i profili.","Staff","team",pilot?3:5,tone),staffRoomId:room.id};
    return hint("Assegna "+who,free.name+" è già in squadra.",open,"map",pilot?3:5,tone,room.id);
  }
  return null;
}

export function campusHint(g:Game,playing=false):CampusHint{
  const study=waitingProgram(g);
  if(study&&!g.pendingDecision&&!g.distress?.bankrupt)
    return hint(study.code+" · In pausa","Decidi ora o rinvia.","Dossier","research",0,"warning");
  if(g.cash<0 && difficultyProfile(g).allowBankruptcy)return hint("Rischio chiusura","Ripristina la cassa o valuta il piano di salvataggio.","Bilancio","world",0,"warning");
  const pilot=g.rooms.find(r=>r.type==="pilot");
  const qc=g.rooms.find(r=>r.type==="qc");
  if(g.stats.batches===0){
    if(!pilot)return buildHint(g,"pilot",1);
    const line=setupHint(g,pilot);
    if(line)return line;
    if(!qc)return buildHint(g,"qc",4);
    if(!releaseReady(g)){
      const lab=setupHint(g,qc);
      if(lab)return lab;
      const issue=roomIssue(g,qc);
      return hint(issue.title,issue.detail,"Apri laboratorio","map",5,"warning",qc.id);
    }
    const job=g.jobs.find(j=>j.intro)??g.jobs[0];
    if(!job)return g.offers.some(o=>o.intro&&o.expires>=g.week)
      ?hint("Il primo cliente","Controlla il compenso e la scadenza.","Vedi ordine","deals",6)
      :hint("Scegli un ordine","Confronta le offerte disponibili.","Contratti","deals",6);
    const status=productionStatus(g,job);
    if(status.blocked)return productionBlock(status,7);
    const phase=!status.issue&&job.status==="active"&&job.step==="filtro"?"Filtrazione":status.label;
    return {...hint(playing?phase:"Consegna il primo lotto",playing?
      job.client+" · Scadenza S"+job.due:phase+" · Avvia il tempo per proseguire.",playing?"Segui":"Avvia","map",7,"good"),intent:"play",jobId:job.id};
  }
  const fault=stoppedLine(g);
  if(fault)return hint(fault.name+" · Guasto",fault.client?fault.client+" · Scadenza S"+fault.due:"Riparte tra "+fault.time+".","Apri linea","map",0,"warning",fault.roomId);
  const blocked=g.jobs.map(job=>({job,status:productionStatus(g,job)})).find(x=>x.status.blocked);
  if(blocked)return productionBlock(blocked.status);
  const late=g.jobs.find(j=>g.week>j.due);
  if(late)return hint("Ordine in ritardo",late.client+": controlla la linea e la coda.","Ordini","deals",0,"warning");
  if(introUpgrades(g).some(c=>!c.blocked))return {...hint("Il tuo primo investimento","Scegli un campus più veloce o più affidabile.","Migliora","map",8,"good"),intent:"upgrade"};
  if(!g.jobs.length&&g.offers.length&&deskLines(g,"pilota").some(l=>l.ready))
    return hint("Pronto per nuovi ordini","Hai capacità libera: scegli la prossima commessa.","Contratti","deals",0,"good");
  return hint("Fai crescere il campus",`${g.stats.batches} lotti consegnati. Migliora macchine e ambienti.`,"Tecnologie","tech",0,"good");
}

/** First-cycle checklist is live readiness, not a persistent achievement counter.
 * Delivery and first improvement are durable facts from the existing save. */
export const INTRO_OBJECTIVES=[
 {label:"Pilota",description:"Pilota collegato"},
 {label:"Strumenti",description:"Reattore pilota alimentato"},
 {label:"Operatore",description:"Operatore assegnato al pilota"},
 {label:"Controllo",description:"Controllo qualità collegato"},
 {label:"Squadra",description:"Strumento di controllo attivo e analista assegnato"},
 {label:"Ordine",description:"Ordine accettato o già consegnato"},
 {label:"Lotto",description:"Primo lotto consegnato"},
 {label:"Crescita",description:"Primo investimento registrato o percorso precedente superato"},
] as const;
export function introObjectiveMask(g:Game):number{
 const pilot=g.rooms.find(r=>r.type==="pilot"),qc=g.rooms.find(r=>r.type==="qc");
 const delivered=g.stats.batches>0;
 const ready=[
  !!pilot&&roomOnline(g,pilot),
  !!pilot&&pilot.slots.some((s,i)=>s.item?.defId==="reattore"&&gearOn(g,pilot.id,i)),
  !!pilot&&staffIn(g,pilot.id,"operator").length>0,
  !!qc&&roomOnline(g,qc),
  releaseReady(g),
  g.jobs.length>0||delivered,
  delivered,
  !!g.firstImprovement
 ];
 return ready.reduce((mask,done,i)=>done?mask|(1<<i):mask,0);
}
/** Only changes from an observed state, never replay a loaded save. */
export function newlyReadyObjectives(previous:number|null,current:number):number{
 return previous===null?0:current&~previous&255;
}

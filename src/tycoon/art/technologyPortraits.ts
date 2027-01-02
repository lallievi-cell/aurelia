import type {TechnologyUnlock} from "@/tycoon/engine/technologyDossier";
import type {TechId} from "@/tycoon/model";

/** Portrait art direction follows the actual technology's capability.
 * Existing campus models are reused as props; multi-prop scenes are atlas-only. */
export type PortraitProp={id:string;level?:number;x?:number;z?:number;scale?:number;rotation?:number};
export type PortraitSpec={props:PortraitProp[];accent:string;motif:string};
const p=(id:string,level=1):PortraitProp=>({id,level});
// Separate paired props along the camera's horizontal axis. Their platforms
// must stay disjoint even when both pieces are as wide as a campus desk.
export const pair=(left:string,right:string):PortraitProp[]=>[
 {id:left,x:-.64,z:.29,scale:.67},{id:right,x:.64,z:-.29,scale:.67},
];
export const TECHNOLOGY_PORTRAITS:Record<TechId,PortraitSpec>={
 gmp:{props:[p("armadietti")],accent:"#b9d1c3",motif:"Vestizione e procedure GMP"},
 acquisti:{props:[p("transpallet")],accent:"#d6ba87",motif:"Logistica dei materiali"},
 benessere:{props:[p("angolo-lettura")],accent:"#edbb6a",motif:"Pausa di lettura"},
 recupero:{props:pair("postazione-recupero","console-appuntamenti"),accent:"#6bb8a8",motif:"Recupero programmato"},
 socialita:{props:pair("tavolo-gioco","cabinato"),accent:"#e69c5d",motif:"Partita in coppia"},
 selezione:{props:pair("colloqui","candidature"),accent:"#80bad1",motif:"Colloqui"},
 pause:{props:pair("espresso","banco-rapido"),accent:"#e2a264",motif:"Espresso"},
 turni:{props:[p("tabellone-turni")],accent:"#efbb53",motif:"Turno prenotato"},
 specializzazione:{props:[p("banco-qualifiche")],accent:"#76c3aa",motif:"Qualifica di reparto"},
 tutoraggio:{props:[p("postazione-tutor")],accent:"#edbb6a",motif:"Affiancamento"},
 didattica:{props:[p("banco-coppie")],accent:"#68bfb2",motif:"Esercizi in coppia"},
 formazione:{props:pair("docente","lavagna-aula"),accent:"#e2c697",motif:"Cattedra e lavagna didattica"},
 ricevimento:{props:[p("pianificatore")],accent:"#ffbb55",motif:"Scarico programmato"},
 rinnovi:{props:[p("agenda")],accent:"#ffbf60",motif:"Calendario clienti"},
 partnership:{props:pair("tavolo-negoziale","terminale-accordi"),accent:"#d9a95b",motif:"Accordi a obiettivi"},
 commerciale:{props:[p("sala")],accent:"#e5c290",motif:"Sala di negoziazione"},
 campioni:{props:[p("smistatore")],accent:"#e7b967",motif:"Priorità di controllo"},
 rapida:{props:[p("analizzatore-rapido")],accent:"#5cc2b4",motif:"Corsia standard rapida"},
 affidabilita:{props:[p("autoverifica")],accent:"#6eb6d4",motif:"Autoverifica periodica"},
 movimentazione:{props:[p("carrello-compatto")],accent:"#e58860",motif:"Consegna di prossimità"},
 modulare:{props:[p("carrello-modulare")],accent:"#efbc71",motif:"Cambio commessa"},
 reattore50:{props:[p("reattore",2)],accent:"#87c7ca",motif:"Reattore pilota 50 L"},
 classeC:{props:[p("reattore-gmp")],accent:"#8ac1bc",motif:"Impianto GMP classe C"},
 analitica:{props:[p("hplc")],accent:"#a9bfe4",motif:"Analizzatore HPLC"},
 scaleup:{props:[p("reattore",3)],accent:"#87c7ca",motif:"Reattore pilota 200 L"},
 freddo:{props:[p("freezer")],accent:"#a4d5e8",motif:"Conservazione refrigerata"},
 packaging:{props:[p("blister")],accent:"#dfc18d",motif:"Linea blister"},
 monitoraggio:{props:[p("quadro-consumi")],accent:"#edbb6a",motif:"Priorità della rete"},
 riserva:{props:[p("accumulatore")],accent:"#5dc49a",motif:"Accumulo di picco"},
 automazione:{props:pair("console-automatica","ripetitore-linea"),accent:"#62d9ff",motif:"Segnale dal Centro alla linea"},
 flessibili:{props:[p("selettore-linea")],accent:"#f2bd62",motif:"Cambio di ordine dopo la consegna"},
 "rete-campus":{props:pair("console-rete","ripartitore"),accent:"#5adaca",motif:"Rete di distribuzione"},
 "interventi-coordinati":{props:[p("terminale-manutenzioni")],accent:"#ffb54d",motif:"Due interventi in un giro"},
 manutenzione:{props:pair("banco-riparazioni","carrello-diagnostico"),accent:"#de9364",motif:"Banco di lavoro"},
 utilities:{props:pair("generatore","trasformatore"),accent:"#ebc276",motif:"Distribuzione elettrica"},
 ideazione:{props:[p("lavagna-idee")],accent:"#f5bf61",motif:"Idee in riserva"},
 prototipi:{props:pair("banco-prototipi","comparatore"),accent:"#5cc4b4",motif:"Preventivi a confronto"},
 "scenari-mercato":{props:[p("proiettore-comparativo")],accent:"#70e0bf",motif:"Confronto dei prezzi nello Studio"},
 "sviluppo-prodotto":{props:pair("banco-prove","simulatore-mercato"),accent:"#6bb2dc",motif:"Profilo mercato e rischio"},
 memoria:{props:[p("archivio-ricerca")],accent:"#68c9bc",motif:"Memoria scientifica"},
 scoperta:{props:[p("lcms")],accent:"#b7b2e2",motif:"Scoperta molecolare"},
 acque:{props:pair("pw","wfi"),accent:"#81d0dd",motif:"Circuiti PW e WFI"},
 asettico:{props:[p("bioreattore")],accent:"#92d0c3",motif:"Bioreattore sterile"},
 preclinica:{props:[p("saggi")],accent:"#b9aee2",motif:"Piattaforma saggi in vitro"},
 brevetti:{props:[p("brevetti-desk")],accent:"#dfbf87",motif:"Banco brevetti"},
 clinica1:{props:[p("letti")],accent:"#74dfce",motif:"Unità clinica fase I"},
 clinica2:{props:[p("monitor-2")],accent:"#999bf1",motif:"Monitoraggio centralizzato"},
 clinica3:{props:[p("biostat")],accent:"#b6b0df",motif:"Biostatistica clinica"},
 affari:{props:[p("dossier")],accent:"#d7bb8a",motif:"Dossier regolatorio"},
 specialistiche:{props:pair("stazione-specialistica","banco-esiti"),accent:"#67e0c0",motif:"Stazione e banco per le verifiche"},
 stabilita:{props:[p("climatica")],accent:"#b0c5d7",motif:"Camera di stabilità"},
 licenze:{props:pair("brevetti-desk","dossier"),accent:"#e1c18b",motif:"Trasferimento dei diritti e dossier"},
 lancio:{props:[p("serial")],accent:"#d6c6a2",motif:"Serializzazione e distribuzione"},
 continuo:{props:[{id:"reattore-gmp",level:3,x:-.64,scale:.8},{id:"filtro",x:.67,z:.12,scale:.75}],accent:"#8ad4c4",motif:"Linea di processo integrata"},
 piattaforma:{props:[{id:"lcms",level:3,x:-.65,scale:.78},{id:"saggi",level:3,x:.68,scale:.78}],accent:"#c6b8eb",motif:"Due piattaforme di ricerca"}
};

/** Preserve the catalogue groups, but let the folded card show the equipment
 * depicted on the node alongside its room. Never advertise an unrelated prop
 * or a decorative prop from an advanced composition as a purchase. */
export function technologySamples(id:TechId,items:TechnologyUnlock[]){
 const models=TECHNOLOGY_PORTRAITS[id].props;
 const matches=models.flatMap(p=>items.filter(item=>
   (item.kind==="equipment"||item.kind==="upgrade")&&item.assetId===p.id&&(item.level??1)===(p.level??1)));
 const rooms=items.filter(item=>item.kind==="room");
 const room=rooms.find(item=>item.roomType===matches[0]?.roomType)??rooms[0];
 return [...new Set([...(room?[room]:[]),...matches,...items])].slice(0,2);
}

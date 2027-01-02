import type { RoomType } from "@/tycoon/model";

// Ordered by silhouette, from the left of the cutaway to the right.
// These are visual examples, never inventory or a list of prerequisites.
export const ROOM_EXAMPLES:Record<RoomType,readonly string[]>={
  hq:["scrivania","sala"],gown:["armadietti","badge"],
  warehouse:["scaffale","accettazione","transpallet"],quarantine:["gabbia","registro"],
  cold:["freezer","allarme"],shipping:["baia","gdp"],
  pilot:["reattore","cappa","filtro-pilota"],
  plant:["reattore-gmp","hvac","filtro","riempimento","cip","ipc"],
  sterile:["bioreattore","hvacb","isolatore","fill-sterile","vestizione"],
  pack:["blister","astuccio","serial"],qc:["bilancia","hplc"],
  verification:["stazione-specialistica","banco-esiti"],
  stability:["climatica","archivio-stab"],discovery:["banco","lcms","sintetizzatore"],proto:["banco-prototipi","comparatore"],devstudio:["banco-prove","simulatore-mercato","armadio-campioni"],
  preclinical:["saggi","freezer-campioni","toss"],phase1:["letti","monitor-1","pharmacy"],
  phase23:["monitor-2","pv","unitdose","biostat","imp","tmf"],
  regulatory:["dossier","brevetti-desk"],hr:["colloqui","candidature"],cafe:["espresso","banco-rapido"],wellness:["postazione-recupero","console-appuntamenti"],arcade:["tavolo-gioco","cabinato"],meeting:["tavolo-negoziale","terminale-accordi"],energycenter:["console-rete","ripartitore"],workshop:["armadio-ricambi","banco-riparazioni","carrello-diagnostico"],power:["generatore","trasformatore"],water:["pw","wfi"],
  automation:["console-automatica","ripetitore-linea","banco-supervisione"],
  canteen:["tavolo-mensa","bancone-mensa","tavolo-mensa"],
  lounge:["divano","caffe"],classroom:["docente","lavagna-aula","simulatore"],
};

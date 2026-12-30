# UX8.0 · Chi lavora nel campus

[Audit UX8.0](UX8.0.md) · [Roadmap](../ROADMAP.md) · Base `0d37f7d` · 30 dicembre 2026

**Decisione da rendere leggibile**. «Se tolgo questa persona dalla linea oggi, chi consegna venerdì e che cosa ci guadagno?» La risposta è sparsa tra scheda personale, tabellone, aula, rapporto del turno e obiettivi. Conviene collegarli attraverso la persona e la stanza già selezionate.

Verifica del codice, confronti con il motore TypeScript e lettura dei salvataggi di prova della campagna. Le proposte e i criteri di seguito sono da collaudare. Questa analisi non misura il comportamento di giocatori umani. I riferimenti a [interfaccia](../../src/components/AureliaGame.tsx) e [motore](../../src/tycoon/model.ts) indicano il simbolo da cercare. Le prove con dati preparati isolano una regola e non stimano la frequenza del problema.

## P1 · Prima di chiedere al giocatore di fidarsi di una scelta

### PE01 · Le promesse dei veterani · UX8.4 e UX8.5

**Riscontro**. In Staff → profilo → Carriera, `StaffCareerPanel` stampa la nota salvata del veterano. Le [12 specialità](../../src/tycoon/staff_xp.ts), due per ruolo, promettono effetti precisi. Il motore assegna il riconoscimento durante la promozione sul campo, ma in `src/tycoon` non risulta che i calcoli applichino queste dodici abilità. La qualifica dell’aula è un sistema diverso che applica davvero un moltiplicatore nel reparto.

**Prova**. In Campus in crescita, settimana 71, un operatore aveva «Cadenza Massima» (+20% alla linea) e un analista «Occhio di Falco» (+8 alla copertura). In una copia ho eliminato soltanto i due campi `veteran`. `roomProductionCapacity(...).reaction` è rimasta **1,85177664**, `coverage` **42,10175** arrotondata. Il turno successivo prodotto da `tick` coincide interamente, esclusi i due campi. Un'altra prova con due addetti di livello 5 sulla linea e in laboratorio ha dato 1,714608 e 39,098 con e senza i riconoscimenti. Questi confronti misurano due effetti. Gli altri dieci richiedono prove specifiche.

**Correzione e uscita**. Mantenere nome e storia del dipendente. Mostrare soltanto effetti verificati, ricavando la descrizione dall’identificativo anche per le vecchie partite. Per ciascuno dei 12 casi scegliere esplicitamente tra riconoscimento narrativo e vantaggio da progettare e bilanciare. Per ogni bonus attivo pretendere un confronto con e senza il tratto, includendo reparto sbagliato, assenza e ricarica. Evitare di attivare in blocco tutte le promesse storiche.

### PE02 · Stesso nome, due misure di morale · UX8.4 e UX8.5

**Riscontro**. Staff → Benessere indica «Morale medio». [staffWelfare](../../src/tycoon/engine/staffWelfare.ts) arrotonda al più vicino su Produzione e Qualità. [scenarioObjectives](../../src/tycoon/engine/scenarios.ts) arrotonda per difetto su tutta la squadra per le stelle dell’Officina e di Campus in crescita. Anche il [resoconto degli eventi](../../src/tycoon/engine/decisionReceipt.ts) calcola il cambiamento sulle persone presenti sia prima sia dopo.

| Caso | Benessere | Obiettivo della squadra |
|---|---:|---:|
| L’officina, settimana 49 | 86 | 82 |
| Campus in crescita, settimana 56 | 86 | 82 |
| Campus in crescita, settimana 71 | 80 | 78 |
| Caso preparato, due addetti a 74,6 e scienziato a 75 | 75 | 74, requisito 75 ancora aperto |

**Correzione e uscita**. Per la stella riportare ovunque lo stesso valore del motore. Specificare «Produzione e Qualità» per l’indicatore locale. Far aprire dal requisito il gruppo corretto. Ripetere la prova a cavallo di 70 e 75, con un’assunzione e dopo una partenza. Conservare il criterio delle stelle e i record.

### PE03 · Il posto libero che rifiuta l’assegnazione · UX8.3

**Prova**. Nello scenario di test `shiftCampus` dei [test motore](../../scripts/aurelia-engine.test.mjs), liberare l’operatore e prenotarlo sul Tabellone del suo Locale pilota da un posto. [staffVacancies](../../src/tycoon/engine/staffVacancies.ts) restituisce un posto libero con l’operatore disponibile. [staffOverview](../../src/tycoon/engine/staffOverview.ts) lo conta fra i «Da assegnare». In Gestione → Posti disponibili, `Team` offre «Assegna». `assign` risponde di annullare prima la prenotazione. Il [percorso dalla stanza](../../src/components/atelier/RoomRecruitment.tsx) filtra invece le prenotazioni. Con un operatore in aula, `seatsFor` propone il posto d’origine libero, ma `assign` respinge il trasferimento. La scheda in mappa già nasconde questi incarichi durante il corso.

**Correzione e uscita**. Separare posto libero adesso, posto riservato per la prossima settimana e persona effettivamente spostabile. Un solo controllo di disponibilità per mappa, Gestione e assunzioni, con collegamento al turno o al corso che impedisce la mossa. Provare due linee omonime, annullamento, rimozione del tabellone, cambio turno e salvataggio. Nessun comando attivo deve fallire a stato invariato.

### PE04 · Il costo di crescere e di rinunciare · UX8.3–5

- **Ultimo livello**. Prova preparata con operatore al livello 5, 1.299 punti e nessuna specialità. Una promozione sul campo assegna il riconoscimento. Dopo `train` o due lezioni in aula il livello è già 6, altra esperienza lascia il premio assente. La scheda segnala il requisito di esperienza, ma la conferma non spiega l’ultima occasione. Prima di iscrivere mostrare «Se sale ora al livello 6, non potrà più diventare veterano». Verificare anche chi ha già il titolo.
- **Ritiro e congedo**. [CourseProgress](../../src/components/atelier/Classroom.tsx) avverte del ritiro di entrambi, ma `withdrawCourse` comunica la perdita della quota nel diario dopo la decisione. `dismiss` manda al rientro anche il partner di corso, mentre la conferma di congedo cita solo squadra e posto. Rendere espliciti il mancato rimborso, i due nomi e la linea che resta scoperta. Verificare interruzione singola, tutoraggio, coppia e congedo dopo la prima lezione.
- **Durata**. Il [Centro benessere](../../src/components/atelier/WellnessSocialPanel.tsx) indica «Reparto scoperto per il turno» anche selezionando due settimane. `wellnessService` stima il rientro con le settimane residue più una. Mostrare «Due settimane di recupero. Rientro previsto alla settimana 13» per una prenotazione alla 10. Simulare un’interruzione di corrente, aggiornare la stima e conservare la dicitura «senza rimborso».

## P2 · Ridurre le decisioni ripetute e rendere visibili le conseguenze

| Caso e fase | Riscontro | Intervento da provare e criterio di uscita |
|---|---|---|
| PE05 · Assunzioni · UX8.2–3 | [Ufficio personale](../../src/components/atelier/CampusServices.tsx), Gestione, galleria candidati e richiesta dalla stanza passano dalla [stessa offerta](../../src/components/atelier/StaffDecisions.tsx). Chi entra rimane senza destinazione. Il percorso dalla stanza conserva il posto e propone poi «Assegna e segui». | Quando la richiesta proviene da un reparto e il posto è ancora valido, offrire «Assumi per il laboratorio» nella conferma esistente. Conservare l’assunzione libera e il confronto tra profili. Verificare direzione piena, scadenza, posto appena occupato, salario e costo una volta sola. |
| PE06 · Copertura · UX8.3 | Il [tabellone](../../src/components/atelier/Classroom.tsx) mostra il tipo della stanza di provenienza. Due Locali pilota hanno la stessa etichetta. `courseQuote` conta gli assegnati, mentre [staffJourney](../../src/tycoon/engine/staffJourney.ts) controlla anche l’arrivo del sostituto. | Usare il nome identificabile della sala. Prima di prestare l’unico addetto distinguere «Sostituto in viaggio» e «Già al lavoro». Verificare andata, corsi e rientro con posto occupato. Non promettere il 6% di aumento dell’intera produzione per un bonus individuale. |
| PE07 · Aula e obiettivi · UX8.5 | [advanceScenario](../../src/tycoon/engine/scenarios.ts) conta persone che completano due moduli. Coppia di allievi +2, allievo con tutor +1, qualifica completata +1, formazione immediata +0. «Corsi completati in aula» lascia implicita l’unità. | Mostrare «Ogni allievo che termina il corso vale un punto» con incremento previsto nell’offerta e accredito solo al completamento. Verificare il secondo corso della stessa persona, ritiro e ricarica senza doppioni. |
| PE08 · Pause · UX8.5 | Una visita spontanea animata da [staffFreeTime](../../src/tycoon/engine/staffFreeTime.ts) non prenota un servizio. La campagna legge solo `staffLoungeVisits` con riposo positivo. Una seduta programmata segue un altro conteggio. | Dalla stella aprire l’ultimo turno, distinguere «Passaggio», «Pausa utile» e «Nessun posto». Mostrare il nome e il motivo del mancato progresso. Verificare il caso di due colleghi in Sala giochi e di uno solo che cerca un’altra pausa. Nessun ordine manuale di andare al bar. |
| PE09 · Carattere · UX8.4 e UX8.6 | `TRAIT_NOTE` riusa la frase sui trial per «Calmo» anche al colloquio Qualità. Nel motore la riduzione del rischio riguarda il ruolo clinico. Cambiando solo l’analista da Calmo a Preciso nel caso di prova, `qualityTarget` è rimasto 47,5. | Abbinare testo a ruolo ed effetto. Per un analista calmo si può descrivere la preferenza per una pausa tranquilla. Verificare tutte le 12 coppie ruolo-tratto previste da `TRAIT_FOR`, distinguendo comportamento osservabile e vantaggio misurabile. |

## P2 e P3 · Le notizie che meritano attenzione

**PE10 · P2 · UX8.4 e UX8.6**. Il [catalogo degli eventi](../../src/tycoon/events.ts) ha 29 dilemmi, 58 alternative, quattro opzioni con rischio esplicito. Le descrizioni misurano da 121 a 169 caratteri, mediana 140. [DecisionModal](../../src/components/DecisionModal.tsx) richiede una scelta e conferma, ammette il rinvio solo se nessuna opzione è accessibile. L’intervallo minimo è sette settimane, dalla settimana 11 e solo con condizioni idonee. Il saldo e le conseguenze sono già simulati senza consumare il sorteggio. Conservare questa affidabilità. Sostituire «Conferma A» con il verbo scelto e portare nella prima riga il costo in gioco. Evitare la promessa «sempre una scelta gratuita» del piano storico. Un evento richiede almeno 15.000 € e viene filtrato a 14.999 €. Altre opzioni possono addebitare denaro anche senza anticipo. Verificare le 58 anteprime, la cassa in rosso, il rinvio su vecchio salvataggio e il diario dopo la riapertura.

**PE11 · P2 · UX8.6**. Dei [22 annunci](../../src/tycoon/engine/campusAnnouncements.ts), 12 hanno una condizione. Con `setupPilot(newGame("Accademia","sintesi",2))`, due consegne predisposte, tecnologia `socialita` e Sala giochi costruita a (0,5), `pickCampusAnnouncement(game,0)` ha celebrato un record al cabinato con entrambi i posti macchina vuoti. Per la prima battuta attendere una partita reale. Se non c’è un risultato registrato, usare un commento d’atmosfera. Provare anche Caffetteria vuota, sala spenta e laboratorio con sola autoverifica. Nessun messaggio deve dichiarare attiva una funzione assente.

**PE12 · P3 · UX8.6–7**. [CampusFeedback](../../src/components/atelier/CampusFeedback.tsx) conserva 20 avvisi in sessione, separa il diario salvato e protegge il primo incasso. Un annuncio ordinario dura 3,6 secondi, sospendibili con tocco o focus. L’intervallo minimo tra annunci è cinque settimane. Verificare a 4× una notizia leggera insieme a un guasto e a un premio. Il giocatore deve ritrovare la causa del guasto dopo aver chiuso il premio e dopo la ricarica. Mantenere il filtro delle decisioni e lasciare le battute facoltative.

## Prova di uscita UX8.7

Consegna al giocatore una partita con due linee, una persona prenotata, una lezione già iniziata e una stella ancora da ottenere. Chiedi «Puoi far riposare chi è stanco senza fermare la prossima consegna?» Poi lascia passare una settimana e riapri la partita. Registra se individua il reparto che rischia di restare vuoto, distingue chi può sostituire il collega, comprende il costo e sa spiegare perché la stella è avanzata o è rimasta ferma. Ripetere su telefono e desktop. Conservare i comandi diretti, i ritratti riconoscibili e i percorsi reali già presenti.

Per replicare i confronti preparati usare [il caricatore TypeScript](../../scripts/aurelia-test-loader.mjs) e le funzioni `trainingCampus` e `shiftCampus` definite nei [test del motore](../../scripts/aurelia-engine.test.mjs). Le settimane dei salvataggi sono esempi osservati in una carriera di prova. Le soglie in tabella sono replicabili anche senza quei salvataggi.

### Ripetere PE01, PE02 e PE11

Dalla radice del progetto con le dipendenze installate. Lo script prepara stati in memoria e non salva partite. Su `0d37f7d` restituisce `75 74 false`, due coppie di valori identiche e l’annuncio del record in una sala vuota. I risultati descrivono i difetti da correggere, non requisiti da rendere permanenti.

```bash
node --input-type=module <<'JS'
import { load } from "./scripts/aurelia-test-loader.mjs"
const m = load("src/tycoon/model.ts")
const { setupPilot } = load("src/tycoon/engine/simulator.ts")
const { VETERAN_PERKS } = load("src/tycoon/staff_xp.ts")
const { staffWelfare } = load("src/tycoon/engine/staffWelfare.ts")
const { startScenario, scenarioObjectives } = load("src/tycoon/engine/scenarios.ts")
const { pickCampusAnnouncement } = load("src/tycoon/engine/campusAnnouncements.ts")
const { game } = setupPilot(m.newGame("Accademia", "sintesi", 2))
game.stats.batches = 2
const g = m.tick(game)
for (const person of g.staff) {
  if (["operator", "qa"].includes(person.role)) {
    person.skill = 5
    person.morale = 74.6
  }
}
const run = startScenario("crescita", { officina: 1 })
const goal = scenarioObjectives(run, g).flat().find(x => x.id.endsWith("morale-75"))
console.log(staffWelfare(g).averageMorale, goal.current, goal.met)
const rates = x => [m.roomProductionCapacity(x, x.rooms.find(r => r.type === "pilot")).reaction, m.coverage(x)]
const twin = structuredClone(g)
twin.staff.find(s => s.role === "operator").veteran = VETERAN_PERKS.operator[1]
twin.staff.find(s => s.role === "qa").veteran = VETERAN_PERKS.qa[0]
console.log(rates(g), rates(twin))
game.tech.push("socialita")
const arcade = m.placeRoom(game, "arcade", 0, 5)
console.log(arcade.rooms.at(-1).slots, pickCampusAnnouncement(arcade, 0).text)
JS
```

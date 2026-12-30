# UX8.0 · Dalla prima ricerca alle vendite

30 dicembre 2026 · [Audit generale](UX8.0.md) · [Roadmap](../ROADMAP.md) · Base `0d37f7d`

Il problema più urgente riguarda la continuità della partita. Una scelta tecnologica legittima può impedire il deposito del brevetto e fermare anche tutti gli altri reparti. Le altre priorità riguardano il costo reale delle scelte, il passaggio da una schermata all'altra e la lettura delle conseguenze a distanza di settimane.

**Metodo.** Esecuzione dei moduli TypeScript con il [caricatore dei test](../../scripts/aurelia-test-loader.mjs), lettura dei comandi raggiungibili nell'[interfaccia](../../src/components/AureliaGame.tsx) e confronto con il [motore](../../src/tycoon/model.ts). Le misure di questo capitolo sono di simulazione e di struttura. Le difficoltà percepite, le parole da preferire e il ritmo sono ipotesi da convalidare con persone. Le proposte non cambiano la versione misurata.

## R1 · Il brevetto può fermare tutto il campus

**P0 · Anticipare la correzione rispetto al rifacimento dell'avvio.** Nella strategia `rd_products` con seme 79, alla settimana 118 lo studio passa da Preclinica a Brevetto. È un passaggio gratuito. La molecola non è ancora brevettata. La simulazione ordinaria in questo punto compra Clinica I. Abbiamo confrontato due percorsi partendo dallo stesso stato.

| Scelta | Stato osservato |
|---|---|
| Conservare la riserva prevista da [strategyTrial](../../src/tycoon/engine/strategyCalibration.ts) | Il gestore automatico deposita il brevetto e cede il progetto alla settimana 119. Il campus arriva a 260 turni. |
| Spendere 106 dei 118,8 punti in altre dieci tecnologie disponibili | Restano 949.089 € e 12,8 punti. Clinica I ne richiede 18. Il tempo resta fermo alla settimana 118. Lo stato sopravvive al passaggio in JSON e a `normalize`. |

Il punto decisivo è l'ultimo acquisto, Postazioni modulari. Prima restano 18,8 punti, dopo 12,8. Il pulsante di acquisto verifica il proprio prezzo, senza avvisare che sta consumando la riserva necessaria a proseguire.

- `researchGate` richiede l'Unità fase I e la sua farmacia per depositare. `advanceProgram` imposta il brevetto solo durante quel deposito. `licenseOut` richiede il brevetto e `proofOf` impedisce di sbloccare Licensing prima del primo deposito.
- [canAdvance](../../src/tycoon/engine/session.ts) blocca le settimane con un progetto in attesa. Vale per avvio, avanzamento singolo e barra spaziatrice. I contratti e la generazione di conoscenza richiedono un turno. Nel caso riprodotto non ci sono dilemmi pendenti. Il [premio in conoscenza per il primo progetto](../../src/tycoon/achievements.ts) è già riscosso, quelli per brevetto e fase III sono ancora irraggiungibili. Un prestito può fornire cassa, non punti.
- L'interfaccia consente di cambiare scheda. Chiudere il dossier lascia attiva l'attesa. Il rinvio di un evento gestionale è un comando diverso. Non abbiamo trovato un rinvio equivalente per il programma. La portata del difetto è la singola partita in quello stato. Non si sono osservati dati cancellati.

**Uscita proposta.** Conservare la pausa alla prima decisione. Consentire «Riprendi il campus e lascia in attesa il progetto». Esplicitare cosa manca, dare accesso alla tecnologia e mantenere il progetto visibile. Prima di consumare gli ultimi punti utili segnalare l'effetto sul programma. Il rinvio deve consentire al resto del campus di lavorare senza finanziamenti gratuiti, avanzamento dello studio sospeso o rinnovo automatico della pausa a ogni settimana.

**Prova di regressione.** Ripetere la biforcazione sotto, salvare e riaprire prima e dopo il rinvio. Guadagnare i punti mancanti, riprendere lo studio, depositare e scegliere se cedere. Verificare anche carenza di denaro, due studi in attesa, un altro evento pendente e insolvenza. Preservare i vincoli estranei alla ricerca. Controllare che il solo rinvio non consumi casualità, materiali o cassa e che nessun premio venga duplicato.

<details>
<summary>Riprodurre R1 con Node dalla radice del repository</summary>

Il codice registra una copia del primo passaggio al brevetto senza cambiare la strategia. La diramazione usa solo i comandi di acquisto. Eseguire sulla revisione indicata, dopo l'installazione delle dipendenze.

```bash
node --input-type=module <<'JS'
import {load} from './scripts/aurelia-test-loader.mjs'
const m = load('src/tycoon/model.ts')
const {canAdvance} = load('src/tycoon/engine/session.ts')
const {strategyTrial} = load('src/tycoon/engine/strategyCalibration.ts')
const advance = m.advanceProgram
let atPatent
m.advanceProgram = (g, id, ...args) => {
  const next = advance(g, id, ...args)
  if (next.pipeline?.some(p => p.id === id && p.stage === 'patent')) {
    atPatent ??= structuredClone(next)
  }
  return next
}
const normal = strategyTrial('rd_products',79)
m.advanceProgram = advance
console.log(normal.errors, normal.samples.at(-1).licensesCompleted)
let g = atPatent
for (const id of ['classeC','analitica','scaleup','acque','freddo',
  'packaging','ideazione','prototipi','sviluppo-prodotto','modulare']) {
  if (m.techGate(g,id)) throw Error(id)
  g = m.buyTech(g,id)
}
for (const x of [g, m.normalize(JSON.parse(JSON.stringify(g)))]) {
  const p = m.waitingProgram(x)
  console.log(x.week, x.cash, x.science.toFixed(1), p.stage, p.patented,
    canAdvance(x), m.techGate(x,'clinica1'), m.researchGate(x,p))
}
JS
```

La prova ha restituito un percorso ordinario senza errori e una licenza. Su entrambe le letture della diramazione il programma è in `patent` con `patented=false`, `canAdvance=false` e richiesta di altri 6 punti arrotondati per eccesso.

Un controllo separato con le funzioni di [salvataggio](../../src/tycoon/save.ts) e archiviazione in memoria come nei [test della carriera](../../scripts/aurelia-career.test.mjs) ha ripetuto l’importazione in uno slot libero, la riapertura, l’esportazione e l’importazione nel secondo slot. Tutte le letture conservano lo stesso blocco.

</details>

## Quanto si gioca oltre il primo campus

Sono stati ripetuti i sei percorsi del profilo ricerca di [M5.4](M5.4-calibration.md) sul codice attuale. Nessun errore di simulazione segnalato. Gli importi sono la cassa finale, non il profitto.

| Seme | Prima licenza, settimana | Licenze a 260 turni | Tecnologie acquisite | Cassa finale |
|---|---:|---:|---:|---:|
| 42 | 200 | 2 | 9 | 2.602.188 € |
| 79 | 119 | 1 | 8 | 1.736.906 € |
| 116 | 123 | 2 | 8 | 2.639.123 € |
| 153 | 214 | 1 | 8 | 1.945.183 € |
| 190 | 121 | 3 | 9 | 2.272.466 € |
| 227 | 119 | 2 | 8 | 1.479.387 € |

A 52 e 104 turni nessuno dei sei aveva ceduto o lanciato un prodotto. A 260 turni, 11 cessioni complessive, nessun lancio e zero ricavi da vendite proprie. Il gestore privilegia la prima licenza e conserva riserve specifiche prima di impegnare nuovi reparti. Questi risultati misurano la sua politica. Non stimano la frequenza del blocco R1 né dimostrano che un giocatore non possa lanciare un prodotto.

**UX8.7 · Prova che manca.** Confrontare due rami dello stesso campus senza capitali aggiunti. In uno cedere il primo brevetto. Nell'altro finanziare uno sviluppo fino al lancio o documentare il primo ostacolo, distinguendo errore di orientamento, perdita economica e rischio previsto. In caso di lancio proseguire fino al primo riordino completato e al bilancio della vendita. Registrare quante volte il giocatore deve tornare alla mappa solo per capire cosa manca. Non considerare la cessione o un lancio da stato già approvato una prova del percorso completo.

## R2 · Il costo di una scelta supera spesso quello del nodo

**P1 · UX8.4 e UX8.5.** L'[albero](../../src/tycoon/engine/technologyOverview.ts) ha 51 tecnologie, 7 aree, 60 collegamenti, 15 fra aree diverse. Il disegno compatto a scala 1 misura 960 × 3.356 pixel logici prima del ritaglio nella finestra. Per una nuova partita Sintesi su mappa 2 nessun nodo è acquistabile al primo turno. Conservare scorrimento nativo, navigazione per area, zoom, ritorno all'obiettivo e percorso che conta le dipendenze condivise una sola volta.

| Obiettivo in Sintesi | Nodi mancanti all'inizio | Costo delle sole tecnologie | Punti | Condizione che l'albero da solo non risolve |
|---|---:|---:|---:|---|
| Licensing | 3 | 280.000 € | 28 | Primo deposito effettuato |
| Sviluppo prodotto | 5 | 515.000 € | 48 | Progetto nella fase idonea e studio operativo |
| Processo asettico | 7 | 698.000 € | 65 | Qualità e infrastruttura adatte |
| Lancio globale | 8 | 988.000 € | 105 | Approvazione o prodotto già presente |
| Piattaforma | 9 | 1.348.000 € | 135 | Lancio o cessione e tutti i prerequisiti del ramo |

Calcolo ripetibile con [technologyRoute](../../src/tycoon/engine/technologyRoute.ts) su `newGame("Campus Strategia","sintesi",2)`. I totali sono corretti per le dipendenze dichiarate. Nella scheda estesa sono esplicitamente esclusi edifici, attrezzature, personale e programmi. Il problema è l'interpretazione del totale sintetico prima di aprirla.

Per la prima licenza servono anche Preclinica e Clinica I. Sono almeno **5 tecnologie, 600.000 € e 62 punti** contando gli acquisti lordi, prima di stanze, programma, premi ed eventuali sconti. Non tutti i campus devono comprare lo stesso terreno. `roomAllowedOnLand` cambia tra mappa classica ed estesa. Il [glossario](../../src/tycoon/engine/glossary.ts) consiglia la licenza per evitare di costruire le stanze cliniche. Oggi si possono evitare i successivi studi, ma occorre comunque predisporre l'Unità fase I.

**Prova d'uscita.** Da «Voglio cedere un progetto» il giocatore individua il costo delle tecnologie, la condizione operativa corrente e il reparto da preparare prima di immobilizzare i fondi. Può tornare al progetto iniziale dopo aver aperto il requisito. Verificare anche che il primo dossier possa scegliere una delle autorità disponibili senza attendere la serializzazione legata a Lancio globale. La via FDA richiede quell'attrezzatura, mentre il relativo sblocco richiede già un'approvazione o un prodotto.

## R3 · Trovare una tecnologia partendo dal proprio problema

**P2 · UX8.3 e UX8.4.** Il [catalogo](../../src/tycoon/engine/technologyAreas.ts) normalizza accenti e maiuscole. La prova con `technologyOverview(g).rows.filter(r => matchesTechnology(r, testo))` ha trovato due risultati per «guasti» ma zero per «riparazione», «meno scarti», «secondo progetto» e «farmacia». «Farmaco» restituisce soltanto Clinica III. Sono esempi riproducibili, non una raccolta delle ricerche degli utenti.

Aggiungere parole del giocatore ai nodi e alle funzioni pertinenti. Usare «conoscenza» anche negli avvisi che oggi dicono «scienza». Distinguere il primo acquisto dal beneficio facoltativo di [padronanza](../../src/tycoon/engine/technologyMastery.ts). Il percorso selezionato vive nello stato locale di `TechTree`. Passare al Catalogo azzera l'obiettivo, e la selezione di un nodo azzera la ricerca.

**Prova d'uscita.** Cercare «secondo progetto», raggiungere Piattaforma, controllare il primo ostacolo e tornare alla ricerca originale senza ripetere la digitazione. Ripetere con «riparazione» e due alternative. Preservare risultato, filtro e posizione dopo una visita breve al reparto, con una via chiara per azzerarli.

## R4 · Due progetti, un solo laboratorio libero

**P1 · UX8.3 e UX8.5.** [researchOverview](../../src/tycoon/engine/researchOverview.ts) distingue decisioni, blocchi, code e lavoro in corso. Ci sono 11 tappe raggruppate in 5 capitoli. Un secondo posto progetto non garantisce due squadre. Il laboratorio che lavora su uno studio rinuncia alla propria produzione di conoscenza. La Lavagna idee può occupare un turno. La priorità «Conoscenza» può far apparire un progetto in coda finché non viene cambiata, anche se il banco è libero. Il motivo esiste nel dettaglio. Il segnalino riassume i casi in «In coda».

**Prova d'uscita.** Nella [scheda laboratorio](../../src/components/atelier/ResearchLabs.tsx) distinguere una coda che si risolve da sola da una sospensione scelta dal giocatore. Con due progetti, un banco, una proposta in preparazione e poi una priorità manuale, anticipare quale progetto farà progressi e quale guadagno di conoscenza si sacrifica. Dare accesso al comando pertinente mantenendo il progetto selezionato.

## R5 · Preventivi, prove e conseguenze

| Rilievo sul codice | Perché può disorientare | Intervento e prova |
|---|---|---|
| **P2** · Il [confronto dei prototipi](../../src/components/atelier/ResearchStudioPanel.tsx) riporta «Durata». `estimateRemainingResearch` usa tempi convenzionali per fase, senza sottrarre il progresso già compiuto o simulare il personale. | Il confronto fra Economico e Rapido è utile, ma una durata assoluta può sembrare una data prevista. | **UX8.4** · Dichiarare la natura orientativa della stima. Confrontare uno studio appena partito e uno prossimo a fine fase. Separare effetto sull'intera ricerca e previsione del reparto attuale. |
| **P2** · Mercato ampio e Nicchia offrono ciascuno quattro indicatori. Le percentuali sui ricavi e i punti di rischio hanno basi diverse. | «134%» si presta alla lettura di un incremento del 134%. Il profilo scelto modifica anche la domanda. | **UX8.4** · Mostrare effetto e rinuncia sullo stesso progetto. Verificare con e senza padronanza, distinguendo punti percentuali, moltiplicatori e importo stimato della licenza. |
| **P1** · La [decisione scientifica](../../src/components/atelier/ResearchDecisions.tsx) espone rischio, spesa e cassa nei due esiti. Il [percorso](../../src/tycoon/engine/researchPath.ts) distingue il requisito per entrare da ciò che serve per lavorare, ma controlla stanze e attrezzature, senza prevedere tutte le assegnazioni di personale. | Si può pagare l'accesso e trovare il reparto fermo. Lo stesso termine «pronto» può indicare il pagamento consentito o il lavoro effettivo. | **UX8.3** · Conservare il pagamento anticipato volontario. Prima della spesa distinguere «Puoi entrare» da «Puoi lavorare». Provare un reparto senza personale, un ordine di materiali disattivato e un rientro dopo un esito negativo. |
| **P2** · La cronologia Esiti mantiene le ultime 20 transizioni della sessione. L'Archivio conserva i programmi conclusi. | Al rientro la lista Esiti può essere vuota nonostante una licenza o un lancio. | **UX8.6** · Qualificare già il contatore come «Questa sessione». Riaprire un archivio dopo il caricamento senza inventare settimana, causa, premio o notifica. |

## R6 · Dopo il lancio, spiegare chi vende e chi produce

**P1 · UX8.3–5.** La scheda [Prodotti](../../src/components/atelier/ProductSupplyCard.tsx) consente di tornare al dossier, mostra il prezzo e la domanda stimata, avverte quando le scorte si esauriscono. Il comando «Metti in commercio» inserisce però già una modalità di fornitura predefinita. Il criterio di `launchProduct` è la presenza di almeno una linea riconosciuta da `lineOf`. Non equivale alla disponibilità di una linea libera. La domanda iniziale è coperta da una riserva calcolata in base a [due settimane, minimo 16 unità](../../src/tycoon/balance.ts). Il problema di capacità può emergere dopo il lancio.

«Interna (100%)» e «Terzista (62%)» esprimono una quota del ricavo lordo di riferimento sulle unità corrispondenti. Non sono l'utile netto del campus. Il [calcolo effettivo](../../src/tycoon/engine/productSupply.ts) usa prima le scorte interne. Nel [caso di regressione M5.3](../../scripts/aurelia-engine.test.mjs), con domanda 10, giacenza 4 e ricavo lordo teorico 100.000 €, il terzista copre solo 6 unità e l'incasso totale è 77.200 €. Cambiando modalità, i rifornimenti interni in coda vengono cancellati, quelli già attivi terminano.

**Prova d'uscita.** Prima del lancio leggere chi produrrà e cosa potrebbe rallentare. Dal prodotto raggiungere il rifornimento interno in competizione con una commessa. Simulare stock nullo, copertura parziale, cambio di modalità con lotto attivo e con lotto in coda. Verificare che «Domanda registrata» resti distinta dalla previsione al nuovo prezzo. Alla scadenza del brevetto e alla nuova formulazione confrontare cassa, prezzo e quota. Provare infine una giacenza superiore alla soglia di riordino. Oggi la barra grafica è limitata al 100% ma `aria-valuenow` può superare `aria-valuemax`. Conservare il numero reale di unità anche nella lettura assistita.

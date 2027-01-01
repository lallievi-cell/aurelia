# UX8.3d.2 · Ampliamenti e corridoi

1 gennaio 2027 · [Verifica C04 e C05](UX8.3-verifica.md) · [Roadmap](../ROADMAP_INTERFACCIA.md)

## Criteri prima della modifica

- **Ampliamento.** Prima di spendere, mostrare misure, postazioni effettive, costo preciso e saldo. Il Magazzino cresce di due righe a sud. Il laboratorio QC cresce di una colonna a est. La capacità estesa può lasciare invariati i posti. Previsione e conferma devono usare gli stessi dati e ricontrollare fondi, ricerca, confini, arredi e passaggi. Uscendo dalla scheda si conserva la stanza.
- **Corridoi.** La proposta dalla stanza deve attraversare tratti già costruiti. Ogni casella nuova costa 8.000 €, ogni tratto riutilizzato costa zero. Il giocatore deve distinguerli sulla pianta, vedere collegamento e saldo, accorciare o annullare la proposta e ripristinarla. Su terreno vuoto il comando di rimozione non ha senso. Mantenere i rimborsi dei tratti acquistati e la gratuità dei collegamenti ripristinati dalla migrazione.
- **Compatibilità.** Nessun cambiamento a prezzi, capacità, tracciati salvati, modelli 3D o formato dei salvataggi. Una proposta è temporanea. Validare l’intera spesa prima di addebitarla.
- **Accettazione.** Ripetere i 43 ampliamenti e i percorsi interrotti su entrambe le versioni della mappa. Controllare lato occupato, fondi esatti, fondi insufficienti, arredi, annullamento, collegamento dopo la ricarica e rifiuto dei salti senza corridoi. Provare le azioni nel browser su mobile e desktop.

## Cosa vede il giocatore

In **Stanza → Sviluppo** la pianta evidenzia in giallo la superficie aggiunta. La scheda mostra le misure e le postazioni prima e dopo l’intervento, il costo esatto e la cassa residua. Il livello stanza resta un acquisto separato. Per rinunciare basta chiudere la scheda.

| Magazzino | Laboratorio QC con capacità estesa |
| --- | --- |
| [![Da 3×2 a 3×4, da tre a cinque postazioni](ux8/ux83d2-warehouse-quote.webp)](ux8/ux83d2-warehouse-quote.webp) | [![Da 4×3 a 5×3, sempre quattro posti](ux8/ux83d2-qc-quote.webp)](ux8/ux83d2-qc-quote.webp) |
| Si spendono 49.000 € per due righe nuove e due postazioni. | Si spendono 31.500 € per tre caselle. La bilancia conserva posizione, orientamento e livello. |

Da una stanza scollegata, **Pianifica l’intero percorso** propone le caselle mancanti. I numeri indicano quali si pagano. Un segno di spunta sui tratti blu mostra il collegamento esistente. Per proseguire a mano si può toccare il tratto blu adiacente. Annullando fino a svuotare la proposta, **Ripristina percorso** recupera il tracciato iniziale.

| Due tratti da pagare | Dopo due annullamenti |
| --- | --- |
| [![Due caselle nuove collegate da una esistente](ux8/ux83d2-path-route.webp)](ux8/ux83d2-path-route.webp) | [![Proposta vuota e ripristino del percorso](ux8/ux83d2-path-empty.webp)](ux8/ux83d2-path-empty.webp) |
| Il QC in (7,0) richiede (4,1) e (6,1). Il corridoio in (5,1) rimane al suo posto. Costo 16.000 €. | Nessun addebito e nessun pulsante di rimborso su terreno vuoto. La rimozione rimane disponibile sui tratti reali. |

## Regole e implementazione

- [Motore](../../src/tycoon/model.ts) · `planRoomExpansion` prepara una copia con la geometria finale e le postazioni effettive. [La scheda](../../src/components/AureliaGame.tsx) legge il preventivo. La conferma ripete i controlli sulla partita corrente e addebita una volta. Si mantengono i controlli sugli ingombri, sui terreni e sul passaggio dagli ingressi.
- [Navigazione](../../src/tycoon/engine/navigation.ts) · Quando due caselle consecutive nel preventivo sono distanti, una ricerca per passi ortogonali verifica il collegamento sulla rete già posata. Le stanze, i passaggi in diagonale e le altre proposte non fanno da ponte. `connectionPlan` continua a restituire le sole caselle mancanti, anche per la migrazione delle vecchie mappe.
- [Pianificatore](../../src/components/atelier/CorridorPlanner.tsx) · Le tappe sui corridoi esistenti spostano il centro della pianta senza aumentare il totale. Anteprima e posa usano lo stesso controllo. Premi, capienza, rimborsi e prezzi seguono le regole già in vigore.

## Risultati locali

| Caso | Prima | Con la correzione |
| --- | --- | --- |
| 43 ampliamenti realizzabili su v1 e v2, origine (5,0) | 15 errori sulle misure del Magazzino e 12 sui posti del QC | 43 preventivi coerenti con acquisto e ricarica. Negli otto casi senza posti aggiuntivi il numero resta esplicito. |
| Angolo più lontano dell’ampliamento occupato | Da verificare per entrambe le righe a sud | Tutti i 43 acquisti bloccati, inclusa la seconda riga. |
| Percorsi con caselle esistenti fra quelle da costruire | Tutti i 550 casi respinti come discontinui | 36 percorsi su v1 e 514 su v2 riusciti. Stesse caselle e stesso saldo della posa manuale. Collegamento conservato dopo il caricamento. |
| Annullamento del tracciato automatico | Su terreno vuoto appariva un rimborso di 4.000 € senza effetto | Ripristino della proposta e saldo invariato. Con soli 8.000 € si può accorciare il percorso da due tratti a uno. |

Le misure sono riferite ai casi costruiti per la prova. Il [controllo esteso](../../scripts/ux83d2-routes.mjs) rende disponibili tutti i terreni, prova il QC in posizioni a coordinate pari e seleziona 186 percorsi con almeno tre tratti nuovi. Precostruisce un tratto, tratti alternati o tutta la parte interna. Elimina i duplicati a parità di stanza e caselle mancanti. I [nove test del motore](../../scripts/ux83d2-build.test.mjs) includono anche la rimozione di un tratto fra anteprima e conferma, il saldo esatto, un euro mancante e i rimborsi dei tratti gratuiti.

La [prova browser](../../scripts/ux83d2-build.mjs) usa [partite preparate](../../scripts/ux83d2-fixture.mjs) e i comandi veri. Su Chromium sono stati provati chiusura prima dell’acquisto, conferma, ricarica, annullamento, ripristino e posa a mano. Superata anche la [prova del cantiere](../../scripts/campus-construction.mjs) a 390 px. Il test di demolizione ora tocca il centro del QC ricavato dalla telecamera corrente, verifica il nome nella conferma e annulla. Le vecchie coordinate fisse cadevano fuori dalla stanza. Restano da verificare la leggibilità su telefono fisico e la comprensione della pianta da parte di un giocatore nuovo.

## Riproduzione

Dalla radice del progetto, con Node, Playwright e la build Pages servita su `http://127.0.0.1:8080/aurelia/` oppure su `AURELIA_TEST_URL`.

```sh
node --test scripts/ux83d2-build.test.mjs
node scripts/ux83d2-routes.mjs
node scripts/ux83d2-build.mjs test-results/ux83d2/mobile 390 qc path warehouse
node scripts/ux83d2-build.mjs test-results/ux83d2/compact 320 warehouse path
node scripts/ux83d2-build.mjs test-results/ux83d2/landscape 667 partial manual
node scripts/ux83d2-build.mjs test-results/ux83d2/desktop 1280 warehouse1 path
node scripts/campus-construction.mjs test-results/ux83d2/campus 390
```

Dopo l’integrazione e la verifica di Pages, passare a [UX8.3d.3](UX8.3-verifica.md) per disponibilità dei posti, assunzione e congedo.

# UX8.3d.1 · Due ordini, una sola scorta

1 gennaio 2027 · [Verifica iniziale](UX8.3-verifica.md) · [Roadmap](../ROADMAP_INTERFACCIA.md) · Base `7a34c58` dopo [#339](https://github.com/lallievi-cell/aurelia/pull/339).

## Contratto di gioco prima della modifica

Il giocatore deve capire quale linea lavorerà, cosa manca all’altra e quanto costa rifornirla prima di far avanzare il campus. Restano validi assegnazione automatica, vincoli esclusivi, rinnovi, priorità per scadenza, acquisti e addebiti correnti. Una linea assegnata può attendere. Le scorte appartengono al campus e un acquisto manuale non costituisce una prenotazione.

- **Previsione.** Bacheca, confronto e alternative devono considerare le scorte rimaste al momento del prelievo. Includere lavoro già avviato, secondo lotto, materiali già prelevati, arrivi ammessi, costo del riordino e cassa effettivamente disponibile. Nessun movimento reale durante l’anteprima.
- **Comandi.** Dalla commessa bloccata e dal confronto aprire Scorte sull’ordine corretto, comprare la quantità mancante o modificare la politica globale. Tornare allo stesso ordine. Distinguere clienti omonimi e richiedere una nuova scelta se il lotto esce.
- **Compatibilità.** Solo stato temporaneo dell’interfaccia. Nessuna migrazione o nuova regola economica. Verificare annullamento, memoria della partita, assenza di notifiche prodotte dall’anteprima e ricalcolo dopo la ricarica.
- **Accettazione.** Ripetere Quill e Lumen con pilota e impianto GMP reali, 0, 1 e 2 unità, riordino attivo e spento, fondi sufficienti e insufficienti, linea ferma, rinnovo e consegna prenotata. Verificare anche la scelta alternativa, il costo esatto e tre turni nel browser. Mantenere i percorsi Classica e L’officina.

## Come si gioca

Con una sola unità di materiali base, Quill la usa per primo e Lumen deve aspettare. **Apri scorte** mostra la quantità per far partire Lumen, il prezzo e la cassa residua. Con **Compra 1 · 7.800 €** il campus riceve subito il materiale. **Torna a Lumen** riapre la commessa. Sono tre tocchi dal confronto al rientro. Chi preferisce lasciare gli acquisti al campus può attivare il riordino per tutti gli ordini. La scelta resta esplicita.

| Prima dell’acquisto | Scorte di Lumen | Nuovo confronto |
| --- | --- | --- |
| ![Una linea può partire e l’altra attende](ux8/ux83d1-01-lines.webp) | ![Manca un’unità dopo il prelievo di Quill](ux8/ux83d1-02-stock.webp) | ![Entrambe le linee possono partire](ux8/ux83d1-04-ready.webp) |

## Cosa determina la previsione

- [Il motore](../../src/tycoon/model.ts) esegue su una copia la stessa apertura di settimana usata dal turno, fino alla produzione. Registra assegnazioni, primo prelievo del lotto e lavoro effettivo. Il consuntivo rimane quello del turno giocato. Per limitare il costo della copia, del registro storico serve solo l’ultima chiusura.
- [Confronta](../../src/tycoon/engine/dispatchDesk.ts) ricalcola l’effetto di una scelta anche se la macchina assegnata all’altro cliente resta la stessa. [Scorte](../../src/tycoon/engine/lineSupplies.ts) prova l’acquisto minimo sullo stesso turno simulato. Partendo da zero, Lumen richiede due unità perché la prima va a Quill. Con una già disponibile basta acquistarne una. La capienza viene confrontata anche con gli arrivi prenotati.
- [Contratti](../../src/components/AureliaGame.tsx) e [Scorte](../../src/components/atelier/ContractMaterials.tsx) mantengono ordine e lotto selezionati durante la navigazione. Se il lotto esce, il comando rapido scompare fino a una nuova scelta. Le quantità libere restano in **Scegli quantità**. Economia, priorità, assegnazione automatica e formato dei salvataggi restano invariati.

## Risultati locali

| Prova | Risultato osservato |
| --- | --- |
| [Ripetizione dell’audit](../../scripts/ux83-review.mjs) senza acquistare | In partenza solo Quill. Dopo il turno Quill avanza e Lumen resta a zero in attesa di materiali. |
| [15 casi del motore](../../scripts/ux83d1-orders.test.mjs) | 15 superati. Inclusi scadenze, scorte 0/1/2, riordino, cassa dopo le uscite, linea ferma, consegna, rinnovo, riserva, deposito inattivo e integrità dello stato. |
| [Prova su Chromium](../../scripts/ux83d1-orders.mjs) con acquisto | A 390×844, 320×680 e 1280×800 il confronto non muove denaro. Un acquisto da 7.800 € porta la scorta a due. Il turno usa entrambe le unità. Dopo tre settimane e ricarica coincidono settimana, cassa, scorte e identificativi degli ordini. Verificati anche omonimi a pari scadenza e ingresso da Gestione. |
| Telefono orizzontale 667×375 | Riordino attivato mentre Scorte è aperto, cambio di turno, lotto uscito e ritorno alla stessa commessa in produzione. Nessun acquisto rapido sul lotto successivo. |
| Regressioni | 431 test del flusso motore e 275 aggiuntivi superati, 139 varianti di attrezzature entro gli ingombri. Superati TypeScript, build di sviluppo, produzione e Pages, prova del confronto e nuova partita Classica e L’officina su Chromium mobile fino al secondo ordine. |

Per ripetere le prove dalla radice con Node e Chromium di Playwright, servire la build Pages in locale su `http://127.0.0.1:8080/aurelia/` oppure impostare `AURELIA_TEST_URL`.

```sh
node --test scripts/ux83d1-orders.test.mjs
node scripts/ux83d1-orders.mjs test-results/ux83d1/mobile 390
node scripts/ux83d1-orders.mjs test-results/ux83d1/omonimi 320 names
node scripts/ux83d1-orders.mjs test-results/ux83d1/turno 667 stale
node scripts/ux83d1-orders.mjs test-results/ux83d1/gestione 1280 management
```

La prova usa [una partita preparata](../../scripts/ux83-fixture.mjs) con fondi e sblocchi anticipati. Gli acquisti e i turni passano dai comandi reali. Restano da misurare la fluidità su telefono fisico con molte commesse e la comprensibilità per un nuovo giocatore. Prossimo punto della [verifica](UX8.3-verifica.md) · UX8.3d.2, ampliamenti e corridoi.

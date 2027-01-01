# WORLD.1a · Chi ricorda la consegna

Prima di intervenire sulla simulazione, confrontare con [WORLD.0](WORLD.0.md) e con le [regole v3.2](../ROADMAP_GAMEPLAY_V32.md). Ramo gameplay `feat/world1a-promessa-clienti` riallineato a `078c3c8` dopo la [#353](https://github.com/lallievi-cell/aurelia/pull/353).

- Prima della firma, far capire in una frase la priorità e il rischio. Mantenere visibili costo, termine e azione. Non aggiungere un passaggio. Seguire l’ordine nella coda e nei controlli.
- Per le nuove firme, valutare la promessa una volta alla chiusura del contratto. Rispettare la scadenza aggiornata. Confrontare Oster puntuale con Oster in ritardo, poi con Marrow dopo uno scarto. Evitare doppi addebiti per accordo, rinnovo e ordine. Conservare la regola precedente per impegni senza versione. Nuovo ordine guidato protetto.
- Mostrare vicino all’incasso la causa e il saldo effettivo, conservare l’esito a 4× e alla riapertura. Nessuna nuova notifica bloccante. Verificare saturazione dei controlli, scadenza inclusiva, più lotti, estremi di fiducia e recupero.
- Escludere le aziende acquisite da pressione, eventi e ricerca, mantenendole consultabili nello storico. Provare nessun concorrente attivo, un concorrente, acquisizione durante una ricerca e riapertura con avviso scaduto.
- Ripetere confronto su 624 turni, prove abbinate di economia, verifica su pagina statica a 390 e 1280 px e regressioni di salvataggio. Distinguere prove simulate e osservazioni umane.

## Cosa cambia per chi gioca

«Per noi conta la data.» Oster & Vale chiede due lotti. La linea prevede cinque settimane, il cliente ne concede quattro. Prima di firmare puoi aprire la linea dalla scheda, liberarla o passare a un altro ordine. Se l’attesa maggiore viene dai controlli, il collegamento porta al laboratorio pertinente. Il tempo è una stima che include coda e rischio di rifare un lotto.

La promessa segue la commessa in coda, in produzione e ai controlli. Nell’esempio il primo lotto arriva a S9. Incassi 134.450 € e la fiducia rimane a 34. A S11 arriva il secondo, con il restante importo di 134.451 €. La ricevuta del lotto 2 indica causa e saldo. Il Diario li conserva anche dopo aver chiuso il gioco. Un avviso breve mostra incasso e variazione di fiducia.

| Ultimo lotto a S11 | Scadenza | Fiducia prima | Fiducia dopo | Compenso totale |
|---|---:|---:|---:|---:|
| In tempo | S11 | 34 | 42 | 268.901 € |
| Una settimana di ritardo | S10 | 34 | 31 | 268.901 € |

La proposta ordinaria di questa prova è senza penale. L’ordine successivo puntuale e pulito vale di nuovo +8. Per Marrow conta soprattutto evitare gli scarti. Un tentativo fallito costa 2 punti subito. Se il lotto rifatto supera il controllo in tempo, il recupero ordinario di 2 punti vale per Oster e gli altri clienti, ma Marrow attende un ordine pulito. Un commerciale chiaro può ancora recuperare un punto. [Regole complete](../GDD.md#world1a--promesse-commerciali).

## Firma e compatibilità

- Le nuove firme usano `date-v1`, `quality-v1` o `service-v1`. I rinnovi ricevono la propria versione. Restano fuori il primo ordine protetto, la produzione interna e le firme precedenti. Nessuna riscrittura dello storico. Non servono un nuovo salvataggio o un commerciale.
- La promessa si valuta al rilascio finale. La data è inclusiva e segue le proroghe. Una fattura o il suo pagamento non valutano di nuovo l’ordine. Il numero sul biglietto conta i lotti consegnati della commessa, indipendentemente da tentativi e altre commesse del turno.
- Il risultato sul lotto include l’eventuale accordo chiuso con esso. Se la perdita sull’accordo è già stata applicata, una consegna tardiva non la ripete, neppure dopo aver archiviato la scheda. Gli altri fatti del turno hanno voci proprie. La variazione è limitata al saldo effettivo, anche vicino a 0 e 100.
- La pressione, il prezzo, la ricerca e gli eventi considerano i concorrenti attivi. Un’acquisizione congela lo storico e libera i progetti dalla pressione di quel rivale. Se il leader cambia tra notizia e risposta, la decisione conserva il rivale nominato. Se il bersaglio è uscito o non è identificabile in una vecchia partita dopo un’acquisizione, si può chiudere l’avviso senza spese o vantaggi.
- File di riferimento in [regole delle promesse](../../src/tycoon/engine/clientPromise.ts), [bilanciamento](../../src/tycoon/balance.ts), [motore](../../src/tycoon/model.ts), [rivale attivo](../../src/tycoon/engine/activeRivals.ts), [riepilogo](../../src/tycoon/engine/turnNews.ts) e [Contratti](../../src/components/AureliaGame.tsx).

## Evidenze tecniche

[Proposta](world1a/offerta.webp) · [Consegna puntuale](world1a/puntuale.webp) · [Consegna in ritardo](world1a/ritardo.webp)

[Base WORLD.0](world0/simulazioni.json) · [Nuovo risultato](world1a/simulazioni.json) · [Confronti economici](world1a/economia.json)

- Stessi sei semi, 104 settimane ciascuno. Restano 329 offerte, 141 firme, 138 chiusure, 260 lotti, 87 ritorni e 14 pressioni commerciali. Il saldo positivo sui contratti conclusi tardi passa da 8 su 8 a 0 su 8. Dopo tre acquisizioni scompaiono sia la perdita di fiducia sia la falsa notizia di perdita di quota ai limiti.
- Due strategie su 20 semi a 52, 104 e 260 settimane. Prima e dopo, 10.400 turni per versione, 40 coppie con azioni uguali, nessun debito, fallimento o errore di riconciliazione. Dei 43 ordini conclusi tardi, quelli con fiducia in aumento passano da 40 a zero. Tre perdono punti, tutti di Oster. In 34 casi si osserva poi una chiusura puntuale dello stesso cliente. Tutti e 34 tornano almeno al valore precedente il ritardo. Gli altri nove non forniscono quella prova.
- Scostamento mediano di cassa tra partite abbinate a 52, 104 e 260 settimane. Con ordini ordinari 0 €, 0 €, 0 €. Preferendo le urgenze 0 €, −3.524 €, −18.217,50 €. Peggior differenza a 260 settimane −10.215 € e −84.729 € rispettivamente. Anche il rapporto con Marrow può modificare i compensi futuri in assenza di ritardo.
- **Rischio aperto per WORLD.2.** Con una sola linea senza potenziamenti, le urgenze rendono più in 20 confronti su 20 già prima del cambiamento. A 260 settimane producono più lotti tardivi in 17 casi. Provare due linee e un laboratorio saturo, misurare occasioni perse e margine per settimana di occupazione prima di variare i premi.
- [Browser](../../scripts/world1a-browser.mjs) sulla pagina statica a 390×844 e 1280×800. Si usa il preventivo ordinario realmente generato da Aurelia 79 a S7. Nel confronto si varia solo la finestra offerta prima della firma. Il ramo tardivo chiude a 4×. Controlli su stanza di destinazione, incasso, salvataggio, Diario, identità del lotto e larghezza. I test su Marrow e sull’accordo isolano invece la regola con condizioni preparate. Mancano ancora prove con nuovi giocatori e su telefoni fisici.
- Gli [otto test delle promesse](../../scripts/world1a-promises.test.mjs) e i [nove sui rivali](../../scripts/world1a-rivals.test.mjs) sono inclusi nella suite principale, anche per il controllo di Pages. Il caso Aurelia 190 a S84 protegge da un cambio di leader successivo alla notizia.

## Riproduzione

Dalla radice del progetto con dipendenze disponibili, eseguire le prove su una copia di lavoro. Per il browser usare la pagina statica in anteprima su `http://127.0.0.1:8080/aurelia/` oppure impostare `AURELIA_TEST_URL`.

```bash
node --test scripts/world1a-*.test.mjs
node scripts/world0-audit.mjs --verify > /tmp/world1a-run.json
cmp /tmp/world1a-run.json docs/implementation/world1a/simulazioni.json
node scripts/world1a-browser.mjs
```

Per ripetere il confronto economico usare lo stesso script su entrambe le versioni. Il confronto verifica la sequenza di azioni prima di calcolare le differenze.

```bash
tmp=$(mktemp -d)
git archive 2049443 src/tycoon scripts/aurelia-test-loader.mjs package.json | tar -x -C "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
cp scripts/world1a-economy.mjs "$tmp/scripts/"
(cd "$tmp" && node scripts/world1a-economy.mjs > prima.json)
node scripts/world1a-economy.mjs > "$tmp/dopo.json"
node scripts/world1a-economy.mjs --compare "$tmp/prima.json" "$tmp/dopo.json" > "$tmp/economia.json"
cmp "$tmp/economia.json" docs/implementation/world1a/economia.json
```

## Passaggio a WORLD.1b

Conservare il fatto oltre le 40 righe del Diario. Aprire lo stesso profilo dal nome nell’offerta, nella consegna e in Gestione. Iniziare con Oster e Marrow. Proporre al giocatore un confronto tra due richieste in conflitto e chiedere quale relazione vuole proteggere e perché. Registrare la prima scelta senza suggerimenti e la capacità di spiegare il risultato dopo la riapertura.

# WORLD.1b · Che cosa è successo l’ultima volta?

## Piano prima dello sviluppo

Partire dalla [#354](https://github.com/lallievi-cell/aurelia/pull/354) e riallinearsi a main dopo i controlli. Nei 40 percorsi abbinati di WORLD.1a il Diario ricordava l’ultima chiusura solo a 25 delle 142 nuove firme con Oster o Marrow. Conservare un riepilogo per cliente indipendente dalle 40 voci del Diario. Prima verificare la riapertura di Oster e Marrow, poi gli altri clienti.

- Dalla proposta, dall’ordine, dalla consegna e dalla lista Clienti aprire la stessa scheda facoltativa. Una priorità, ultimo fatto, fiducia e occasione reale. Tornare allo stesso punto. Nessun tocco aggiuntivo per firmare, nessuna pausa persa in uscita.
- Mostrare il nome del referente e le iniziali del marchio. Gli identificativi coincidono con il catalogo esistente. Concordare gli asset con grafica prima di produrre ritratti e loghi. Dimensione, specialità e preferenze sono narrative dove il motore non applica ancora una regola. Niente bonus impliciti.
- Memoria locale per salvataggio, storico breve a dimensione limitata, totali indipendenti. Contare ogni lotto cliente accettato, completare una commessa soltanto all’ultimo lotto. Puntualità inclusiva. La consegna interna non conta. Separare valore consegnato, incasso già attribuito e residuo. Mai contare due volte un anticipo o un saldo.
- Nessun recupero inventato dal testo del Diario. Per salvataggi esistenti dichiarare la prima settimana osservata, senza assegnare incassi passati o premi. Conservare fiducia, offerte, scadenze, accordi, record e saldi. Compatibilità con importazione ed esportazione, caricamenti ripetuti e dati mancanti.
- Confrontare prima e dopo sui percorsi di WORLD.1a. Prove su desktop e telefono, identità del cliente su tutti gli ingressi, rientro dopo 40 voci, assenza di proposte e salvataggio a metà ordine. Nessun cambiamento a cassa, offerte o probabilità. WORLD.1c conserva i comportamenti differenziati e WORLD.2 i livelli di relazione.

## Una data che cambia la scelta

Oster torna quando la linea sta lavorando per Nara. Chi gioca può firmare subito e mettersi in coda, aspettare che si liberi capacità oppure lasciare scadere la proposta. Basta toccare il nome per ricordare la consegna precedente. L’azione gialla torna al contratto pertinente. Se non ci sono contratti aperti, la scheda lo dice e non propone azioni fittizie.

Il [caso riproducibile](../../scripts/world1b-browser.mjs) parte dal campus pilota, sintesi, seme 79. Per riprodurre il ritardo si modifica una sola condizione prima della prima firma, tre settimane concesse a S7. L’ordine successivo, gli esiti e la fiducia provengono dal motore. Le scelte durante l’avanzamento automatico usano la risposta accessibile meno costosa.

| Momento | Cosa si vede e cosa si può fare |
|---|---|
| S7 | Due lotti per 268.901 €. La stima supera il termine. Vera Keller parte da 34 di fiducia. Si può ispezionare la linea. |
| S9 | Con il primo lotto si registrano 134.450 €. Nessuna chiusura. Riaprire la partita conserva l’avanzamento. |
| S11 | Altri 134.451 €. Un ordine chiuso, con una settimana di ritardo. Fiducia 31. |
| S31 | Le 40 voci del Diario arrivano solo fino a S20. La nuova urgenza da 337.760 € è firmabile fino a S35. La scheda conserva l’esito di S11. |
| Firma a S31 | Otto settimane previste su otto concesse. Con la coda e gli imprevisti di questa partita si chiude a S43 invece di S39. Fiducia 28. |
| Firma a S35 | Stessa proposta e stessa linea. Il termine diventa S43. Si chiude proprio a S43. Fiducia 39 e una consegna puntuale su due ordini. |

[Offerta a S31](world1b/urgenza.webp) · [Ultima consegna e nuova proposta](world1b/ritorno.webp) · [Entrambi gli esiti a S43](world1b/recupero.webp)

**Correzione emersa nella prova.** Una stima pari al limite veniva mostrata in verde. Ora «Tempi stretti» segnala l’assenza di settimane di riserva nella bacheca, nella lettera, nel profilo e nel bilancio. La lettera apre la linea o i controlli che limitano la stima. La data resta raggiungibile. Si preservano importi, stima di penale, condizioni di firma e protezioni della guida. Nessuna previsione conosce in anticipo gli scarti futuri. Attendere può far perdere l’offerta e non garantisce il recupero su altri percorsi.

[Marrow](world1b/marrow.webp) presenta un caso diverso a S58, con uno scarto seguito dalla consegna in tempo. La chiusura lascia la fiducia invariata. Il suggerimento riguarda gli scarti e non presenta una perdita ulteriore mai avvenuta.

## Memoria e salvataggi

- [Registro di gioco](../../src/tycoon/engine/clientMemory.ts) sul cliente, associato all’ID e al campus. Un solo aggiornamento alla settimana confermata dopo gli accordi. La previsione non registra nulla. L’ultima ricevuta include il saldo effettivo della promessa e dell’eventuale accordo chiuso con essa. Nessuna ricompensa aggiunta a chi apre la scheda.
- Cinque chiusure recenti per cliente. I totali del periodo osservato rimangono quando una riga esce. Un lotto interno riguarda il magazzino. Uno scarto entra nella storia dell’ordine quando si conclude.
- Valore consegnato, incasso attribuito e residuo coincidono con le consegne. Un anticipo si ripartisce per lotto. Una fattura a termine porta con sé l’ID che collega l’incasso a questo storico. Si distinguono le vecchie fatture non attribuite se il nome è univoco. Nessuna seconda registrazione di cassa.
- Per gli slot v3 privi di memoria il conteggio parte dalla settimana di apertura. Se un ordine era già a metà, la voce finale riporta la dimensione dell’intero ordine, mentre i totali comprendono solo i nuovi lotti. Nessuno storico dedotto da fiducia, data o Diario. Una memoria incoerente viene isolata e reinizializzata per il solo cliente interessato. Le sue vecchie fatture restano esigibili e separate.
- [Scheda](../../src/components/atelier/ClientProfile.tsx) facoltativa, raggiungibile dal nome nelle offerte, nelle commesse e nelle ricevute e da Contratti → Gestione → Clienti. Il tempo si ferma durante la lettura. Alla chiusura si ritrovano stato della simulazione e punto di partenza. Le preferenze di [catalogo](../../src/tycoon/engine/clientDirectory.ts) non autorizzano bonus. I nomi di fantasia e i monogrammi sono disponibili per il confronto con grafica.

## Evidenze e limiti

[Confronto con WORLD.1a](world1b/continuita.json) con venti semi, prima ordinari e prima urgenze, 260 settimane per partita. Le verifiche a 52, 104 e 260 settimane coincidono per cassa, firme, lotti e chiusure. Nei 10.400 turni si contano 2.593 firme, 544 decisioni, 4.580 lotti, 2.567 chiusure e 2.524 ordini puntuali. Pagamento immediato in questi percorsi. I 731.563.375 € complessivi di consegne sono importi lordi, prima di penali e costi.

| Nuova firma dopo una promessa | Diario ancora leggibile | Memoria del profilo |
|---|---:|---:|
| Oster & Vale | 15 su 74 | 74 su 74 |
| Marrow | 10 su 68 | 68 su 68 |
| Tutti i dieci clienti, inclusi i due sopra | 1.399 su 2.165 | 2.165 su 2.165 |

- 886 riaperture, comprese 766 dopo l’uscita della ricevuta dal Diario e 120 con trasferimento JSON tra slot. Aumento massimo misurato del JSON per i dieci clienti insieme di 8.290 byte ai punti di controllo.
- Prova separata in memoria da due archivi Git alle revisioni `078c3c8` e `bc5cae8`. Per ciascuna, 120 veri export dei percorsi ordinari e urgenti, inclusa la migrazione dalla vecchia chiave di salvataggio. I 2.400 profili ripartono senza storico. Delle 186 chiusure successive, 104 riguardano ordini già parzialmente consegnati. Si contano solo i 246 nuovi lotti. Nessuna promessa ricreata per i 93 ordini più vecchi e tutte le 93 promesse successive conservate. Altri 24 export dei tre campus, con le due specializzazioni e i semi 42 e 79, conservano otto carriere da nove stelle senza premi ripetuti.
- [Prove dedicate](../../scripts/world1b-memory.test.mjs) su anticipo dispari, saldo differito, vecchia fattura con nuova esposizione, importazione, saturazione di fiducia, scorte, guasti e limite dello storico. [Accordo e ricevuta](../../scripts/world1a-promises.test.mjs) coincidono anche in caso di penale.
- Controlli browser su Chromium a 390 × 844 e 1280 × 800. Obiettivi di prova per il test umano su telefono fisico ancora aperti. Chiedere di indicare l’ultima promessa mancata, decidere se firmare e spiegare quanto rimane da incassare, senza suggerire dove toccare. Il conteggio automatico degli esiti disponibili non misura la comprensione.

## Riproduzione

Dalla radice del progetto con dipendenze installate e Chromium disponibile, eseguire il confronto e i test. Il primo archivio usa il codice di WORLD.1a. Per il browser tenere il server di anteprima Pages aperto sulla porta 8080 in un secondo terminale.

```sh
tmp=$(mktemp -d)
git archive 656996c src/tycoon scripts/aurelia-test-loader.mjs scripts/world1a-economy.mjs package.json | tar -x -C "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
(cd "$tmp" && node scripts/world1a-economy.mjs > baseline.json)
node scripts/world1b-continuity.mjs "$tmp/baseline.json" > "$tmp/test.json"
cmp "$tmp/test.json" docs/implementation/world1b/continuita.json
node --test scripts/world1b-memory.test.mjs scripts/world1a-promises.test.mjs
npx vite build --config vite.pages.config.ts
# Secondo terminale
# npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080 --strictPort
node scripts/world1b-browser.mjs test-results/world1b
```

**Passaggio a WORLD.1c.** Verificare prima le soglie di Nordlicht e Petra. Una preferenza facoltativa non può sostituire una capacità mancante. Mantenere i termini già firmati, il primo ordine protetto e lo stesso registro. Verificare con due linee e un collo di bottiglia se l’attesa strategica di una proposta urgente domina sempre le altre scelte.

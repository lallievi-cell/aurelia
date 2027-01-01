# WORLD.0 · Chi ricorda una promessa?

**Mandato del 1 gennaio 2027.** Partire da ANIM.4, commit `a654d8a`. Prima di cambiare l’economia, seguire un cliente dal primo ordine al ritorno, una notizia fino al suo effetto e un concorrente fino all’eventuale acquisizione. Il giocatore deve poter spiegare perché rischia di perdere il prossimo lavoro e come recuperarlo.

[Piano operativo v3.2](../ROADMAP_GAMEPLAY_V32.md) · [Dati grezzi](world0/simulazioni.json) · [Schermata dei clienti](world0/clienti.webp) · [Schermata del mercato](world0/mercato.webp)

## Protocollo deciso prima delle prove

1. **Partite.** Usare gli stessi sei nomi aziendali di UX8.8. Accettare ordini pilota fattibili, uno alla volta, per 104 settimane senza ignorare decisioni o fallimento. Contare offerte distinte, clienti, contatti ripetuti, contratti finiti, modifiche del mercato e pressioni rivali. Separare ordini, lotti e incassi. Non dedurre la frequenza su altri percorsi.
2. **Casi controllati.** Confrontare sulla stessa commessa un finale puntuale e uno tardivo, senza scarti. Variare la disponibilità dei clienti e la fiducia iniziale a parità di impianto. Osservare una notizia con e senza prodotto interessato. Acquisire tre concorrenti e riaprire la partita. Dichiarare ogni condizione costruita.
3. **Vista del giocatore.** Confrontare dati e messaggi nei Contratti e nel Mercato. Osservare smartphone e desktop, anche a Radio spenta. Conservare prove della versione di partenza. Chiedere in seguito a nuovi giocatori di spiegare la preferenza di un cliente, una variazione e un rimedio.
4. **Compatibilità.** Solo lettura dei dati locali di prova. Nessuna modifica a salvataggi degli utenti, regole, valori, interfaccia o stato casuale. Controllare ripetibilità, contabilità e ricarica. Nessun test deve richiedere che un difetto resti presente.
5. **Uscita.** Consegnare dati riproducibili, limiti, priorità, proprietari delle correzioni e casi di accettazione. Separare quanto osservato da quanto progettato. I test umani rimangono un’attività distinta.


## Verdetto tecnico

**I clienti tornano già spesso, ma il gioco racconta poco di ciò che ricordano.** In sei partite sulla sola linea pilota, 87 delle 138 commesse finite arrivano dopo almeno una conclusione precedente per lo stesso cliente nella stessa partita. Si può dare valore alle relazioni prima di aggiungere altri nomi. Prima correzione proposta in [WORLD.1a](../ROADMAP_GAMEPLAY_V32.md), con due percorsi separati per la promessa del cliente e per l’uscita di scena dei rivali acquisiti.

**Stato.** Audit tecnico eseguito. I difetti sotto sono presenti nella base osservata. Le correzioni sono pianificate. Non cambia la versione giocabile. Mancano osservazioni con persone nuove e dispositivi fisici.

### Sei percorsi senza interventi sui valori

[Simulazioni complete](world0/simulazioni.json) · [Diagnostica](../../scripts/world0-audit.mjs) · [Confronto UX8.8](UX8.8-prove.md)

| Nome azienda | Offerte viste | Firmate | Concluse | Clienti serviti | Concluse dopo la prima per cliente | Lotti consegnati | Chiusure tardive | Tardive con fiducia in aumento |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Aurelia 42 | 56 | 25 | 24 | 8 | 16 | 45 | 1 | 1 |
| Aurelia 79 | 54 | 24 | 24 | 9 | 15 | 43 | 2 | 2 |
| Aurelia 116 | 55 | 24 | 23 | 8 | 15 | 43 | 0 | 0 |
| Aurelia 153 | 53 | 23 | 22 | 8 | 14 | 44 | 1 | 1 |
| Aurelia 190 | 55 | 22 | 22 | 9 | 13 | 42 | 2 | 2 |
| Aurelia 227 | 56 | 23 | 23 | 9 | 14 | 43 | 2 | 2 |
| **Totale su 624 turni** | **329** | **141** | **138** | **51 coppie cliente-partita** | **87** | **260** | **8** | **8** |

Sintesi, difficoltà Standard, mappa estesa, impostazione con [setupPilot](../../src/tycoon/engine/simulator.ts). La prima offerta pilota fattibile viene accettata a linea libera. Alle decisioni si sceglie la risposta sostenibile con minore costo iniziale. Nessun acquisto successivo. Si conta una proposta una volta per identificativo e una chiusura quando l’ultima consegna rimuove l’ordine. Le 87 commesse ripetute non sono necessariamente rinnovi C1. Tre firme erano ancora aperte alla fine.

Otto chiusure tardive hanno tutte un saldo di fiducia positivo fra apertura e chiusura del turno. Il saldo può includere altre cause. La prova a coppie sotto isola la data. Il diario registra 14 interventi commerciali dei rivali riconosciuti dal testo «parla con». Il conteggio dipende dalla formulazione e dovrà passare a un identificativo stabile. Si osservano 18 rincari e due avvii di pandemia, entrambi alla settimana 41. Le società condividono regole e calendari parzialmente legati al numero della settimana. Il campione non stima probabilità generali.

Tutte le 624 settimane chiudono con conti riconciliati. Nessun fallimento in questo percorso. La ripetizione con `--verify` riproduce gli stessi dati, senza raddoppiare il campione. Queste sei partite descrivono il punto di partenza. Per approvare modifiche economiche resta il [confronto esteso](../PIANO_ESPANSIONE.md) su almeno 20 semi.

## Quattro confronti controllati

### A · La promessa di Oster & Vale

Si parte con Aurelia 79. Si rifiutano le proposte fino a una commessa ordinaria fattibile di Oster. Si gioca fino al turno che precede la chiusura senza scarti e si riapre due volte la stessa copia JSON. Si modifica soltanto la data promessa per mettere alla prova la settimana limite. La produzione e il pagamento sono quelli del gioco.

| Ultima consegna | Scadenza imposta | Fiducia prima | Fiducia dopo | Reputazione finale |
|---|---|---:|---:|---:|
| S11 | S11 | 34 | 42 | 47 |
| S11 | S10 | 34 | 42 | 46 |

In [produce](../../src/tycoon/model.ts) il ritardo può ridurre la reputazione e applicare una penale. Il guadagno individuale alla chiusura valuta principalmente gli scarti. **WORLD.1a** deve distinguere i due esiti per il cliente che mette al primo posto la puntualità. Rispettare la data rinegoziata e la differenza tra ultima consegna e pagamento. Non estendere automaticamente una penalità economica a ogni ordine in ritardo.

### B · Il primo contratto specialistico

Si assegnano in prova terreno e sblocco, si costruisce la stanza con i comandi del gioco, si installa lo strumento e si imposta reputazione 80. Per ogni configurazione si svuota la bacheca, si esclude l’introduzione e si campionano 48 valori del contatore di sequenza a intervalli di 100. È una prova del generatore di offerte. Non certifica la capacità di eseguire il lavoro.

| Fiducia di Nordlicht e Petra Bio | Nuove proposte di fascia sterile | Alle due specialiste |
|---|---:|---:|
| Iniziale, 26 e 24 | 17 | 0 |
| Entrambe a 31 | 17 | 0 |
| Entrambe a 32 | 17 | 16 |

Con entrambe già in bacheca nel controllo aggiuntivo non si genera una nuova proposta di fascia sterile. Lo spazio residuo limita questo caso. Non prova da solo l’esclusione di clienti occupati.

In [pickClient](../../src/tycoon/model.ts) la soglia di fiducia precede la preferenza se vi sono altri clienti disponibili. In `partnershipTierFor` si può ripiegare sulla linea pilota. **WORLD.1c** deve distinguere requisito obbligatorio e preferenza, usare la stessa compatibilità nelle due sedi, offrire una via d’ingresso e provare anche il caso con più posti liberi. Conservare un ordine utile ai principianti.

### C · Il rivale comprato continua a telefonare

Per isolare il caso si assegnano 200 milioni di cassa e si effettuano le tre acquisizioni tramite `acquireRival`. Dopo ricarica risultano tutte e tre registrate. Si imposta la settimana 6 con quattro lotti storici, poi si avanza alla 7.

- Con reputazione 0, Helix Nord contatta Siena Labs e la sua fiducia scende di 2.
- Con reputazione 80, il diario dice che Helix perde quota. Le tre quote sono 8, 7 e 6 prima e dopo.

**WORLD.1a, correzione separabile.** Centralizzare l’idoneità dei rivali attivi. Applicarla a `deskMood`, `nudgeRival`, `rivalPress`, ricerca aperta e futura, scandali e [decisioni](../../src/tycoon/events.ts). Con nessun concorrente attivo non applicare pressione, non emettere notizie di variazione nulla e non cancellare lo storico. Conservare il riepilogo delle aziende già rilevate in [Bilancio](../../src/components/FinanceView.tsx). Provare acquisizione durante una ricerca contesa, ricarica, scelta pendente e duplicato.

### D · Uno shock locale si propaga a tutto il mercato

A parità di settimana e quota 12 si fa scattare il calendario alla S40 oppure lo si rinvia di un turno. La settimana chiude senza prodotti propri. Si rilevano le stime a prezzo 100. In copie separate si aggiungono due prodotti fittizi, ciascuno con 64 unità oppure zero, poi si gioca la S41. La vendita precede l’evento nel turno, perciò l’effetto sulle vendite si misura la settimana successiva.

| Caso | Indice domanda | Prezzo materiale | Vendute Respiratorio | Vendute Cardiologia | Vendute senza scorta |
|---|---:|---:|---:|---:|---:|
| Senza evento | 40 | 7.800 € | 4 | 4 | 0 |
| Pandemia respiratoria | 64 | 12.090 € | 9 | 7 | 0 |

Il modificatore globale raggiunge anche Cardiologia. Il prodotto respiratorio riceve inoltre un effetto specifico. L’assenza di vendite a scorta zero è corretta in questi casi. **WORLD.3–4** devono separare pressione sui costi, domanda per area e conseguenze sulle singole offerte. Sostituire il riconoscimento dal testo «Pandemia» con una chiave stabile. Controllare scadenza, ambito e sovrapposizione prima di introdurre cicli più complessi.

## Cosa vede il giocatore

[Prova browser](../../scripts/world0-browser.mjs) su build Pages, Chromium con WebGL, comandi effettivi. Le partite nascono dal percorso [UX8.5](../../scripts/ux85-paired.mjs), con guida nascosta per isolare i pannelli. Si apre una copia in pausa per misura. Si conta dal menu inferiore già visibile. Le azioni per il Mercato partono dalla vista Clienti.

| Partita e Radio | Formati | Contratti → Gestione → Clienti | Bilancio → Mercato | Dettagli cliente disponibili nell’elenco |
|---|---|---:|---:|---|
| S4 · attiva, primo ordine | 390×844 touch e 1280×800 | 3 | 3, passando da Altro | 10 percentuali, 0 note complete, 0 pulsanti |
| S152 · disattivata, prodotto in vendita | 390×844 touch e 1280×800 | 3 | 2 | 10 percentuali, 0 note complete, 0 pulsanti |

| Clienti subito dopo la consegna | Bilancio nello stesso turno |
|---|---|
| ![Dieci percentuali senza motivazione visibile](world0/clienti.webp) | ![Quill ha pagato 133.383 euro](world0/mercato.webp) |

Quill passa dal 30% al 38%. In [TrustPips](../../src/components/AureliaGame.tsx) entrambi i valori si arrotondano a due tacche su cinque. L’etichetta accessibile chiama il dato «fiducia», la scheda visibile riporta fascia e percentuale. La cifra corretta da sola non spiega il cambiamento. La sezione Mercato contiene tre rivali con testo descrittivo. Nessun errore di pagina rilevato, nessun debordo orizzontale misurato e nessuna modifica a settimana, cassa, stato casuale, clienti o rivali salvati. Il confronto non isola l’effetto della Radio, perché cambia anche la partita.

## Contratto dati proposto per i prossimi incrementi

| Fatto | Fonte ed identità | Momento e protezioni |
|---|---|---|
| Promessa | Identificativi cliente e ordine, priorità e versione dei termini | Alla firma. Rinegoziazione accettata con nuova data. Nessuna riscrittura nella previsione |
| Consegna | Rapporto reale, ordine, lotto e tentativo | Solo al rilascio effettivo. Non contare scarti, lavoro interno, fatture o donazioni come ordini cliente |
| Esito del rapporto | Cliente, ordine o accordo, causa, settimana, variazione applicata | Una sola volta per impegno. Separare motivi diversi, spiegare il saldo effettivo a 0 e 100. Includere clausole e dilemmi |
| Profilo | Catalogo per ID, riepilogo per partita, ultimi fatti a memoria limitata | Il Diario visibile ha 40 righe. Tenere i totali nel salvataggio senza ricostruirli da frasi troncate. Vista derivata, nessun secondo punteggio |
| Andamento | Area, periodo, prezzo e aggiornamento di mercato | Una volta per settimana, con origine, durata e limiti. Previsione su copia. Nessun tiro casuale consumato dalla consultazione |
| Storia | Identità dell’evento, fase e bersaglio ancora valido | Un solo esito economico. Riepilogo, Radio e Gazzetta leggono lo stesso fatto. Nascondere una notizia non cambia la simulazione |

Alla migrazione mantenere fiducia, ultimo contatto certo, impegni, copie precedenti e identificativi. Mostrare «Storico dalla settimana …» per i dati nuovi. Un vecchio ordine continua alle condizioni firmate. Validare input incompleti e stabili dopo due normalizzazioni. Non dedurre partnership, promesse o arretrati dal saldo di cassa. Nessun effetto retroattivo per clienti importati. Verificare che due slot con lo stesso nome rimangano separati. Testare archivi precedenti in sola copia.

**Controlli umani da fare.** Prima della firma chiedere «Cosa interessa di più a questo cliente?». Dopo la consegna «Cosa è cambiato? Cosa faresti la prossima volta?». Ripetere dopo rientro e con la Radio spenta, senza suggerire la risposta. Tracciare il primo punto di esitazione, azioni, ritorni alla mappa e parole fraintese. [Soglie di progetto e criteri per la campagna](../ROADMAP_GAMEPLAY_V32.md).

## Riprodurre

Dalla radice del progetto con dipendenze installate e Chromium disponibile, usare il medesimo ambiente del [flusso gameplay](../../.github/workflows/aurelia-engine.yml).

```sh
node scripts/world0-audit.mjs --verify
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080 --strictPort
```

Con il server attivo, in un secondo terminale eseguire `node scripts/world0-browser.mjs`. Sono disponibili `AURELIA_TEST_URL` e `CHROMIUM_PATH`. Gli screenshot di lavoro restano in `test-results/world0`. Per confrontare modifiche future conservare la fotografia di questa revisione, interpretare i cambiamenti e aggiungere test normativi alle rispettive PR. Nessuna asserzione richiede il mantenimento dei quattro difetti.

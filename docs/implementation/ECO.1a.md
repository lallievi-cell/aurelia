# ECO.1a · A quale progetto diamo la precedenza?

## Specifica prima dello sviluppo

Ramo di gameplay `feat/eco1a-priorita-ritmo` aperto su [WORLD.2c](https://github.com/lallievi-cell/aurelia/pull/359) a `4bae7a1`. Riallineamento al merge previsto dalla specifica. Nessuna modifica agli asset, all’atlante disegnato, alla velocità dei personaggi o alla scena.

**Scelta da provare.** Dedicare la squadra a una consegna più rapida o a un miglioramento della qualità. Le risorse spese prenotano il lavoro. Cambiare la precedenza conserva il lavoro svolto. Una stanza o una nuova prestazione si possono usare soltanto a progetto concluso. Il giocatore vede quanto guadagna il progetto scelto e quale altra data slitta.

- Confronto in processi distinti su mercati abbinati. A prezzi attuali, rincaro del 50% sulle 14 tecnologie di era finale e variante con una squadra per i grandi progetti. Controllare almeno 20 mercati con entrambi gli indirizzi, Standard e Sfida, stessa condotta per linea pilota, laboratorio e prodotto proprio. Separare gli effetti del rincaro dal costo di attendere. Confrontare accumulo, riserva, condizioni di cassa bassa, strategie di campagna, scadenze e inversioni a parità di posizione.
- Prototipo di adozione per nuovi campus a mercato variabile. Progetti avanzati di stabilimento e di piattaforma. Tutte le tecnologie iniziali e intermedie, le autorizzazioni necessarie a procedere nelle fasi di un programma e la licenza restano immediate. Nessuna attesa circolare per un progetto fermo in attesa della decisione del giocatore. Preservare Sandbox e acquisti esistenti.
- Una squadra, tre posizioni compresa quella attiva. Pagamento alla conferma, prezzi di catalogo. Quattro settimane di base, sei per gli ultimi tre progetti. Un laboratorio attivo dimezza il tempo, senza obbligo di laboratorio o nuovo personale. La velocità si aggiorna col campus. Lavoro automatico in ordine di priorità. Una settimana non può chiudere due progetti. Niente doppio addebito, incasso per annullamento o perdita dei progressi cambiando priorità.
- Nella scheda Tecnologia mostrare il risultato e la settimana stimata prima della firma. Coda accessibile dall’albero, con possibilità di anticipare e vedere l’effetto sulle date. Segnalare il completamento senza bloccare il calendario. La coda salvata deve sopravvivere a esportazione e importazione. Le partite precedenti conservano il sistema di acquisto istantaneo.
- Misurare gli intervalli reali su browser mobile e desktop e le interruzioni nei tre campus. Confrontare la durata di una sessione e le finestre decisionali alle tre velocità. Correggere le perdite di tempo alla pausa o al cambio velocità se confermate. Proteggere l’avvio, l’avanzamento singolo e lo stop in background. Una modifica alla durata di base richiede verifiche sui percorsi animati.
- Accettare solo una variante che produca scelte verificabili con effetti pratici. Provare sovrapposizioni, acquisto già in corso, completamento, prerequisiti, ripresa dopo salvataggio, prova classica, sandbox, velocità, pausa durante il progetto, uso con tocco e mouse e nessuna regressione nel percorso guidato. La taratura definitiva richiede prove umane.

## Decisione del 1° gennaio 2027

Ramo riallineato a `51d8fa0`, lo stesso contenuto del confronto iniziale. **Prezzi invariati, una squadra per dieci progetti, calendario a 10 secondi per settimana a 1×**. L’ordine dei lavori incide sui contratti. Non basta ancora a differenziare le carriere più brevi né a evitare gli acquisti in massa. [Prossimo esperimento in Crescita e Fabbrica](../ROADMAP_GAMEPLAY_V32.md#eco1--il-costo-di-cambiare-strada).

<img src="eco1a/priorita.webp" width="300" alt="Alla settimana 79 puoi anticipare Stabilità alla 81. Processo continuo slitta dalla 82 alla 84.">

### Come fare la prova

Nella [partita di prova](../../scripts/eco1a-fixture.mjs) a S79 ci sono 2.094.491 €, due lavori e un laboratorio attivo. In Tecnologie finanzia Processo continuo, Stabilità e Processo asettico. Spendi in tutto 650.000 €. Dal pulsante sopra l’albero apri le priorità. La squadra lavorerà fino a S82, S84 e S86. Dai la precedenza a Stabilità e le date diventano S81, S84 e S86. A S80 il primo progetto è a metà, anche ricaricando la partita. Mai un secondo pagamento. L’agenda ferma il calendario mentre leggi.

| Lavori in squadra | Settimane di base | Con laboratorio attivo |
|---|---:|---:|
| Affidabilità, Specializzazione, Rete campus, Interventi coordinati, Sviluppo prodotto, Processo asettico, Stabilità | 4 | 2 |
| Lancio globale, Processo continuo, Piattaforma | 6 | 3 |

Basta un laboratorio di ricerca operativo con personale. Si contabilizza il lavoro a partire dalle condizioni di inizio turno. Un solo progetto può finire durante la settimana. La parte di turno residua non passa al successivo. In assenza di laboratorio i progetti proseguono alla velocità base. La data prevista dipende da personale, priorità e lavoro residuo.

La [coda](../../src/tycoon/engine/adoption.ts) vive nel salvataggio del singolo campus. Contiene al massimo tre progetti, compreso quello in corso. Le condizioni già offerte ai clienti sono impegnative. Si assegna la tecnologia a fine turno, dopo il rinnovo delle offerte. I lavori già pagati sono esclusi dal costo residuo del percorso. Non si può né annullare per riavere i punti né usare un progetto come prerequisito prima del completamento. [Test](../../scripts/eco1a.test.mjs) anche su importazione, priorità dopo un avanzamento parziale e protezione dei salvataggi storici.

## Economia su venti mercati

[192 percorsi completi o interrotti per insolvenza](eco1a/mercati.json). A parità di nome e sequenza iniziale del campus, venti semi di mercato diversi. Cinque per combinazione di indirizzo e difficoltà. Ogni mercato viene ripetuto con tre strategie e tre regole di spesa. Altre quattro prove di stress per regola. L’esperimento separa il mercato dal resto della casualità. Non incrocia ogni seme con tutte le difficoltà.

- **Immediato** usa il comportamento storico. **Rincaro** aumenta del 50% il costo monetario delle 14 tecnologie dell’era finale e le spese che ne dipendono. **Squadra** usa i prezzi originali e il nuovo ordine di attivazione.
- A S52, S104 e S260 si misurano liquidità, debiti, risultato operativo, investimenti, consegne, puntualità, periodi vuoti, acquisti, sblocchi e utilizzo. Il netto operativo include il costo della ricerca ed esclude premi e investimenti in strutture. La liquidità minima considera inizio e fine di ogni turno. Nessun prestito in queste prove. Per l’uso si controllano i requisiti operativi di padronanza, senza il vincolo finanziario, ogni quattro turni, agli acquisti e ai punti di osservazione. È un indicatore indiretto, non la frequenza di utilizzo.
- I dati per percorso sono in `rows`, con colonne in `schema` e `snapshot`. Le mediane dei sopravvissuti non includono chi ha già fallito. L’avvio è identico, con prima consegna a S4 in 192 casi. Le offerte e le azioni successive possono divergere. Nella prova preliminare di WORLD.2b erano diversi sia la versione sia il campione. I 12 completamenti su 12 di allora non sono il riferimento per misurare l’effetto della squadra.

| Strategia | Fallimenti immediato / rincaro / squadra | Tecnologie attive mediane con squadra a S52 → S104 → S260 | Uso / padronanza a S260 | Punti residui a S260 |
|---|---|---|---|---:|
| Linea pilota | 0 / 0 / 0 su 20 | 5 → 7,5 → 14 | 1 / 0 | 2,45 |
| Laboratorio | 4 / 5 / 4 su 20 | 9 → 38 → 38 | 6 / 2 | 1.356,45 |
| Prodotto proprio | 0 / 0 / 0 su 20 | 7 → 7 → 51 | 17 / 2 | 329,27 |

**Il rincaro non cambia il momento della scelta.** In tutti e tre i sistemi gli stessi 17 percorsi di lancio su 20 raggiungono 51 tecnologie. Gli altri tre si fermano a 49, 49 e 48, nei mercati 153, 190 e 449. Con il rincaro tutti e 17 terminano nella stessa settimana di prima, mediana S218. La differenza mediana sul netto fra percorsi di lancio abbinati è −1.032.500 €. Con la squadra tutti e 17 terminano tre settimane dopo, mediana S221. Il netto finale cambia in un solo mercato su venti. Il vantaggio va cercato nelle singole decisioni prima della scadenza.

**Una strategia dominante resta un rischio.** A parità di mercato il prodotto proprio batte la linea pilota in 17 casi su 20 su tre parametri insieme, netto a S260, settimana del decimo sblocco e quota di ordini puntuali. Supera la soglia di allarme di 16. Il laboratorio vince contro la linea pilota in tutti i 16 confronti completati, ma negli altri quattro fallisce. Tra laboratorio e prodotto non c’è una vittoria simultanea sui tre parametri. Il decimo sblocco favorisce per costruzione chi ricerca molto. Non misura né il tempo alla stella né il divertimento. Una singola condotta per strategia non prova l’esistenza di un ottimo universale.

**Accumulo ancora eccessivo.** Tenendo da parte le risorse fino a S104 nel mercato 42 si passa da 30 acquisti istantanei a 29 conferme nello stesso turno, di cui 26 attive subito. La squadra non risolve il problema sui nodi intermedi. Al contrario spendere con una riserva troppo bassa porta al fallimento a S61 e S59 in tutte le varianti. Queste due prove estreme sono diverse dal recupero con due progetti mirati descritto qui sotto.

## Quando conviene invertire la scelta

[160 traiettorie da 16 turni](eco1a/bivi.json), venti mercati a Sintesi Standard. Nello stesso salvataggio cambia soltanto la priorità iniziale. Stessi progetti pagati in ciascuna coppia. I clienti e le proposte successive reagiscono normalmente. Con una riserva alta si ripete la prova iniziando dal Processo asettico, senza costruire la Suite. Così Processo continuo finisce alla stessa data del percorso con Stabilità in testa. Il controllo separa il valore dei due turni in più da quello della velocità produttiva.

| Politica | Meglio Processo continuo | Meglio Stabilità | Pari |
|---|---:|---:|---:|
| Due progetti e cassa ridotta | 11 | 6 | 3 |
| Tre progetti con riserva, priorità al margine | 10 | 5 | 5 |
| Tre progetti con riserva, almeno due settimane di sicurezza sugli ordini premium | 11 | 4 | 5 |

- **Mercato 2, Oster.** A S110 scegliere Processo continuo rende operativa la linea migliorata a S113. Il terzo pagamento da 194.432 € arriva a S114. Con Stabilità arriva a S115, in ritardo. Nei 16 turni il primo percorso chiude 26 lotti contro 25, nessun ritardo contro uno, 189.560 € di netto in più.
- **Mercato 7, Ilex.** Con Stabilità Ilex offre sei settimane a S114 e il lavoro ne richiede quattro. Si accettano 281.120 € da Ilex e a S116 altri 313.600 € da Oster. Nel controllo con Processo asettico la prima proposta dà quattro settimane, senza margine. Si firma Ilex più tardi e si perde Oster. A parità di 26 lotti senza ritardo il netto è 2.108.754 € con Stabilità, 1.565.884 € con Processo continuo e 1.329.394 € nel controllo. I 542.870 € in più rispetto a Processo continuo sono l’esito della sequenza di scelte.
- **Quanto spesso conta.** A parità di data di Processo continuo, anticipare Stabilità cambia il netto solo in 3 mercati su 20 con priorità al margine e in 8 su 20 con la regola prudente. La strategia del giocatore condiziona il valore del progetto.
- **Cassa bassa.** Il doppio acquisto costa 430.000 €. Restano 230.194–363.058 €. La cassa minima scende a 32.657 €. Tutte le 40 traiettorie recuperano la disponibilità iniziale in 4–11 turni, senza prestiti o settimane vuote. Un ritardo fra le 431 consegne del percorso veloce e zero fra le 422 dell’altro. Con il risparmio prolungato, una prova separata di spesa a oltranza consente ancora 17–19 attivazioni immediate e tre prenotazioni contro 20–22 immediate a S110.

## La campagna senza prodotto proprio

[16 carriere abbinate a WORLD.2c](eco1a/carriere.json). Quattro mercati, entrambi gli indirizzi, Standard e Sfida. I dati di ogni stella e dei quattro finali nel campus Fabbrica coincidono con quelli ricalcolati prima della modifica. Gli stessi salvataggi iniziali generano 64 finali correlati, non 64 carriere indipendenti. Di questi 63 completano le nove stelle attuali. Nessuna delle strategie compra tecnologie dell’era finale o oltre. I 75 nodi restano un obiettivo di sviluppo.

- L’Officina assegna le prime due stelle sempre a S8 e S22. La terza ha mediana S47. In Crescita la terza arriva a S51 di mediana. Dodici percorsi su sedici ci arrivano ancora con un risultato operativo cumulato negativo, mediana −154.265 € senza premi. Alla seconda stella di Fabbrica si possiedono in mediana cinque tecnologie e si soddisfano i requisiti operativi per quattro.
- In Fabbrica 227, Sintesi Standard, a S80 la cassa è 822.247 €. Privilegiare gli ordini grandi porta all’insolvenza a S103 anche senza ritardi. Passare ai piccoli porta alla stella a S93 e a 1.454.887 € di netto nei 24 turni dopo la scelta. Investire nel controllo qualità con tre settimane di riserva dà la stella a S81 ma 1.209.149 € nella stessa finestra. Chi punta alla stella e chi punta al margine possono scegliere diversamente.
- Nel mercato 79, Sintesi Standard, investire nella padronanza e servire ordini grandi porta alla stella a S109, con 1.620.041 € e 31 lotti puntuali contro S131, 1.149.509 € e un ritardo su 26 con gli ordini piccoli. In Biologici Sfida prevalgono i piccoli con S89, 2.150.140 € e zero ritardi su 32 contro S96, 1.514.588 € e tre ritardi su 33. Cambiano sia indirizzo sia difficoltà, quindi la prova non isola la causa.

## Quanto dura una settimana

La durata iniziale di un secondo citata nel vecchio GDD era già superata. I valori di [sessione](../../src/tycoon/engine/session.ts) restano invariati. La modifica riguarda la [frazione del turno](../../src/tycoon/engine/weekClock.ts). Con sei secondi già giocati a 1×, passando a 2× bastano ancora due secondi. Prima se ne aspettavano altri cinque. Pausa e guida conservano il punto raggiunto nella stessa sessione. Il passo manuale chiude il turno, il caricamento riparte dalla settimana salvata. Una scheda in secondo piano non recupera i turni persi.

| Intervallo a calendario libero | 1× | 2× | 4× |
|---|---:|---:|---:|
| 1 settimana | 10 s | 5 s | 2,5 s |
| Progetto con laboratorio, 2–3 turni | 20–30 s | 10–15 s | 5–7,5 s |
| Prima consegna S1 → S4 o invito di 3 turni | 30 s | 15 s | 7,5 s |
| Preavviso di Nara, 4 turni | 40 s | 20 s | 10 s |
| Prima stella S1 → S8 | 1 min 10 s | 35 s | 17,5 s |
| 52 turni | 8 min 40 s | 4 min 20 s | 2 min 10 s |
| 260 turni | 43 min 20 s | 21 min 40 s | 10 min 50 s |

Sono durate teoriche senza interruzioni. Per arrivare dalla prima alla settimana 52 servono 51 turni. Durante la prova di campagna si presentano 77 decisioni in 731 turni di Officina, 90 in 822 di Crescita e 177 in 1.522 di Fabbrica nel percorso con controllo qualità. A 4× equivalgono in media a una decisione ogni 21–24 secondi di simulazione, oltre alle firme, ai lavori sul campus e alle pause. La distribuzione effettiva non è regolare.

### Orologio misurato in Chromium

[Tracce e comandi](eco1a/clock.json). La stessa partita passa da S4 a S16 con le stesse azioni sulle due versioni a 390 × 844 e 1280 × 800. Una quinta prova sulla vecchia mappa a 390 verifica il comportamento sotto forte carico. In tutti e 60 i passaggi salvati settimana, cassa, lotti e decisione pendente coincidono col motore. A S16 la decisione ferma il tempo. La barra sul pulsante velocità non pilota la simulazione.

| Contratti, dopo il primo turno | 1× | 2× | 4× |
|---|---:|---:|---:|
| WORLD.2c a 390 | 10,427 s | 5,241–5,334 s | 2,559–2,732 s |
| ECO.1a a 390 | 11,907 s | 5,812–5,901 s | 3,111–3,818 s |
| WORLD.2c a 1280 | 9,950 s | 5,070–5,129 s | 2,424–3,348 s |
| ECO.1a a 1280 | 10,096 s | 5,578–5,671 s | 2,459–2,700 s |

- Un intervallo a 1× dopo l’avvio e due per ciascuna delle altre velocità. Le misure tra aggiornamenti visibili includono ritardi di disegno. Le prove a carico diverso, CPU condivisa e grafica software non consentono di attribuire variazioni di prestazioni alla modifica. Il primo turno desktop di ECO.1a arriva perfino a 38,535 s. Questi tempi non descrivono le prestazioni di uno smartphone fisico.
- Dopo il passaggio 1× → 2× sul desktop restavano circa 3,029 s e ne sono trascorsi 3,251. Ripartendo dalla pausa ne servivano 3,070 e ne sono trascorsi 3,078. La vecchia versione faceva attendere rispettivamente 5,415 e 5,092 s nelle due prove analoghe. A 390 la pausa passa da 5,075 a 3,168 s, la guida da 5,399 a 2,281 s. Nel cambio 1× → 2× a 390 la frazione è conservata ma si osservano ancora 2,172 s di ritardo oltre il residuo previsto.

### Decisione di ritmo e prova da fare su telefono

**Conservare 10 s a 1×.** Con una base di 8 s, aspettare tre turni all’inizio risparmierebbe solo 6 s. Se si mantenessero i moltiplicatori un invito a 4× durerebbe 6 s. Con 12 s la stessa finestra salirebbe a 9 s, ma 52 turni a 1× richiederebbero 1 min 44 s in più. Il giocatore può già accelerare i tratti tranquilli. Allungare tutte le settimane per inseguire il vecchio obiettivo di 15–25 minuti alla prima stella non è giustificato dalle sette settimane iniziali.

Sul telefono alternare l’ordine di 8, 10 e 12 secondi fra giocatori, mantenendo uguali ordini, offerte, guida e difficoltà. Registrare separatamente tempo di lettura, lavoro sul campus, calendario attivo, primo incasso, prima stella, cambi di velocità e avvisi scaduti prima della lettura. Ripetere in Fabbrica con due ordini attivi, un’offerta breve e un progetto in coda. Se le occasioni passano inosservate solo a 4×, provare prima un rallentamento facoltativo sui soli avvisi importanti. Ripetere le animazioni di percorso a tutte le velocità prima di cambiare gli intervalli.

## Riprodurre le prove

Dalla radice del repository con le dipendenze installate. Un processo separato per ogni variante evita che il rincaro si estenda agli altri gruppi.

```bash
set -e
out=$(mktemp -d)
for arm in instant price team
do
  node scripts/eco1a-matrix.mjs "$arm" > "$out/$arm.jsonl"
done
node scripts/eco1a-summary.mjs "$out" > "$out/mercati.json"
cmp "$out/mercati.json" docs/implementation/eco1a/mercati.json
node scripts/eco1a-bivi.mjs --examples
node scripts/eco1a-bivi.mjs > "$out/bivi.json"
node scripts/eco1a-carriere.mjs > "$out/carriere.json"
node --test scripts/eco1a.test.mjs
```

Per il confronto con WORLD.2c seguire le istruzioni in [carriere](../../scripts/eco1a-carriere.mjs). Per le interazioni puntare `AURELIA_TEST_URL` alla build Pages in anteprima, per esempio `http://127.0.0.1:4782/aurelia/`. Usare `node scripts/eco1a-browser.mjs "$out" 390` e ripetere a 1280. Il test verifica acquisti, cambio gratuito, ripresa a metà, chiusura di tre progetti e assenza di errori di pagina. Per l’orologio seguire `commands` in [clock.json](eco1a/clock.json). Sono misure reali, i valori al millisecondo cambiano a ogni esecuzione.

# UX8.8 · Eventi e Radio Campus

Prima di M5b.2 verificare l'intero calendario sul ramo di gameplay, senza intervenire nella grafica condivisa.

- Un incidente di linea richiede un lavoro nella settimana, sulla stessa macchina e sul lotto ancora aperto. Una stanza costruita, una consegna passata o la sola fase di controllo non bastano.
- Ogni decisione legata a una persona, una consegna o un prodotto mostra il riferimento pertinente. Riconvalidare alla scelta e dopo il caricamento. Se il riferimento è scaduto, liberare la partita senza costi né premi.
- Correggere gli acquisti oltre capienza, i fermi e i premi senza contropartita. Confrontare alternative e movimenti nel resoconto.
- Ampliare le situazioni lungo la partita e le battute con rotazione, mantenendo la frequenza e il numero di comandi. Distinguere le notizie dai fatti del turno.
- Ripetere i casi su campus vuoto, avviato e fermo, su più carriere e dopo il salvataggio. Verificare anteprima, conferma e rientro su telefono e desktop.

## Dalla segnalazione al caso riproducibile

Su [UX8.7](https://github.com/lallievi-cell/aurelia/pull/346), con «Aurelia 42», la guarnizione poteva cedere alla settimana 14 con il solo Locale pilota vuoto. La variante con macchinari e nessun ordine anticipava il guasto alla 13. La sala sterile bastava da sola per la polvere. In 42 partite, 26 avvisi su 36 non avevano più un lotto in lavorazione. Altri due non avevano la fase adatta.

[Confronto fra le stesse 42 partite](UX8.8-prove.md) · [Testi e rotazione di Radio Campus](UX8.8-radio.md) · [Casi limite](../../scripts/ux88-decisions.test.mjs)

Con le nuove regole si passa da 367 a 317 decisioni. Nei 3.508 turni aggiornati tutti e 13 gli avvisi sulla guarnizione riguardano il lotto giusto. I sei campus con produzione continua fanno ancora 260 consegne e ricevono 74 dilemmi complessivi. Restano da verificare con nuovi giocatori la comprensione della scelta e il ritmo nelle fasi avanzate.

## Da dove viene un avviso

- Il [rapporto di produzione](../../src/tycoon/model.ts) indica settimana, ordine, tentativo, stanza, posizione e lavoro svolto. La [verifica](../../src/tycoon/engine/decisionContext.ts) richiede valori concordanti, macchina alimentata, ordine attivo, materiali già prelevati e lavoro positivo sul reattore del lotto aperto. Non valgono il primo ordine guidato, un tentativo scartato, la sola attesa dei controlli, una stanza vuota o in fermo. L'usura cumulativa e gli interventi reali dell'Officina restano separati.
- Il riferimento rimane visibile quando confronti le opzioni e quando confermi. Il salvataggio conserva la chiave e la settimana. Il motore ricontrolla il riferimento e lo spazio disponibile prima di spendere. Su una partita precedente senza chiave servono comunque le tracce attuali. Se mancano, «Avviso superato» permette di rientrare senza pagare, tirare un dado o guadagnare un premio. Un campus chiuso non riceve una nuova decisione.
- Un progetto in attesa non genera una nuova segnalazione clinica. I prototipi e lo studio del prodotto richiedono il progetto pertinente. Una proposta esterna, come un finanziamento, segue i propri requisiti. Può arrivare anche tra due ordini.
- Le opportunità di breve durata hanno la precedenza sugli inviti permanenti. Il primo dilemma può uscire dalla settimana 11, poi devono passare almeno 7 settimane. La soglia del sorteggio resta 0,45. La settimana e la selezione tengono conto del seme senza consumare un tiro della simulazione. La Radio ha un intervallo minimo di 5 settimane e cede il posto alle decisioni.
- La multa richiede una linea attrezzata con attività effettiva o lotti storici. Il fermo di una o due settimane ora copre altrettanti turni di produzione. Il rincaro indica i tre materiali interessati. Il bando automatico richiede un laboratorio attivo.

## Otto nuove decisioni

Il [catalogo originale](../../src/tycoon/events.ts) e le [otto aggiunte](../../src/tycoon/engine/campusDecisions.ts) portano il totale a **37 eventi e 74 risposte**. Tutte le aggiunte consentono di spendere zero. Le cifre indicano il beneficio massimo, prima degli eventuali limiti dei singoli indicatori.

| Fatto verificato | Prima possibilità | Seconda possibilità |
|---|---|---|
| Consegna puntuale a un cliente, dopo almeno due lotti | Invito a 12.000 €, fiducia del cliente +6 | Ringraziamenti, morale +4 |
| Controlli saturi, ritiro entro due settimane | Spostare la scadenza di quell’ordine di una settimana per 16.000 € | Tenere la data, conoscenza +1 |
| Lotto scartato nella settimana | Confronto con esperto a 24.000 €, qualità +4 | Riesame interno, conoscenza +3. Lo scarto resta in entrambi i casi |
| Riparazione interna conclusa | Guida a 8.000 €, qualità e conoscenza +2 | Idea in bacheca, morale +3 |
| Qualcuno resta senza posto al bar | Merenda per 6.000 €, energia +6 | Riunione più breve, morale +3 |
| Progetto appena approvato | Conferenza per 28.000 €, reputazione +6 | Laboratorio aperto, conoscenza +4 |
| Ultime otto settimane di brevetto | Giro delle farmacie a 32.000 €, reputazione +5 | Appunti per il futuro, conoscenza +3. La scadenza resta invariata |
| Almeno due linee hanno lavorato | Lavagne a 15.000 €, qualità +3 | Scambio tra squadre, conoscenza +2 |

Tre situazioni nuove sono emerse spontaneamente nei sette profili della prova. Per le altre cinque, le [prove di integrazione](../../scripts/aurelia-engine.test.mjs) verificano le condizioni sui risultati di turni calcolati dal gioco. Le prove isolate di conferma usano anche stati mirati. Il brevetto è comparso inoltre durante il recupero del prezzo nel [collaudo del mercato](../../scripts/ux87-market-browser.mjs).

## Il magazzino e le scelte economiche

- L’ospedale richiede almeno cinque lotti storici e una scorta sufficiente di un singolo farmaco proprio. Se accetti, prelevi 32 unità dal prodotto mostrato e incassi 220.000 €. L’ordine speciale conta nel totale aziendale. Le stelle richiedono ancora consegne ordinarie. Nel caso osservato alla settimana 158, AUR-140 passa da 34 a 2 unità.
- Se mancano scorte in farmacia si rifornisce il farmaco esaurito da più tempo fra quelli con domanda e produzione interna. Il fornitore consegna 20 unità e azzera il contatore dell’attesa. La vetrina richiede vendite e spazio residuo. Un prodotto diverso non può ricevere la fornitura per errore.
- I [tre acquisti](../../src/tycoon/engine/decisionStock.ts) rispettano anche lo spazio già prenotato. Al porto 6 unità di principio attivo e 6 di solvente costano 55.000 €. All’asta 25 unità di principio attivo costano 90.000 €. Il corriere richiede ricevimento attivo e consegna subito 6, 6 e 5 unità di principio, solvente ed eccipiente per 42.000 €. [Prove ai limiti della capienza](../../scripts/ux88-stock.test.mjs).
- Nella scoperta più pulita proteggere il metodo dava meno conoscenza e reputazione rispetto alla pubblicazione gratuita. Ora offre più conoscenza, mentre la pubblicazione favorisce la reputazione.

## Anteprime su telefono

[Produzione](ux8/ux88-linea.webp) · [Diario dopo il rientro](ux8/ux88-diario.webp) · [Consegna puntuale](ux8/ux88-cliente.webp) · [Ospedale](ux8/ux88-ospedale.webp) · [Radio](ux8/ux88-radio.webp) · [Partita precedente senza il lotto](ux8/ux88-archivio.webp)

Le immagini provengono dal gioco in Chromium. Il salvataggio superato è costruito per la prova di compatibilità. Gli altri esempi vengono da percorsi di gioco. [Test dell’interfaccia](../../scripts/ux88-browser.mjs) a 320, 390 e 1366 px, compresa la verifica del diario dopo la riapertura.

## Fabbrica dopo la rimozione dell’incasso gratuito

Il vecchio percorso di prova rifiutava gli ordini urgenti e prendeva sempre la risposta con il costo iniziale minore. Con la correzione dell’ospedale perdeva il limite di 140 turni nei quattro casi brevi di Fabbrica. Abbiamo conservato il limite, gli obiettivi e il capitale iniziale. Il percorso aggiornato di Fabbrica può pagare la domanda di finanziamento o l’esperto fiscale quando il saldo minimo indicato nella finestra è positivo e la spesa è sostenibile.

| Sintesi Standard | Scelta sempre meno costosa | Contributi con saldo positivo | Anche ordini urgenti suggeriti |
|---|---:|---:|---:|
| Seme 42, ultima stella | S155 | S127 | S84 |
| Seme 79, ultima stella | S149 | S134 | S62 |

La [prova a coppie](../../scripts/ux88-fabbrica.mjs) usa un orizzonte diagnostico di 220 turni per osservare anche le due conclusioni tardive. La [regressione breve](../../scripts/ux85-career.test.mjs) mantiene il limite di 140 in Fabbrica.

### Prova estesa

[60 carriere, dettaglio per seme e indirizzo](ux8/ux88-carriere.csv). Ciascuna conclude i tre campus, conserva le nove stelle e riprende la partita dopo un trasferimento per campus. Il percorso con terreno nuovo e quello con costruzione compatta seguono la [prova di UX8.7](UX8.7-carriera.md). Le mediane sotto indicano la settimana dell’ultima stella. Questa prova esclude gli ordini urgenti fino all’apertura della seconda linea.

| Percorso | Partite | Officina | Crescita | Fabbrica |
|---|---:|---:|---:|---:|
| Terreno nuovo, Standard | 20 | 47 | 50 | 100,5 |
| Terreno nuovo, Sfida | 20 | 47 | 50 | 138,5 |
| Compatto, Standard | 10 | 48 | 42 | 92 |
| Compatto, Sfida | 10 | 48 | 42 | 144 |

**Il rallentamento merita attenzione.** In Standard con terreno nuovo la vecchia mediana era 51,5. Il calendario è cambiato insieme a diversi esiti economici e alla strategia di prova. Il confronto storico da solo non isola l’effetto dell’ospedale. In Sfida, Biologici 79 tocca −24.232 € su entrambi i percorsi e recupera. Il superamento della campagna non esclude un problema di liquidità durante il percorso.

### Come aiutare il giocatore

L’anticipo del bando di ricerca da solo ha dato un effetto limitato in una prova esplorativa su dieci semi. Il sorteggio resta uguale per tutti i campus. Il [suggerimento di Fabbrica](../../src/tycoon/engine/campaignAdvice.ts) ora confronta le offerte quando la linea è libera e si sta preparando la seconda. Segnala un ordine urgente soltanto se è disponibile, realizzabile nei tempi, con guadagno previsto positivo e primo per margine percentuale fra gli ordini pilota idonei. Indica cliente e cifra stimata e apre i Contratti. La decisione di firmare resta al giocatore. La previsione può cambiare per guasti e scarti.

Nei [10 confronti abbinati](ux8/ux88-urgenze.csv) di Sintesi Standard con terreno nuovo, senza prestiti, considerare anche queste offerte anticipa la seconda linea da S78,5 a S40 e l’ultima stella da S100,5 a S52,5 in mediana. Esito migliore in tutti e dieci i casi. Acquisti e soglia di cassa invariati. Sono due strategie del simulatore, non una previsione dei tempi di una persona. In M5b.2 mantenere separati scelta degli ordini, automazione e finanziamento.

### Riproduzione

```sh
node --test scripts/ux88-*.test.mjs scripts/ux85-career.test.mjs scripts/ux86-collision.test.mjs
node scripts/ux88-playtest.mjs
node scripts/ux87-career.mjs
node scripts/ux88-fabbrica.mjs
node scripts/ux88-fabbrica.mjs --urgenti
```

Per le prove sul sito locale usare la build e il server Pages del [flusso di verifica](../../.github/workflows/aurelia-engine.yml) con gli script `ux85-goals.mjs`, `ux86-browser.mjs` e `ux88-browser.mjs`. Il percorso di prova include anche il ritorno dal diario, il vecchio avviso privo di ordine e la conferma di un evento su un prodotto.

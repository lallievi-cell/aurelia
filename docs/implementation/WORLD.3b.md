# WORLD.3b · Chi è rimasto senza prodotto?

2 gennaio 2027 · Gameplay su `feat/world3b-domanda-e-portafoglio`, da [WORLD.3a](WORLD.3a.md) integrata. Finestra su modello, forniture e scheda prodotto. Nessun intervento su grafica, animazioni, TECH o contratti.

## Regole e prove di accettazione

Dopo una vendita il giocatore deve poter scegliere se cambiare prezzo, preparare più scorta o passare a un terzista. La scheda riassume la settimana e permette di vedere gratuitamente cosa è successo. Separare interesse al prezzo di listino, richieste al prezzo applicato, vendite da magazzino, vendite esterne e richieste perse. Mostrare il punto raggiunto dal lotto di riassortimento al momento della vendita solo quando pertinente. Un controllo in corso può spiegare perché non c'è ancora scorta. Baia e serializzazione modificano l'incasso, senza inventare perdite di unità. La scheda della settimana chiusa non deve cambiare se si cambia prezzo o fornitura.

Per le nuove Classiche e Sfide con mercato, distribuire fra prodotti attivi la quota conquistata dall'azienda. Verificare che un nuovo lancio guadagni ancora clienti e che diversificare serva quando la domanda cambia. Conservare le regole economiche dei salvataggi esistenti, senza ricostruire una ricevuta storica da dati di oggi. Nessuna scelta obbligatoria né nuovo invio di merce manuale.

Confrontare uno, due e tre prodotti in venti mercati, includendo brevetti, profili, scorte e produzione esterna. Misurare anche il tempo di recupero del secondo investimento in una partita giocata. Provare ordini nulli, scorta insufficiente e assente, consegna puntuale, terzista, più prodotti, incasso totale, ripresa dopo salvataggio, cambio prezzo e compatibilità. Controllare interfaccia mobile e desktop, flusso di gioco e regressione WORLD.0.

## La settimana di Marco

In **Bilancio → Mercato**, sotto le scorte, apri la riga dell'ultima vendita. Il colore si accompagna sempre al numero di richieste perse o al tipo di fornitura. La stessa riga si apre nella scheda di rifornimento. L'interesse indica quante unità avresti potuto vendere al 100% se ci fosse stata merce. Il prezzo scelto determina le richieste vere. Solo queste possono diventare vendite perse.

Nella [partita 42](../../scripts/world3b-fixture.mjs), dopo il lancio di AUR-140 e sei turni senza l'analista, a S156 resta una sola unità e un lotto aspetta il controllo. Ciascuna riga riparte dal medesimo salvataggio. Gli importi sono incassi del prodotto, prima delle spese dell'azienda.

| Scelta per S157 | Interesse al 100% | Richieste | Da scorta | Terzista | Perse | Incasso | Quota dopo il turno |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Attendi, prezzo 85%](world3b/perdita.webp) | 3 | 3 | 1 | 0 | 2 | 70.780 € | 7,68% |
| [Alza al 115%](world3b/rincaro.webp) | 3 | 2 | 1 | 0 | 1 | 95.762 € | 7,70% |
| [Affida al terzista, 85%](world3b/terzista.webp) | 3 | 3 | 1 | 2 | 0 | 158.548 € | 8,05% |
| [Richiama Marco, 85%](world3b/recupero.webp) | 3 | 3 | 3 | 0 | 0 | 212.341 € | 8,05% |

Il rincaro scoraggia una richiesta. L'altra vendita manca per esaurimento delle scorte. Con il terzista vendi la tua unità a ricavo pieno e incassi il 62% sulle altre due. Se invece [assegni Marco al laboratorio](world3b/incarico.webp), il percorso gli lascia il tempo di completare il controllo. Le 32 unità arrivano prima della vendita e a fine settimana ne restano 30. La settimana successiva, senza interventi sul primo percorso, nessuna delle tre richieste è servita. L'incasso è zero, la quota scende al 7,28%.

## Decisioni di simulazione

- **Chiusura del turno.** La ricevuta legge i dati effettivi dopo la produzione e prima delle variazioni di quota, degli eventi successivi e delle nuove scelte. Per ogni prodotto, richieste = prelievo da magazzino + fornitura esterna + richieste perse. Le vendite coincidono con le prime due voci. Il magazzino scende solo per la prima. La somma degli incassi di tutti i prodotti deve coincidere con il movimento commerciale del bilancio. Nessun secondo accredito.
- **Cause.** Si osserva soltanto il lotto di quel farmaco. Si distinguono attesa, produzione, scarto di questa settimana, controlli e laboratorio senza analisti. Se manca la prova di un ritardo del lotto, si segnala solo la mancanza di scorte. Le unità rimaste da un turno precedente possono essere vendute anche con il controllo fermo. Baia e serializzazione modificano il valore della vendita. Non si sottraggono pezzi per attribuirli alla spedizione.
- **Clienti condivisi.** Nelle nuove campagne con mercato si divide la quota aziendale in parti uguali tra i prodotti lanciati, inclusi quelli senza scorta. Un lancio può ancora conquistare clienti fino al tetto della società. Prima della conferma si vedono sia il totale sia la quota per prodotto. La stessa divisione determina domanda, preventivo, riserva iniziale, ordine dei riassortimenti e incassi. A parità di quota il valore commerciale conta il pubblico una sola volta. Nella partita 42 a prezzi pieni questo elimina un premio di 2 M€.
- **Sconto e affidabilità.** Una vendita sotto il 90% porta fino a 0,15 punti di quota per la frazione di richieste servite. Ogni prodotto perde fino a 0,40 punti per la frazione scoperta, anche se solo parziale. Un prezzo sopra la tolleranza costa 0,30 punti. Si media tra prodotti, si applicano separatamente le scadenze dei brevetti (fino a 3 punti ciascuna) e si arrotonda la quota finale ai centesimi. Con quota zero la promozione può ancora riportare clienti al turno successivo. La soglia dello zero vale sulla società, prima della divisione.
- **Compatibilità.** Solo le nuove Classiche e Sfide V2 con mercato ricevono `portfolioVersion: 1`. In sua assenza restano in vigore prezzi, variazioni di quota e valutazione precedenti. Nessuna retrodatazione. Dopo una vendita anche le vecchie partite ottengono una sola `lastSale` per prodotto. All'importazione si scartano i resoconti incoerenti senza modificare cassa o merce. Il listino normale arriva al 160%, il rinnovo può raggiungere il 180%. La velocità rimane 12, 6 e 3 secondi per settimana.

## Risultati e limiti

[Confronto su venti mercati](world3b/economia.md) · [Rientro dal primo investimento](world3b/campus.md) · [Offerte, assunzioni e capacità](world3b/capacita.md).

Con quota ferma al 24% e scorte piene, tre prodotti nella stessa area incassano in mediana 36,60 M€ su 52 settimane, contro 36,93 M€ per uno e 110,79 M€ per tre con le regole precedenti. Cambiare area rende le entrate più regolari in 16 mercati su 20 con tre prodotti. Il totale sale solo in sette. In una partita completa il secondo lancio a prezzi pieni recupera la spesa in 76 settimane, contro 61 con le regole precedenti. Il calcolo si ferma a S312 e riguarda una partita, senza garanzia di rientro su altri percorsi.

Restano da confrontare la ricerca di Nicchia includendo gli insuccessi prima dell'approvazione e l'accumulo di cassa nelle carriere lunghe. La valutazione commerciale è ancora una stima basata sulla quota. Gli effetti degli eventi della settimana successiva restano incerti. La previsione a pagamento R7 dovrà confrontarsi con le richieste al prezzo considerato, comprese quelle rimaste scoperte.

## Come verificare

Eseguire dalla radice con le dipendenze di sviluppo installate. Per la prova browser avviare l'anteprima Pages e indicare il suo indirizzo in `AURELIA_TEST_URL`. I passaggi di gioco nel browser usano i comandi visibili e salvataggi creati dalla campagna.

```sh
node --test scripts/world3b-receipts.test.mjs
node scripts/world3b-fixture.mjs test-results/world3b
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/world3b-browser.mjs test-results/world3b
node scripts/world0-audit.mjs --verify > /tmp/world3b-regressione.json
cmp /tmp/world3b-regressione.json docs/implementation/world1c/simulazioni.json
```

I [nove test mirati](../../scripts/world3b-receipts.test.mjs) fanno parte della suite del motore. La [prova Chromium](../../scripts/world3b-browser.mjs) copre le quattro alternative, l'esaurimento totale a S158, il cambio di prezzo, il passaggio al terzista, il rientro e l'assegnazione di Marco. Dimensioni 320×680, 390×844 e 1280×800. Resta il collaudo fisico su telefono.

# WORLD.3a · Dove cresce la domanda?

2 gennaio 2027 · gameplay su `feat/world3a-domanda-per-area` dopo [M5b.2c](M5b.2c.md). Nessun intervento sugli asset, sulla mappa, sul grafo TECH o sulle animazioni. Finestra condivisa su Ricerca e scheda del prodotto.

## Regole e prova di accettazione

Il giocatore può confrontare le otto aree in Ricerca e adeguare prezzo, scorta o fornitura prima della prossima vendita. Nel campus una diversa copertura cambia l’ordine dei riassortimenti. Il segnale mostra verso, causa e durata, anche senza prodotto. Leggere o ricaricare la partita non deve cambiare la simulazione.

Nelle nuove campagne V2 con mercato, ogni area ha una base e variazioni settimanali limitate che dipendono da calendario e mercato. Stagione, fondi, brevetti e nuovi prodotti devono indicare il proprio ambito. Un evento respiratorio aumenta la richiesta solo in Respiratorio. Il costo dei materiali può cambiare per tutti. Le offerte delle aziende, il tipo di contratto e la famiglia produttiva rimangono separati. Nessuna modifica agli impegni firmati.

Le partite precedenti mantengono le regole di vendita, le scorte e il calendario salvato. La data esposta è quella della prossima vendita. Separare sempre previsioni, richieste e quantità effettivamente vendute. Verificare andamento in mercati diversi, prezzi, esaurimento delle scorte, quota zero, rientro dallo shock, importazione e riepilogo di cassa. Controllare una partita reale su mobile e desktop, la regressione WORLD.0 e i valori su 260 settimane. L’analisi della domanda persa e il confronto completo fra strategie di espansione proseguono in WORLD.3b.

## Prova nella campagna 42

Le tre posizioni nascono da una sola partita Classica, senza aggiungere risorse o cambiare gli esiti. [Percorso riproducibile](../../scripts/world3a-fixture.mjs).

- **S77 · Ricerca → Nuovo progetto.** Per S78 [Cardiologia](world3a/crescita.webp) è il 28% sopra la norma per gli ordini delle farmacie. [Metabolico](world3a/calo.webp) è il 26% sotto per un brevetto rivale in scadenza. I due effetti arrivano a S84. Lo sviluppo può durare più del segnale. Confrontare anche rischio e mercato di base.
- **S150 · Ricerca → Gestione → AUR-140.** [Al lancio](world3a/lancio.webp) la domanda sta risalendo, pur restando il 20% sotto la norma. L’ingresso di un prodotto concorrente coinvolge Infezioni e Respiratorio fino a S156. La stima per S151 è di due unità, la scorta iniziale di sedici.
- **S171 · Bilancio → Mercato.** [Confronta i prezzi](world3a/prezzi.webp) prima di avanzare. A S172 il 95% e il 100% vendono tre unità, per 237.322 € e 249.813 €. Al 105% se ne vendono due, per 174.869 €. La [ricevuta con lo sconto](world3a/vendita.webp) mostra tre unità vendute su tre a S172 e la stima per S173. Gli importi dei tre pulsanti sono arrotondati e presuppongono scorte e servizi attuali. Una consegna, un guasto o un cambio di disponibilità prima della vendita può modificare l’incasso.

## Come funziona il mercato

L’area è quella del progetto di ricerca. Il valore di base deriva dal potenziale nel catalogo, con peso del 50% rispetto al centro 1,11. Ogni gruppo di due aree ha finestre di 13 settimane, sfalsate di tre settimane fra gruppi. Il picco è centrale. Per ogni finestra un sorteggio separato sceglie causa, segno e ampiezza fra 16 e 28 punti. Le due aree possono condividere la stessa causa, con probabilità 22%. Nelle prime 13 settimane di ogni anno gli ordini invernali uniscono Infezioni e Respiratorio con un picco di 24 punti. Negli altri periodi i fondi, gli acquisti delle farmacie e le mosse della concorrenza possono divergere.

L’indice 100 corrisponde alla norma della singola area. La curva comprende fino a sette osservazioni passate e la stima della prossima vendita. La freccia confronta le ultime due letture. La data si riferisce alla fine dell’effetto in corso, anche se il picco è già passato. Le cause commerciali descrivono il mercato di gioco. Nessuna impresa rivale specifica viene rimossa o finanziata da questo calendario.

L’evento respiratorio esistente scatta dopo le vendite. Nelle otto settimane successive si somma alla sola area Respiratorio, con un aumento progressivo fino a 24 punti, poi rientra. L’aumento totale ha un tetto di 40 punti. Il costo dei materiali resta comune. Sulla scheda prevale la causa di maggiore intensità assoluta. Il segnale comune resta circoscritto alle aree coinvolte. Le crisi con preavviso e bilancio sono previste in WORLD.4.

## Prezzo e decisioni

Prima della correzione il prezzo al 160% dava l’incasso massimo in **480 confronti su 480** a scorta piena. La stima delle unità reagiva al prezzo ma il ricavo potenziale ignorava la riduzione di volume. [Prima del ritocco](world3a/prezzi-prima.json) è una prova di sviluppo con il nuovo calendario, non una misurazione della versione pubblicata.

Con la nuova curva, sopra il prezzo base le aree deboli perdono più clienti. La quantità di riferimento al 100% ha un minimo di due unità se la quota è positiva. Un rincaro può ridurre la richiesta a una. Si calcola il ricavo sulle unità intere effettivamente servite, con prezzo unitario uguale per le alternative a parità di listino e condizioni. La quota zero dà zero vendite. Il fornitore copre solo la differenza dopo le scorte fisiche e lascia al campus il 62% su quella parte. Prima di rifornire si confrontano le settimane di copertura, calcolate sulla richiesta del turno in apertura. La regola ordina solo i nuovi riassortimenti.

[Prove su 20 mercati e 400 percorsi annuali](world3a/economia.md). A scorta piena, fra i quattro prezzi confrontati, il 160% prevale da solo in 69 casi su 480. A scorta corta prevale in 218. La quota conquistata o persa col tempo può cambiare la convenienza della scelta.

### Un anno dopo la demo

[Dieci percorsi dallo stesso salvataggio S171](world3a/campus.json), da S172 a S223. Una sola area, quota iniziale del 7%, 27 unità. La gestione ordinaria continua ad accettare commesse come nella prova ECO.1a. I dilemmi restano attivi. Le ultime due colonne includono i contratti e sottraggono le spese del campus ai ricavi operativi. Premi e finanziamenti sono esclusi.

| Prezzo | Incasso prodotto interno | Incasso con terzista | Risultato operativo interno | Risultato operativo con terzista |
| --- | ---: | ---: | ---: | ---: |
| 85% | 13.306.696 € | 8.976.350 € | 15.367.842 € | 12.738.551 € |
| 100% | 8.630.002 € | 6.204.960 € | 10.728.292 € | 9.967.161 € |
| 120% | 9.356.744 € | 6.826.414 € | 11.671.504 € | 10.588.615 € |
| 160% | 2.556.898 € | 2.552.624 € | 5.885.705 € | 6.314.825 € |
| Miglior incasso immediato | 7.809.666 € | 5.975.384 € | 10.124.426 € | 9.737.585 € |

L’ultima riga seleziona ogni turno il migliore dei quattro listini sulle scorte già disponibili. L’85% porta la quota all’11,8%, il 160% la azzera. L’esperimento confronta scelte accessibili nello stesso campus. Dopo le prime mosse possono divergere anche gli ordini e i costi. L’investimento iniziale di ricerca è già avvenuto. Questi risultati non bastano a dimostrare che il prodotto si ripaghi in ogni campagna.

**Punto aperto per WORLD.3b.** A quota iniziale del 34%, in una prova isolata con fornitore e prezzo al 120%, l’incasso mediano del singolo prodotto supera 32 M€ in 52 settimane. Ripetere dal primo investimento, con prodotti multipli e capacità variabile. Verificare il rischio di moltiplicare il valore della stessa quota e misurare quante spese restano davvero alternative.

## Compatibilità e riproduzione

- Le nuove campagne V2 Classica e Sfida con seme valido ricevono `demandVersion: 1`. Versioni ignote, salvataggi senza versione, V1, Sandbox e partite senza seme mantengono il modello originario. Le osservazioni ordinarie si ricostruiscono da mercato, area e settimana. Al termine dell’evento sono conservate fino a due date di scadenza recenti in `respiratoryHistory`, per non riscrivere la curva. Leggere il mercato non avanza il generatore del gioco.
- [Otto test](../../scripts/world3a-demand.test.mjs), inclusi nel gruppo motore. [Confronto economico](../../scripts/world3a-economia.mjs) e [campus completo](../../scripts/world3a-campus.mjs) si rigenerano dalla radice con i comandi nelle intestazioni. [Percorso browser](../../scripts/world3a-browser.mjs) dopo la creazione delle tre posizioni nella medesima cartella.
- [WORLD.0](WORLD.0.md) continua a verificare la sequenza originale priva di seme. Una prova distinta riproduce lo stesso evento a S40 con la nuova versione e verifica sia l’isolamento di Cardiologia sia il rientro dopo S48. Il passato e la stima della settimana successiva rimangono separati anche dopo salvataggio e ricarica.

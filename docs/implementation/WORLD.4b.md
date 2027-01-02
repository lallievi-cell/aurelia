# WORLD.4b · Il giro delle farmacie

2 gennaio 2027 · Finestra di gioco su `feat/world4b-inverni-e-strategie`, base `ee17b94` dopo [WORLD.4a](https://github.com/lallievi-cell/aurelia/pull/370). Nessuna modifica ai modelli, alle animazioni o agli strumenti della roadmap grafica.

## Prima dello sviluppo

«Mi conviene preparare tutto per il traghetto o mandare due carichi più piccoli?» Dopo il lancio di un prodotto stagionale, la proposta delle farmacie compare nella scheda dell’inverno. L’offerta cambia a seconda del luogo e dell’anno. Il giocatore sceglie se impegnare il magazzino e quale prodotto usare. Può lasciare scadere tutto. L’anticipo per il trasporto è a rischio, i ritiri consumano scorte effettive, la coda continua con le stesse persone e gli stessi strumenti. Gli ordini esistenti conservano condizioni e date.

- Il campus mostra la produzione automatica e l’esito del ritiro. L’area Mercato segnala la quantità in gioco. L’inverno finisce senza lasciare politiche o obiettivi di magazzino cambiati.
- Nessuna nuova stanza, tecnologia, gara pubblica, requisito di laboratorio o valuta. Un solo impegno facoltativo per stagione. Prima del lancio rimangono le scelte su materiali e clienti. Mostrare la cassa che resta dopo la spesa e i costi fissi da coprire.
- Verificare se, in partite abbienti, la capacità e il costo di rinunciare ad altri ordini producono scelte diverse. Eseguire confronti con cassa scarsa, uno e due prodotti, linee libere e sature, previsione gratuita e R7. Misurare anche le scorte residue e il recupero a otto settimane dalla chiusura. Preservare la ripresa dei salvataggi precedenti.

## Quale scelta conviene

In 16 campus con due prodotti abbiamo riaperto la stessa partita per cinque percorsi. Un controllo senza prenotazione, un viaggio diretto per ciascun prodotto e due ritiri per ciascun prodotto. Ogni percorso conserva gli ordini di partenza, usa una sola linea pilota e continua ad accettare lavoro con la stessa regola. Nessun costo di ricerca o produzione viene rimborsato. La misura è il saldo finale, inclusi gli effetti del tempo sottratto al resto del campus.

| Strategia con più cassa | Al resoconto | Otto settimane dopo |
|---|---:|---:|
| Due ritiri | 10 | 8 |
| Viaggio unico | 3 | 5 |
| Rinuncia | 3 | 3 |

Il viaggio migliore cambia in cinque mercati. Nessun pareggio tra strategie. Tre parità fra prodotti al primo controllo, due al secondo. **Questi sono i risultati migliori a posteriori.** Per valutare una decisione con i soli indizi visibili all’apertura, proviamo a scegliere sempre il prodotto più abbondante e il viaggio con il massimo incasso meno il trasporto. A otto settimane dal resoconto questa regola batte la rinuncia in 5 mercati su 16. In 5 mercati salta almeno un ritiro. La differenza mediana di cassa è −66.119 € circa.

| Percorsi a prenotazione obbligata | Ritiri completati | Più cassa del controllo a +30 | Differenza mediana |
|---|---:|---:|---:|
| Viaggio unico, 32 prove | 18 su 32 | 10 su 32 | −141.794 € |
| Due ritiri, 32 prove | 61 su 64 | 12 su 32 | −66.119 € circa |

Anche consegnando tutto si può guadagnare meno di chi accetta altre commesse. Il ricavo da commesse è diverso dal controllo in 62 percorsi su 64. Nella finestra invernale misurata non sono aumentati i ritardi rispetto al controllo. Non attribuiamo la differenza a penali ipotetiche. Il saldo non attribuisce un valore alle scorte rimaste.

[Campione completo](world4b/farmacie.json) · [Simulazione](../../scripts/world4b-farmacie.mjs) · [Confronto e regola di scelta](../../scripts/world4b-audit.mjs). Venti partenze Classica, Sintesi, Standard con mercati da 42 a 745 a passi di 37. Il primo lancio non riesce nel 116, il secondo nel 79, 264 e 634. Le sedici campagne confrontabili hanno due prodotti per Infezioni. Quattordici iniziano la scelta a S246, due a S298. Sono imprese sane e i rami della stessa partita non sono indipendenti. Le frequenze descrivono il campione, senza predire quante volte vincerà un giocatore.

## Un inverno, tre finali

Nel mercato 190, a S246 ci sono 43 confezioni di AUR-140 e 52 di AUR-141. La settimana successiva ne sono richieste due per ciascuno. Il treno parte a S255 e vuole un carico unico di 64. La stima usa le vendite al ritmo attuale, senza anticipare eventi, future scelte di prezzo o capacità della coda. Il tempo del lotto conta.

| Prenotazione | Disponibili al ritiro | Consegnate | Incasso meno viaggio | Variazione di cassa rispetto alla rinuncia a S276 |
|---|---|---:|---:|---:|
| Treno, AUR-140 | 57 | 0 | −340.000 € | −122.368 € |
| Treno, AUR-141 | 66 | 64 | +876.000 € | +331.005 € |
| Furgoni, AUR-140 | 25 poi 40 | 28 | +40.000 € | −240.384 € |
| Furgoni, AUR-141 | 34 poi 53 | 56 | +320.000 € | +193.500 € |

Il giorno della partenza la differenza di cassa fra i due treni è 1.216.000 €. Ventuno settimane dopo è 453.373 €. L’incasso del viaggio, il costo della produzione e le conseguenze per gli altri clienti sono tre cose distinte.

| Confronto | Prima della firma | Mercato |
|---|---|---|
| Avviso con poca cassa, prodotti e soglia di riordino | [Scorte a S38](world4b/390-low.webp) · [Scelta a S246](world4b/390-choice.webp) | [Rifornimento](world4b/390-stock.webp) |
| Esiti | [Treno perso](world4b/390-miss.webp) · [Treno partito](world4b/390-paid.webp) | [Secondo ritiro riuscito](world4b/390-recovery.webp) |

## Regole del giro

- A partire dall’avviso, cinque settimane per decidere. L’episodio di [WORLD.4a](WORLD.4a.md) richiede un mercato compatibile e almeno un lotto già completato. Le altre carriere mantengono il loro funzionamento. La firma richiede quota attiva, prodotto stagionale in casa e denaro per il viaggio. Chi non partecipa non riceve penalità.
- Isole, Valchiara e Riviera si alternano. Il mercato determina la zona di partenza. Anno, mercato e tipo di viaggio determinano quantità, primo ritiro e premio. I parametri della versione 1 in `balance.ts` restano fissi per i salvataggi. Cambiare versione se si cambiano le condizioni già promesse. Consultazione e firma non consumano numeri casuali.
- Viaggio diretto a +7, +8 o +9 settimane, 48, 56 o 64 confezioni e 340.000 € di trasporto. Due ritiri a +8, +9 o +10 e poi +16, con 28, 32 o 36 confezioni ciascuno e 240.000 € complessivi di trasporto. Ogni unità vale rispettivamente 15.000 o 10.000 €, con 4.000 € in più per la modalità preferita dalla zona quell’anno.
- Il riordino interno usa la soglia maggiore fra quella del giocatore e il prossimo carico più due settimane di domanda, entro il limite normale. Nessuno scavalcamento della coda. Restano i vincoli di linea, materiali e personale. Le quantità richieste sono visibili in Mercato. Alla fine rimane l’impostazione del giocatore. I lotti già avviati seguono le regole normali.
- Dopo le vendite ordinarie si rilevano le scorte fisiche del solo prodotto firmato. Un carico intero genera un incasso commerciale, un ritiro saltato non consuma nulla. R7 conteggia il prossimo ritiro nella copertura se cade nelle settimane residue del rapporto. La domanda e la precisione del rapporto riguardano le sole vendite ordinarie.
- La prenotazione facoltativa in `winter.pharmacy` conserva versione, scelta, identificativo del prodotto, data della firma e disponibilità riscontrate. La ricarica scarta un impegno incoerente senza simulare incassi o ripetere spese. L’avviso successivo rinnova la proposta. I messaggi sul campus non aprono finestre obbligatorie.

## Bilanciamento e limiti

- [Primo inverno con poco capitale](world4b/liquidita.md). In Sfida, 132 percorsi senza prestiti. Dopo l’espansione, comprare il massimo in magazzino fa fallire tre campus su tredici. In tutti e tre la scorta automatica permette di continuare. La scorciatoia invernale compra al massimo sei unità. L’avviso sulle due settimane di spese fisse lascia la scelta al giocatore.
- [Studio e un prodotto](world4b/studio.md). Su 81 percorsi, lavorando con continuità l’errore medio assoluto passa da 2,50 confezioni a 0,78 con R7. A +30 si recupera il costo rispetto alla stima gratuita in tre mercati su nove. Lasciare la linea interamente riservata penalizza il saldo in tutti e nove.
- [Due prodotti e terzista](world4b/portafogli.md). Su 144 percorsi, la migliore delle quattro strategie fisse senza anticipo cambia in 14 campus su 16 fra +22 e +30. In sei casi riadattare la produzione durante l’inverno supera ogni scelta fissa a +30.
- **Restano criticità economiche.** Le due specialità partono con una cassa mediana di 24,14 milioni. Il vantaggio di anticipare sei unità resta sotto lo 0,09% della cassa. La crescita mediana nell’ultimo anno osservato è di 8,44 milioni. Non sono state aumentate le spese generali. Prima di fissare il costo del deposito intermedio, confrontare ubicazioni, reinvestimento nella linea e rinvio su un anno, includendo campus che non riescono a lanciare il secondo prodotto. Verificare con persone reali se le stime bastano per anticipare il rischio.

## Riproduzione

Dalla radice, con le dipendenze installate, i seguenti comandi producono i dati e i salvataggi di prova.

```sh
mkdir -p test-results/world4b
node scripts/world4b-liquidita.mjs > test-results/world4b/liquidita.json
node scripts/world4b-studio.mjs > test-results/world4b/studio.json
node scripts/world4b-portafogli.mjs > test-results/world4b/portafogli.json
node scripts/world4b-farmacie.mjs > test-results/world4b/farmacie.json
node scripts/world4b-audit.mjs test-results/world4b/farmacie.json
node scripts/world4b-fixture.mjs test-results/world4b
node --test scripts/world4b.test.mjs
```

Con la build Pages servita in locale, impostare `AURELIA_TEST_URL` sulla radice del gioco e avviare `node scripts/world4b-browser.mjs test-results/world4b`. Il controllo usa Chromium con WebGL e verifica scelta, rinvio, conferma, ricarica, avviso, scorte, ritiro completo, mancato e recuperato.

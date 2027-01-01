# WORLD.1c · Quando un cliente sceglie il campus

## Regole prima dello sviluppo

Partire da WORLD.1b, ramo separato `feat/world1c-clienti`, riallineare a main dopo i controlli della [#355](https://github.com/lallievi-cell/aurelia/pull/355). Confrontare [la distribuzione di WORLD.0](WORLD.0.md) con lo stesso campione prima e dopo.

- Chi può lavorare con una linea viene deciso prima delle preferenze. Nordlicht e Petra richiedono la Suite sterile, anche in Sala incontri e per i rinnovi. Con fiducia inferiore a 32 dare una via di ingresso di un lotto senza premio. Per l’accordo attendere fiducia 32 e capacità operativa. Se i clienti compatibili sono occupati, cercare un altro lavoro ammissibile o lasciare vuoto il posto. La proposta introduttiva resta protetta.
- Rendere riconoscibili le scelte dei [dieci clienti](../LORE.md). Distinguere puntualità, assenza di scarti, durata e ritorno, prezzo e conoscenza, urgenze, continuità, crescita e prova. Il compenso e le condizioni sono fissati nell’offerta. Sulle vecchie partite conservare offerte, firme, promesse e pagamenti. Niente bonus impliciti o retroattivi.
- Una frase al posto di quella generica nella proposta, un riscontro alla chiusura e il dettaglio nel profilo a richiesta. Nessun nuovo pannello obbligatorio. Il lavoro rimane leggibile dalla stanza interessata. Concordare ritratti e loghi con grafica separatamente.
- Provare 31/32 di fiducia, capacità assente e ripristinata, tutti occupati con spazio in bacheca, scarto, rifiuto, rinnovo, accordo, salvataggio, guida e regressioni di campagna. Confrontare cassa e accessibilità su più semi. Verificare su desktop e telefono simulato. Il riconoscimento spontaneo dei clienti richiede un playtest umano.

## Tre settimane con Petra e Siena

Partita Classica, Biologici, Aurelia 42. Prima di costruire la Suite, Petra e Nordlicht non compaiono fra i candidati in Sala incontri. A S160 ci sono 114 lotti consegnati, una Suite funzionante e un’offerta di Petra Bio. La fiducia di Fatima Conti è 24. Per un lotto pagherebbe 254.951 €. Il margine stimato è di appena 10.610 €. La ragione per accettare è l’opportunità di lavorare ancora insieme.

A S161, mentre la Suite è occupata, si può accettare l’urgenza di Siena sull’altra linea. A S162 Siena paga 247.380 € e lascia una proposta da 415.598 € per due lotti. Il premio è già compreso. A S163 Petra paga la cifra promessa. La fiducia arriva a 32 e in Sala incontri si può impegnare la Suite per tre lotti entro S177. La firma costa 6.000 €. La [conferma della firma](world1c/accordo.webp) torna in vista una volta sola.

| Prima della firma | Il ritorno di Siena | La consegna a Petra |
|---|---|---|
| ![Prova di un lotto](world1c/prova.webp) | ![Nuova offerta con il premio incluso](world1c/ritorno.webp) | ![Esito e fiducia nella scheda della cliente](world1c/fiducia.webp) |

## Le dieci scelte

| Chi chiama | Cosa cambia per chi gioca |
|---|---|
| Lumen | Fino a due lotti ordinari, con due settimane in più. Dopo un ritardo o uno scarto l’offerta ordinaria successiva può ripartire da uno. Anche l’accordo concede due settimane in più. |
| Oster & Vale | Ritardare un ordine ordinario costa tre punti di fiducia. Vale la data concordata, compresa un’eventuale rinegoziazione. |
| Marrow | Se hai dovuto rifare un lotto scartato, la consegna puntuale di recupero non fa guadagnare fiducia. |
| Siena Labs | In tempo e senza scarti, con almeno 36 di fiducia e spazio in bacheca, può lasciare subito una fornitura al +5%, anche dopo un ordine pilota. Niente cascata di ritorni, doppio rinnovo o posto rubato a un accordo. Il rinnovo programmato concede una settimana in più. |
| Quill | Compenso ridotto del 2% in cambio di 0,3 punti di conoscenza una sola volta alla chiusura. Vale anche per il rinnovo e l’accordo. Guida esclusa. |
| Nordlicht | Solo Suite sterile. Dopo la prova, una fornitura ordinaria comprende tre lotti. |
| Petra Bio | Stessa soglia di ingresso, due lotti ordinari dopo la prova. L’isolatore riduce gli scarti ed è facoltativo. |
| Ilex | Nuove proposte in bacheca solo urgenti, con linea operativa e controlli disponibili. Nell’accordo accelerare vale due punti percentuali di premio in più. |
| Monteluce | Il prezzo scende del 3%. Consegnare in tempo aggiunge un punto alla reputazione del campus fino al tetto di 100. Il premio si perde in ritardo. |
| Nara | Fino a due lotti ordinari prima della prima consegna puntuale, poi tre. La clausola di volume richiede la stessa prova. Il finanziamento della startup arriverà con WORLD.2c. |

Le [regole delle proposte](../../src/tycoon/engine/clientOffers.ts) usano gli ID dei clienti. Per la Suite conta prima la compatibilità, poi la data dell’ultimo contatto. A parità di data decide il sorteggio deterministico. Con fiducia sotto 32 si propone un lotto ordinario al 96% della tariffa, ripetibile e senza rinnovo o premio di urgenza. L’installazione abilita la proposta, mentre per l’accordo servono anche fiducia 32, operatore e controlli disponibili. Il valore 32 non assegna il titolo di partner.

Le condizioni viaggiano nella proposta e nell’ordine. Le vecchie firme conservano il prezzo e la fascia, anche se oggi sarebbero escluse. La reazione è registrata sulla ricevuta prima di entrare nello storico. Riaprire la scheda non emette pagamenti. Il margine divide i costi della stessa settimana tra le linee operative. Se una resta vuota la stima può risultare ottimistica. Non cambia la contabilità del campus.

## Quanto cambia la partita

Confronto con [WORLD.1b](https://github.com/lallievi-cell/aurelia/commit/0232f8e4c102d535fa9e493f157f227e8693f685), stesso albero di `5a51d63`. Campioni automatici separati. Le simulazioni descrivono queste strategie e questi semi.

- [Prova di riferimento](world1c/simulazioni.json) su 624 turni, 259 lotti, cinque ritardi senza aumento di fiducia. A 31 e a 32 di fiducia tutte le 16 proposte sterili osservate per ciascuna soglia vanno agli specialisti. Se sono entrambi impegnati le proposte sterili sono zero.
- [Confronto economico](world1c/economia.json) su 20 semi, due strategie da 260 settimane, 10.400 turni per versione. Sui campus senza Suite si passa da 541 offerte incompatibili su 5.476, di cui 231 firmate, a zero su 5.476. In tutti i 2.476 momenti di scelta con linea e controlli pronti c’era un ordine ordinario fattibile nei tempi. Primo incasso 133.383 € a S4. Nessuna insolvenza. In totale 4.580 → 4.677 lotti e 2.567 → 2.442 ordini chiusi. Più lavoro per ogni firma.
- Con priorità alle urgenze la cassa finale supera l’altra strategia su 20 semi su 20, con più lotti in ritardo su 18. Le chiusure tardive totali salgono da 43 a 44, tutte nel percorso urgente. In 27 casi il preventivo alla firma non segnalava il ritardo. Verificare in WORLD.2a quali dipendono da nuovi impegni o imprevisti successivi alla stima. Con ordini ordinari la mediana della cassa a S260 è 4.049.460 €, con priorità alle urgenze 5.165.031 €.
- [Carriere complete](world1c/carriere.json) su 60 percorsi per versione. Tutte le 60 partite arrivano a nove stelle. Nella nuova versione 12.306 turni, 180 ripristini e 180 prime consegne a S4. In Fabbrica con acquisto di terreno la mediana della terza stella passa da S100,5 a S93 in Standard e da S138,5 a S144 in Sfida. Nei percorsi compatti da S92 a S63,5 e da S144 a S116. Il confronto non usa il consiglio facoltativo di riserva introdotto dopo la simulazione.
- [Fabbrica con urgenze](world1c/fabbrica.jsonl), Sintesi Standard. Due acquisti ravvicinati portavano il seme 42 all’insolvenza a S95. Dopo il primo lotto, se la cassa residua non copre tre settimane di spese fisse inclusa la nuova manutenzione, il giocatore può rinviare la spesa o procedere. Seguendo l’avviso, 10 partite su 10 a nove stelle senza prestiti, mediana S48, seme 42 a S90. Nessun bonus di cassa aggiunto.

## Prima di WORLD.2a

Il [caso Sintesi 6](world1c/coda.json) in Sfida con acquisto del terreno raggiunge la seconda linea a S110 e le stelle a S113, S115, S179. In tutti i 64 turni tra la seconda e la terza stella manca la serie di quattro settimane con al massimo un lotto in attesa di controllo. In 47 è l’unico ostacolo. La cassa non scende sotto 336.800 € nel periodo. Provare le stesse scelte sfalsando le firme e confrontare con l’investimento in capacità prima di dare premi per la frequenza degli ordini. Conservare soglie e caso di riferimento.

### Conviene scegliere il lavoro più piccolo?

[Dopo la seconda stella su dieci percorsi](world1c/ordini.json), a parità di strategia fino a quel momento, ordinare le proposte per lotti crescenti anziché decrescenti porta la terza stella da S143 a S127 in mediana. L’attesa mediana tra seconda e terza scende da 21,5 a 6 settimane. È una prova esplorativa su Sintesi, Sfida e terreno. I primi due traguardi coincidono in ogni coppia. Il risultato migliora in sette casi, resta uguale in uno e peggiora in due. Il seme 6 passa da S179 a S120, il 222 da S149 a S165. In WORLD.2a va mostrato il rischio di coda nella scelta della commessa. Dare sempre priorità agli ordini piccoli sarebbe un cattivo consiglio in alcuni campus.

## Come ripetere le verifiche

- `node --test scripts/world1c-clients.test.mjs` per gli undici casi di contratto e contabilità, inclusi anche nel test generale. `node scripts/world0-audit.mjs --verify` ripete le sonde.
- I comandi per i confronti sono in [world1c-economy.mjs](../../scripts/world1c-economy.mjs) e [carriere.json](world1c/carriere.json). `node scripts/ux88-fabbrica.mjs --urgenti` segue l’avviso. Con `--senza-riserva` si riproduce il fallimento del controllo iniziale. `node scripts/world1c-fabbrica.mjs 6` misura gli ostacoli dopo la seconda stella in Sfida.
- Le nuove offerte spostano i traguardi di UX8.6. I tre test ripercorrono L’officina da zero e importano separatamente il salvataggio di WORLD.1b immediatamente precedente a ciascuna sovrapposizione di incasso, stella, guasto o scelta. Conservati gli stessi esiti attesi. [Rigenerazione locale dei tre salvataggi](../../scripts/fixtures/ux86/regenerate.mjs) da `0232f8e`. Per ripercorrere i precedenti filmati di WORLD.1b usare la revisione originale.
- Servire la build Pages in locale su `http://127.0.0.1:8080/aurelia/` oppure indicare `AURELIA_TEST_URL`. Con Chromium installato, `CHECK_SIGNED_VIEW=1 node scripts/world1c-browser.mjs test-results/world1c` riproduce la partita, importa ed esporta il salvataggio, confronta proposta, incasso e accordo a 390×844 e 1280×800. Le schermate derivano da queste azioni.
- Collaudo umano aperto. Chiedere di scegliere fra un incasso alto e una prova a margine basso, poi di trovare la seconda offerta di Siena e spiegare che cosa ha convinto Petra. Verificare se il giocatore riconosce le aziende anche senza aprire il profilo. Ritratti e loghi richiedono coordinamento con grafica.

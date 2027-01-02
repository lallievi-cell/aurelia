# Aurelia · Roadmap gameplay v3.2

**1 gennaio 2027 · Piano operativo.** [Stato delle pubblicazioni](DEVELOPMENT_STATUS.md) · [Risultati WORLD.0](implementation/WORLD.0.md) · [Regole di gioco](GDD.md) · [Catalogo](CAMPAGNA_75.md) · [Coordinamento con grafica](PIANO_INTEGRAZIONE_V31.md)

> «Avevo promesso a Oster di consegnare questa settimana. È arrivata un’urgenza che pagava il doppio e ho tenuto libera la linea per Oster. La settimana dopo mi ha proposto un accordo. Stavolta ho fatto costruire una seconda linea.»

Questa è una storia che vogliamo rendere possibile. Si deve capire dal campus chi aspetta, che cosa si rischia e perché vale la pena investire. Per provare l’alternativa, il giocatore può anche prendere l’urgenza, guadagnare subito e ricostruire il rapporto. Una strategia che vince sempre rende entrambe le strade poco interessanti.

## Da dove ripartire

Alla partenza della v3.2, su `a654d8a`, erano presenti 51 tecnologie, 31 stanze, 102 attrezzature, 37 dilemmi con 74 risposte, 93 testi radio, 10 clienti e 3 rivali. I primi tre scenari hanno obiettivi e nove stelle sulla mappa di fondazione. Sandbox ha progressione separata. [UX8.8](implementation/UX8.8.md) è pubblicata. ANIM.4 riguarda la scena. [WORLD.0](implementation/WORLD.0.md) misura il comportamento di questa versione.

**Passaggio precedente · [M5b.3b e WORLD.3c](implementation/M5b.3b.md).** Il quarto posto dello Studio serve a decidere se bastano le scorte per sei settimane. L’[errore medio su 49.920 confronti](implementation/m5b3b/economia.md) passa da 2,77 a 1,62 unità rispetto alla proiezione del prossimo turno. Usare sempre il limite alto può portare a rincari inutili. [Caso di gioco](implementation/m5b3b/partita.md). Nessuna modifica alla velocità di 12 secondi a 1×.

**[Riuso per 52 settimane](implementation/m5b3b/riuso.md).** Con una politica orientata all’incasso del prossimo periodo lo Studio porta a più cassa in tre mercati su dieci. Durante il picco misurare anche la quota conservata, le scorte e i benefici su più prodotti. Nella [prova sulle urgenze](implementation/m5b3a/pressione.md) le nuove urgenze hanno uno o due lotti. Provarle mentre un altro ordine da almeno tre lotti occupa la linea.

**Punto attuale · [WORLD.4b](implementation/WORLD.4b.md).** Le farmacie propongono un solo impegno facoltativo per inverno. Date, quantitativi e remunerazione cambiano con il mercato e l’anno. Prima della firma vedi il fabbisogno al ritmo attuale, poi contano le confezioni disponibili dopo le vendite.

**Prossimo lavoro · M5b.4a, L3 · Deposito intermedio.** Confrontare il magazzino esistente, un deposito vicino e uno lontano. Far vedere dove rimangono le unità e quando arrivano. Verificare anche la convenienza di rimandare l’investimento. Segue L4 · Spedizioni coordinate.

**[Pressione sulle scadenze](implementation/m5b3b/carico.md).** In 20 mercati passare da tre a cinque ordini contemporanei con un laboratorio porta i ritardi da 2/453 a 51/457. Con la Sala verifiche sono 44/494, contro 45/494 con due laboratori. Va segnalata meglio l’attesa alla firma. Evitare una stretta uguale per tutti prima di provare anche la pressione stagionale.

### Ordine delle consegne

| Fase | Cosa cambia per chi gioca | Evidenza da ottenere prima di estendere |
|---|---|---|
| WORLD.0 | Audit della partita di partenza | [Partite, confronti, interfaccia e rischi](implementation/WORLD.0.md) |
| WORLD.1 | Riconosci il cliente, capisci la promessa, leggi la conseguenza | Due clienti orientano verso scelte diverse sulla stessa linea. I dati sopravvivono al rientro |
| WORLD.2 | Decidi per chi tenere capacità libera, puoi perdere e recuperare un partner | [Rinnovo e recupero](implementation/WORLD.2b.md) e [inviti dopo la risposta di Nara](implementation/WORLD.2c.md), verificati dopo importazione |
| ECO.1 | Scegli quale ramo sostenere ora e quale rinviare | [1a · squadra e calendario](implementation/ECO.1a.md), [1b · priorità del campus](implementation/ECO.1b.md), [1c · ordini completi e migliorie](implementation/ECO.1c.md). Aperta la convenienza della linea pilota |
| [M5b.2a](implementation/M5b.2a.md) | Decidi chi passa dopo la consegna del lotto | [40 coppie e sei condotte](implementation/m5b2a/prova.json). Precedenza annullabile, due scadenze e tempo perso |
| [M5b.2b · P3](implementation/M5b.2b.md) | Affidi una linea alla console. Puoi cambiare idea o dare precedenza a un altro cliente | [20 mercati](implementation/m5b2b/economia.json), tempo effettivo, investimento, consumi, occupazione e consegne |
| [M5b.2c · P4](implementation/M5b.2c.md) | Deleghi le scadenze o le sole urgenze e scegli quando assumere | [84 prove di coda](implementation/m5b2c/ordini.json), 120 percorsi fino a S260 e [calendario delle assunzioni](implementation/m5b2c/assunzioni.md) |
| [WORLD.3a](implementation/WORLD.3a.md) | Confronti tendenze, scorte, prezzi e incassi | [20 mercati](implementation/world3a/economia.md) e tre casi di coda invertita |
| [WORLD.3b](implementation/WORLD.3b.md) | Vedi le vendite perse e scegli tra rifornimento, analista e terzista | [Quattro esiti a S157](implementation/WORLD.3b.md#la-settimana-di-marco), 640 percorsi annuali e 12 percorsi fino a S312 |
| [M5b.3a · Q3](implementation/M5b.3a.md) | Affidi le verifiche a un analista dedicato o tieni il laboratorio universale | [Risultati su 100 percorsi](implementation/m5b3a/economia.md) e confronto prima del turno |
| [M5b.3b · R7 e WORLD.3c](implementation/M5b.3b.md) | Investi una settimana di ricerca nelle previsioni | [Errore, intervallo e scelta di prezzo](implementation/m5b3b/economia.md) |
| WORLD.4 | Affronti stagioni, crisi e opportunità di durata limitata | L’avviso arriva in tempo per reagire. Verificare anche la fine della crisi |
| M5b.4 · L3/L4 | Avvicini scorte alle linee e unisci le spedizioni | La disposizione cambia i tempi e la stessa unità può partire una volta sola |
| WORLD.5 | Scegli come rispondere alle mosse dei concorrenti | Perdita, contromossa e uscita di scena verificabili. Un rivale acquisito smette di competere |
| WORLD.6 | Ritrovi le storie nella Gazzetta della Riviera | Ogni titolo rimanda a un fatto, lascia una traccia e si può ignorare |
| M5c.1–4 | Specializzi l’impresa, condividi la ricerca o sviluppi il marchio | Tre imprese valide con campus, rischi e conti differenti. 65 tecnologie e 37 stanze |
| M6.1–3 | Giochi L’officina come primo episodio completo | Prima stella compresa da nuovi giocatori, terza raggiungibile, recupero e rigioco provati |
| M6a.1–3 e M6b | Ottimizzi la rete, accogli visitatori, competi su più mercati | 75 tecnologie, 38 stanze. Ogni sblocco cambia almeno una decisione |
| M7 · trasversale | Costruzione, regia, persone, suono, accessibilità e prestazioni | Evidenza per ogni consegna. Prova fisica prima di moltiplicare le mappe |
| M8.1–5 | Completi due campus e ne apri tre nuovi | Sei mappe distinte, 18 stelle, ogni prima stella apre il campus seguente disponibile |
| M9 | Riprendi la tua azienda e continui anche dopo il finale | Regressioni, compatibilità, prove esterne, rilascio verificato e procedura di ripristino |

Una riga può richiedere più PR. Scomporla per esperienze complete, ciascuna verificabile nel gioco. Se un’idea aggiunge solo un contatore o un obbligo settimanale, semplificarla. Il numero di contenuti rimane subordinato alla qualità del primo episodio.

## Il primo rapporto commerciale

**Consegna minima.** Prima l’esito di Oster su una commessa reale, poi il confronto con Marrow a parità di data e con uno scarto. Verificare in una modifica isolabile dello stesso pacchetto che un rivale acquisito non possa più interferire con l’esito. Procedere alla memoria estesa e ai livelli solo quando il giocatore può ricostruire il risultato di una singola consegna.

### WORLD.1a · Una promessa, un effetto, una via di recupero

**Prima della firma.** Nella proposta esistente compare una frase di Oster, «Per noi conta la data». Se il controllo è già saturo, il giorno stimato include l’attesa. Toccando il rischio si raggiunge la linea o la coda interessata. Restano visibili guadagno, scadenza, alternativa e comando principale. Nessuna scheda obbligatoria aggiuntiva.

**Durante il lavoro.** Il riferimento segue l’ordine sulla linea e nei controlli. Evidenziare il prossimo ostacolo con un segno distinguibile senza colore. Se parte un altro lotto, l’avviso rimane legato al precedente. A 4× conservare il risultato nel riepilogo, senza rallentare il gioco a ogni passaggio.

**Alla consegna.** Mostrare l’esito vicino all’incasso, ad esempio «Oster ha aspettato una settimana. Consegna il prossimo ordine in tempo per recuperare». Il numero compare solo quando il saldo cambia e deve coincidere con il registro. Una scadenza rinegoziata sostituisce la precedente. Consegnare nella settimana promessa vale come puntualità.

| Prova di WORLD.1a | Esito da accettare |
|---|---|
| S11, scadenza S11 contro S10 sulla stessa commessa, nessuno scarto | Il ritardo non assegna il premio di puntualità. Con fiducia 34 l’esito tardivo resta sotto quello puntuale e non produce un aumento ordinario. La penale esiste solo se firmata |
| Due lotti, ultimo in ritardo, eventuale ripetizione del lotto | Due consegne reali, una sola chiusura del contratto. Nessun premio per la sola fattura, nessun secondo addebito per la stessa causa |
| Firma precedente all’aggiornamento | Prezzo, termini e conseguenze già concordate restano validi. La nuova promessa vale dalle nuove firme e porta una versione |
| Ritardo e accordo a obiettivi nella stessa settimana | Distinguere le cause, accorpare lo stesso inadempimento, applicare i limiti e spiegare il saldo netto |
| Fiducia 0 o 100, scadenza estesa, riapertura prima e dopo l’incasso | Nessun guadagno fantasma e nessun doppio effetto. Stesso esito dopo riapertura e a velocità diverse |
| Avvio senza commerciali, cliente indisponibile o crisi | Primo ordine protetto, almeno una proposta praticabile quando il campus può lavorare, recupero senza prestito obbligatorio |

**Risultato di WORLD.1a.** Con due lotti e gli stessi incassi, a S11 Oster passa da 34 a 42 se la data è S11, da 34 a 31 se è S10. Le [prove abbinate](implementation/world1a/economia.json) mostrano un vantaggio economico delle urgenze già nella versione precedente. In WORLD.2 confrontare anche due linee e un collo di bottiglia nei controlli, alternando le priorità. Valutare margine, ritardi, probabilità di rinnovo e fiducia recuperata prima di intervenire sui premi.

### WORLD.1b–d · Dal nome alla persona

- **1b · Memoria.** Dal nome in offerta, ordine, consegna e Gestione si apre lo stesso profilo. Referente, iniziali, priorità, ultimo fatto e prossima occasione, con un dettaglio facoltativo. A ogni nuova firma dopo una promessa, [2.165 esiti ritrovati su 2.165](implementation/world1b/continuita.json) contro 1.399 nel solo Diario. La verifica umana riguarda come si interpreta un ritardo e se si riconosce dove intervenire. Per loghi, ritratti e reazioni illustrate usare gli ID concordati in [LORE](LORE.md) dopo l’allineamento con grafica.
- **1c · [Dieci comportamenti](implementation/WORLD.1c.md).** Offerte, reazioni, rinnovi e accordi riflettono le [priorità](LORE.md). Sotto 32 di fiducia Petra e Nordlicht chiedono una prova nella Suite. Su 5.476 proposte senza Suite, i due clienti passano da 541 offerte a zero. Il primo incasso resta a S4. Sul telefono simulato Petra arriva a un accordo e Siena a una seconda offerta in tre turni. Far scegliere a una persona fra due offerte e chiederle quale cliente aspetterebbe di rivedere e perché.
- **1d · Crescita del catalogo, rinviata a M8.** Dopo avere validato i dieci profili e L’officina, introdurre piccoli gruppi per scenario fino a **24–30 clienti** se ciascuno cambia una decisione. Tenere un gruppo locale riconoscibile. Per ogni nuovo cliente scrivere l’offerta che gli altri non farebbero, una reazione, un limite, una battuta, un’occasione di ritorno e il caso in cui non può comparire.

### WORLD.2 · Fedeltà, rischio e riconquista

La reputazione misura come il mercato vede l’azienda. La fiducia riguarda un cliente. Il livello riassume la storia in comune. Un punteggio iniziale alto da solo non dà il titolo di partner e non sblocca un contratto esclusivo.

| Rapporto | Evidenza di gioco | Effetto sul prossimo impegno |
|---|---|---|
| Primo contatto | Nessun ordine concluso documentato | Prima proposta compatibile. Per i due specialisti resta la soglia di prova |
| Occasionale | Una consegna completa, compresa quella guidata | Termini di base, C1 e C2 restano accessibili se ne soddisfi i requisiti |
| Abituale | Fiducia 50 e almeno quattro lotti in due o più settimane di chiusura, con almeno un ordine da più lotti | Una settimana in più sui nuovi rinnovi. Sulle offerte ordinarie idonee la stessa opzione costa il 2% |
| Partner | Stessa base più un accordo rispettato e fiducia 55 | Una settimana in più sugli accordi. Il costo dell’opzione scende all’1% |
| Partner strategico | Due accordi in settimane distinte, quattro settimane recenti di promesse mantenute, fiducia 75 e base Abituale | Due settimane in più sugli accordi. Ricerca condivisa e cofinanziamento attendono R5 e M5c.2 |
| Alleanza esclusiva, futura | Scelta esplicita con scadenza e uscita visibili | Valutare nel lavoro sul portafoglio il volume garantito in cambio della rinuncia ad altre occasioni |

**[2a · Livelli e recupero](implementation/WORLD.2a.md).** Contano gli ultimi cinque ordini del singolo cliente. Una promessa mancata a 40 o più di fiducia apre un recupero alla prossima occasione. Fra i 17 casi con seguito, solo quattro hanno rivisto il cliente entro dodici settimane. Evitare scadenze arbitrarie per il recupero. [Dati sui livelli](implementation/world2a/calibrazione.json). Provare a far spiegare da chi gioca perché sceglierebbe il prezzo pieno o la settimana extra.

**[Confronto in Fabbrica](implementation/world2a/fabbrica.json).** Su dieci semi in Sfida, la mediana dalla seconda alla terza stella è 21,5 settimane firmando subito, 11,5 sfalsando, 6 dando la precedenza agli ordini piccoli e 4,5 investendo nei controlli. Il laboratorio richiede liquidità. L’avviso di coda apre la stanza interessata. In 2b misurare se la continuità cambia queste scelte e se c’è un motivo per rinunciare a un cliente forte.

**[2b · Portafoglio e riconquista](implementation/WORLD.2b.md).** Nelle nuove partite le proposte cambiano dopo la prima consegna. Il peso del cliente e le stime di ritardo sono visibili prima dei nuovi rinnovi e accordi. In S40, rinunciare al premio di 15.624 € evita che Marrow perda la data senza mettere in ritardo Siena. La prova di rientro è accessibile dalla scheda anche senza C9. Una perdita di livello è distinta dalla sospensione dei nuovi incarichi.

**[2c · I due futuri di Nara](implementation/WORLD.2c.md).** Dopo un impegno mantenuto, Sofia chiede se ci sarà spazio per quattro lotti. Se arrivano i fondi, aspettare prima di firmare riduce il tempo utile. Altrimenti Nara si ritira per sei settimane e riparte con un lotto. L’ultima promessa mantenuta per un altro cliente può procurare un ordine anticipato. Su 26 firme il netto operativo sui venti turni è superiore alle sole offerte ordinarie in 13 casi e inferiore in 13. [Prove abbinate](implementation/world2c/mercati.json). La chiusura definitiva di una società e la contesa con un rivale restano in WORLD.5c. Alle gare pubbliche resta il confronto fra stabilità, reputazione e margine.

**Dipendenze.** In WORLD.2 sono disponibili le conseguenze supportate da C1 e C2. Il cofinanziamento, gli strumenti per le gare e l’assistenza completa arrivano con i relativi sblocchi. Nessun invito a usare un comando futuro.

### ECO.1 · Il costo di cambiare strada

**Domanda di Luca.** Quando torna utile ricominciare con una strategia diversa? [40 prove economiche](implementation/world2b/tecnologie.json) mostrano che gli investimenti iniziali possono portare al fallimento, mentre una via di lancio arriva sistematicamente a 51 tecnologie. La conoscenza si accumula e consente fino a 30 acquisti in una settimana. In [20 mercati](implementation/world2b/varieta.json) gli ordini cambiano ma la prima e la seconda stella arrivano sempre a S8 e S22 con la stessa condotta. Un mercato diverso è il punto di partenza.

1. **[ECO.1a · Tre economie a confronto](implementation/ECO.1a.md).** [192 prove di investimento](implementation/eco1a/mercati.json), [160 percorsi brevi](implementation/eco1a/bivi.json), [16 carriere con quattro finali ciascuna](implementation/eco1a/carriere.json). Scartato il rincaro uniforme sui rami finali. Dieci progetti con priorità reversibile, prezzi invariati. I percorsi senza prodotto mostrano il limite della misura. Si può finire la campagna attuale senza avviare un solo progetto della squadra. Dopo un lungo risparmio si possono ancora attivare 17–19 tecnologie in un turno nella prova a S110.
2. **[ECO.1b · Tre modi di crescere](implementation/ECO.1b.md).** [1.760 percorsi](implementation/eco1b/carriere.json) da 160 posizioni. La scelta è disponibile dalla prima stella per includere chi riceve due stelle insieme. In Crescita il vantaggio generalizzato degli Ordini regolari vinceva 68 volte su 80. [Ridotto e riservato ai clienti che tornano](implementation/eco1b/calibra.json), vince 26 volte. Restano da verificare la preferenza dei giocatori e il tempo per leggere e osservare il campus.
   - **Esperimento.** Confrontare le tre strade su almeno 20 mercati, incrociando indirizzo e difficoltà sullo stesso mercato. Tenere fissi gli imprevisti di partenza. A parità di posizione confrontare 24 turni con scelta iniziale mantenuta o cambiata a metà. Aggiungere una condotta che accumula risorse e una che ignora la specializzazione. Includere il fallimento di Fabbrica 227 e l’inversione di convenienza fra i due campus del mercato 79.
   - **Risultato richiesto.** Due inversioni di preferenza attribuibili alla domanda e una carriera completa senza prodotto. Includere margine per settimana di linea, periodi inutilizzati, riserva minima, stelle, ritardi e attività lasciate indietro. Segnalare i percorsi in cui converrebbe sempre acquistare tutto appena possibile. Se l’attesa a campus fermo rende più della gestione attiva, rivedere la regola. Decidere sui prezzi solo dopo questa prova. Rinviare l’estensione a 75 nodi.
   - **Ritmo.** Provare su telefono le finestre di 3 e 4 turni, separando lettura, azione e attesa. Raccogliere i tempi della prima consegna e della prima stella e gli inviti persi per mancata lettura. Confrontare 8, 10 e 12 secondi a 1× solo su build di prova e verificare con grafica percorsi, soste e arrivi prima di cambiare la durata pubblica.
   - **Durata scelta in ECO.1c.** Una settimana dura 12 secondi a 1×, 6 a 2× e 3 a 4×. [Misura in Chromium e confronto dei gesti](implementation/eco1c/ritmo.json). Marco e Sara finiscono lo scambio S41 con 0,7 secondi di margine. Insieme a grafica verificare su telefono reale il percorso dell’Impianto e le attività che iniziano e finiscono nello stesso turno.
   - **[ECO.1c · La terza stella](implementation/ECO.1c.md).** Nelle [80 posizioni di Crescita](implementation/eco1c/stelle.json) con gestione ordinaria le stelle assegnate a ordine in corso scendono da 64 a zero. Dopo la seconda stella servire in tempo due clienti o concludere tre ordini per lo stesso cliente. Mediana da sei a otto settimane. A 24 settimane dal premio le gestioni in perdita passano da 19 a 20. La prova misura continuità di servizio. In Fabbrica la riserva sotto due settimane resta un avviso.
   - **Prima di P3 e P4.** [Investimenti](implementation/eco1c/investimenti.json). Nel mercato 42 S104 le conferme dopo l’accumulo scendono da 29 a 8. Il laboratorio supera la linea pilota in almeno 17 mercati su 20 su tutte e tre le misure definite sotto. Il tempo al decimo sblocco favorisce chi ricerca presto. [Contando invece gli ordini puntuali a S260](implementation/eco1c/linea.json) l’allerta rimane. La linea pilota conserva una cassa minima superiore in tutte le coppie valide. Tenere fissi formazione ed equipaggiamento per isolare il valore della supervisione. Ripetere il confronto anche sul tempo al decimo ordine puntuale, a parità di difficoltà e indirizzo. Registrare interventi manuali, margine per settimana di linea, periodi senza lavoro, guasti, costo di energia e liquidità al netto del debito. Provare una linea supervisionata e il cambio automatico solo a fine lotto. Richiedere almeno due situazioni riproducibili in cui cambiano le preferenze prima di aggiungere nodi. Conservare la via alle nove stelle senza prodotto e distinguere uso effettivo e semplice acquisto.
   - **[M5b.2a · Esito](implementation/M5b.2a.md).** [180 percorsi](implementation/m5b2a/economia.json) fino a S260. Laboratorio libero contro linea potenziata senza laboratorio, 16 vittorie simultanee su 20 per utile operativo, numero e quota di ordini puntuali. Con il tempo al decimo ordine puntuale ne restano 12. La riserva minima è migliore senza laboratorio in tutte le coppie. Con date di acquisto uguali il laboratorio perde cassa in 20 casi su 20. La formazione cambia segno fra i mercati 79 e 227. Ripetere con P3 e con un investimento alternativo sulla linea. Se resta l’allerta, misurare il tempo necessario per applicare una miglioria e il peso del lavoro svolto, prima di cambiare i prezzi.
   - **Scelte di linea.** Nello stesso mercato 634 la precedenza di Quill salva 28.240 € e quella di Lumen costa 71.334 €. In [prova controllata](implementation/m5b2a/prova.json) l’ipotesi P3 ha un effetto misurabile. Il solo P4 evita 20 comandi su 20 urgenze ma libera appena una settimana complessiva rispetto alla scelta manuale. Provare più cambi su una linea GMP, con rinuncia, ripresa e priorità del giocatore. Nessun acquisto o bonus P3/P4 in 2a.
   - **[M5b.2b · Esito](implementation/M5b.2b.md).** Il canone di 4.000 € lascia il Centro davanti al solo laboratorio per cassa in appena 2 mercati su 20 a S260. A 1.500 € il Centro precede il laboratorio in cassa in 6 mercati e per numero di ordini puntuali in 15. La combinazione laboratorio e seconda linea batte il solo laboratorio in cassa 20 volte su 20. Controllare separatamente utile operativo, tempo e puntualità prima di concludere che domina.
   - **[Capacità inutilizzata](implementation/m5b2b/firme.jsonl).** Da S52 limitando le firme a una ogni quattro settimane la seconda linea fallisce 11 volte su 20. Il Centro e il solo laboratorio arrivano sempre alla fine. Il vincolo sulle firme simula una scelta prudente o un calo di lavoro. Il mercato offre ancora i suoi ordini. Prima di cambiare il costo di GMP confrontare la frequenza reale delle firme e una strategia di recupero da domanda debole.
   - **[M5b.2c · Esito](implementation/M5b.2c.md).** Sulle stesse commesse il selettore replica 160 precedenze con 20 attivazioni. A S260 Scadenze riduce i ritardi rispetto alla coda invariata in 17 mercati su 20. La gestione manuale senza P4 lascia più cassa in 18 su 20. Con padronanza il risultato cambia fra mercati. Verificare se i comandi evitati valgono la spesa per chi gioca sul telefono.
   - **[Personale e varietà](implementation/m5b2c/assunzioni.md).** Dal primo giro dopo S45 i nuovi mercati tengono conto delle ultime sei candidature. A S46 l’attesa mediana di un operatore è passata da 29 a 14 settimane. Con Ufficio già pronto si può cercare in una settimana. [Prova con Impianto](implementation/m5b2c/ufficio.json). Verificare anche il costo del personale in attesa di lavoro.
3. **Verifica.** Almeno 20 mercati identici fra varianti, due difficoltà, entrambi gli indirizzi, tre strategie, una prova con risorse accantonate e una con recupero da cassa bassa. A S52, S104, S260 e a ogni stella registrare liquidità minima, debiti, utile da gestione, lotti, puntualità, conoscenze inattive, rami usati, tempi di sblocco e massimo di acquisti in un turno. Distinguere tecnologia posseduta, usata e padroneggiata. Segnalare una strategia che vince contemporaneamente su utile, tempo e puntualità in almeno 16 coppie su 20. Richiedere due contesti riproducibili che invertano la scelta migliore e una via completa senza prodotto proprio. Conservare prima consegna guidata, vecchi salvataggi e completamento di tutti i rami in Sandbox.
4. **Difficoltà e campagna.** In M6 una stella deve poter premiare più soluzioni equivalenti. Confrontare la seconda partita sulla stessa mappa cambiando cliente iniziale dopo la guida, disponibilità di terreno e domanda annunciata. La modalità Sfida deve cambiare decisioni già nel secondo campus. In M8 ogni mappa deve avere almeno due aperture valide e una situazione in cui la ricetta del campus precedente rende meno. In prova esterna chiedere quale investimento si è rinviato e cosa si cambierebbe al secondo tentativo. I risultati degli script da soli non misurano la voglia di rigiocare.

## Il mondo reagisce al campus

### WORLD.3 · Tendenze leggibili

**[Esito 3a](implementation/WORLD.3a.md).** Il prezzo massimo prevale da solo in 69 confronti su 480 a scorte piene, in 218 con sei unità. A quota iniziale del 28%, in un anno dieci mercati premiano lo sconto all’85% e dieci il 120%. A quota 34% un prodotto con terzista al 120% incassa 32,90 M€ annui in mediana prima delle spese del campus. Nella partita 42, da S171 al 7% di quota, produrre in casa all’85% supera sia il terzista sia la scelta che massimizza solo l’incasso immediato. [Misure per mercato e ipotesi di confronto](implementation/world3a/economia.md).

**[Esito 3b](implementation/WORLD.3b.md).** A parità di quota del 24%, in 52 settimane tre prodotti nella stessa area incassano in mediana 36,60 M€ contro 110,79 M€ prima. Con tre aree il ricavo è più stabile in 16 mercati e più alto in 7 su 20. Nella partita 42 il secondo investimento rientra dopo 76 o 80 settimane dal primo pagamento. La stima aziendale conta la quota una sola volta. Prima di modificare il profilo Nicchia confrontare anche i progetti falliti. Prima di generalizzare il rendimento dello sconto ripetere il ciclo con più semi, indirizzi e difficoltà.

**[Controllo economico prima di M5b.3](implementation/world3b/capacita.md).** 260 percorsi da S40. L'espansione immediata supera il campus invariato su utile, tempo e percentuale di ordini puntuali in 17 coppie su 20. Reinvestendo invece 845.000 € sulla linea esistente le vittorie simultanee scendono a zero. La seconda linea serve più lotti e arriva prima al decimo ordine puntuale in 15 mercati, l'ammodernamento vince su utile e puntualità in venti. Con metà delle proposte per 52 turni falliscono quattro espansioni immediate e nessuna rinviata. Con una su quattro falliscono tutte quelle immediate. In WORLD.4 provare contrazioni più brevi con preavviso visibile, incluse le linee ammodernate e la possibilità di reagire. In M5b.3 verificare la pressione sui controlli a parità di personale. Mantenere la soglia di allerta a 16 coppie su 20 su tutte e tre le misure e riprovare l'accumulo di cassa con più investimenti simultanei.

1. **3a · Domanda.** Partire dalle otto aree esistenti della ricerca. Separare area terapeutica, famiglia produttiva, fascia di lavorazione e tipo di contratto. Dare a ogni area una base, una direzione e variazioni limitate per settimana. Stagione, finanziamenti, scadenze di brevetti e nuovi prodotti hanno durata e ambito espliciti. Un segnale comune deve indicare quali aree coinvolge.
2. **3b · Decisione.** Rendere disponibili gratuitamente direzione, causa principale e durata stimata nella proposta di ricerca e nella scheda prodotto. Mostrare una riga come «Ordini in aumento per l’inverno. Scorte per due settimane». A richiesta distinguere interesse teorico, quantità richiesta al prezzo scelto, quantità servita e domanda persa per scorte, controlli o spedizione. La domanda di un prodotto proprio può divergere da quella dei contratti.
3. **[3c · Previsione R7](implementation/M5b.3b.md).** La consultazione è gratuita. Solo un turno operativo nello Studio produce la stima avanzata. Il resoconto confronta ipotesi datate e richieste, distinguendo quelle al prezzo iniziale dalle vendite reali. Se un altro prezzo simulato è stato mantenuto, mostra anche l’errore a quel prezzo. [Test automatici](../scripts/m5b3b.test.mjs).

**Prove.** A parità di prezzo e disponibilità simulare domanda in aumento e in calo, poi prezzo alternativo e magazzino vuoto. Zero vendite senza unità, domanda persa visibile. Confrontare previsione e domanda, mai previsione e sole vendite. Se la previsione avanzata suggerisce sempre la stessa strategia del segnale base, ripensare il costo di R7.

### WORLD.4 · Stagioni e crisi con un inizio e una fine

**4a.** Notizia anticipata → segnale verificabile → scelta → picco → rientro → bilancio. Dare almeno una finestra di azione utile prima di una conseguenza evitabile. Usare il calendario del gioco. Gli eventi sanitari sono fittizi e trattati con rispetto. Altri temi possibili includono richiami, nuove regole di mercato, fondi pubblici, crisi di fornitura e cambiamenti demografici. Ogni evento ha bersagli, durata massima, limiti di cumulo, condizione di annullamento e un rimedio accessibile.

| [Prima stagione nel gioco](implementation/WORLD.4a.md) | Il campus fa vedere | Decisione e rischio |
|---|---|---|
| S38–42 · Avviso | Intensità, scorta e costo dell’acquisto immediato | Comprare fino a sei unità ora o preservare cassa e spazio |
| S43–48 · Rincaro | Il prezzo incorpora il rincaro più alto. Gli arrivi prenotati conservano il prezzo | Usare la scorta per i clienti o per i propri prodotti |
| S49–54 · Picco | La prima urgenza in scadenza, se esiste, con stima e penale. Niente gare prima dello sblocco | Firmare, mantenere la coda o cambiare ordine a fine lotto |
| S55–59 · Rientro | Finisce il rincaro stagionale. Può rimanere un altro evento | Controllare il prezzo prima di rifornire |
| S60 · Bilancio | Lotti consegnati a S43–59, spesa aggiuntiva, scorte e vendite interessate | Riutilizzare le scorte o rimandare l’acquisto successivo |

**[Verifiche 4a](implementation/world4a/economia.md).** Avere una sola linea occupata favorisce l’acquisto anticipato in tutti i venti mercati della prova. Con soli ordini brevi ci si ritrova invece con meno cassa in undici casi. La precedenza all’urgenza migliora le penali in due conflitti, peggiora in uno e non sposta gli altri due. [Prove di domanda e limiti delle stime](implementation/world4a/domanda.md).

**[4b · Il giro delle farmacie](implementation/WORLD.4b.md).** A S38–42 e poi ogni 52 settimane le farmacie scelgono una zona. Chi ha già lanciato un prodotto per Respiratorio o Infezioni può prenotare un solo viaggio o due ritiri, oppure lasciare la capacità ai clienti. Un mancato ritiro lascia le scorte al campus e permette di recuperare al successivo. Le vendite ordinarie vengono prima. R7 distingue le richieste del mercato dalle confezioni da tenere per il ritiro.

**Confronti su partite identiche.** [Cassa scarsa e due linee](implementation/world4b/liquidita.md), [un prodotto e R7](implementation/world4b/studio.md), [due prodotti che si contendono la linea](implementation/world4b/portafogli.md), [tre scelte per le farmacie](implementation/WORLD.4b.md#quale-scelta-conviene). In 5 mercati su 16 cambia la strategia di trasporto migliore tra la chiusura e otto settimane dopo. In questi campus l’acquisto anticipato del materiale muove meno dello 0,09% del saldo iniziale.

**Verifica economica per L3 e L4.** Nelle partite mature con due lanci riusciti il saldo mediano all’avviso supera 24 milioni. Prima di fissare i costi, misurare come cambia il rendimento su 52 settimane in campus piccoli, estesi e già ricchi. Confrontare anche il reinvestimento nella linea esistente e il rinvio. Se l’acquisto conviene quasi sempre, rivedere prima il vantaggio legato alla distanza e alla saturazione. Tenere distinti liquidità, tempo, penali, ritardi, margine operativo e scorte. Ripetere le prove con una porta bloccata, salvataggio a metà trasporto e un ritiro che compete con un ordine promesso.

### WORLD.5 · Concorrenti riconoscibili e vulnerabili

**5a · Correttezza.** Verificare nuovamente la definizione unica di rivale attivo per offerte, fattore prezzi, progetti, gare, scandali e battute. Questa correzione è anticipata a WORLD.1a per le relazioni. In WORLD.5 applicarla anche alle nuove strategie e alle gare. Mantenere nel registro le acquisizioni e gli eventi storici. Chiudere la pressione futura sui progetti già contesi senza riscrivere il passato. Provare zero rivali, uno, tre e tutti acquisiti prima e dopo ricarica.

**5b · Strategia.** Per rivale conservare specializzazione, disponibilità economica per fasce, capacità impegnata, intento pubblico, impegno in corso e tempo di recupero. Valutare a intervalli di gioco, senza simulare altri edifici o leggere segretamente la prossima mossa del giocatore. Ogni mossa costa risorse o rinuncia a un’opportunità. Nessun vantaggio costruito all’ultimo per inseguire chi vince.

| Rivale | Segnale e mossa possibile | Risposta del giocatore | Quando il rivale rinuncia |
|---|---|---|---|
| Helix Nord | Annuncia capacità in arrivo e poi offre prezzi bassi | Differenziare il servizio, garantire la data o lasciare il volume a basso margine | Linee piene o margini troppo bassi |
| Vanta Bio | Cerca personale e concorre per una commessa specialistica | Trattenere la squadra, certificare il reparto o proteggere il cliente | Mancano personale o capacità compatibile |
| Kite & Morrow | Avanza su una ricerca contesa, può lanciare prima | Accelerare, cambiare area, concedere licenza | Risorse impegnate, progetto sfumato o già concluso |

**5c · Ciclo delle aziende.** Gare e rinnovi contendibili riguardano il prossimo incarico. Non sottrarre il lavoro firmato. Una crisi può aprire spazio a un’impresa minore, produrre un’acquisizione o un’uscita. Imporre limiti a cascata di fallimenti, monopoli e offerte al ribasso. La prima mappa insegna una rivalità per volta. Ulteriori concorrenti solo dopo aver dimostrato che i tre iniziali si distinguono giocando.

**Prove.** Confrontare una scelta lasciata correre e una contromossa tempestiva. La prima deve rimanere giocabile, la seconda costare qualcosa. Verificare che un cambio quota annunciato corrisponda al saldo reale, anche al limite minimo. Distinguere la quota del giocatore dagli indicatori di forza competitiva. Evitare grafici che sommano valori non normalizzati.

### WORLD.6 · La Gazzetta della Riviera

La Gazzetta diventa una vista facoltativa del Diario. Prima notizia utile, poi aggiornamenti brevi, archivio su richiesta. Nessuna nuova barra permanente. Un fatto ha una sola origine. Il riepilogo mostra l’esito, la Gazzetta racconta le conseguenze e Radio Campus può aggiungere un commento. Se la Radio è spenta restano tutte le informazioni necessarie.

| Fatto verificato | Titolo di esempio | Dove conduce |
|---|---|---|
| Finanziamento di Nara registrato, offerta aperta | «Nara cerca spazio per il prossimo ordine» | Offerta esatta, capacità e scadenza |
| Nuova capacità effettiva di Helix | «Helix apre una linea. Le offerte standard scendono» | Confronto delle offerte, solo se il prezzo è davvero sceso |
| Centro di ricerca di Vanta aperto | «Nuovo laboratorio da Vanta. La macchinetta del caffè è ancora in attesa di riparazione» | Solo colore, senza avviso urgente |

- **6a · Redazione.** Ordinare per utilità, impatto e freschezza. Premiare la novità del tema. Conservare limiti UX8.8, precedenza di guasti e decisioni, intervalli minimi di 7 settimane fra dilemmi e 5 per la Radio. Nessuna interruzione per una notizia. A 4× raggruppare gli aggiornamenti della stessa storia.
- **6b · Memoria.** Collegare segnale, scelta, effetto e follow-up con identità stabile. Se l’offerta è scaduta, mostrare l’esito e rimuovere l’azione. Mai aprire un’offerta simile al posto di quella raccontata. Separare parole scherzose e fatti economici.
- **Verifica.** Una settimana con incasso, stella, guasto, notizia e Radio genera un solo percorso prioritario. Rientro dopo sospensione, rete assente dopo il caricamento, cambio slot e importazione non ripetono né premi né dialoghi. Campionare ripetizioni e storie interrotte dopo 260 settimane.

## Qualità del gestionale, dalla stanza al gruppo

### Costruzione e vita del campus

L’attività deve essere leggibile prima del pannello. Da lontano si riconoscono i reparti, da vicino persone, arredi e problemi. Conservare camera, orientamento e selezione durante preventivo e ritorno. Nella stessa area provare un campus compatto, uno spazioso e uno modificato dopo la crescita.

| Lavoro abbinato | Esperienza da ottenere | Prova di utilità |
|---|---|---|
| M5b.2 · Costruzione e linee | Prima di pagare, vedere accesso, ingombro, alimentazione, operatore e linea raggiunta. Scegliere linea, ordine successivo e criterio di cambio. Il ciclo finisce prima del cambio, con fermo breve. Se manca corrente, la supervisione cessa in modo leggibile | Confrontare manuale, sola supervisione, solo selettore, entrambi. Stessi ordini con o senza urgenze, stessa espansione, con o senza prestito. Registrare comandi ripetuti, viaggi, costo, puntualità e settimane fino al rimborso |
| M5b.3 · Controlli | Vedere coda e incompatibilità separatamente. La Sala verifiche instrada i lavori consentiti. Lo Studio mostra il tempo sottratto alla ricerca | Due linee per un posto, verifica specialistica e ordinaria. La capacità non raddoppia cambiando priorità |
| M5b.4 · Spazio | Prevedere cammino risparmiato e capienza. Vedere deposito, percorso, carrello e partenza comune | Spostare un reparto, bloccare una porta, riaprirla. Scorte all’origine, in viaggio e in arrivo sempre riconciliabili |
| M6.3 e M7 · Libertà creativa | Valutare ridimensionamento di altri locali, spostamento e riuso di una disposizione solo se rendono più facile correggere un errore. Arredi coerenti con il luogo e una funzione o personalità leggibile | Porta accessibile, nessun oggetto perso, preventivo annullabile. Due soluzioni diverse per lo stesso spazio, senza bonus cumulabili all’infinito |

### Persone da ricordare

Traccia distribuita nelle consegne esistenti. Si parte dai tratti, dalle competenze, dall’energia, dalle pause e dalle promozioni già presenti.

1. **Con WORLD.1–2.** Dare un volto a chi mantiene la promessa. Il commerciale cita una trattativa davvero seguita. L’operatore viene ringraziato solo se ha lavorato su quel lotto. Nome, gesto e breve frase dal turno. Nessun premio duplicato, nessun obbligo di scegliere un dipendente a ogni firma.
2. **Con M5b e M5c.** Affiancare un nuovo assunto a un veterano o proteggerne il tempo operativo. Un aiuto ripetuto crea un rapporto ricordato. Un sovraccarico ripetuto rende visibile il rischio di perdere una persona. Usare formazione, pause e turni esistenti come rimedi. Nessuna barra di amicizia da riempire.
3. **Con Campus in crescita.** Una collega formata diventa a sua volta tutor. Provare assenza, trasferimento, uscita e ritorno. Conservare il ricordo con un riferimento storico sicuro. Una battuta in corridoio da sola non certifica un’ora di insegnamento. Chiedere al giocatore chi ricorda e per quale motivo.

### M5c e M6a–b · Tre imprese valide

- **M5c.1.** Investire in una linea specialistica e una rete di laboratori oppure far crescere i volumi. Verificare la redditività anche quando il cliente principale sospende gli ordini.
- **M5c.2.** Cofinanziare e dividere i ricavi o sostenere il rischio da soli. Due progetti hanno budget separati e contendono le stesse persone. Nessun turno di ricerca duplicato.
- **M5c.3.** Anticipo oppure percentuale sulle vendite, con rischio commerciale chiaro. Tracciare costo, impiego e disponibilità dei contenitori protetti.
- **M5c.4.** Promuovere il marchio e aprire territori solo sulla capacità realmente disponibile. Due prodotti con domanda di sei ciascuno e nove posti condivisi devono servire al massimo nove unità. Spiegare dove sono finite le altre richieste.
- **M6a.1–3.** Spostare i consumi senza nascondere la coda creata. Scegliere finiture, certificazioni e rientro dei contenitori. Accogliere visitatori senza attraversare aree riservate. Un relatore impegnato in un evento non lavora altrove.
- **M6b.** Confrontare gare e vendita diretta, fare una dimostrazione di un prodotto disponibile, trattare il reclamo prima del rinnovo. Un rimborso può salvare la relazione ma costa margine. Una gara fallita lascia una possibilità di recupero.

Confrontare **volume**, **affidabilità premium** e **innovazione** in tre contesti favorevoli diversi. Registrare cassa netta, ritardi, concentrazione sui clienti maggiori, spazio, personale e opportunità perse. Se una strategia domina tutte le altre in ogni contesto, riaprire il bilanciamento prima di aumentare il catalogo.

## Campagna e qualità dell’esperienza

### Un episodio alla volta

La prima stella insegna una regola e apre la tappa seguente. La seconda chiede una scelta difficile. La terza premia la padronanza, lasciando tempo per recuperare. I tre scenari pubblicati mantengono obiettivi e progressi finché una modifica esplicita non prevede la loro migrazione. Le ambientazioni sotto sono direzioni originali da prototipare con grafica.

| Episodio | Identità e vincolo di spazio | Prima esperienza → prova avanzata | Cosa rende interessante ricominciare |
|---|---|---|---|
| M6.1–3 · L’officina | Piccola officina sulla Riviera, cortile stretto | Consegnare e investire → tenere insieme puntualità, morale e risultato operativo | Cambiare il primo investimento fra linea e controlli, recuperare un cliente deluso |
| M8.1 · Campus in crescita | Due ali e servizi contesi | Far usare un servizio → formare persone senza fermare le consegne | Avvicinare le pause o distribuire turni e tutor |
| M8.2 · Fabbrica in fermento | Piazzali distanti e un passaggio congestionato | Coordinare due linee → gestire picchi e code concorrenti | Ampliarsi presto, lavorare compatti o automatizzare |
| M8.3 · Nuova frontiera | Distretto universitario con spazi condivisi | Completare un progetto → sfidare un concorrente con un prodotto o una licenza | Proteggere l’idea o dividere il rischio con un partner |
| M8.4 · Sfida dei biologici | Polo refrigerato, collegamenti brevi preziosi | Garantire una consegna delicata → mantenere affidabilità nella crisi | Capacità di riserva oppure clienti diversificati |
| M8.5 · Campus dei sogni | Baia con più terreni espandibili | Dare un’identità all’azienda → superare un mutamento del mercato | Tre specializzazioni sostenibili, finale che ricorda scelte e persone, poi gioco libero |

**M6.1** verifica sblocco, premio unico, prosecuzione dopo la terza stella e ripristino dai quattro slot. **M6.2** aggiunge mappa della carriera, consigliere riconoscibile, brevi aperture e finali legati alle scelte, riprova e continua. **M6.3** chiude L’officina con una mappa disegnata per il primo episodio. Seguire prima firma, errore recuperabile, primo ampliamento e passaggio di campus. Una stella deve essere comprensibile senza leggere un manuale. Se i giocatori abbandonano sempre allo stesso passaggio, correggerlo prima di aprire M8.

Per ogni campus M8 serve una nuova decisione centrale, una composizione spaziale diversa, una storia con esiti alternativi, tre stelle provate e una via di recupero. Nessuna espansione in blocco. Sandbox mantiene regole configurabili, nessuna ricompensa di carriera e nessuna esclusiva imposta dal tutorial.

### M7 · Il gioco in mano

- **Subito.** In pochi secondi si riconoscono stanza, attività e ostacolo. Provare icona più testo, contrasto, niente dipendenza dal colore, suoni distinti silenziabili, movimento ridotto e assenza di comandi solo al passaggio del mouse. Sui telefoni il bersaglio principale punta ad almeno 44 px CSS, fuori dalle aree di sistema.
- **In una pausa breve.** Concludere un’azione completa, osservare il risultato e poter interrompere. Alla riapertura ritrovare ordine, posizione e prossimo impegno. Verificare chiusura del browser, interruzione durante una scelta e rotazione in fase di costruzione. Nessuna penalità per il tempo fuori dall’app.
- **In una sessione lunga.** La regia collega il problema alla stanza senza spostare la telecamera contro la volontà del giocatore. Provare 1×, 2× e 4×, interni, campus affollato e trenta minuti continuativi. Confrontare tempi dei fotogrammi mediani e al 95° percentile, memoria, selezione, ripresa e perdita del contesto WebGL. Registrare modello, browser, durata e condizioni termiche. Emulazione e telefono reale hanno registri diversi.
- **Al ritorno.** Riepilogo breve di obiettivo, promessa e fatto recente. Nessun premio giornaliero obbligatorio. Osservare se il giocatore torna di sua iniziativa e quale obiettivo si era dato. Con consenso, ricontatto a un giorno e a una settimana. Nessuna raccolta remota necessaria.

### Come decidere se la qualità è sufficiente

| Domanda | Metodo e obiettivo iniziale | Cosa fare se fallisce |
|---|---|---|
| Capisco cosa fare anche se non conosco il settore? | Prima prova con almeno cinque persone nuove quando disponibili. Almeno quattro su cinque completano il primo ordine senza suggerimenti dell’osservatore e ne spiegano il pagamento | Eliminare o spostare il passaggio ambiguo, riprovare con persone nuove |
| Il cliente cambia una mia scelta? | Almeno quattro su cinque distinguono due priorità, spiegano la variazione e trovano una via di recupero. Chiedere prima di mostrare le schede | Riscrivere il segnale nel punto della scelta e verificare la conseguenza |
| Sto facendo più clic? | Nessuna conferma obbligatoria aggiunta alla prima commessa. Ripetere la misura UX8.5 dei 16 tocchi fino al secondo ordine nello stesso percorso Classica con primo strumento incluso. Dettaglio del cliente raggiungibile dall’offerta in un tocco | Ridurre passaggi e testo, confrontare nuovamente lo stesso percorso |
| Il mondo racconta una storia? | A fine sessione chiedere quale persona, cliente o rivale ricordano, cosa è successo e cosa farebbero diversamente. Annotare anche i casi in cui nessuno è ricordato | Eliminare notizie decorative in eccesso e collegare il fatto a una conseguenza visibile |
| Una scelta è sempre migliore? | Almeno 20 semi abbinati a 52, 104 e 260 settimane per modifiche economiche, comprese sconfitte. Stessa mappa e stessi criteri sugli ordini. Misurare separatamente cassa al netto del debito, costi, puntualità e recupero | Variare una sola regola alla volta. Pubblicare anche i percorsi sfavorevoli |
| Si gioca bene sul telefono? | 320, 390, orizzontale, 1280×800 e dispositivo fisico. Nessun comando irraggiungibile, sovrapposizione bloccante o scorrimento della scena. Confrontare l’ultimo campus con il primo | Correggere il percorso reale e allegare una ripresa. Non abbassare silenziosamente la qualità |

Il confronto creativo con i gestionali di riferimento riguarda chiarezza, libertà di costruzione, senso dell’umorismo, espressività e varietà. Ogni revisione confronta due versioni di Aurelia sulla stessa situazione, con ordine di presentazione alternato. Annotare comportamenti ed errori prima di chiedere preferenze. Cinque prove sono un primo filtro qualitativo. Valutare il ritorno spontaneo e l’attrattiva commerciale richiede un campione più ampio. Nessun voto di qualità o promessa di successo sulla base dei test automatici.

### M9 · Candidato alla pubblicazione

Verificare le 18 stelle, le sei vie di avanzamento con dodici stelle facoltative, lo sblocco del gioco libero, quattro slot, copia precedente, migrazioni e rifiuto sicuro di dati corrotti. Ripetere rimozione e recupero dei controlli, saturazione, crisi, riapertura e accessibilità su browser diversi. Riesaminare italiano, umorismo, suono, crediti e provenienza degli asset. Documentare difetti residui, blocchi, ripristino e prova della pubblicazione esatta. Un errore che perde una partita, rende impossibile proseguire o applica due volte un costo blocca il rilascio.

## Contratto di lavoro

Una scheda per consegna con domanda del giocatore, decisione, alternativa, costo, effetto sul campus, dati persistenti, casi limite e prove prima/dopo. Tenere [tracciabilità](SYSTEMS_MATRIX.md), [inventario](CONTENT_INVENTORY.md) e [stato](DEVELOPMENT_STATUS.md) coerenti. La [v3.1](PIANO_INTEGRAZIONE_V31.md) conserva vincoli tecnici, politiche persistenti e responsabilità. La v3.2 aggiorna priorità e prove. [WORLD.0](implementation/WORLD.0.md) raccoglie i contratti dati e i casi di regressione iniziali.

Ogni ramo parte da main verificato. Una sola chat alla volta tocca i file condivisi. Documentare il passaggio alla grafica prima degli interventi sulla scena. Verificare i controlli dell’esatto commit, integrare con PR, distinguere integrazione e pubblicazione Pages. Nessun cambiamento ai salvataggi o all’economia affidato alla sola documentazione.

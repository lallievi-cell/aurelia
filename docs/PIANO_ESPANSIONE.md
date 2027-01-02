# Aurelia · Piano di espansione del campus e della ricerca

**[Sequenza operativa v3.2](ROADMAP_GAMEPLAY_V32.md)** · Il [primo audit WORLD](implementation/WORLD.0.md) precede il lavoro sul cliente Oster & Vale. Le sezioni storiche sotto spiegano le scelte precedenti. [CAMPAGNA_75](CAMPAGNA_75.md) conserva i vincoli di catalogo e i passaggi tra gioco e tecnologia.

**[UX8.8 · Decisioni nel contesto della partita](implementation/UX8.8.md)** · Ogni nuovo evento di linea richiede una traccia verificabile. Usare l’identità del lotto anche se la linea è passata a un altro ordine. Tenere separati pressione sul deposito, lavoro effettivo e previsioni. Per M5b.2 confrontare l’automazione con il [percorso manuale che considera anche le urgenze](implementation/ux8/ux88-urgenze.csv).

**[UX8.7](implementation/UX8.7.md) · confronto prima di espandere.** Usare gli stessi ordini e gli stessi semi in Fabbrica, confrontando gestione manuale e politica persistente. Separare le partite finanziate con prestito dalle altre. Registrare anche le settimane fino al rimborso, i lotti in corso quando la domanda si azzera e il tempo durante il quale il personale è ancora in cammino. Restano 51 tecnologie, 31 stanze e 102 attrezzature.

**[UX8.6](implementation/UX8.6.md) · vincoli per P3 e P4.** La Sala incontri verifica se almeno una linea può eseguire il livello proposto. Una linea occupata può ricevere ordini in coda. Nel confronto con l’automazione tenere separati macchina incompatibile, guasto temporaneo e coda. Includere il costo per liberare in anticipo la linea e confrontare anche il caso in cui attendere conviene.

**Avanzamento del 1 gennaio 2027.** Seguire i [consolidamenti v3.1](PIANO_INTEGRAZIONE_V31.md). [M5b.1](implementation/M5b.1.md) integra la gestione della riserva e le riparazioni abbinate. [M6.0](implementation/M6.0.md) include selettore, progressione e quattro salvataggi. Il [ciclo UX8](ROADMAP_INTERFACCIA.md) precede M5b.2. [UX8.3a–c pubblicate](implementation/UX8.3-verifica.md). [UX8.3d.3](implementation/UX8.3d.3.md) pubblicata. [UX8.4](implementation/UX8.4.md) verifica che i vantaggi descritti per operatori, impianti e tecnologie cambino davvero i risultati. [UX8.5](implementation/UX8.5-ricerca.md) confronta la cessione, il potenziamento del Locale pilota e la vendita di un proprio prodotto. Nel caso Aurelia 42 spendere 290.000 € sulla linea lascia invariate le 43 consegne ai clienti nelle successive 52 settimane. Il lancio rende di più in cassa anche grazie ai premi unici. Sul secondo farmaco, senza premi, la quota di mercato condivisa aumenta i ricavi del primo. Prima di ritoccare il bilanciamento ripetere il confronto con altre aziende e in un campus con ordini in attesa.

**Revisione del 21 dicembre 2026.** La [matrice di campagna](CAMPAGNA_75.md) è il riferimento aggiornato per quantità, ordine dei rilasci, costi proposti e dipendenze. Le sezioni sotto conservano la motivazione e la cronologia delle scelte. In caso di differenze sul numero di stanze o sulle fasi, seguire la matrice. Il catalogo in gioco è riportato nell'[inventario](CONTENT_INVENTORY.md).

**Decisioni del 20 dicembre 2026 · riferimento per M3–M8 · base verificata [550c0b1](https://github.com/lallievi-cell/aurelia/commit/550c0b1424a3ad8bc494ea04521f6ef69f803b0d).**

Luca vuole che due aziende possano diventare profondamente diverse per stanze, persone, ricerca e fonti di reddito. Una può puntare sui volumi, una sulla puntualità e sull'affidabilità, una sulle proprie invenzioni. Il giocatore deve capire sul campus che cosa ha ottenuto investendo in una tecnologia.

## 1. Riprendere il lavoro da una nuova chat

1. Leggi [istruzioni di progetto](../AGENTS.project.md), la prima voce di [stato e consegne](DEVELOPMENT_STATUS.md) e la [roadmap](ROADMAP.md). Confronta il commit pubblicato con il ramo principale e le PR aperte. Se qualcuno ha lavorato in parallelo, conserva le sue modifiche e aggiorna le differenze prima di proseguire.
2. Usa il [GDD](GDD.md) per le regole del gioco, questo piano per le decisioni di espansione e la [v3.2](ROADMAP_GAMEPLAY_V32.md) per il loro ordine, [catalogo](CONTENT_INVENTORY.md) e [matrice](SYSTEMS_MATRIX.md) per rintracciare gli elementi nel codice. [Content Design](CONTENT_DESIGN.md) contiene le ipotesi economiche e il metodo di calibrazione. Le [idee precedenti](implementation/CONTENT-EXPANSION-CANDIDATES.md) restano materiale di confronto.
3. Parti dal primo passo aperto indicato nello stato. Controlla prima il risultato di una pubblicazione eventualmente in sospeso. Una funzione è **pubblicata** solo con codice integrato e distribuzione Pages riuscita. Una voce nell'inventario indica una definizione, senza garanzia che ogni effetto sia già simulato.
4. Per ogni consegna aggiorna lo stato con data, ramo o PR, cosa può provare il giocatore, prove svolte, limiti e **un prossimo passo**. Cambia questo piano quando cambia una decisione, aggiungendo in fondo data, motivo e conseguenze. Aggiorna GDD e inventario quando cambiano regole o contenuti. Non serve la cronologia della chat per continuare.

**Come leggere il piano.** La sezione 2 fotografa la base di partenza. Le sezioni successive fissano la direzione e l'ordine di sviluppo. I nomi delle nuove ricerche, gli effetti numerici e le dimensioni del catalogo sono proposte da provare. Per sapere quali parti sono entrate nel gioco dopo la fotografia iniziale, consulta lo stato.

## 2. Cosa esiste e dove intervenire

| Area a 550c0b1 | Base concreta | Differenza da colmare |
| --- | --- | --- |
| Costruzione | 21 tipi di stanza, tra cui mensa e sala relax. Mappa estesa 32×24, porte, corridoi, spostamento e ridimensionamento | Dare un'attività distinguibile a ogni spazio. Conservare il campus classico e le stanze già costruite |
| Oggetti | 60 voci di attrezzatura e arredo funzionale, 6 arredi decorativi separati | Distinguere oggetti operativi, servizi al personale e personalizzazione. Verificare che ogni oggetto acquistabile abbia l'effetto descritto |
| Mobilità | Percorsi del personale, pause e accesso controllato facoltativo per impianto e suite. Uno o due ingressi condivisi per settimana | Rendere visibili anche i costi degli spostamenti di campioni e materiali |
| Tecnologia | 25 tecnologie, quattro rami tecnici attuali Casa, Impianto, Qualità e Molecole. Esistono grafo, schede, prerequisiti e maestrie | Riordinare in sette aree. Conservare identificativi, conoscenza, acquisti e maestrie |
| Ricerca | Un laboratorio di scoperta operativo assegna il proprio tempo alla conoscenza o a un progetto iniziale. Esistono progetti avanzati, brevetti, licenze e lancio | Estendere il limite di tempo alle fasi successive, rendere visibili priorità e rinunce, semplificare le decisioni |
| Prodotti propri | Il ricavo settimanale dipende da quota, domanda, prezzo e modificatori. Confezionamento e Spedizioni hanno già stanze e attrezzature | Collegare le vendite a produzione, controlli, giacenze e capacità di spedizione. Oggi il calcolo dei ricavi non scarica le unità vendute da uno stock di prodotto |

Per orientarsi nel codice a questa revisione, consultare [modello](../src/tycoon/model.ts) con ROOMS, GEAR, TECH, researchPlan, produce e commerce, [bilanciamento](../src/tycoon/balance.ts), [scheda tecnologica](../src/tycoon/engine/technologyDossier.ts), [percorsi](../src/tycoon/engine/navigation.ts) e [interfaccia](../src/components/AureliaGame.tsx). Se vengono spostati, seguire i simboli nel repository. La prima fotografia da 19 stanze e 56 attrezzature precede i due servizi per il personale.

## 3. In quale ordine costruire

| Passo | Cosa deve cambiare per il giocatore | Condizione per passare oltre |
| --- | --- | --- |
| M3.3b.1 | Confrontare la distanza dalle linee al QC e capire quando conviene avvicinare le porte | Percorso valido, effetto limitato, preventivo coerente, nessuna penalità retroattiva. [Regole di consegna](implementation/M3.3b.1.md) |
| M3.3b.2 | Vedere da quale magazzino arriva una fornitura e dove si accumula il lavoro | Scorte conservate, nessun doppio prelievo, acquisto automatico iniziale preservato, un suggerimento contestuale |
| M3.3b.3 e M3.3c | Confrontare percorsi di personale, merci e pause sulla mappa. Evidenziare il punto che rallenta il campus | Una sola vista alla volta, distanza e causa leggibili su telefono. Verificare quanto già realizzato nei pacchetti M3.3c prima di intervenire |
| M3.4 e C3 | Estendere oggetti, finiture e servizi. **Progettare qui il nuovo albero** insieme al primo gruppo di oggetti | Ogni nuovo acquisto è raggiungibile da uno sblocco, ha un posto fisico ed è riconoscibile nella scena |
| M4 e C4 | Formazione, manutenzione, economia, clienti ricorrenti, urgenze, affidabilità ed eventi | Almeno due strategie praticabili. Costi e contromisure comprensibili prima della spesa |
| M5.1 e C5 | Migrare il grafo, introdurre percorsi alternativi e progetti con capacità finita | Grafo senza cicli, salvataggi conservati, stima del tempo e anteprime verificabili |
| M5.2 | Scoperta, sviluppo, scelta di licenza o lancio | Due esiti economici distinti e un solo premio per decisione |
| M5.3 · Implementato | [Prodotti propri con scorte reali](implementation/M5.3.md), concorrenza per linee GMP/QC, scelta `inhouse`/`outsource` (62%) | Zero vendite senza unità disponibili; nessun doppio incasso `batches`; salvataggi legacy sicuri |
| M5.4 · Implementato | Calibrazione 3 strategie, eventi contestuali M4–M5a con cooldown e audio procedurale | Confronto di volume, affidabilità e innovazione su 52/104/260 sett. |
| M5b.1 e M6.0 · Pubblicati | Riserva condivisa, riparazioni abbinate, tre scenari e Sandbox | [Base di partenza](CONTENT_INVENTORY.md) di 51 tecnologie e 31 stanze |
| UX8.3d–7 | Risolvere gli scarti fra previsione e turno, chiarire obiettivi e ritmo | [Prove con giocatori e su telefono](ROADMAP_INTERFACCIA.md) |
| [M5b.2b](implementation/M5b.2b.md) | Una sola linea supervisionata a scelta. Resta disponibile il cambio manuale | 52 tecnologie, 32 stanze e 105 strumenti. Prossima prova sui cambi ripetuti in Impianto GMP |
| [M5b.2c](implementation/M5b.2c.md) | Cambi delegabili sull’Impianto e disponibilità dei candidati per ruolo | 53 tecnologie, 32 stanze, 106 strumenti. [Misura del costo del personale](implementation/m5b2c/assunzioni.md) |
| [WORLD.3a](implementation/WORLD.3a.md) | Domanda e incasso in otto aree. Il prezzo e il rifornimento possono cambiare insieme | Nessun nodo nuovo. Precede il confronto avanzato di R7 |
| [WORLD.3b](implementation/WORLD.3b.md) | Leggi l’esito e intervieni sul collo di bottiglia | Stesso catalogo. Prima di Q3 e R7 |
| [WORLD.4b · Farmacie](implementation/WORLD.4b.md) | Ripartisci la capacità fra vendite, ritiri e ordini promessi | 55 tecnologie, 33 stanze, 109 attrezzature, 60 arredi |
| [WORLD.4a · Riviera](implementation/WORLD.4a.md) | Prepari le scorte e scegli la precedenza tra clienti prima del picco | 55 tecnologie, 33 stanze, 109 attrezzature, 60 arredi |
| [M5b.3b · R7 e WORLD.3c](implementation/M5b.3b.md) | Confronti tre listini nello Studio e misuri gli errori su sei settimane | 55 tecnologie, 33 stanze, 109 attrezzature, 60 arredi |
| [M5b.3a · Q3](implementation/M5b.3a.md) | Deleghi i lotti specialistici senza perdere il laboratorio come alternativa | 54 tecnologie, 33 stanze, 108 attrezzature, 59 arredi |
| M5b.2–4 e M5c | Automazione, verifiche, logistica, portafoglio e distribuzione | [65 tecnologie e 37 stanze](CAMPAGNA_75.md), confrontando costi e lavoro risparmiato |
| M6–M8, con M7 continuo | Primo scenario completo, poi nuove mappe e specializzazioni. Grafica e interfaccia accompagnano ogni consegna | Prima partita leggibile, obiettivi e ripresa del salvataggio verificati. Ogni nuova mappa introduce una scelta diversa |

Il primo scenario introduce gradualmente direzione, pilota, controllo qualità, magazzino, relax e servizi tecnici. Ricerca e altri servizi restano opportunità successive. Salvaguardare la prima consegna e la scelta già esistente fra filtro e calibrazione. Nessun obbligo di completare sette rami per giocare una mappa.

## 4. Stanze, attrezzature e attività

Ogni riga è una proposta di gioco con un'alternativa. Prima si estende una stanza esistente quando svolge già il servizio. Una nuova stanza richiede una ragione per dedicarle personale, spazio e tempo.

| Intervento e fase | Oggetti e sblocco proposto | Attività visibile, scelta e limite |
| --- | --- | --- |
| Ricevimento e logistica · M3 | Magazzino, quarantena e spedizioni esistenti. Banco accettazione, scaffale, transpallet, nuova rastrelliera di attesa. Ufficio acquisti → [rifornimenti rapidi per nuovi ordini](implementation/M3.3b.2.md) → movimentazione | Le forniture attendono in posti limitati. Un carrello riduce il tempo di tratta. Confrontare una scorta più ampia con una via di accesso più corta |
| QC avanzato · M3–4 | Estendere il laboratorio esistente. Portacampioni, analizzatore rapido e stazione specialistica dopo Analitica | Il portacampioni assorbe un picco, lo strumento rapido smaltisce la coda, la calibrazione migliora l'affidabilità. Senza analista disponibile la capacità aggiunta resta inutilizzata |
| [Aula di formazione · M3.4c](implementation/M3.4c.md) | Postazione docente e lavagna, simulatore facoltativo dopo Formazione e primo lotto | Chi frequenta lascia temporaneamente la postazione. Posti limitati, viaggio, esperienza e rientro visibili. Scegliere tra addestramento e copertura del turno. Conservare le abilità già pagate |
| Officina manutenzione · M4 | Nuova. Banco, armadio ricambi e carrello diagnostico dopo Energia del campus e manutenzione | Un avviso anticipa il fermo. Prenotare un intervento breve o attendere la riparazione. Aggiungere il tecnico solo quando esistono assegnazioni reali e una soluzione iniziale automatica |
| Servizi e vita del personale · M3–4 | Ampliare mensa e relax con sedute, distributori, giochi e tavoli condivisi. Arredi base e specializzazione benessere | Una pausa occupa un posto e richiede un tragitto. Evitare nuove barre dei bisogni. Valutare servizi igienici soltanto con un'attività distinta e comprensibile |
| Laboratorio sviluppo prodotti · M5 | Nuovo se la coda è distinta dalla scoperta. Banco prove, simulatore e armadio campioni dopo Ricerca e sviluppo prodotti | Confrontare due varianti fittizie per costo, tempo o affidabilità. Lo scienziato impegnato rinuncia alla conoscenza della settimana. Mostrare il nuovo preventivo |
| Prove pilota e industrializzazione · M5 | Riutilizzare pilota e impianto. Banco prove e console automazione dopo Scale-up | Riservare una linea per una prova o servire clienti paganti. Il risultato modifica la previsione del prodotto scelto |
| Suite specialistica e freddo · M5 | Estendere suite, cella frigo e controlli esistenti. Sensore, scaffale protetto e postazione specialistica dopo Catena del freddo e Qualità | Famiglia fittizia ad alto valore con capacità scarsa. Una sospensione del servizio blocca temporaneamente il flusso e offre una via di recupero |
| Confezionamento · M5.3 | Riutilizzare blisteratrice, astucciatrice e serializzazione. Varianti di finitura dopo Packaging | Il prodotto controllato attende una postazione. Scegliere volumi o finitura di pregio. Il lavoro occupa operatori e produce unità vendibili una sola volta |
| Spedizioni · M5.3 | Riutilizzare baia e strumenti esistenti. Banco spedizioni, carrello e seconda baia dopo logistica avanzata | Smaltire ordini da stock e decidere priorità. Il limite è la capacità di uscita. Nessun incasso ripetuto ricaricando |
| Centro visitatori · M6–8 | Nuovo solo con visite attive. Reception, vetrina, trofei e sala presentazioni dopo traguardi clienti | Ospitare una visita richiede tempo commerciale e può aprire una collaborazione. Una stanza vuota non genera ricavi |
| Cortili e aree esterne · M6–8 | Percorsi, giardini, panchine, piazzette, lampioni e insegne di scenario | Creare identità e orientamento. Una seduta funzionale richiede accesso e un'utilizzazione reale. Salvaguardare porte, percorsi e prestazioni |

### Oggetti condivisi e stile

- **Lavoro e servizio.** Scrivanie, armadi, scaffalature, carrelli, sedute e distributori devono dichiarare postazioni, ingombro, alimentazione, costo, manutenzione e comportamento quando il servizio si interrompe.
- **Orientamento e carattere.** Segnaletica, orologi, quadri, poster, bacheche, piante, cestini, librerie, lampade e trofei. Distinguere pavimento, parete, superficie e spazio esterno. Le ricompense di scenario possono offrire varianti estetiche.
- **Finiture.** Pareti, pavimenti e illuminazione coordinati per reparto. Conservare gli acquisti quando una stanza viene ridimensionata. Mostrare prima della conferma cosa entrerà e cosa resterà riposto.
- **Bilanciamento.** Gli arredi puramente estetici sono validi. Dove esiste comfort, limitare l'accumulo di elementi identici e mostrare il guadagno marginale. Evitare aumenti di produzione per la semplice presenza di un soprammobile.

Come riferimento iniziale, provare 24–32 oggetti distinti nel primo scenario, inclusi 12–20 oggetti di supporto o decorativi. L'intervallo storico di 65–90 nell'intera campagna va rivalutato contando attività e scelte distinte. Livelli e colorazioni vanno contati separatamente dalle nuove funzioni.

## 5. Albero tecnologico · sette aree

**Direzione approvata.** La migrazione grafica a sette corsie prevista in M5.1 è stata anticipata in M3.4g. La vecchia proposta a tre rami è superata per la campagna completa. Produzione, Qualità e Ricerca restano i tre percorsi da presentare per primi. I dati storici conservano quattro rami per compatibilità. In [M3.4a](implementation/M3.4a.md) il catalogo usa già i sette ambiti. La tabella dei prerequisiti fra ambiti nella scheda di implementazione serve per ridisegnare le connessioni sullo schermo in M5.1.

L'obiettivo di progetto è **75 tecnologie totali**, comprese le 29 della M3.4i. La prima mappa ne presenta un sottoinsieme. I 20–26 nodi del vecchio piano sono una possibile selezione iniziale. Ampliare solo se ogni nuovo nodo offre una scelta, un oggetto, un'azione o una capacità utilizzabile.

| Area futura | ID attuali da conservare e riclassificare | Estensioni candidate in ordine di profondità | Scelta per il giocatore |
| --- | --- | --- | --- |
| Produzione | `reattore50`, `classeC`, `scaleup`, `asettico`, `continuo` | Postazioni modulari, pianificazione turni, automazione, linee flessibili, capacità specialistica | Aumentare il volume o mantenere spazio libero per ordini differenti |
| Qualità | `gmp`, `analitica`, `stabilita` | Gestione campioni, analisi rapida, controlli specialistici, affidabilità avanzata, rete di laboratori | Smaltire code o ridurre scarti e accedere a clienti esigenti |
| Ricerca e sviluppo | `scoperta`, `preclinica`, `brevetti`, `clinica1`, `clinica2`, `clinica3`, `affari`, `piattaforma` | Ideazione, confronto prototipi, sviluppo prodotti, collaborazioni, progetti paralleli, portafoglio | Usare il tempo degli scienziati per nuove conoscenze o per portare un prodotto sul mercato |
| Logistica | `acquisti`, `freddo`, `packaging` | Movimentazione, ricevimento, depositi intermedi, spedizioni coordinate, consegne protette | Investire in spazio, velocità di trasferimento o capacità di uscita |
| Personale | `formazione` | Tutoraggio, aula attrezzata, benessere, polivalenza, specializzazione, formazione avanzata | Sviluppare esperti o personale flessibile, rinunciando temporaneamente a ore di lavoro |
| Infrastrutture | `utilities`, `acque` | Monitoraggio consumi, manutenzione, officina, riserva energetica, efficienza, sostenibilità | Espandere la potenza o ridurre costi e interruzioni |
| Commerciale | `commerciale`, `licenze`, `lancio` | Clienti ricorrenti, partnership, marchio proprio, visite, rete di distribuzione, mercati avanzati | Scegliere ricavi prevedibili, licenze immediate o margini potenziali più alti |

La tabella assegna ogni vecchio ID una volta. Spostare un nodo nella vista non deve riacquistarlo né alterarne automaticamente i prerequisiti. Per ogni vecchia fase accorpata mantenere l'identificativo come riferimento di compatibilità.

### Collegamenti da provare

| Partenza | Percorso e condizione | Risultato osservabile |
| --- | --- | --- |
| Prima consegna | Filtro o calibrazione acquistabili in seguito entrambi. Ricerca ed energia accessibili separatamente senza punti ricerca iniziali | Nessun blocco circolare prima di poter produrre conoscenza |
| Pilota stabile | Produzione → capacità industriale. Qualità → strumenti rapidi. Logistica → gestione del flusso | Chi accelera la linea vede dove si sposta la coda e può scegliere come risolverla |
| Formazione e turni coperti | Personale → aula → specializzazione. Infrastrutture → manutenzione → officina | Il tempo dedicato a imparare o riparare è sottratto ad altre attività |
| Scoperta e brevetti | Ricerca → sviluppo. Commerciale → licenza oppure marchio proprio | Confrontare incasso immediato e costi futuri per vendere direttamente |
| Prodotto pronto | Produzione e Qualità → scorte controllate. Packaging e Logistica → confezionamento e uscita quando richiesti | Vendita limitata alle unità realmente disponibili |
| Specializzazione avanzata | Produzione specialistica, capacità di controllo e servizio freddo operativo | Contratti e famiglie distinguibili per percorso, domanda e carico del campus |

**Interfaccia.** Grafo con collegamenti visibili, panoramica, scorrimento libero e zoom centrato sul gesto. Toccare un obiettivo evidenzia il percorso minimo ancora necessario, i prerequisiti soddisfatti e il primo ostacolo. Distinguere stato e disponibilità anche con simboli e testo. Mostrare anteprima di stanza, oggetto o attività, denaro, punti, settimane stimate alla velocità corrente e vantaggio concreto. Se mancano ricercatori, proporre il laboratorio da aprire. Dopo lo sblocco offrire il passaggio al catalogo o alla stanza giusta. Nessuna costruzione o spesa automatica.

**Controlli sul grafo.** Verificare identificativi duplicati o mancanti, cicli, nodi irraggiungibili, prerequisiti impossibili, oggetti senza una destinazione e differenze fra mappa, scheda, catalogo e simulazione. Rappresentare anche lo sblocco di azioni come Formazione e Licensing quando non viene aggiunta un'attrezzatura. Controllare trascinamento, rilascio del dito senza acquisto involontario, ritorno dalla scheda alla stessa posizione, rotazione del telefono e pulsanti di almeno 44 px.

## 6. Ricerca, sviluppo e ricavi

### Decisione di ogni settimana

Il laboratorio dispone del tempo di persone e postazioni operative. Un'ora assegnata alla conoscenza non avanza anche un progetto. Conservare le priorità automatiche e rendere facoltativa l'assegnazione puntuale. Mostrare chi sta lavorando, cosa viene rimandato e come cambia la data stimata assumendo un altro scienziato o aprendo una seconda postazione. Un progetto sospeso mantiene il lavoro già svolto.

| Fase visibile | Decisione | Risultato e limite |
| --- | --- | --- |
| Scoperta | Scegli un'opportunità fittizia in base a domanda, capacità e concorrenza | Una proposta con nome, identità, impegno stimato e alternativa |
| Sviluppo | Scegli se investire in rapidità, affidabilità o collaborazione. Riserva eventualmente una prova su una linea | Una scheda aggiornata mostra con quali reparti si può realizzare il prodotto, a quale costo e con quali rinunce |
| Licenza o lancio | Per un progetto brevettato idoneo valuta la cessione prima del lancio. In alternativa conserva diritti e finanzia il completamento | Un incasso di licenza una tantum oppure un prodotto da fabbricare e vendere. Vietato remunerare due volte lo stesso diritto |

Per i salvataggi esistenti, raggruppare visivamente scoperta e selezione iniziale nella prima fase, prove e valutazioni successive nello sviluppo, approvazione e ingresso sul mercato nel lancio. Trattare brevetto e licenza come decisioni trasversali. Conservare esito, progresso, attese, diritti, durata residua e somme già pagate. Prima della conversione scrivere una tabella esatta per ogni vecchio stato, compresi fallito, ceduto, approvato e già lanciato.

### Famiglie e mercato

- **Primo gruppo.** Prodotti standard fittizi, rapidi, adatti ai volumi. La sfida è gestire la coda. I prodotti confezionati introducono una variante di percorso quando esistono finitura e spedizione.
- **Secondo gruppo.** Prodotti specialistici con domanda diversa, maggior carico di controllo e servizi refrigerati. Diventano disponibili solo se il giocatore può gestire questi vincoli.
- **Terzo gruppo.** Prodotti avanzati fittizi, scarsa disponibilità di postazioni e maggiore valore potenziale. Verificare che non rendano sempre svantaggiosi i primi due gruppi.
- **Mercato.** Presentare domanda, tendenza, concorrenza e tre fasce di prezzo. Mostrare margine e ordini persi per capacità insufficiente. Usare un linguaggio da gestionale e unità di gioco astratte.

I prodotti propri usano le stesse linee e ore di controllo dei contratti. Ogni lotto trasforma risorse prenotate una volta in unità da controllare, poi in scorta vendibile dopo eventuale confezionamento. Per ogni prodotto, vendite della settimana = minimo fra domanda al prezzo scelto, giacenza utilizzabile e capacità di spedizione residua quando richiesta. Sottrarre subito le unità vendute, ridurre la capacità condivisa e accreditare una volta il prezzo per unità. Definire una priorità esplicita se più prodotti usano la stessa baia.

**Esempio di accettazione.** Due prodotti hanno ciascuno 8 unità e domanda per 6. Una baia può evaderne 9 complessive. A parità di altre condizioni, con priorità al primo si vendono 6 e 3 unità, lasciandone 2 e 5. Riaprire il salvataggio mantiene queste giacenze e il medesimo saldo. Con zero scorte si vende zero. Prima della migrazione decidere come avviare i prodotti già lanciati, con anteprima e possibilità di ripresa per evitare un crollo improvviso degli incassi.

## 7. Come accettare una nuova funzione

Prima di creare un nuovo ID, indicare in una scheda di implementazione la scelta offerta, l'alternativa, la tecnologia che la rende raggiungibile, la stanza, il ruolo, il costo, il mantenimento, la capacità e il limite di accumulo. Aggiungere percorso, interazione 3D, stato senza corrente o senza personale, testo italiano, effetti sulla previsione e comportamento nei vecchi salvataggi. Una variante estetica richiede collocazione, leggibilità e stile coerente.

- Provare acquisto, utilizzo, rimozione, spostamento, spegnimento, interruzione, ripresa e salvataggio in base alla funzione. Controllare che la previsione condivida le regole del motore.
- Per gli interventi economici confrontare almeno 20 scenari casuali identici a 52, 104 e 260 settimane. Misurare cassa, consegne puntuali, code, utilizzo, fallimenti e momento degli sblocchi. Verificare se una strategia domina sempre. Le 3–8 consegne per ripagare un miglioramento iniziale sono un obiettivo di prova.
- Verificare la prima partita e il campus affollato, su desktop e telefono. Distinguere emulazione e prove su dispositivo fisico. Controllare visibilità delle attività, accessibilità dei comandi e fluidità.
- Registrare nel documento di stato il risultato della PR e della pubblicazione, con il prossimo passo. Se una verifica è già coperta dalla CI sul medesimo codice, concentrare le prove locali sui casi nuovi e sugli errori riproducibili.

## 8. Registro delle decisioni

**[WORLD.4b · 2 gennaio 2027](implementation/WORLD.4b.md)** · Dopo [il primo inverno](implementation/WORLD.4a.md), le farmacie fanno emergere il costo di impegnare la linea. [Risultati sui campus maturi](implementation/world4b/portafogli.md). Misurare il rendimento del deposito intermedio rispetto a distanza, impegni con i clienti e riuso delle scorte prima di fissare il costo di L3.

**[M5b.3b · 2 gennaio 2027](implementation/M5b.3b.md)** · Studio sviluppo prodotti con quarto posto. [Prova di carico Q3](implementation/m5b3b/carico.md). Seguono episodi stagionali WORLD.4a–b e logistica L3/L4. Restano 20 tecnologie e cinque stanze verso 75/38.

**[M5b.3a · 2 gennaio 2027](implementation/M5b.3a.md)** · Sala verifiche, Stazione specialistica, Banco esiti e Vassoio documenti. [Confronto sul secondo analista](implementation/m5b3a/economia.md). Il terzo posto resta libero per Q5. Prima di WORLD.4 seguono R7 con WORLD.3c e verifica delle scadenze su due linee.

**[WORLD.3b · 2 gennaio 2027](implementation/WORLD.3b.md)** · Lo stesso analista può cambiare l’incasso della settimana. [Percorsi con una o due linee](implementation/world3b/capacita.md). Prossimo intervento sulla compatibilità dei controlli con Q3. R7 riusa domanda e resoconto senza nascondere le indicazioni gratuite.

**[WORLD.3a · 2 gennaio 2027](implementation/WORLD.3a.md)** · Causa e durata in Ricerca, lancio e prodotto. Corretto il ricavo dei rincari nelle nuove partite con mercato. [Confronti a scorte diverse](implementation/world3a/economia.md).

**[M5b.2c · 2 gennaio 2027](implementation/M5b.2c.md)** · P4 completa la coppia di produzione. Prima di Q3/R7 segue WORLD.3 con tendenze di mercato, domanda insoddisfatta e confronto fra capacità e lavoro disponibile. Restano 22 tecnologie e sei stanze verso 75/38.

**[M5b.2b · 2 gennaio 2027](implementation/M5b.2b.md)** · P3 aggiunge il Centro, tre strumenti, l’arredo Mappa segnali e la supervisione di una singola linea. Canone della stanza ridotto a 1.500 € dopo [confronto di costo e rendimento](implementation/m5b2b/economia.json). P4 resta in prova sulla carta. Misurare prima i cambi in impianti con più clienti e la capacità inutilizzata se mancano ordini o personale.

**[M5b.2a · 2 gennaio 2027](implementation/M5b.2a.md)** · Cambio manuale dopo un lotto consegnato. Restano 51 tecnologie e 31 stanze. [Confronto a ordini fissi](implementation/m5b2a/prova.json) e [nove strategie](implementation/m5b2a/economia.json). Il laboratorio rende molto quando anticipa gli acquisti. In M5b.2b verificare anche il costo del personale e del collegamento per P3. In M5b.2c confrontare P4 con la stessa linea gestita a mano per più cicli.

**[ECO.1c](implementation/ECO.1c.md).** Le migliorie intermedie competono per il tempo della squadra oltre due installazioni immediate a settimana. Resta possibile ottenere 51 tecnologie. Prima del Centro di automazione verificare in quali partite conviene tenere la linea pilota e quali sblocchi cambiano davvero il lavoro. Confrontare una linea supervisionata e il cambio a fine lotto con la gestione manuale dello stesso portafoglio.

**[ECO.1b](implementation/ECO.1b.md).** In Crescita e Fabbrica cambia la convenienza della specializzazione in base agli ordini disponibili e alla salute delle linee. La produzione per clienti può preparare un futuro progetto. Con ECO.1c verificare la sostenibilità della terza stella, poi M5b.2. Il confronto delle pose a 10 e 12 secondi prosegue con grafica.
**1 gennaio 2027 · [ECO.1a](implementation/ECO.1a.md).** Dieci progetti avanzati, una squadra e prezzi invariati. Per ECO.1b dare un valore diverso alle capacità già disponibili in Crescita e Fabbrica. Confrontare clienti abituali, urgenze e prodotto proprio prima di aggiungere tecnologie. Conservare come controlli Fabbrica 227, i due campus del mercato 79 e il risparmio prolungato a S110.

**1 gennaio 2027 · [WORLD.2c](implementation/WORLD.2c.md).** Un solo progetto per campus. Le condizioni economiche di Nara dipendono dal mercato. La possibilità di sostituire il lavoro dipende dagli impegni rispettati per gli altri clienti. In prova il premio del 5% rendeva il ponte meno interessante delle alternative in 15 casi su 26. Con il 15% la scelta si divide a metà. Ripetere il confronto in presenza di più linee. Lasciare l’uscita permanente delle aziende a WORLD.5c e confrontare l’economia delle tecnologie in ECO.1a prima di estendere l’albero.

**1 gennaio 2027 · [WORLD.2b](implementation/WORLD.2b.md).** Aggiunta varietà persistente al mercato dopo la prima consegna. Riconquista e costo di uscita usano lavoro reale. Il confronto di campagna mostra che un laboratorio ben finanziato può comprare 30 nodi in una volta. Dopo Nara e prima di P3/P4, confrontare in ECO.1 un investimento selettivo e il tempo di adozione con i prezzi attuali. Escludere aumenti indiscriminati prima di avere una misura dell’effetto sul primo campus.

**1 gennaio 2027 · [WORLD.2a](implementation/WORLD.2a.md).** Recupero alla prossima promessa perché le offerte possono tardare. La scadenza extra costa margine e il rinnovo occupa capacità. Le alleanze esclusive, le sospensioni e il cofinanziamento richiedono ancora prove separate. Per 2b confrontare pochi partner e portafoglio ampio sugli stessi campus, comprese le settimane con due linee e pochi controlli.

**1 gennaio 2027 · [WORLD.1c](implementation/WORLD.1c.md).** Tenere dieci clienti fino a M8. Regolare accesso e continuità con la storia reale degli ordini. La prova nella Suite introduce due clienti senza regalare un accordo. Prima dei livelli di rapporto verificare l’attesa ai controlli in Fabbrica Sfida, soprattutto con nuovi impegni dopo l’apertura della seconda linea.

**1 gennaio 2027 · [WORLD.1b](implementation/WORLD.1b.md).** Il Diario perdeva la ricevuta precedente in 766 ritorni su 2.165. Conservare cinque chiusure per cliente e totali dal primo turno osservato. Un ingresso facoltativo dal nome lascia libera la firma immediata. Tenere separati incasso, valore consegnato e debito residuo. Prima dei livelli di fedeltà verificare in WORLD.1c chi può proporre cosa, anche quando tutti i candidati sono occupati.

**1 gennaio 2027 · [WORLD.1a](implementation/WORLD.1a.md).** Dare un costo di relazione alla promessa mancata da Oster e togliere il recupero ordinario a Marrow dopo uno scarto. Evitare nuove penali economiche e proteggere le firme esistenti. Dopo le acquisizioni usare la stessa lista di rivali attivi per simulazione, anteprime ed eventi. Con una linea, le urgenze rendono più della routine in tutti i 20 confronti già prima della modifica. Conservare il confronto come riferimento per WORLD.2 e valutare allora premi, rischi e opportunità perse.

**1 gennaio 2027 · v3.2 approvata da Luca.** Il comportamento dei clienti precede l’automazione. Senza una promessa riconoscibile è difficile capire chi valga la pena di servire per primo. La domanda per area viene prima delle previsioni, i rivali prima delle gare e gli esiti prima della Gazzetta. [WORLD.0](implementation/WORLD.0.md) registra l’impatto attuale. Restano i vincoli del primo ordine, del vecchio salvataggio, del confronto economico e del primo campus completo. L’espansione del numero di clienti è successiva alla validazione della varietà e della prima mappa.

**1 gennaio 2027 · [Verifica UX8.3](implementation/UX8.3-verifica.md).** La gestione di due linee è la base per valutare l’automazione. Se il confronto promette due partenze con scorte per una, il giocatore non può valutare la politica. Inserita la correzione mirata UX8.3d prima di UX8.4. Confermati i traguardi di 75 tecnologie e 38 stanze, senza aggiungere indicatori, costi o attività manuali obbligatorie.

**30 dicembre 2026 · [R1/U01](implementation/UX8-R1.md).** Il rinvio vale per una singola decisione. Confermare la ripresa del campus mantiene le conseguenze ordinarie del tempo, senza premi o avanzamenti gratuiti. Le tecnologie restano acquistabili anche se si esaurirebbe la riserva. Prossimo pacchetto dopo la verifica della pubblicazione, UX8.1.

**30 dicembre 2026 · Priorità UX8.** [M6.0](implementation/M6.0.md) è pubblicata. Prima del Centro di automazione, risolvere la pausa di ricerca R1 e completare [UX8.1–7](ROADMAP_INTERFACCIA.md). L’[audit UX8.0](implementation/UX8.0.md) documenta anche il gioco avanzato. Restano 38 stanze e 75 tecnologie come obiettivi.

**21 dicembre 2026 · Revisione prima della M3.4j.** [Campagna estesa](CAMPAGNA_75.md). I 31 nodi residui del primo piano sono conservati. Aggiunti 15 candidati e censiti gli acquisti. Prima consegna R2 Ideazione. I prezzi sono ipotesi e le stanze richiedono convalida attraverso il gioco.

**20 dicembre 2026.** Luca ha approvato di procedere con l'espansione integrata di stanze, oggetti, tecnologia e ricerca. Anticipare il disegno dell'albero a M3.4 per evitare oggetti privi di uno sblocco utile. Organizzare la campagna in sette aree e collegare in M5 i ricavi dei prodotti propri alle risorse reali del campus. Le quantità indicate restano obiettivi da calibrare. Rimangono aperte le scelte sui costi finali, la conversione delle campagne esistenti e quali servizi richiedano davvero una stanza dedicata.

**20 dicembre 2026 · M3.4a.** I 25 nodi conservano costi e prerequisiti. Dei 26 collegamenti diretti, 11 attraversano due ambiti. Il catalogo permette di cercare gli arredi per nome e di riconoscerli nella stanza tramite anteprima. Con tre nuovi arredi il totale sale da sei a nove. La prossima verifica riguarda il portacampioni dopo Analitica. Confrontare la coda durante un picco e a regime con le alternative di una postazione e di un analista aggiuntivi. Evitare di attribuire analisi automatiche a uno spazio di attesa.

**20 dicembre 2026 · M3.4b.** Il [portacampioni](implementation/M3.4b.md) anticipa tempo di linea durante i picchi e occupa un posto nel laboratorio esistente. Mantiene l'ordine di servizio. Una coda persistente resta una ragione per investire in postazioni e personale. In 20 coppie di partite a linea singola l'acquisto non ha aumentato le consegne. Proseguire con l'aula di formazione prima di aggiungere altri strumenti QC. L'analizzatore rapido e la stazione specialistica rimangono proposte da distinguere dalle opzioni esistenti.

**20 dicembre 2026 · M3.4c.** L'aula richiede un investimento di 72.000 € con le due dotazioni essenziali. Il corso interno costa il 45% della tariffa immediata. Manteniamo entrambe le opzioni. Nella prova con un solo operatore e un solo corso l'assenza costa in mediana un lotto a 260 settimane. Verificare l'uso ripetuto e la copertura con altri dipendenti prima di ritoccare il prezzo. In M3.4d rendere leggibile sulla mappa il tragitto del personale fino ai servizi e al rientro.

**20 dicembre 2026 · M3.4d.** Luca ha segnalato che i locali vuoti sono difficili da distinguere. Mostriamo [anteprime allestite](implementation/M3.4d.md) in catalogo e sulla mappa, con confronto della struttura vuota e prezzo separato. Ogni nuova stanza deve definire anche il proprio esempio con strumenti validi. I percorsi di pausa e lezione mostrano il costo in tempo di una scelta di layout. Il prossimo confronto riguarda i posti per il recupero in sala relax.

**20 dicembre 2026 · M3.4e.** [Poltrona Alba](implementation/M3.4e.md) permette di spendere meno per un posto a recupero rapido. Il divano rimane preferibile per due visite simultanee. Il contatore “Senza posto” distingue domanda eccessiva da tempi di viaggio proibitivi. Nelle campagne campione a una linea non ci sono richieste perse. Per M3.4f misurare la domanda contemporanea su campus più grandi prima di aggiungere giochi condivisi.


**20 dicembre 2026 · M3.4f.** La priorità passa dalla verifica del tavolo condiviso all'[espansione tecnologica](implementation/M3.4f.md). Il piano dettaglia i 35 nuovi nodi per arrivare da 25 a 60. Il primo è giocabile. M3.4g anticipa la migrazione grafica a sette corsie prevista in M5.1. Seguono i primi acquisti per produzione, qualità e logistica, poi arredi e stanze. M4 verifica l'economia e M5 amplia il ciclo dei progetti.


**21 dicembre 2026 · [M3.4g](implementation/M3.4g.md).** Atlante e catalogo condividono sette aree. Restano 26 tecnologie e 66 attrezzature. La selezione evidenzia il percorso e permette di raggiungere il primo requisito. M3.4h aggiungerà P1 e il carrello modulare con confronto dei tempi tra ordini.


**21 dicembre 2026 · [M3.4h](implementation/M3.4h.md).** P1 Postazioni modulari e Carrello modulare portano il catalogo a 27 tecnologie e 67 attrezzature. Seguono M3.4i Q1 Gestione campioni e L1 Movimentazione. Verificare che gli sblocchi si distinguano dal portacampioni e dal transpallet già presenti.


**21 dicembre 2026 · [M3.4i](implementation/M3.4i.md).** Gestione campioni e Movimentazione portano il catalogo a 29 tecnologie e 69 attrezzature. Il primo nodo sblocca la scelta di precedenza in QC. Il secondo migliora le tratte brevi del campus esteso. Segue M3.4j per oggetti funzionali e decorativi con anteprime e limiti locali.


**21 dicembre 2026 · [M3.4j.1](implementation/M3.4j.1.md).** Ideazione porta a 30 le tecnologie. Lavagna idee, Portaschede e cinque arredi estetici collegano la preparazione di una proposta al laboratorio. Segue M3.4j.2 con S3 Benessere e la serie Lettura.

**21 dicembre 2026 · [M3.4j.2](implementation/M3.4j.2.md).** Benessere porta a 31 le tecnologie. Angolo lettura, Leggio riviste e cinque elementi estetici. Segue M4a.1 con il Quadro consumi e poi l’Officina manutenzione.

**21 dicembre 2026 · [M4a.1](implementation/M4a.1.md).** Monitoraggio e Manutenzione portano a 33 le tecnologie. Aggiunta l’Officina con tecnico, prevenzione e riparazione. Seguono S1 Tutoraggio e S2 Didattica pratica.

**21 dicembre 2026 · [M4a.2](implementation/M4a.2.md).** Tutoraggio e Didattica pratica portano a 35 le tecnologie. Due postazioni e due supporti facoltativi per la formazione. Seguono P2 Piano turni e S4 Specializzazione.

**21 dicembre 2026 · [M4a.3](implementation/M4a.3.md).** Piano turni e Specializzazione portano a 37 le tecnologie. Due postazioni e due supporti in Locale pilota e Aula. Seguono S5 Selezione mirata e S7 Pause brevi.

**21 dicembre 2026 · [M4a.4](implementation/M4a.4.md).** Selezione mirata e Pause brevi portano a 39 le tecnologie. Aggiunti Ufficio personale e Caffetteria con quattro attrezzature e due supporti. Segue C1 Clienti ricorrenti.

**21 dicembre 2026 · [M4a.5](implementation/M4a.5.md).** Clienti ricorrenti porta a 40 le tecnologie. Aggiunti Agenda rinnovi e Calendario clienti. Segue M4b con L2 Ricevimento.

**21 dicembre 2026 · [M4b.1](implementation/M4b.1.md).** Ricevimento porta a 41 le tecnologie. Aggiunti Pianificatore arrivi e Tabella finestre. Seguono Q2 Analisi rapida e Q4 Affidabilità.

**21 dicembre 2026 · [M4b.2](implementation/M4b.2.md).** Analisi rapida e Affidabilità portano a 43 le tecnologie, 87 le attrezzature e 14 i supporti. Aggiunti Analizzatore rapido, Unità di autoverifica, Ripiano ordini standard e Calendario interventi nel Laboratorio QC. Seguono S6 Recupero programmato e S8 Socialità.

**21 dicembre 2026 · [M4b.3](implementation/M4b.3.md).** Recupero programmato e Socialità portano a 27 le stanze, 45 le tecnologie, 91 le attrezzature, 29 le decorazioni e 16 i supporti. Aggiunti Centro benessere (Postazione recupero, Console appuntamenti, Paravento acustico) e Sala giochi (Tavolo da gioco, Cabinato cooperativo, Segnapunti e cinque decori *Tempo libero*). Seguono C2 Partnership e I3 Riserva.

**25 dicembre 2026 · [M4b.4](implementation/M4b.4.md).** Partnership e Riserva portano a 28 le stanze, 47 le tecnologie, 94 le attrezzature, 29 le decorazioni e 18 i supporti (44 voci di glossario). Aggiunti Sala incontri (`Tavolo negoziale`, `Terminale accordi`, `Portafascicoli clienti`) e terzo posto in Centralina (`Accumulatore`, `Indicatore di riserva`). Completata M4b: segue M5a (`R3` e `R4`).

**25 dicembre 2026 · [M5a](implementation/M5a.md).** Prototipi e Sviluppo prodotto portano a 30 le stanze, 49 le tecnologie (26 restanti su 75), 99 le attrezzature, 34 le decorazioni e 20 i supporti (46 voci di glossario). Aggiunti Laboratorio di prototipazione (`Banco prototipi`, `Comparatore di progetto`, `Cassettiera modelli`) e Studio sviluppo prodotti (`Banco prove`, `Simulatore di mercato`, `Armadio campioni`, `Pannello profili` e 5 decori *Sviluppo*). Completata M5a.

**25 dicembre 2026 · [Roadmap v3.1 · Piano di integrazione Multi-AI](PIANO_INTEGRAZIONE_V31.md).** Prima di proseguire sui 26 nodi `M5b–M6b`, si fissano tre principi vincolanti: **politiche persistenti zero micro-clic**, consolidamento da 41 a **38 stanze** (`R7` in `devstudio`, `C7` in `meeting`, `C8` con `C3` in `visitors`) e chiusura prioritaria di **M5.3 (Ponte Fabbrica ↔ Prodotti propri)** + **M5.4 (Calibrazione 3 strategie, eventi contestuali con cooldown, cue audio e musica procedurale)**, seguiti da `M5b`, `M5c` e `M6.0–M6b`. Il documento include matrice di proprietà file per il lavoro multi-AI in parallelo, invarianti CI e prompt pronti.

**25 dicembre 2026 · [M5.3](implementation/M5.3.md).** Ponte Fabbrica ↔ Prodotti propri: scorte fisiche reali, scelta persistente `Interna (100%)` / `Terzista (62%)`, migrazione salvataggi legacy, `ProductSupplyCard` riutilizzabile, tag `Prodotto proprio` in Contratti e voce di glossario `scorte-prodotti` (**47 voci**).

**25 dicembre 2026 · [M5.4](implementation/M5.4.md).** Gioco Vivo: calibrazione automatica di 3 strategie legali su 52/104/260 settimane (`0/18` bancarotte, `0` errori di riconciliazione), **10 nuovi eventi contestuali M4–M5.3** (**29 totali**, cooldown `7 sett.`), **22 annunci Radio Campus** non modali, **5 nuovi cue WebAudio** e musica lounge procedurale con toggle separato. Prossimo pacchetto: **`M5b.1` (`I4 + I5`)**, parallelizzabile con il modulo puro **`M6.0`**.

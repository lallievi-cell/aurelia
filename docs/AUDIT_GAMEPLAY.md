# Pharma Campus Tycoon · Audit gameplay e campagna

**1 gennaio 2027.** Per rapporti con clienti, domanda, rivalità e prove browser leggere [WORLD.0](implementation/WORLD.0.md). La [v3.2](ROADMAP_GAMEPLAY_V32.md) intervalla WORLD e M5b e aggiorna i passaggi successivi. La fotografia precedente resta sotto per confronto.

**Aggiornamento dopo la pubblicazione di M6.0.** Questa è la fotografia precedente a M5b.1. Per i risultati aggiornati su interfaccia e comprensione vedere [UX8.0](implementation/UX8.0.md). Per la sequenza operativa seguire la [roadmap corrente](ROADMAP.md).

30 dicembre 2026 · [Roadmap](ROADMAP.md) · [Regole v3.1](PIANO_INTEGRAZIONE_V31.md) · [Obiettivi](GDD.md#10-campaign-objectives-content) · [Catalogo](CONTENT_INVENTORY.md)

## Decisione

Il gioco offre già scelte di gestione nel singolo campus. Manca una progressione che renda utile cambiare strategia tra campus. La priorità è rendere verificabile la prima partita completa, affiancando al modulo degli scenari le politiche di energia e manutenzione. La soglia di 75 tecnologie misura il catalogo. La campagna si conclude con sei campus distinti, 18 stelle di cui 12 facoltative, salvataggi affidabili e partite provate. Basta la prima stella di ogni campus per aprire il successivo.

## Stato verificato prima dello sviluppo

Partenza su [59b70b1, B17](https://github.com/lallievi-cell/aurelia/commit/59b70b1), [Pages riuscito](https://github.com/lallievi-cell/aurelia/actions/runs/52748280932). Durante l'audit è entrata [B18, PR 298](https://github.com/lallievi-cell/aurelia/pull/298) in [10845bc](https://github.com/lallievi-cell/aurelia/commit/10845bc). Superati [Engine](https://github.com/lallievi-cell/aurelia/actions/runs/52748890875), [Starter Art](https://github.com/lallievi-cell/aurelia/actions/runs/52748890794) e [Visual Evidence](https://github.com/lallievi-cell/aurelia/actions/runs/52748890775). Seguire separatamente [Pages B18](https://github.com/lallievi-cell/aurelia/actions/runs/52751214479). B16 era stato annullato durante il rilascio, le sue modifiche erano incluse nel successivo B17. Da B18 Pages lascia terminare il lavoro in esecuzione. Verificare sempre il commit dell'ultimo deploy riuscito.

A inizio audit erano aperte 22 PR. Dopo B18 restavano 21 PR del 16–18 dicembre. Riguardano M2 e personale (12, 23, 24, 29–31, 34, 35, 46, 48, 96–98, 126), arte e interfaccia (32, 37, 43, 67, 82, 83) e analisi della costruzione (151). Abbiamo scaricato le 21 revisioni e confrontato la loro storia e il risultato di una fusione simulata con `10845bc` tramite `git merge-base --is-ancestor` e `git merge-tree --write-tree`. Il commit `28411c2` della [PR 126](https://github.com/lallievi-cell/aurelia/pull/126) è già un antenato di main e la fusione non produce differenze. Le altre 20 generano conflitti. Questo non significa che le relative funzioni siano assenti. Prima di recuperare una modifica occorre isolare il comportamento ancora mancante e riprodurlo con una prova. Le PR storiche sono rimaste intatte.

Il [ramo B19](https://github.com/lallievi-cell/aurelia/commit/ec3145c5ccbb652e87bed9b6ff5cde2038b15367) prepara le pause in caffetteria e documenta G2.0–G2.12. I nomi storici G2a e G2b riguardano il parco. La grafica segue la propria roadmap. [M6.0](https://github.com/lallievi-cell/aurelia/pull/299) e i [pianificatori di M5b.1](https://github.com/lallievi-cell/aurelia/pull/300) restano fuori dai sette file esclusivi. Finché B19 li usa, la consegna gameplay è qui e nelle schede di implementazione. Riconciliare GDD, matrice e DEVELOPMENT_STATUS alla prima integrazione condivisa autorizzata. Verificare ingressi, varianti, icone, anteprime e ingombri delle aggiunte anche nella revisione G2.3–G2.7 e G2.11.

## Profondità e lacune osservate

Verifica tramite il caricatore TypeScript del repository su [modello](../src/tycoon/model.ts), [decorazioni](../src/tycoon/engine/roomComfort.ts), [eventi](../src/tycoon/events.ts) e [annunci](../src/tycoon/engine/campusAnnouncements.ts). **30 stanze, 99 attrezzature, 49 tecnologie in 7 aree, 34 decorazioni e 20 supporti, 29 dilemmi e 22 annunci**. Le 54 voci del catalogo decorativo comprendono i supporti. Le tabelle storiche da 19, 21 o 41 stanze descrivono altre revisioni.

| Ambito | Decisione e conseguenza attuali | Prova mancante o lavoro prioritario |
| --- | --- | --- |
| Prima partita | Primo ordine protetto, controllo finito, incasso e scelta fra filtro e calibrazione. La settimana a velocità normale dura 10 secondi. | Misurare tempi reali, comprensione di una coda e recupero dopo rimozione del QC. Il marcatore legacy può nascondere la scelta se si aspetta oltre la quarta consegna. Per le stelle conta anche l'acquisto tardivo. |
| Spazio e flussi | Campus classico e ampliato, porte, corridoi, terreni, distanze di rifornimento e controllo. Dimensioni alla costruzione, modifiche dai bordi limitate a pilota e QC. | Misurare il vantaggio di distanze brevi su più linee e distinguere un percorso interrotto da una coda. Verificare spostamenti, capienza, rimozioni e percorsi protetti. |
| Persone | Assegnazioni assistite, competenze, esperienza, pause, affiancamento, turni, aula, mensa, area relax e socialità. Un corso toglie tempo al lavoro. | Collegare obiettivi a visite reali e corsi completati. Provare gruppi numerosi, posti contesi, percorsi lunghi e ritorni. Distinguere le animazioni dei visitatori dal tempo di lavoro simulato. |
| Contratti e qualità | Preventivi, scadenze, scarti, consumi, priorità QC, corsia rapida, rinnovi e accordi. I lotti interni competono con le commesse. | Confrontare margine, puntualità e carico con due linee e ordini specialistici. Controllare compatibilità del QC e instradamento automatico. |
| Energia e manutenzione | Priorità elettriche, accumulatore su un reparto, officina con una chiamata per uscita, prevenzione o riparazione. | M5b.1 deve ripartire una riserva finita e unire due guasti raggiungibili. Verificare consumo singolo, fondi, durata del viaggio e ritorno alla politica locale. |
| Economia | Cassa, costi, prestiti, recupero, vendita e contabilità riconciliata. Investimenti e gradi aziendali restano separati dalle stelle. | Dimostrare che la qualità e l'innovazione sono alternative sostenibili per chi gioca. La solvibilità da sola non misura il ritorno sugli investimenti. |
| Ricerca | Scoperta e primi progetti competono per tempo di laboratorio. Esistono prototipi, profili, brevetti, licenze e lancio. | Alcuni stadi avanzati controllano requisiti aggregati. Prima di ampliare il portafoglio, dimostrare che due progetti non usano le stesse persone e attrezzature. Provare decisioni senza fondi o prerequisiti e una via di recupero. |
| Mercato | Scorte reali, scelta tra produzione interna e terzista, domanda e prezzo. | In commerce la baia modifica i ricavi. Manca una capacità di uscita finita condivisa fra prodotti. Con due domande da sei unità e nove posti, verificare 6 + 3, saldo e ricarica. |
| Ritmo e carriera | Dilemmi con intervallo minimo, annunci, audio, 14 obiettivi aziendali, capitoli e quattro slot locali con copia precedente. | Mancano selettore, record di carriera su dispositivo, campagna persistente, transizioni, riavvio, mappe e configurazione Sandbox. Evitare doppi premi dopo ricarica, importazione o cambio slot. |

## Cosa dimostrano le simulazioni

Abbiamo rieseguito i 18 percorsi di [M5.4](implementation/M5.4.md). Il riepilogo usa la mediana inferiore su sei prove per profilo, dopo 260 settimane. Le cifre descrivono il simulatore alla revisione iniziale.

| Profilo | Cassa | Risultato operativo con investimenti | Lotti | Scarti | Risultato specifico |
| --- | ---: | ---: | ---: | ---: | --- |
| Volume | 10.260.476 € | +6.735.476 € | 145 | 3,27% | Più cassa |
| Qualità | 3.478.454 € | +413.454 € | 133 | 2,19% | 16 accordi |
| R&S | 1.752.764 € | −2.147.236 € | 149 | 3,85% | 1 licenza, 0 lanci |

**Limite critico.** Il vecchio [simulatore](../src/tycoon/engine/strategyCalibration.ts) includeva il profilo nel seme casuale e avanzava anche in attesa di decisioni obbligatorie. Nel percorso R&S del seme 42 ciò accade per 41 settimane. Nessuna delle 18 partite fallisce, ma il confronto economico non basta per approvare il bilanciamento. Ripetere con semi identici, [canAdvance](../src/tycoon/engine/session.ts) prima di ogni settimana e risultati distinti per licenze, lanci e vendite. Prima di modificare prezzi usare almeno 20 semi accoppiati a 52, 104 e 260 settimane, includendo il caso senza acquisto.

**Nuovo confronto.** La [PR 301](https://github.com/lallievi-cell/aurelia/pull/301) corregge sia le pause sia lo stato casuale iniziale. Ripetendo le 18 prove con la strategia corretta abbiamo osservato 4.680 avanzamenti ammessi e zero differenze di cassa. Nella prima prova due dei sei campus R&S sono falliti per i costi dei locali rimasti aperti. Con vendita dei locali avanzati inattivi quando la cassa scende sotto dieci settimane di costi fissi, tutte le partite terminano senza insolvenza. In R&S osserviamo 11 licenze, nessun lancio e un saldo operativo con investimenti negativo in tutti e sei i casi. La vendita dei locali è una scelta del simulatore, non un automatismo nelle partite degli utenti. Prima di diminuire i costi di ricerca, confrontare con una strategia che conserva i diritti e misura i ricavi dei prodotti. Il volume è l'opzione più redditizia fra quelle provate.

**Prima stella.** Le prove su una linea danno un primo traguardo già dalla settimana 8, cioè sette avanzamenti. Il riferimento di 15–25 minuti comprende costruzione, riflessione e apprendimento. Verificarlo con persone prima di rallentare il gioco. Un evento straordinario può incrementare il contatore aziendale senza ordine o scadenza. Per la campagna usiamo i lotti consegnati ai clienti dal rapporto settimanale. Vedi [M6.0](implementation/M6.0.md).

## Percorso fino alla conclusione

Ogni riga richiede una decisione persistente, capacità reale, salvataggio, confronto con l'alternativa, verifica nel gioco e rilascio. Gli obiettivi quantitativi sotto derivano dalla v3.1.

| Passaggio | Decisione da rendere giocabile | Tecnologie / stanze a fine fase |
| --- | --- | --- |
| M6.0 motore in parallelo | Tre percorsi di obiettivi, nove stelle, sblocchi, Sandbox isolata. La selezione dal menu segue M5b.1 quando i file sono liberi. | 49 / 30 |
| M5b.1 · I4 I5 | Proteggere un reparto o distribuire la carica. Servire una priorità o unire due guasti vicini. | 51 / 31 |
| M5b.2 · P3 P4 | Centro di automazione e cambi di commessa sulle linee flessibili. | 53 / 32 |
| M5b.3 · Q3 R7 | Sala verifiche e previsioni con margine di incertezza nello Studio sviluppo prodotti. | 55 / 33 |
| M5b.4 · L3 L4 | Deposito intermedio e partenze condivise senza duplicare le scorte. | 57 / 34 |
| M5c.1 · P5 Q5 | Reparto specialistico, carichi distribuiti fra laboratori compatibili. | 59 / 35 |
| M5c.2 · R5 R6 | Cofinanziamento e budget di portafoglio nell'Ufficio gestione progetti. | 61 / 36 |
| M5c.3 · R8 L5 | Diritti, anticipo o royalty e disponibilità dei contenitori protetti. | 63 / 36 |
| M5c.4 · C4 C5 | Promozioni, territori e Centro distribuzione con capacità di spedizione condivisa. | 65 / 37 |
| M6.0 integrato e M6.1–3 | Carriera, selettore, aiuto, salvataggi e prima mappa completa. Collaudare L'officina prima di estendere i campus. | 65 / 37 |
| M6a.1 · I6 P6 | Pianificare consumi e carichi, misurare le code generate dal risparmio. | 67 / 37 |
| M6a.2 · P7 Q6 L6 | Finiture, certificazioni e rientro dei contenitori. | 70 / 37 |
| M6a.3 · C3 C7 | Centro visitatori condiviso con C8, eventi nella Sala incontri. | 72 / 38 |
| M6b · C6 C8 C9 | Gare, dimostrazioni e assistenza con costi e conseguenze sui clienti. | 75 / 38 |

**M7 e G2 in parallelo.** Accessibilità, segnali leggibili, prestazioni, audio e controlli su desktop e telefoni. Misurare sessioni lunghe, rotazione e ripristino grafico. L'emulazione non prova il comportamento sul telefono fisico.

**M8, un campus alla volta.** Dopo L'officina, completare Campus in crescita (persone e formazione), Fabbrica in fermento (concorrenza fra linee), Nuova frontiera (licenza o prodotto), Sfida dei biologici (qualità e affidabilità), Campus dei sogni (strategia mista). Ogni mappa richiede un problema diverso, layout dedicato, sblocchi, tre obiettivi graduati, introduzione e finale brevi, ripresa dopo errore e verifica delle tre stelle.

**M9.** Testare tutti gli sblocchi e la prosecuzione libera, migrare i vecchi salvataggi, verificare accessibilità, carico massimo, perdita del contesto WebGL e compatibilità fra browser. Osservare almeno cinque nuovi giocatori se disponibili. Chiudere con testi, crediti, note di rilascio, piano di ripristino e verifica del deploy effettivo.

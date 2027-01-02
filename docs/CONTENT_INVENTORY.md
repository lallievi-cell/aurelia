# Content inventory — source audit, 2026-12-15

## WORLD.4b · Il giro delle farmacie

[Una proposta stagionale facoltativa](implementation/WORLD.4b.md), tre zone, due modi per consegnare e un solo prodotto alla volta. Le farmacie sono acquirenti stagionali, fuori dal catalogo dei clienti abituali. Invariati i conteggi di tecnologie, stanze, attrezzature, eventi casuali, arredi e contratti. Nessun requisito aggiuntivo per stelle o campagna.

## WORLD.4a · L’inverno della Riviera

[Un episodio stagionale](implementation/WORLD.4a.md) con cinque avvisi, due intensità e un resoconto consultabile fino al prossimo annuncio. I 37 dilemmi, gli ordini, le tecnologie e gli oggetti restano gli stessi. Le aree interessate sono Respiratorio e Infezioni. Il materiale base è già nel Magazzino. Nessun nuovo bene da salvare o disegnare in 3D.

## M5b.3b · Scenari di mercato

[55 tecnologie, 33 stanze, 109 attrezzature e 60 arredi](implementation/M5b.3b.md). 69 collegamenti diretti di cui 17 fra aree. Tecnologia `scenari-mercato`, quarto posto di `devstudio`, attrezzatura `proiettore-comparativo` e arredo a parete `archivio-ipotesi`. Campi facoltativi `marketStudy`, `marketCompared` e `products[].marketReport`. Ultima stima per prodotto, tre prezzi e sei osservazioni. Nessuna nuova stanza.

## M5b.3a · Sala verifiche

[54 tecnologie, 33 stanze, 108 attrezzature e 59 arredi](implementation/M5b.3a.md). 67 collegamenti diretti. Tecnologia `specialistiche`, stanza `verification`, `stazione-specialistica`, `banco-esiti`, `vassoio-documenti`. Salvataggio con due campi facoltativi, `rooms[].verificationPaused` e `specialistChecked`. Riuso di analista, percorso di controllo, rapporto settimanale e consegne.

## WORLD.3b · Vendite della settimana

[Stesso catalogo](implementation/WORLD.3b.md). Nuovi campi facoltativi `portfolioVersion` e `products[].lastSale`. Sei esiti per spiegare una carenza, nessun nuovo evento o sblocco. La voce economica resta `commerce`.

## WORLD.3a · Segnali del mercato

[Otto aree esistenti](implementation/WORLD.3a.md). Infezioni, Oncologia, Metabolico, Malattie rare, Immunologia, Cardiologia, Neurologia e Respiratorio mantengono i nomi in `INDICATION_BOOK`. Calendario derivato da seme e settimana, versione facoltativa `demandVersion` e date recenti `respiratoryHistory`. Nessun nuovo tipo di contratto, locale, strumento o tecnologia.

## M5b.2c · Linee flessibili

[53 tecnologie, 32 stanze, 106 attrezzature e 58 arredi](implementation/M5b.2c.md). 65 collegamenti diretti, 12 progetti avanzati. Tecnologia `flessibili`, strumento `selettore-linea` e arredo `portaordini` in `plant`. Stato facoltativo di impianto `linePolicy`, cambio `delegatedSetup`, uso `autoSwitched` e calendario `candidateRotation`. I vecchi salvataggi conservano la sequenza precedente.

## M5b.2b · Centro di automazione

[52 tecnologie, 32 stanze, 105 strumenti e 57 arredi](implementation/M5b.2b.md). Tecnologia `automazione`, stanza `automation`, strumenti `console-automatica`, `ripetitore-linea` e `banco-supervisione`. Arredo a parete `mappa-segnali`. Conservare `Room.automationTarget`, `Game.supervised` e `ProductionReport.supervision` come campi facoltativi. L’attività e la potenza si ricavano dal campus. Il segnale usa il lavoro effettivo del turno. [Modelli](implementation/m5b2b/strumenti.webp).

## M5b.2a · Precedenza a fine lotto

[Una decisione manuale in Contratti → Linee](implementation/M5b.2a.md). Le stanze `pilot` e `plant` riusano gli ordini esistenti. Campi facoltativi `Job.handoff.jobId`, `Job.switchSetup`, `ProductionReport.lineChanges` e `ProductionReport.switchTime`. Nessun nuovo ID di catalogo, 51 tecnologie e 31 stanze. Le ipotesi P3 e P4 esistono solo nelle prove.

## ECO.1c · Ordini completi e migliorie

[Prova di Crescita](implementation/ECO.1c.md) con i clienti e i premi esistenti. Due percorsi nello stesso obiettivo. Avviso di riserva in Fabbrica. Fra i 51 nodi, 26 intermedie condividono due attivazioni immediate per settimana. Gli altri 25 conservano i tempi precedenti. Riutilizzati stemmi, illustrazioni e schede. Nessun nuovo asset o evento.

## ECO.1b · Priorità del campus

[`campusPriority`](implementation/ECO.1b.md) riusa relazioni, ordini e prodotti. Valori interni `normal`, `regular`, `rush`, `product`. Illustrazioni dal catalogo tecnologico esistente. Nessun nuovo cliente, nodo, strumento, ruolo, tipo di contratto o modello.


## ECO.1a · 1 gennaio 2027

[Dieci tecnologie già esistenti](../src/tycoon/engine/adoption.ts) passano attraverso la squadra nei nuovi mercati fuori da Sandbox. Restano 51 tecnologie. [Agenda e stime](../src/components/atelier/TechnologyProjects.tsx) usano le stesse miniature. Un indicatore sul comando velocità mostra la frazione di settimana. Nessuna nuova stanza, valuta o figura da assumere.

## WORLD.2c · 1 gennaio 2027

[Un progetto di Nara](implementation/WORLD.2c.md), due esiti e tre varianti di offerta ordinaria sulla linea pilota. Ampliamento da quattro lotti, ordine anticipato da due e ripartenza da uno. Il preavviso, la pausa e gli inviti leggono lo stesso stato. Nessun nuovo cliente, stella, tecnologia o evento casuale nel catalogo. La cucina resta il motivo ricorrente di Sofia Bellini.

## WORLD.2b · 1 gennaio 2027

[Prova di rientro](implementation/WORLD.2b.md) · variante privata di un contratto ordinario, un lotto alla tariffa di prova esistente. Riutilizza i dieci clienti, la Direzione, il Locale pilota o la Suite e i normali controlli. Nessun nuovo contenuto da disegnare o posizionare. I 51 nodi, i relativi costi e i 51 approfondimenti restano invariati.

## WORLD.2a · 1 gennaio 2027

I dieci clienti conservano gli stessi ID. [Cinque livelli](implementation/WORLD.2a.md) in `clientRelationship.ts` applicano termini agli ordini ordinari, ai rinnovi e agli accordi esistenti. Nessun nuovo tipo di contratto, prodotto, ruolo, stanza, attrezzatura o tecnologia. Restano disponibili i preventivi precedenti.

## WORLD.1c · 1 gennaio 2027

[Dieci clienti](implementation/WORLD.1c.md) sullo stesso catalogo. Due specialisti con ordini di prova, tredici varianti di condizioni nel [motore commerciale](../src/tycoon/engine/clientOffers.ts) oltre alle promesse di data e qualità. Nessuna nuova stanza, tecnologia o immagine. L’espansione dei clienti resta in M8.

## WORLD.1b · 1 gennaio 2027

[Dieci profili](LORE.md) per i dieci ID già presenti. [Catalogo dei testi](../src/tycoon/engine/clientDirectory.ts) con un referente, un monogramma, una battuta e preferenze per cliente. Nessun nuovo cliente, rivale, evento, nodo, oggetto o asset 3D. Le condizioni contrattuali sono quelle della firma.

## WORLD.0 · censimento del 1 gennaio 2027

[Audit giocabile](implementation/WORLD.0.md) su `a654d8a`. [Definizioni in model.ts](../src/tycoon/model.ts). Nessuna nuova voce nel catalogo di gioco in questo passaggio.

| Registro | Valori presenti |
|---|---|
| 10 ID cliente | `lumen`, `oster`, `marrow`, `siena`, `quill`, `nord`, `petra`, `ilex`, `monte`, `nara` |
| 3 ID rivale | `helix`, `vanta`, `kite` |
| 8 aree della ricerca | Infezioni, Oncologia, Metabolico, Malattie rare, Immunologia, Cardiologia, Neurologia, Respiratorio |
| Modificatori temporanei osservati | Pandemia respiratoria e Caro materiali |

Separare l’ID azienda dal nome e dalla grafica. I possibili 24–30 clienti, i sei rapporti e il giornale descritti nella [v3.2](ROADMAP_GAMEPLAY_V32.md) sono proposte. Resta attiva la base UX8.8 riportata sotto.

## UX8.8 · 1 gennaio 2027

[37 decisioni e 74 risposte](implementation/UX8.8.md). [Radio Campus](implementation/UX8.8-radio.md) conta 21 argomenti legati alla settimana con tre varianti e 30 battute indipendenti, per 93 testi. Invariati 31 ambienti, 102 attrezzature, 51 tecnologie, 34 decorazioni, 22 supporti, 53 voci di glossario e 139 ingombri.

## UX8.4 · 1 gennaio 2027

**31 stanze**, **102 attrezzature**, **51 tecnologie**, **34 decorazioni**, **22 supporti**, **53 voci di glossario**, **29 eventi** con 58 alternative. Restano 139 ingombri. [Glossario](implementation/UX8.4-glossario.md) e [verifica di nomi e vantaggi](implementation/UX8.4.md). La crescita del glossario riguarda assunzione, turni, credito, consegna, stelle e lavoro per conto di clienti.

## M5b.1 · 30 dicembre 2026

**31 stanze**, **102 attrezzature**, **51 tecnologie**, **34 decorazioni**, **22 supporti**, **47 voci di glossario** e **29 eventi decisionali**. I 139 ingombri includono le varianti di livello. [Costi, dipendenze e verifiche](implementation/M5b.1.md).

| Ricerca | Stanza | Dotazioni | Supporto a parete |
|---|---|---|---|
| `rete-campus` | `energycenter` | `console-rete`, `ripartitore` | `planimetria-elettrica` |
| `interventi-coordinati` | `workshop` esistente | `terminale-manutenzioni` | `portachiavi-interventi` |

## M5.4 · 25 dicembre 2026

**30 stanze**, **99 attrezzature**, **49 tecnologie**, **34 decorazioni**, **20 supporti**, **47 voci di glossario** e **29 eventi decisionali** (+10 contestuali M4–M5.3). [Gioco Vivo](implementation/M5.4.md) aggiunge inoltre **22 annunci radio campus** non modali (`campusAnnouncements.ts`), **5 nuovi cue WebAudio** + musica lounge procedurale con toggle dedicato (`audio.ts`) e calibrazione automatica su **3 strategie legali** (`strategyCalibration.ts`, 52/104/260 settimane). Restano 26 tecnologie per il traguardo di 75.

## M5.3 · 25 dicembre 2026

**30 stanze**, **99 attrezzature**, **49 tecnologie**, **34 decorazioni**, **20 supporti** e **47 voci di glossario**. [Ponte Fabbrica ↔ Prodotti propri](implementation/M5.3.md) non aggiunge nuove stanze o tecnologie ma collega i prodotti propri (`Product`) alle linee GMP e al QC tramite scorte fisiche, politica persistente `Interna (100%)` / `Terzista (62%)`, scheda riutilizzabile `ProductSupplyCard` (Bilancio/Mercato, Ricerca/Pipeline Archivio, Ricerca/Gestione Archivio, Dossier esiti), tag `Prodotto proprio` in Contratti, riepilogo scorte in Spedizioni e nuova voce di glossario `scorte-prodotti`. Restano 26 tecnologie per il traguardo di 75.

## M5a · 25 dicembre 2026

**30 stanze**, **99 attrezzature**, **49 tecnologie**, **34 decorazioni**, **20 supporti** e **46 voci di glossario**. [Prototipi e Sviluppo prodotto](implementation/M5a.md) aggiungono Laboratorio di prototipazione (`Banco prototipi`, `Comparatore di progetto`, `Cassettiera modelli`) e Studio sviluppo prodotti (`Banco prove`, `Simulatore di mercato`, `Armadio campioni`, `Pannello profili` e 5 decori *Sviluppo*: Stampa stratificata, Pannello iridescente, Modello astratto, Orologio a dischi, Fascia a mosaico). Restano 26 tecnologie per il traguardo di 75.

## M4b.4 · 25 dicembre 2026

**28 stanze**, **94 attrezzature**, **47 tecnologie**, **29 decorazioni** e **18 supporti**. [Partnership e Riserva](implementation/M4b.4.md) aggiungono Sala incontri (`Tavolo negoziale`, `Terminale accordi`, `Portafascicoli clienti`) e il terzo posto in Centralina (`Accumulatore`, `Indicatore di riserva`). Restano 28 tecnologie per il traguardo di 75.

## M4b.3 · 21 dicembre 2026

**27 stanze**, **91 attrezzature**, **45 tecnologie**, **29 decorazioni** e **16 supporti**. [Recupero programmato e Socialità](implementation/M4b.3.md) aggiungono Centro benessere (Postazione recupero, Console appuntamenti, Paravento acustico) e Sala giochi (Tavolo da gioco, Cabinato cooperativo, Segnapunti e cinque decori *Tempo libero*: Neon dadi, Poster arcade, Bandierine, Quadro pixel, Lampada a scacchi). Restano 30 tecnologie per il traguardo di 75.

## M4b.2 · 21 dicembre 2026

**25 stanze**, **87 attrezzature**, **43 tecnologie**, **24 decorazioni** e **14 supporti**. [Analisi rapida e Affidabilità](implementation/M4b.2.md) aggiungono Analizzatore rapido, Unità di autoverifica, Ripiano ordini standard e Calendario interventi al Laboratorio QC. Restano 32 tecnologie per il traguardo di 75.

## M4b.1 · 21 dicembre 2026

**25 stanze**, **85 attrezzature**, **41 tecnologie**, **24 decorazioni** e **12 supporti**. [Ricevimento](implementation/M4b.1.md) aggiunge Pianificatore arrivi e Tabella finestre al Magazzino. Restano 34 tecnologie per il traguardo di 75.

## M4a.5 · 21 dicembre 2026

**25 stanze**, **84 attrezzature**, **40 tecnologie**, **24 decorazioni** e **11 supporti**. [Clienti ricorrenti](implementation/M4a.5.md) aggiunge Agenda rinnovi e Calendario clienti alla Direzione. Restano 35 tecnologie per il traguardo di 75.

## M4a.4 · 21 dicembre 2026

**25 stanze**, **83 attrezzature**, **39 tecnologie**, **24 decorazioni** e **10 supporti**. [Selezione mirata e Pause brevi](implementation/M4a.4.md) aggiungono Ufficio personale con Banco colloqui, Terminale candidature e Bacheca posizioni, Caffetteria con Macchina espresso, Banco servizio rapido e Mensola tazze. Restano 36 tecnologie per il traguardo di 75.

## M4a.3 · 21 dicembre 2026

**23 stanze**, **79 attrezzature**, **37 tecnologie**, **24 decorazioni** e **8 supporti**. [Piano turni e Specializzazione](implementation/M4a.3.md) aggiungono Tabellone turni e Orologio di reparto al Locale pilota, Banco qualifiche e Albo competenze in Aula. Restano 38 tecnologie per il traguardo di 75.

## M4a.2 · 21 dicembre 2026

**23 stanze**, **77 attrezzature**, **35 tecnologie**, **24 decorazioni** e **6 supporti**. [Formazione condivisa](implementation/M4a.2.md) aggiunge Postazione tutor, Banco esercizi a coppie, Portabadge tutor e Portadispense nell’Aula esistente. Restano 40 tecnologie per il traguardo di 75.

## M4a.1 · 21 dicembre 2026

**23 stanze**, **75 attrezzature**, **33 tecnologie**, **24 decorazioni** e **4 supporti**. [Infrastrutture](implementation/M4a.1.md) aggiunge Officina manutenzione, Quadro consumi, Banco riparazioni, Armadio ricambi, Carrello diagnostico, Schema utenze, Pannello attrezzi e cinque decori. Restano 42 tecnologie per il traguardo di 75.

## M3.4j.2 · 21 dicembre 2026

22 stanze, **71 attrezzature**, **31 tecnologie**, **19 decorazioni** e 2 supporti a parete. [Benessere](implementation/M3.4j.2.md) aggiunge Angolo lettura, Leggio riviste e 5 decori. Restano 44 tecnologie per il traguardo di 75.

## M3.4j.1 · 21 dicembre 2026

22 stanze, **70 attrezzature**, **30 tecnologie**, **14 decorazioni** e un supporto a parete. [Ideazione](implementation/M3.4j.1.md) aggiunge la Lavagna idee. Il Portaschede è conteggiato una sola volta come supporto, pur condividendo il catalogo Ambiente e decoro con i 14 elementi estetici e di comfort. Cinque nuovi modelli estetici senza modificatori.

**Base storica M3.4i.** Tenere separati i conteggi delle versioni pubblicate dalle [proposte per la campagna](CAMPAGNA_75.md). Aggiornare questo inventario a ogni incremento verificato. Delle 46 schede successive alla M3.4i ne restano 45 da implementare.

## M3.4i · 21 dicembre 2026

22 stanze, **69 attrezzature**, **29 tecnologie** e 9 arredi decorativi. [Smistatore e Carrello compatto](implementation/M3.4i.md) occupano rispettivamente un posto in QC e uno nel magazzino. Restano 31 nodi proposti.

## M3.4h · 21 dicembre 2026

22 stanze, **67 attrezzature**, **27 tecnologie** e 9 arredi decorativi. [Carrello modulare](implementation/M3.4h.md) occupa un posto nel Locale pilota. Restano 33 nodi proposti.

## M3.4f · 20 dicembre 2026

22 stanze, **66 attrezzature**, **26 tecnologie** e 9 arredi decorativi. [Archivio studi](implementation/M3.4f.md) è una macchina del laboratorio di ricerca. Le altre 34 proposte restano escluse dai conteggi.

## M3.4e · 20 dicembre 2026

22 stanze, **65 attrezzature**, 25 tecnologie e 9 arredi decorativi. [Poltrona Alba](implementation/M3.4e.md), ID `poltrona`, dotazione funzionale per `lounge`. Un esemplare, un posto, 6.000 € all'acquisto e 2.400 € alla rivendita. Nessun consumo o mantenimento. Ingombro misurato 0,92 × 0,81, altezza 0,88. Si acquista dopo la prima consegna nella sala relax, senza ricerca aggiuntiva.

## M3.4d · 20 dicembre 2026

Le 22 stanze comprendono 21 strutture acquistabili e la Direzione iniziale. Il [catalogo allestito](implementation/M3.4d.md) usa i modelli delle dotazioni esistenti. `src/tycoon/art/roomExamples.ts` elenca gli ID per tipo di stanza. Quantità, prezzi e prerequisiti del catalogo di gioco invariati.

## M3.4c · 20 dicembre 2026

**22 stanze, 64 attrezzature**, 25 tecnologie e 9 arredi. [Aula di formazione](implementation/M3.4c.md) (`classroom`), una per campus dopo il primo lotto e `formazione`, 48.000 € e 900 €/settimana. Tre postazioni, un esemplare per tipo.

| ID | Dotazione | Acquisto | Costo settimanale | Potenza |
|---|---|---:|---:|---:|
| `docente` | Postazione docente | 16.000 € | 0 € | 1 kW |
| `lavagna-aula` | Lavagna didattica | 8.000 € | 0 € | 0 kW |
| `simulatore` | Simulatore facoltativo | 34.000 € | 400 € | 2 kW |

## M3.4b · 20 dicembre 2026

21 stanze, **61 attrezzature**, 25 tecnologie e 9 arredi. Il [portacampioni](implementation/M3.4b.md) occupa una postazione QC, con modello 3D di ingombro misurato 1,22 × 0,90 e altezza 1,07. ID `portacampioni`, stanza `qc`, ricerca `analitica`, massimo uno per stanza. Costo 18.000 €, rivendita 7.200 €, nessun consumo o mantenimento. Il lavoro anticipato sul singolo lotto scade dopo un turno.

## M3.4a · 20 dicembre 2026

21 stanze, 60 voci di attrezzatura, 25 tecnologie e **9 arredi**. I sette ambiti del catalogo raggruppano le tecnologie esistenti. [Regole e prezzi dei tre nuovi arredi](implementation/M3.4a.md).

| ID aggiunto | Ricerca | Destinazione | Posizione |
| --- | --- | --- | --- |
| jukebox-riviera | formazione | Uffici e aree comuni | Pavimento |
| mappa-campus | acquisti | Tutte le stanze | Parete |
| colonna-prisma | scoperta | Tutte le stanze | Pavimento |

## Base al 20 dicembre 2026

Verifica delle definizioni esportate a 550c0b1. ROOMS include 21 stanze, GEAR 60 voci, TECH 25 tecnologie e DECOR_CATALOG 6 arredi distinti. Le aggiunte successive alle tabelle iniziali sono in fondo a questo file. Vedi il [piano di espansione](PIANO_ESPANSIONE.md) per la destinazione degli ID e le proposte future.

## Fotografia storica del 15 dicembre

Source: src/tycoon/model.ts at content SHA 11c8a2f9bad1513658c9de8a8d9a594f2ec09a14; threeCampus.ts content SHA bbb8340aab0623224d302505f0250178f7b99eba. This is a catalog census and proposed disposition, not a claim that each item works. Existing ids are stable; never remove a serialized id without migration. Counts: 19 rooms, 56 gear entries, 25 technologies; 6 roles, 10 clients, 8 indications, 4 material keys including vials. References outside catalog are textual hits only; not proof of actual effect or asset quality. Every retained/new entry needs executable effect test, UI copy, visual asset/interaction, price and dependency checks.

## Rooms (all existing IDs)
| ID | Name | Shell € | Footprint | Proposed disposition | Target | Reason |
|---|---|---:|---|---|---|---|
| hq | Direzione | 0 | 2×2 | retain | Direzione | Orders and hiring; no mandatory investor gate |
| gown | Spogliatoio | 40000 | 2×2 | merge | Supporto operativo | Optional reliability equipment integrated in production; preserve legacy room |
| warehouse | Magazzino | 70000 | 3×2 | redesign | Magazzino | Shared stock capacity and reachable storage, automated replenishment |
| quarantine | Quarantena | 55000 | 2×2 | merge | Controllo qualità | QC staging/storage, not a mandatory dedicated building |
| cold | Cella frigo | 80000 | 2×2 | retain | Magazzino refrigerato | Biologic/advanced input stock; reliability and temperature events only after family unlock |
| shipping | Spedizioni | 60000 | 2×2 | retain | Spedizioni | Finite outbound capacity for own products; early contract delivery automatic |
| pilot | Locale pilota | 90000 | 3×2 | retain | Laboratorio pilota | Small lots, first machine and optional filter |
| plant | Impianto GMP | 220000 | 4×3 | redesign | Produzione industriale | Parallel workstations and scale; not a checklist of mandatory utilities |
| pack | Confezionamento | 100000 | 3×2 | retain | Confezionamento | Actual finishing work for packaged products, not a global payout multiplier |
| sterile | Suite sterile | 260000 | 4×3 | redesign | Bioproduzione | Distinct biological work and cold supply, not simply higher tier |
| qc | Laboratorio QC | 45000 | 2×2 | retain | Controllo qualità | Finite capacity, staff and usable instruments |
| stability | Stabilità | 75000 | 2×2 | redesign | Lab affidabilità | Optional specialist/research benefit; distinct job and bounded capacity |
| discovery | Lab scoperta | 110000 | 3×2 | retain | Ricerca | Staffed research stations, finite shared project time |
| preclinical | Lab preclinico | 160000 | 3×3 | merge | Sviluppo prodotti | Abstract testing/development, no procedural clinical simulation |
| phase1 | Unità fase I | 180000 | 3×2 | legacy | Sviluppo prodotti | Legacy saves only until mapped to development; no new mandatory room |
| phase23 | Unità fase II/III | 260000 | 4×3 | legacy | Sviluppo prodotti | Legacy saves only until mapped to development; no new mandatory room |
| regulatory | Affari regolatori | 90000 | 2×2 | legacy | Lancio e partnership | Legacy saved rooms remain; simplify into one launch/partner decision |
| power | Centralina | 70000 | 2×2 | retain | Servizi tecnici | Single power supply budget; connected and active equipment |
| water | Acque | 85000 | 2×2 | merge | Servizi tecnici | Abstract water/utility service; no separate mandatory network |

## Equipment and objects (all existing IDs)
| ID | Name | Room | Price € | Disposition | Model references outside gear catalog | 3D literal references |
|---|---|---|---:|---|---:|---:|
| scrivania | Scrivania | hq | 0 | retain | 2 | 0 |
| sala | Sala contratti | hq | 30000 | redesign | 3 | 0 |
| armadietti | Armadietti | gown | 12000 | retain · 1 ingresso/sett. M3.3a.1 | 2 | 1 |
| badge | Monitoraggio accessi | gown | 25000 | retain · 2 ingressi/sett. con corrente e armadietti M3.3a.1 | 1 | 0 |
| scaffale | Scaffale | warehouse | 25000 | redesign | 2 | 1 |
| transpallet | Transpallet | warehouse | 18000 | redesign | 2 | 1 |
| accettazione | Banco accettazione | warehouse | 22000 | redesign | 4 | 0 |
| gabbia | Gabbia di quarantena | quarantine | 40000 | merge | 2 | 1 |
| registro | Registro lotti | quarantine | 15000 | merge | 1 | 0 |
| freezer | Freezer | cold | 55000 | retain | 3 | 1 |
| allarme | Allarme temperatura | cold | 20000 | redesign | 2 | 0 |
| baia | Baia di carico | shipping | 45000 | redesign | 2 | 1 |
| gdp | Logger GDP | shipping | 35000 | merge | 1 | 0 |
| reattore | Reattore da banco | pilot | 85000 | retain | 10 | 2 |
| cappa | Cappa | pilot | 20000 | redesign | 1 | 1 |
| filtro-pilota | Filtro in linea | pilot | 60000 | retain | 6 | 2 |
| reattore-gmp | Reattore GMP | plant | 420000 | redesign | 8 | 2 |
| filtro | Filtro pressa | plant | 140000 | retain | 8 | 2 |
| riempimento | Linea di riempimento | plant | 180000 | redesign | 2 | 1 |
| cip | CIP | plant | 90000 | redesign | 2 | 1 |
| hvac | HVAC di sala | plant | 110000 | merge | 1 | 0 |
| ipc | Banco IPC | plant | 25000 | redesign | 1 | 0 |
| bioreattore | Bioreattore | sterile | 780000 | retain | 5 | 2 |
| isolatore | Isolatore | sterile | 260000 | retain | 3 | 3 |
| fill-sterile | Riempimento asettico | sterile | 220000 | redesign | 0 | 1 |
| hvacb | HVAC classe B | sterile | 160000 | merge | 1 | 0 |
| vestizione | Banco vestizione | sterile | 20000 | repurpose | 0 | 1 |
| blister | Blisteratrice | pack | 120000 | redesign | 2 | 1 |
| astuccio | Astucciatrice | pack | 80000 | redesign | 1 | 1 |
| serial | Serializzazione | pack | 100000 | merge | 2 | 1 |
| bilancia | Bilancia e pH | qc | 12000 | retain | 9 | 1 |
| hplc | HPLC | qc | 160000 | retain | 7 | 3 |
| micro | Microbiologia | qc | 140000 | redesign | 2 | 1 |
| climatica | Camera climatica | stability | 150000 | retain | 4 | 1 |
| archivio-stab | Archivio stabilità | stability | 30000 | merge | 1 | 0 |
| banco | Banco chimico | discovery | 20000 | retain | 5 | 0 |
| lcms | LC-MS | discovery | 210000 | retain | 3 | 2 |
| sintetizzatore | Sintetizzatore | discovery | 160000 | retain | 2 | 1 |
| saggi | Piattaforma saggi | preclinical | 180000 | redesign | 3 | 1 |
| toss | Tossicologia in vitro | preclinical | 150000 | merge | 1 | 0 |
| freezer-campioni | Freezer campioni | preclinical | 40000 | repurpose | 1 | 1 |
| pharmacy | Pharmacy clinica | phase1 | 40000 | legacy | 2 | 1 |
| monitor-1 | Monitoraggio | phase1 | 120000 | legacy | 2 | 1 |
| letti | Unità letti | phase1 | 90000 | legacy | 1 | 2 |
| unitdose | Unit dose | phase23 | 160000 | legacy | 2 | 1 |
| monitor-2 | Monitoraggio centrale | phase23 | 140000 | legacy | 2 | 1 |
| biostat | Biostatistica | phase23 | 80000 | repurpose | 2 | 0 |
| pv | Farmacovigilanza | phase23 | 50000 | legacy | 1 | 0 |
| imp | Magazzino IMP | phase23 | 70000 | legacy | 1 | 1 |
| tmf | Archivio TMF | phase23 | 60000 | legacy | 3 | 0 |
| dossier | Archivio dossier | regulatory | 70000 | legacy | 19 | 0 |
| brevetti-desk | Banco brevetti | regulatory | 40000 | repurpose | 3 | 0 |
| trasformatore | Trasformatore | power | 80000 | retain | 2 | 1 |
| generatore | Gruppo elettrogeno | power | 70000 | redesign | 2 | 1 |
| pw | Loop PW | water | 100000 | merge | 3 | 1 |
| wfi | Loop WFI | water | 170000 | merge | 3 | 1 |

## Technologies (all existing IDs)
| ID | Name | Cash € | Science | Proposed concept |
|---|---|---:|---:|---|
| gmp | GMP di base | 28000 | 5 | quality fundamentals |
| acquisti | Ufficio acquisti | 24000 | 4 | smart storage |
| formazione | Formazione | 20000 | 4 | training |
| commerciale | Sala contratti | 30000 | 5 | client relations |
| reattore50 | Reattore 50 L | 70000 | 8 | pilot capacity |
| classeC | Classe C | 140000 | 12 | industrial production |
| analitica | Analitica | 90000 | 12 | advanced testing |
| scaleup | Scale-up | 160000 | 14 | industrial efficiency |
| freddo | Catena del freddo | 80000 | 10 | cold chain |
| packaging | Packaging | 60000 | 8 | finishing |
| utilities | Utilities | 70000 | 10 | technical services |
| scoperta | Scoperta | 100000 | 12 | research lab |
| acque | Acque | 90000 | 12 | technical services (merge) |
| asettico | Processo asettico | 220000 | 18 | bioproduction |
| preclinica | Preclinica | 140000 | 16 | product development |
| brevetti | Brevetti | 80000 | 14 | partnership & ownership |
| clinica1 | Clinica I | 180000 | 18 | product development (legacy) |
| clinica2 | Clinica II | 200000 | 20 | product development (legacy) |
| clinica3 | Clinica III | 220000 | 22 | product development (legacy) |
| affari | Affari regolatori | 120000 | 18 | launch (legacy) |
| stabilita | Stabilità | 110000 | 16 | specialist reliability |
| licenze | Licensing | 100000 | 14 | partnership |
| lancio | Lancio globale | 280000 | 26 | own products |
| continuo | Processo continuo | 320000 | 28 | automation |
| piattaforma | Piattaforma | 360000 | 30 | parallel research |

## Concrete source findings
- coverage() checks hasGear/itemLevel globally; some inactive/unconnected equipment may count toward quality although actual QC capacity uses powered staffed rooms. Correct local service vs global unlocked knowledge; tests for removal, shutdown and second room. 
- capOf() counts shelves and freezers without connectivity/power checks. Distinguish installed storage from serviceable stock. Do not delete inventory on shutdown; block access or show overflow warning.
- scienceRate() awards 0.4/0.46 per week to unassigned scientists; staffed research uses globally highest LC-MS. labPace() gives concurrent projects shared/global equipment benefits; replace with finite room-local work allocation and explicit onboarding research path (do not create circular prerequisite).
- commerce() loops products multiplying shared market share by demand without conserving stock or production capacity. Replace with shared capacity and product-specific stock before adding new product catalog.
- gearNote() contains outdated descriptions; some listed objects (fill-sterile, vestizione) have no direct string reference in model outside catalog. Generic cost/placement still applies. Validate actual effect before deciding to retire. 
- Initial parcel 8×8 and hard room count caps restrict choices. Room layout depends on fixed anchors and parcel type; no general multi-room decorative object catalog. Rework build space and doors before expanding object count.
- Four materials api/solvent/eccipient/vials do not create real family-specific choices; vials capacity tied to freezers. Redesign into coarse supply classes, automatic procurement, separate cold storage when relevant. Preserve legacy stock and signed job material quantities.
- Current M1.2 contract categories vary reward/time/quality; production families remain tiers of one largely shared loop. New content needs distinctive service routes, bottlenecks and equipment interactions.

## C1.2 implementation delta
Existing IDs `scoperta`, `utilities`, `discovery`, `power`, `banco`, `lcms` retained. Research/energy access after one delivery independent of accumulated science; both room types permitted in foundation/logistics. Basic bench and one assigned scientist produce knowledge or one discovery/lead project, local analyzer boosts output. No new catalog entries. Later research stages and full unlock graph validation remain open.

M1.4a/b: shelf now passive 0 kW, same cost/capacity; unfiltered pilot speed candidate .85, pilot base quote 135k, specialist eligibility revised, new rush penalty fixed at quoted premium. No IDs removed.

### C2 welfare — nuovi ID nella candidata
| ID | Nome | Tipo | Stato |
|---|---|---|---|
| lounge | Sala relax | stanza 2×2 | candidata recuperata da #31 |
| canteen | Mensa | stanza 3×2 | candidata |
| divano | Divano | arredo 2 posti | candidata |
| caffe | Distributore di caffè | servizio 1 kW | candidata |
| tavolo-mensa | Tavolo con sedute | arredo 4 posti | candidata |
| bancone-mensa | Bancone ristoro | servizio 1 kW | candidata |

## M3.2c — Catalogo arredi di proprietà

| ID | Disponibilità | Posizione |
| --- | --- | --- |
| pianta-ulivo | iniziale, uffici e aree comuni | pavimento |
| carrello-ordine | iniziale, tutte le stanze | pavimento |
| stampa-botanica | commerciale, uffici e aree comuni | parete |
| lampada-ottone | commerciale, uffici e aree comuni | pavimento |
| libreria-bassa | formazione, uffici e aree comuni | pavimento |
| targa-qualita | gmp, tutte le stanze, bonus limitato alle aree idonee | parete |

## M3.3b.2 · Servizio di magazzino

Nessun nuovo ID o costo. Dopo la ricerca acquisti, in warehouse, scaffale serve il materiale assegnato (api, solvent, eccipient). Un transpallet locale riduce di tre passi il tempo equivalente di ogni tratta, senza cumulo per copie. Destinazioni pilot, plant e sterile. Un magazzino scollegato o sospeso perde il beneficio. Il carrello di rifornimento è un effetto visivo, senza slot o acquisto. [Dettagli](implementation/M3.3b.2.md).

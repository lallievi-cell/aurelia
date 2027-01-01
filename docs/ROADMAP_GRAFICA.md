# Pharma Campus Tycoon · Direzione grafica e passaggio di consegne

## Animazioni contestuali · 1 gennaio 2027

| Passaggio | Verifica visiva | Stato |
| --- | --- | --- |
| [ANIM.1](implementation/ANIM-1.md) | Accesso e uscita dalle sedute, presa di tazzina e pedina, sportelli e cassetti, cambio di incarico | Integrata con [#349](https://github.com/lallievi-cell/aurelia/pull/349) |
| [ANIM.2](implementation/ANIM-2.md) | Pacco nelle mani del corriere, lettore, passaggio dei carrelli, varco e armadietti, uscita di candidati e clienti con precedenza sugli addetti | Integrata con [#350](https://github.com/lallievi-cell/aurelia/pull/350) |
| [ANIM.3](implementation/ANIM-3.md) | Accessori e corporature vicino agli stipiti, ordini durante gli incroci e la seduta, pausa e rientro a 1× e 4×. | Integrata con [#351](https://github.com/lallievi-cell/aurelia/pull/351). Restano telefono fisico e modello di emergenza. |
| [ANIM.4](implementation/ANIM-4.md) | Scarpe in appoggio, rotazione di sguardo e bacino, busto in frenata, presa della poltrona e contatto con i tasti | Prove locali su 12 corporature e in Chromium. A 4× le scarpe scivolano ancora. |

**Proposta ANIM.5** · Partire dal difetto residuo a 4×. Confrontare 30 e 60 Hz nelle curve affollate con valigetta, kit e tuta, senza accorciare i percorsi o cambiare i tempi della simulazione. Mantenere come riferimento gli appoggi a 1× e 2× di ANIM.4.

### Direzione

[Scrivania della Direzione](implementation/ANIM-HQ.md) · Poltrona mobile, accesso laterale, alzata al cambio di incarico e cassetto fermo. Restano da verificare la fluidità su telefono fisico e, separatamente, le altre sedute del campus.

## Albero tecnologico · priorità prima di G3

[Roadmap TECH completa e prove di accettazione](ROADMAP_TECH.md) · [TECH.1 e TECH.2](implementation/TECH.1-2.md) insieme. [TECH.3](implementation/TECH.3.md) distingue panoramica, percorso e dettaglio. [TECH.4](implementation/TECH.4.md) aggiorna cornici, modelli sullo sfondo del nodo e simboli di stato. [TECH.5](implementation/TECH.5.md) aggiunge i percorsi interattivi e il ritorno all’obiettivo. [TECH.6](implementation/TECH.6.md) (online in `c1c806e`) mostra le anteprime, gli effetti e il prezzo di ogni sblocco separato dalla ricerca. [TECH.7](implementation/TECH.7.md) (online in `4019ac8`) aggiunge animazioni una tantum, suoni e conferme compatte con pulsanti rapidi. [TECH.8](implementation/TECH.8.md) chiude prestazioni, scalabilità a 75 tecnologie, recupero e misuratore `?prestazioni=1` (collaudo fisico aperto). Il percorso gestionale UX8 resta separato.

## Ciclo G3 · Riviera Naturale (completato lato software — [collaudo G3.6](implementation/G3.6.md))

Audit e piano `G3.0 → G3.6` completati in [ROADMAP_RIVIERA_G3.md](ROADMAP_RIVIERA_G3.md): costa organica, micro-rilievi e acqua senza trattini periodici (`G3.1`), nuova viabilità con **3 rotonde alberate percorribili** (`G3.2`), boschi mediterranei scolpiti in Blender (`G3.3`), borgo sfalsato/lungolago/Belvedere (`G3.4`), isolotti scolpiti in Blender e prati mediterranei (`G3.5`), collaudo globale finale su 4 rotazioni, memoria e salvataggi (`G3.6`). Bilancio `G2.8 → G3`: **`266` call / `192.481` tri** (`−3` call / **`−24.779` tri, `−11,4%`**) su `32×24` desktop; resta aperto il solo test fisico via `?prestazioni=1`.


## Secondo ciclo grafico G2 · 30 dicembre 2026

**Decisione di Luca.** Chiudere con B19 il ciclo dedicato ai comportamenti e ripartire da una valutazione visiva del gioco. G2.0–G2.12 è il piano approvato. [G2.0](implementation/G2.0.md) completato su M5b.1. [G2.1](implementation/G2.1.md) su personaggi e ritratti integrata con [#307](https://github.com/lallievi-cell/aurelia/pull/307). [G2.2](implementation/G2.2.md) su falcata, appoggio e sguardo integrata con [#310](https://github.com/lallievi-cell/aurelia/pull/310). [G2.3](implementation/G2.3.md) copre architettura e anteprime delle 31 stanze, integrata con [#312](https://github.com/lallievi-cell/aurelia/pull/312). [G2.4](implementation/G2.4.md) riguarda finiture e stati dell’intero catalogo, oltre ai nove strumenti prioritari, integrata con [#314](https://github.com/lallievi-cell/aurelia/pull/314). [G2.5](implementation/G2.5.md) copre i gesti del personale e l’accesso agli strumenti, integrata con [#315](https://github.com/lallievi-cell/aurelia/pull/315). [G2.6](implementation/G2.6.md) include corridoi, spazi comuni, 56 decorazioni e continuità del personale al rientro, integrata con [#316](https://github.com/lallievi-cell/aurelia/pull/316). [G2.7](implementation/G2.7.md) differenzia i livelli di stanze e attrezzature sulla mappa e nelle anteprime, integrata con [#317](https://github.com/lallievi-cell/aurelia/pull/317). [G2.8](implementation/G2.8.md) rinnova Riviera e l’acquisto dei terreni sulle due mappe, integrata con [#318](https://github.com/lallievi-cell/aurelia/pull/318). [G2.9](implementation/G2.9.md) riguarda luce, materiali, appoggio del personale e segnali sugli strumenti, integrata con [#319](https://github.com/lallievi-cell/aurelia/pull/319). [G2.10](implementation/G2.10.md) copre telecamera, gesti, inseguimento e inquadrature di costruzione, integrata con [#320](https://github.com/lallievi-cell/aurelia/pull/320). [G2.11](implementation/G2.11.md) allinea le anteprime dal progetto alla stanza costruita e dal singolo sblocco allo strumento installato, integrata con [#321](https://github.com/lallievi-cell/aurelia/pull/321). [G2.12](implementation/G2.12.md) riduce il lavoro su edifici, scenario, personale e cataloghi. Il confronto software è disponibile. Per chiudere G2 rimangono il collaudo su GPU fisiche e una sessione prolungata. Le sigle storiche G2a e G2b più sotto descrivono invece i primi interventi sul parco del 26 dicembre.

**Alla chiusura di B19.** 30 tipi di stanza, 99 tipi di attrezzatura, 136 combinazioni di ingombro misurate e 54 decorazioni. La presenza di componenti Blender indica la copertura del catalogo. Il giudizio sulla qualità richiede di guardare i modelli in partita. Aggiornare le quantità quando il [piano gameplay](PIANO_INTEGRAZIONE_V31.md) introduce nuove voci, conservando il riferimento iniziale per i confronti.

**Dopo [M5b.1](implementation/M5b.1.md) · e08c26f.** Il [censimento G2.0](implementation/G2.0-catalogo.md) comprende 31 tipi di stanza, 102 attrezzature, 139 configurazioni, 56 decori e supporti e 51 tecnologie. Ripetere le [106 inquadrature](art/g20/G2.0-misure.csv) a parità di camera. In G2.1 il confronto sui [cinque profili](art/g21/lineup.webp) e sulle [prese](art/g21/postazioni.webp) conserva scheletro e traiettorie. Includere il test dei contatti nelle modifiche successive. Per G2.2 vedere [passo](art/g22/passo.webp) e [curva](art/g22/curva.webp) insieme al [confronto con le misure G2.0](implementation/G2.2.md). In G2.3 confrontare il [Locale pilota vuoto](art/g23/pilot-empty.webp) e il [Laboratorio QC arredato](art/g23/qc-room.webp). G2.4 confronta 139 configurazioni, [quattro stati](art/g24/reattore-states.webp), sei strumenti della prima consegna e tre di rete e manutenzione. Aggiornate le immagini precalcolate del QC. In G2.5 vedere il [censimento dei 102 modelli](implementation/G2.5-famiglie.md), il [portacampioni](art/g25/portacampioni.webp) e il [filtro in linea](art/g25/filtro-pilota.webp). Undici postazioni hanno contatti misurati. Altre 77 usano gesti condivisi, 14 hanno regole di servizio, seduta o visita. Ricontrollare il passaggio accanto ai sedili e alle decorazioni in G2.6.

### Ordine di lavoro e prove di accettazione

| Tappa | Ambito | Cosa fare e come giudicare il risultato |
| --- | --- | --- |
| G2.0 | [Audit visivo completato](implementation/G2.0.md) | Preparare partite di riferimento all'ingresso, a metà partita e con campus affollato. Riprendere lo stesso salvataggio a tre distanze, nelle quattro rotazioni e in verticale. Confrontare con riferimenti commerciali per proporzioni, lettura e movimento. Per ogni difetto registrare immagine, come riprodurlo, frequenza, impatto e priorità. Definire il primo gruppo di interventi e le misure di partenza. |
| G2.1 | [Personaggi di seconda generazione · modello e schede verificati](implementation/G2.1.md) | Rivedere anatomia stilizzata, proporzioni, raccordo spalla e braccio, mani, capelli, lineamenti, abiti e varietà fisica. Confrontare più persone nella stessa divisa, frontali, di profilo e nella visuale normale. Allineare i ritratti. Prima di accorciare o allungare arti provare presa, seduta, saluto e camminata anche con gli accessori. |
| G2.2 | Movimento | Curare anticipazione, peso, appoggi dei piedi, sguardo ed espressioni. Raccordare cammino, curva, arresto, attesa, attività e ripartenza. Misurare scivolamenti e salti durante interruzioni, cambio di velocità, pausa e ripresa. Confrontare modello principale e semplificato, anche con movimento ridotto. |
| G2.3 | [Architettura delle stanze](implementation/G2.3.md) | Rivedere le 31 tipologie censite in G2.0 per famiglie. Distinguere le stanze già da vuote tramite pavimenti, pareti, porte, finestre, raccordi e dettagli fissi. Provare dimensioni minime e massime, ingressi sui quattro lati, pareti abbassate e stanze confinanti. Lasciare visibili persone e comandi. |
| G2.4 | [Strumenti](implementation/G2.4.md) | Ripassare i 102 tipi per priorità emersa in G2.0. Migliorare sagoma, geometrie, materiali, accessori e parti mobili. Per ciascuno confrontare spento, pronto, attivo e bloccato. Ricontrollare ingombri, collocamento, animazioni estreme e costi di disegno. |
| G2.5 | [Persone e strumenti](implementation/G2.5.md) | Per ogni famiglia di postazioni registrare accessi, punti per mani e sguardo, oggetti impugnati e gesti di lavoro. Provare arrivo, uso, assistenza, interruzione e uscita in quattro orientamenti, con corporature diverse. Documentare le postazioni che usano ancora la posa generica. |
| G2.6 | [Corridoi, spazi comuni e decorazioni](implementation/G2.6.md) | Conservare posa e camera al cambio di scheda. Rivedere pavimentazione, snodi, porte, segnaletica, sedute e 56 decori e supporti. Verificare che arredi fissi e acquistati rispettino passaggi, capienza, visibilità e selezione anche negli incroci affollati. |
| G2.7 | [Progressione visiva](implementation/G2.7.md) | Dare a ciascun livello esistente di stanze e strumenti differenze leggibili nelle strutture, finiture e parti funzionali. Confrontare prima e dopo dalla stessa camera, incluse espansione, rotazione e ricarica. Evitare tetti sopra gli interni. Mostrare soltanto miglioramenti effettivamente ottenuti. |
| [G2.8](implementation/G2.8.md) | Scenario esterno | Riprendere la [Riviera](ROADMAP_MONDO.md) con vegetazione, edifici, costa, traffico, percorsi e vita ambientale. Controllare bordi, continuità del paesaggio e orientamento sulle due mappe. Provare acquisto di un lotto e vista lontana senza interferenze con i tocchi. |
| [G2.9](implementation/G2.9.md) | Luce, materiali ed effetti | Calibrare colore, ombre di contatto, riflessi e segnali di attività. Confrontare primi piani e panoramiche con e senza ombre, vetri e metalli adiacenti, locali pieni e vuoti. Scartare effetti che coprono persone, peggiorano la lettura o sforano il costo stabilito. |
| [G2.10](implementation/G2.10.md) | Telecamera e regia | Rifinire zoom, rotazione, inseguimento, costruzione, ampliamenti e momenti importanti. Verificare ancoraggio del pizzico, interruzione manuale, cambio di orientamento e movimento ridotto. Un evento non deve sottrarre il controllo durante una costruzione. |
| [G2.11](implementation/G2.11.md) | Anteprime in tutta l'app | Verifica trasversale di negozio, collocamento, mappa, schede, livelli, ricerca e albero tecnologie, nodo e singolo sblocco inclusi. Allineare modelli, varianti, icone, inquadratura e luce. Rigenerare le immagini statiche obsolete, compresi i sette PNG QC se cambiano i relativi modelli. |
| [G2.12](implementation/G2.12.md) | Ottimizzazione e collaudo | **Prova software eseguita, prova fisica aperta.** Ripetere G2.0 su desktop e telefoni fisici, includendo il Pixel 10 Pro se disponibile. Misurare tempi mediani e 95° percentile dei fotogrammi, memoria, chiamate di disegno, triangoli, caricamento e stabilità nelle sessioni lunghe. Distinguere sempre emulazione e GPU reale. Documentare regressioni e limiti rimasti prima di chiudere. |

### Metodo comune e lavoro in parallelo

- Ogni tappa ampia si divide per ambiente o famiglia. Tenere un elenco di elementi verificati e ancora da rivedere. Allegare prima e dopo a camera e salvataggio equivalenti, uno spezzone in movimento se cambia il gesto e almeno una vista alla distanza di gioco.
- Correggere insieme ai modelli stanze, anteprime e interazioni interessate. Misurare il costo delle modifiche fin dal primo confronto. G2.11 e G2.12 completano i controlli trasversali. Conservare generatori Blender, prove riproducibili, compatibilità dei salvataggi e la qualità su schermi piccoli.
- **Due chat.** La grafica segue questa pagina. Il gameplay segue la [roadmap principale](ROADMAP.md) e il [protocollo per i file condivisi](PIANO_INTEGRAZIONE_V31.md#4-protocollo-multi-ai-e-matrice-di-proprietà-file). Dopo M6.0 e [UX8.0](implementation/UX8.0.md), la correzione [R1 #309](https://github.com/lallievi-cell/aurelia/pull/309) e UX8.1 restano alla chat gameplay. Riallineare i rami dopo ciascun merge. Concordare in sequenza le modifiche a catalogo, modello, scena, componenti comuni, file generati e stato di sviluppo.
- Usare rami distinti, leggere le PR aperte e confrontare con main prima di integrare. Per ogni stanza o strumento aggiunto dal gameplay, registrare ID, stati, ingombri e anteprime da verificare. Ricontrollare il risultato combinato. Continuare sulle parti indipendenti durante le Actions e indicare come pubblicato solo un deploy riuscito.

## Piano Blender B1–B14 · 29 dicembre 2026

**Decisione di Luca.** Riprendere la Cella frigo dopo WG9. Subito dopo la cella viene la revisione del personale **B1-P**, prima di Quarantena e Spedizioni. Dopo la prima revisione, Luca ha approvato **B1-P2** per distinguere meglio i dipendenti a colpo d’occhio, prima di B2. La revisione **B1-P3** approfondisce espressività e contatto delle mani. Le due foto del 29 dicembre restano il riferimento per i difetti da correggere. Per il lavoro sugli esterni vedere anche la [roadmap del mondo](ROADMAP_MONDO.md). Le attività [UI](ROADMAP_INTERFACCIA.md) e i test su telefono rimangono tracciati separatamente. Per versione giocabile, prove e prossimo intervento consultare lo [stato di sviluppo](DEVELOPMENT_STATUS.md).

**Avanzamento B19 · 30 dicembre 2026.** [B19](#b19--pausa-in-caffetteria) segue la pausa dalla richiesta al banco fino al rientro. [B18](#b18--il-turno-di-colloquio) alterna i due candidati della rosa e aggiunge l'attesa in Ufficio personale. [B17](#b17--accoglienza-e-consegne) segue l’arrivo di candidati, clienti e corrieri in tre reparti. [B16](#b16--incroci-e-precedenze) migliora l'incrocio tra colleghi, i tempi di passaggio alle porte e gli arrivi in gruppo. [B15](#b15--personalità-e-vita-di-reparto) aggiunge scelte legate a energia e compagnia, uso degli arredi nelle visite libere, conversazioni a tre e scambi al banco. Il catalogo conta 99 tipi di attrezzatura e 54 decorazioni con componenti Blender. B14 migliora illuminazione, visibilità degli oggetti e costo di rendering sulla mappa. Resta da verificare la fluidità su telefono fisico. [Confronti B14](#b14--luce-e-leggibilità-del-campus) · [Interazioni B13.2](#b132--colleghi-attese-e-comandi-di-reparto) · [Stato delle pubblicazioni](DEVELOPMENT_STATUS.md)

**Verifica a ogni tappa.** Oltre ai modelli, rivedere la stanza vuota e arredata. Confrontare mappa, negozio, collocamento, scheda dello strumento installato a ogni livello, ricerca, nodo e scheda dell’albero con i singoli sblocchi. Verificare anche la variante selezionata e i cambi di livello senza chiudere la scheda. Per il QC confrontare i sette PNG del negozio con i modelli correnti e rigenerarli con `scripts/qc-catalog.mjs` quando cambia la resa.

### Inventario di partenza

Con WG9 (413800f) la mappa e le anteprime arredate coprono tutti e 30 i tipi di stanza. Si contano **99 tipi di attrezzatura**, con **136** combinazioni di ingombro misurate, livelli e varianti inclusi. In **32** tipi c'è lavoro Blender (18 moduli principali e 14 interventi di dettaglio). Gli altri 67 hanno già una rappresentazione Three.js. Questo conteggio indica solo se c'è un contributo Blender, senza valutare la qualità del modello completo.

| Stanza | Attrezzature con parti Blender al termine di B1 |
| --- | --- |
| Direzione, Locale pilota, Laboratorio QC | 3/3, 5/5, 7/7 |
| Impianto GMP, Laboratorio di ricerca, Magazzino | 6/6, 5/5, 5/5 |
| Suite sterile | 1/5, il bioreattore |
| Cella frigo | 2/2, freezer e allarme |
| **Totale** | **34/99**, restano **65** tipi su cui intervenire da B2 a B10 |

A parte vanno contati gli arredi fissi personalizzati delle sei stanze già trattate prima di B1 e le **54 decorazioni acquistabili**. Hanno già componenti Blender le 11 a pavimento e 24 delle 43 a parete. Restano 19 decorazioni a parete. Evitare doppi conteggi quando un arredo compare anche in anteprima. I numeri sono una fotografia del catalogo del 29 dicembre, da ricontrollare se il gameplay cambia.

### Ordine di lavoro

| Tappa | Ambito | Cosa deve risultare evidente giocando |
| --- | --- | --- |
| B1 | Cella frigo · 2 strumenti | Freezer e allarme, pareti isolanti e pavimento. Distinguere il livello della macchina, le scorte di campus, la capacità disponibile e la protezione anche quando manca corrente. |
| **B1-P** | **Corpi e animazioni del personale** | Spalle raccordate alle maniche, busti e bacini diversi, mani che afferrano gli oggetti, ginocchia e scarpe leggibili. Verificare appoggi, peso, conversazione, lavoro e attese nelle stesse pose di WG9, poi nel campus. |
| **B1-P2** | **Silhouette, abiti, gesti e andature** | Rendere riconoscibili le quattro tenute da campus e tre modi di camminare, verificare gli appoggi e la presa sugli oggetti. Confrontare anche tre persone in polo e alla stessa velocità. |
| **B1-P3** | **Volti, spalle e mani** | Distinguere il turno di parola, l'ascolto e la fatica senza indicatori. Vedere una spalla che accompagna il saluto e il pollice che si oppone alle dita quando regge un oggetto. |
| B2 | Quarantena e Spedizioni · 4 strumenti | Distinguere a colpo d’occhio merce in attesa, controllo e uscita. Verificare raccordi con il Magazzino e le baie a stanza piena. |
| B3 | Suite sterile e Spogliatoio · 6 mancanti | Completare le quattro macchine intorno al bioreattore e le due postazioni dello spogliatoio. Curare soglie, cambio divisa e percorsi. |
| B4 | Confezionamento e Stabilità · 5 | Rendere riconoscibili linea e armadi, attività e arresto. Lasciare visibili operatori e prodotti anche nei locali piccoli. |
| B5 | Prototipazione, Sviluppo prodotti, Preclinico · 8 | Dare ai tre locali sagome e materiali diversi. Distinguere banchi, attrezzature di prova e freezer campioni. |
| B6 | Unità cliniche fase I e fase II/III · 9 | Dare identità distinta ai due reparti e mantenere accessibili posti, monitor e passaggi. |
| B7 | Centralina, Acque, Officina · 9 | Rendere leggibili alimentazione, interruzione e manutenzione da più lati senza coprire i comandi. |
| B8 | Affari regolatori, Ufficio personale, Sala incontri · 6 | Postazioni e sedute specifiche per pratiche, colloqui e riunioni. Coordinare oggetti e pose. |
| B9 | Mensa, Aula di formazione, Sala relax · 12 | Rendere riconoscibili servizio, lezione e pausa. Verificare tavoli, file, sedute e affollamento. |
| B10 | Caffetteria, Centro benessere, Sala giochi · 6 | Dare ai tre spazi una gestualità e arredi distinti dagli ambienti di B9. |
| B11 | Decorazioni e arredi ambientali | Completare le 19 decorazioni a parete rimaste e controllare tutte le 54 con muri abbassati, porte, finestre, rotazioni e anteprime. Rivedere gli arredi fissi. |
| B12 | Secondo passaggio sulle prime stanze | Sei ambienti rivisti da vuoti e arredati. Quindici modelli rielaborati e sedici rifiniti. Controllare le anteprime anche nelle tecnologie. |
| B13 | Comportamento e animazioni del personale | Distinguere personale libero, in attesa e al lavoro. Collegare mani, sguardo e appoggi ai punti di lavoro. Controllare arrivo, utilizzo, interruzione e uscita nelle quattro rotazioni. |
| B14 | Rifinitura artistica globale e prestazioni | Luce, appoggi, pareti, prati e raggruppamento della griglia verificati in Chromium. [Dati e prove](#b14--luce-e-leggibilità-del-campus). Resta il collaudo su dispositivo fisico. |
| B15 | Personalità e vita di reparto | Usare sedute e finestre reali, reagire ai colleghi e distinguere i tempi di attesa da quelli di lavoro. |
| B16 | Incroci e precedenze | Tenere la destra nei corridoi, dare spazio a chi esce, lasciare libero l'ingresso e salutarsi di passaggio. |
| B17 | Accoglienza e consegne | Seguire le visite dal corridoio al banco, vedere l’invito a sedersi e riconoscere il candidato dopo l’assunzione. |
| B18 | Il turno di colloquio | Accogliere la rosa al completo e vedere chi aspetta, chi viene chiamato e quando la scrivania torna libera. |
| B19 | Pausa in Caffetteria | Seguire la richiesta, la preparazione, la tazzina che passa di mano e la scelta di un posto libero. Lasciare la precedenza alle pause programmate. |

### Criteri comuni a ogni tappa

- Partire dal catalogo e dai salvataggi esistenti. Conservare generatori Blender, materiali, modelli per livello e accessori, segnali di attività e animazioni. Registrare eventuali cambiamenti di regole o migrazioni separatamente.
- Controllare anteprima di acquisto e stanza in partita, vuota e arredata. Verificare tutte le rotazioni, spostamento e selezione, ingressi liberi, ingombri, decorazioni e leggibilità degli indicatori anche da spenti. Provare gli ampliamenti senza tetto che copre gli interni.
- Ripetere confronto prima/dopo con stessa camera e partita, desktop e touch. Registrare prove automatiche e limiti delle misure, distinguendo emulazione e dispositivo reale. Pubblicare con controlli attivi, lavorando sulla tappa successiva mentre girano le verifiche. Confermare la messa online solo dopo il deploy.

## Storico · priorità del 27 dicembre 2026

Il 27 dicembre Luca aveva messo in pausa la Cella frigo e i nuovi modelli 3D per rivedere lo stile, la leggibilità e le interazioni su telefono. Seguire la [roadmap dell’interfaccia](ROADMAP_INTERFACCIA.md) e il [passaggio di consegne](DEVELOPMENT_STATUS.md) prima di riprendere Blender. UI1 copre il campus e la navigazione. Il prossimo percorso è la gestione di una stanza dalla scelta all’attivazione.

## Mandato di Luca, 26 dicembre 2026

Migliorare la lettura del campus con modelli originali Blender. Conservare il lavoro di gameplay v3.1. Ogni pacchetto deve mostrare un vantaggio in gioco, con inquadratura e salvataggio equivalenti su desktop e telefono. Scartare le modifiche peggiorative. Conservare generatori, procedura, risultati, problemi e prossimo passo nel repo.

## G0 → G2a · Parco e lotti

Base 5dadd7d. La tinta dell'erba viene moltiplicata per un secondo verde saturo nei lotti. Si perdono le differenze fra parcelle. La panoramica inquadra i bordi del piano. Le chiome sono sfere sovrapposte o coni ripetuti e gli alberi lontani perdono il contatto col terreno oltre il frustum delle ombre.

Scelta giocatore da tutelare — riconoscere e scegliere un lotto libero, leggere il confine e orientarsi. Nessuna modifica alle regole, alla UI, ai cataloghi, alla persistenza o ai costi. Nessuna migrazione. Conservare il terreno procedurale, le due dimensioni di mappa e i corridoi per veicoli. Nessuna decorazione deve catturare il puntatore. Verificare anche la modalità senza ombre dinamiche, la rimozione dei giardini, lo zoom e il ritorno alla vista campus. Limite 12 batch per gruppo, confrontare triangoli, chiamate e schermate prima di promuovere la revisione.

### Evidenza confrontabile

Stessa nuova partita in pausa, preset balanced, Chromium con SwiftShader a DPR 1. Stessa posizione della camera (zoom 26 alla partenza). Su desktop la versione precedente è sopra, su mobile a sinistra. La vista completa si apre con Panoramica terreni. I file documentali restano fuori dal bundle Pages.

- [Panoramica desktop](art/g2a/1366map.webp) · [Ingresso desktop](art/g2a/1366start.webp)
- [Panoramica telefono](art/g2a/390map.webp) · [Ingresso telefono](art/g2a/390start.webp)

| Vista | Triangoli prima → dopo | Chiamate prima → dopo |
|---|---:|---:|
| Ingresso 1366×768 | 160384 → 148334 | 288 → 292 |
| Ingresso 390×844 | 149362 → 137312 | 228 → 232 |
| Panoramica entrambi | 177384 → 165334 | 451 → 455 |

Le nuove chiome lasciano visibili i contorni del viale e le ombre ancorano il tronco. L'erba sfalciata separa le aree acquistabili dal pavimento chiaro. Una sponda stilizzata con acqua e terminali stradali arrotondati sostituisce il bordo del piano. È una scelta grafica reversibile, senza effetti sulla logistica. Le ombre di contatto girano anche senza shadow map. Conservato il rig di illuminazione globale per evitare di cambiare l'aspetto delle stanze senza confronti dedicati.

Verificati anche 1280×800 e assenza di overflow orizzontale nelle nuove catture. Metriche dal dataset renderStats del canvas. Le chiamate aggiuntive sono un costo da sorvegliare. Restano da verificare FPS su dispositivo reale, resa a ombre disattivate e leggibilità dei cartelli a zoom massimo. In verticale la costa laterale esce dall'inquadratura in panoramica. La griglia giocabile rimane visibile.

### Come riprodurre o modificare

Dalla radice con Blender 4.3.2 eseguire il comando seguente.

```sh
blender -b -t 1 -P tools/blender/campus_grove.py -- --save
```

La fonte modificabile è [campus_grove.py](../tools/blender/campus_grove.py). Il comando ricrea anche campus-grove.blend locale per ispezione. Riportare nel generatore le modifiche fatte manualmente prima di rigenerare. Senza gli ultimi due argomenti si ottiene solo [grove.generated.ts](../src/tycoon/art/grove.generated.ts), con vertici indicizzati in millesimi, Y verticale e valori di luce. Due esecuzioni hanno dato output identico. Nessuna dipendenza da Blender nel browser. I personaggi continuano a usare il loro GLB.

- [park.ts](../src/tycoon/art/park.ts) gestisce geometrie, ombre e sponda. Le geometrie appartengono al gruppo per consentire lo smaltimento.
- [landscape.ts](../src/tycoon/art/landscape.ts) controlla palette, istanze e posizioni. Le chiome dei giardini interni devono restare nel tile. Un primo test ha rilevato un'ombra sul parcheggio legacy, corretta ampliando il margine.
- [threeCampus.ts](../src/tycoon/threeCampus.ts) integra ambiente e ripetizione del prato. Cambi qui vanno coordinati con ogni altra AI. Tinte in parcelLandscape.ts e textures3d.ts.
- [Test](../scripts/aurelia-starter-art.test.mjs) per coordinate, indici, appoggio del parco, ingombri e numero di batch. Nessun equipment o decoro da catalogo è cambiato.

```sh
node --experimental-strip-types --test scripts/aurelia-{engine,campus-layout,starter-art,interiors,production-art,staff-glb}.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
npm run typecheck
npm run build:dev
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080
```

Con il server attivo, ripetere i due smoke di .github/workflows/pages.yml e le due catture su ogni viewport. Se cambia la resa, confrontare con il genitore reale della PR. Nessuna nuova versione è online finché build e deploy Pages del merge non hanno successo.

## Sequenza grafica · stato al 26 dicembre

1. **G1b e G2b** — pubblicati. Ingresso, viale, fondazione e ombre delle sedute. Confrontare interni, esterni e zoom ravvicinato. Eliminare eventuali dettagli che nascondono porte e operatori.
2. **G3** — pilota G3a, corridoi G3b, Direzione G3c. QC G3d e correzione della parete HQ. Ripresa con G4. Verificare pianta libera, rotazioni e passaggio di livello senza tetto visibile.
3. **G4** — partire dal bioreattore, verificare i tre livelli, macchina ferma, attiva e guasta. Solo dopo il confronto estendere alle altre famiglie. Aggiornare ingombri e anteprime.
4. **G5** — oggetti e decori, ombre di appoggio e posizionamento libero.
5. **G6–G7** — corpi e abiti del cast, pose in movimento e interazioni con strumenti e arredi. Preservare selezione e animazioni.
6. **G8** — anteprime arredate riconoscibili e coerenti con il contenuto effettivo.
7. **G9** — profili, LOD e prestazioni misurate su hardware. Verifiche mobile già a ogni pacchetto.

Per riprendere, leggere AGENTS.project.md, DEVELOPMENT_STATUS.md e PIANO_INTEGRAZIONE_V31.md. Verificare main, PR aperte e ultimo deploy. Questo filone affianca M5b.1. Concordare la proprietà di threeCampus.ts e non sovrascrivere cambi concorrenti. Aggiornare qui evidenze e passaggio di consegne prima del merge.

## G1b / G2b · Ingresso, luce e spazi pedonali

Base 8fc75f6. Preservare selezione del terreno, segnaletica, salvataggi, transito e griglia su entrambe le mappe. Solo grafica, nessuna migrazione o regola nuova. L'ingresso deve essere riconoscibile anche in verticale, distinguere il percorso pedonale dall'area edificabile e conservare la visibilità di personale e mobili in Direzione. Confrontare inquadrature fisse su desktop e touch. Restare nei limiti del livello precedente per triangoli e draw dell'ingresso e nei 12 batch per il parco. Confrontare anche il costo della panoramica. Scartare la nuova luce se riduce il contrasto degli interni.

### Confronti G1b / G2b

| Scena | Desktop 1280×800, prima sopra | Telefono 390×844, prima a sinistra |
|---|---|---|
| Portineria | [Vista strada](art/g2b/1280-gate.webp) | [Vista strada](art/g2b/390-gate.webp) |
| Viale | [Arredi](art/g2b/1280-avenue.webp) | [Arredi](art/g2b/390-avenue.webp) |
| Direzione | [Luce interna](art/g2b/1280-hq.webp) | [Luce interna](art/g2b/390-hq.webp) |

Sorgente modificabile in [campus_gate.py](../tools/blender/campus_gate.py). Il modello di portineria comprende pensilina, stemma in rilievo, vetri, listelli, lettore e supporto dell'insegna. L'insegna resta una texture generata nel browser. La sbarra e le aiuole restano istanze in [exteriorArchitecture.ts](../src/tycoon/art/exteriorArchitecture.ts). Le due esecuzioni di Blender 4.3.2 hanno prodotto lo stesso file TypeScript. La prima prova copriva il vetro laterale con un montante, corretto nel generatore. Conservare il passaggio e la profondità di 1,36 unità fra lotto e carreggiata.

```sh
blender -b -t 1 -P tools/blender/campus_gate.py -- --save
node --experimental-strip-types --test scripts/aurelia-starter-art.test.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# In un altro terminale con Playwright Chromium disponibile
node scripts/park-views.mjs test-results/park
```

L'opzione --save scrive anche campus-gate.blend per ispezione locale. Committare il generatore e gate.generated.ts. La sonda Playwright espone la camera solo nella pagina di test tramite intercettazione del bundle. Se Vite cambia la stringa this.camera.lookAt(this.camTarget), aggiornare la sonda. Per ripetere la base usare lo stesso script sulla build 8fc75f6. Confermare le tre viste anche dopo ogni modifica alla direzione della luce.

- **G1b** — il sole arriva di lato rispetto alla camera iniziale. Regolate luce diffusa e controluce mantenendo invariati risoluzione e intervalli delle ombre. La proiezione dinamica resta limitata all'area costruita. Le ombre di contatto restano attive anche oltre. La Direzione mostra ora ombre leggibili ai piedi degli operatori. Non ancora valutati FPS reali o tutte le condizioni di luce su un campus saturo.
- **G2b** — [landscape.ts](../src/tycoon/art/landscape.ts) aggiunge giunti e bordi ai marciapiedi, stendardi ai lampioni e ombre sotto panchine, fioriere e pali. Ridotti i segmenti delle piccole sfere di arbusti e fiori. Restano 10 batch per il perimetro e 9 per i giardini iniziali.
- **Misure** — ingresso isolato senza testo DOM da 4060 a 3198 triangoli, 8 mesh dopo il raggruppamento. In panoramica balanced su Chromium SwiftShader da 165334 a 160750 triangoli e da 455 a 449 chiamate. Primo fotogramma stabile su telefono da 137312 a 133590 triangoli a 232 chiamate. Inquadratura ravvicinata della Direzione su desktop da 189 a 190 chiamate. Nessuna stima di FPS ricavata da questi numeri.
- **Ripresa** — prossima fase grafica G3a. Sperimentare sul laboratorio pilota una cornice modulare e un accesso riconoscibile dal corridoio. Validare prima la pianta minima e una ampliata, tutte le rotazioni, battente, personaggi, selezione, anteprima e compatibilità di salvataggio. Lasciare libere griglia e visuale interna. Coordinare eventuali interventi in threeCampus.ts con il filone gestionale M5b.1, ancora distinto da questa roadmap.

## G3a · Locale pilota e raccordo con il corridoio

Base 0b42e6e, 26 dicembre 2026. La porta deve rimanere individuabile anche quando la parete frontale si abbassa. Rendere il laboratorio riconoscibile dal viale e dall'interno. Mantenere il passaggio libero di 1,30 unità, la geometria adattabile alle dimensioni della stanza e la selezione del personale. Non aggiungere coperture. Nessuna modifica alle regole, alle collisioni, al catalogo, all'interfaccia o ai salvataggi. L'anteprima arredata deve usare le stesse finiture. Le sovrapposizioni di diagnosi conservano la base neutra.

Prova prima e dopo su 3×2 al livello 1 e dopo il ridimensionamento a 4×3 al livello 3. Quattro diagonali su schermo desktop e verticale, controlli per porte sui quattro lati, pareti nascoste, assenza di ostacoli e costo di rendering. Evitare nuovi disegni per ogni pannello.

### Evidenze e decisioni

Confronti su una partita locale in pausa con reattore da banco, cappa, operatore e corridoio a ovest. Il menu e la camera usano il bundle Pages. La sonda crea partite di prova in un browser isolato e assegna GMP di base per allestire il laboratorio. La geometria della finestra è generata da Blender, mentre pareti, soglia e finiture vengono adattate alle dimensioni nel renderer.

| Situazione | Desktop, prima sopra | Telefono, prima a sinistra |
|---|---|---|
| 3×2 · livello 1 | [Vetro e porta](art/g3a/1280-0-1.webp) | [Soglia a parete abbassata](art/g3a/390-0-2.webp) |
| 4×3 · livello 3 | [Dopo ampliamento](art/g3a/1280-1-2.webp) | [Dopo ampliamento](art/g3a/390-1-1.webp) |

- [Miniatura del catalogo](art/g3a/catalog-pilot.png) catturata dal pannello di costruzione in verticale. Resta un esempio con tre macchine. Il posizionamento e la dotazione del giocatore restano indipendenti.
- [roomEnvelope.ts](../src/tycoon/art/roomEnvelope.ts) adatta la finestra alle campate larghe almeno 1,15. I pannelli stretti rimangono pieni. Finestra, traversa e illuminazione dei livelli superiori appartengono alla parte retrattile della parete. I piedritti bassi e la soglia bordata restano quando la camera la nasconde. Il varco mantiene 1,30 unità di luce. Nessun tetto o elemento sospeso.
- [wallBatch.ts](../src/tycoon/art/wallBatch.ts) riusa normali, vertici delle singole facce e materiale del telaio. Il primo prototipo superava il limite di 310000 byte. Dopo l'indicizzazione e la semplificazione dei profili secondari il test M7.4b rileva 301168 byte, 20 mesh, quattro materiali e 5436 triangoli contro 11328 dell'involucro precedente. La misura riguarda solo le pareti del caso di riferimento. Il limite di memoria è rimasto invariato.
- [pilotStripe.ts](../src/tycoon/art/pilotStripe.ts) realizza un angolo continuo orientato lontano dalla parete della porta. [threeCampus.ts](../src/tycoon/threeCampus.ts) e [roomPreviewAsset.ts](../src/tycoon/art/roomPreviewAsset.ts) condividono segnaletica e resina di [textures3d.ts](../src/tycoon/textures3d.ts). Nessuna nuova texture per dimensione. La striscia compare in vista normale e in catalogo.
- Sul campione desktop 4×3 vista 2, da 303932 triangoli e 476 chiamate a 295512 e 471. Rendering software Chromium, nessuna misura di FPS su dispositivi fisici. Le 16 viste 3D sono state confrontate fra le due versioni. Il test geometrico separato copre N, E, S e W anche con porte decentrate.

### Riproduzione

```sh
blender -b -t 1 --python-exit-code 1 -P tools/blender/pilot_window.py -- --save
node --experimental-strip-types --test scripts/aurelia-starter-art.test.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# Da un secondo terminale, con Chromium Playwright installato
node scripts/pilot-views.mjs test-results/pilot
```

[Generatore](../tools/blender/pilot_window.py) provato due volte con Blender 4.3.2. Il file [pilotWindow.generated.ts](../src/tycoon/art/pilotWindow.generated.ts) deve risultare identico. Il file locale pilot-window.blend è opzionale. Conservare una faccia per tinta e vertici separati sugli spigoli rigidi. Il codice corregge le normali dopo lo stiramento lungo X. La [sonda](../scripts/pilot-views.mjs) usa i comandi del modello per costruire, ridimensionare e potenziare. Intercetta il JS nel browser di prova per fissare la camera. Se cambia la minificazione di Vite, verificare il riferimento lookAt come in G2b. Per il confronto con la base eseguire la sonda sulla build di 0b42e6e. I nomi delle catture indicano larghezza, variante 0 o 1 e rotazione 0–3.

Verificata la selezione dell'operatore dalla testa nelle 16 combinazioni di variante, rotazione e schermo. La scheda ha restituito l'identificativo atteso in tutti i casi. Resta da controllare il comportamento in un campus affollato su telefono reale.

## G3b e G3c · Corridoi e Direzione

Decisione del 26 dicembre con Luca. Dare precedenza alla scena della prima partita, poi tornare al QC. Chi costruisce deve riconoscere dove passa il personale, quale soglia porta al reparto e dove resta posto per un secondo arredo. Nessuna nuova azione, UI, regola, modifica dei percorsi o migrazione. Verificare tutte le combinazioni dei raccordi, più porte sullo stesso modulo, quattro orientamenti della camera, selezione del personale, pausa caffè e ingombro degli arredi. Confrontare con 2b43c6d su desktop e in verticale.

| Inquadratura | Prima e dopo |
|---|---|
| Prima apertura del campus, 390×844 | [Originale a sinistra](art/g3bc/390-inizio.webp) |
| Direzione, 390×844 | [Originale a sinistra](art/g3bc/390-direzione.webp) |
| Direzione, 1280×800 | [Originale sopra](art/g3bc/1280-direzione.webp) |

### Implementazione e vincoli

- **G3b**. In [corridorArchitecture.ts](../src/tycoon/art/corridorArchitecture.ts) le fasce verde petrolio si raccordano al bordo di ogni cella con smussi alle svolte. Il centro degli incroci indica le aperture reali. I due tasselli e la soglia riprendono il colore del reparto passato da [threeCampus.ts](../src/tycoon/threeCampus.ts) in base alla porta di campusNavigation. Un tratto scollegato è desaturato. Gli inserti chiari sul bordo simulano una luce lineare senza nuove sorgenti. Mantenere libere banda 1,48 e porta 1,30. Massimo sette gruppi di istanze anche aggiungendo caselle.
- **G3c**. [Sorgente Blender](../tools/blender/direzione.py) e [dati esportati](../src/tycoon/art/direzione.generated.ts). Un solo modello statico da 1.864 triangoli per tappeto, scrivania, poltrona e lampada. [ProductionKit.executive](../src/tycoon/art/productionAssets.ts) aggiunge monitor, spia e piccoli accessori alla sola scrivania della Direzione. La versione di prova superava l'ingombro. La versione finale conserva i valori del manifesto 1,41 × 0,99 × 1,02 con margine incluso. Non rigenerare il manifesto per questo intervento.
- [roomEnvelope.ts](../src/tycoon/art/roomEnvelope.ts) inserisce il matraccio in ottone da 572 triangoli nel primo modulo della parete nord intera, se sufficientemente ampia. Con porta a nord si omette lo stemma per evitare di coprire il passaggio. La parete alta e lo stemma scompaiono insieme. Vetrate, cornici, soglia e zoccolo seguono i lati esistenti. [starterInteriors.ts](../src/tycoon/art/starterInteriors.ts) conserva il riferimento aurelia-hq-refreshments, usato dalle pause. Il secondo posto attrezzatura resta libero.
- **Costo**. Chromium con SwiftShader, profilo balanced. Nella prima diagonale ravvicinata a 390×844 da 132.542 a 133.150 triangoli e da 184 a 182 chiamate. A 1280×800 da 122.228 a 122.836 e da 174 a 172. Il JS principale Pages compresso passa da 746,87 a 768,43 kB. Da misurare fluidità e memoria su un telefono reale e un campus denso. Non si deducono FPS da queste misure.

### Riproduzione

Usare Blender 4.3.2. Due esportazioni devono dare lo stesso file TypeScript. L'opzione facoltativa --save crea direzione.blend solo per ispezione locale. Le coordinate esportate usano Y verticale, millesimi di unità. Mantenere lo stemma entro 0,151 in profondità e con vertici distinti per triangolo per la corretta resa dei colori di parete.

```sh
blender -b -t 1 -P tools/blender/direzione.py -- --save
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/aurelia-starter-art.test.mjs scripts/aurelia-production-art.test.mjs scripts/aurelia-interiors.test.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# In un altro terminale
node scripts/hq-views.mjs test-results/hq
```

La [sonda](../scripts/hq-views.mjs) crea una partita locale in pausa su Sintesi, acquisisce la visuale iniziale e quattro rotazioni e seleziona l'operatore da testa con mouse o tocco. Per riprodurre le immagini precedenti copiare la stessa sonda sul commit 2b43c6d. Se cambia la minificazione di Vite, verificare l'intercettazione di lookAt. Il codice di prova resta fuori dal gioco.

**Obiettivo G3d prima della revisione**. Controllo qualità con profilo cromatico proprio, due banchi affiancati, raccordo al corridoio e anteprima arredata. Confrontare prima e dopo sulle due risoluzioni e verificare la pianta minima e ampliata. Evitare sostituzioni globali delle altre stanze. Il filone gameplay M5b.1 resta separato.

## G3d · Controllo qualità e pareti della Direzione

Decisione del 26 dicembre. Correggere la targa coperta dai listelli e la bacheca sopra la finestra nella Direzione. Nel QC distinguere bilancia e HPLC anche in anteprima e lasciare libera la porta del reparto. Nessuna modifica alle regole, alle pose salvate o ai prezzi. Confrontare con cd50318, verificare gli ingombri, le quattro rotazioni e l'acquisto del secondo banco desktop e mobile. Misurare il comportamento del catalogo relativo alla segnalazione #227.

### Confronti riproducibili

| Inquadratura | Catture sulla stessa partita |
|---|---|
| Direzione, dettaglio della parete nord | [Prima sopra, dopo sotto](art/g3d/direzione.webp) |
| QC 4×3, bilancia e HPLC, desktop | [Prima sopra, dopo sotto](art/g3d/qc-desktop.webp) |
| QC 4×3 in verticale | [Prima a sinistra, dopo a destra](art/g3d/qc-mobile.webp) |
| Anteprima arredata 2×2 nel catalogo | [Prima a sinistra, dopo a destra](art/g3d/catalogo.png) |

**Difetto indicato da Luca.** In Direzione il vetro occupava il 78,5% del modulo mentre il piano delle decorazioni ne riservava il 64%. I listelli dello stemma e la fascia della targa si intersecavano. Ora [wallPlan](../src/tycoon/engine/wallPlan.ts), [decorPlan](../src/tycoon/engine/decorPlan.ts) e [roomEnvelope](../src/tycoon/art/roomEnvelope.ts) condividono la misura dei vetri standard. La parete HQ ha un campo più basso per lo stemma, profili contenuti nel modulo e una fascia libera per la [targa](../src/tycoon/art/roomSignage.ts). Il pannello pilota mantiene la propria sagoma. Il test G3d in aurelia-starter-art.test.mjs proietta raggi sui supporti reali di targhe, bacheche e orologi per tre livelli e quattro lati della porta in HQ e QC.

**QC.** [Generatore](../tools/blender/qc.py) e [dati](../src/tycoon/art/qc.generated.ts) per il banco con cassettiera e spalla laterale (760 triangoli), e per il serramento a doppio vetro (280 triangoli). [starterAssets](../src/tycoon/art/starterAssets.ts) usa il basamento per bilancia e HPLC, mantenendo strumenti, livelli, display e spie. Profilo in blu cobalto con riferimenti ambra. Il [bordo](../src/tycoon/art/pilotStripe.ts) evita il lato di ingresso, è nascosto negli overlay diagnostici e compare anche nella [miniatura](../src/tycoon/art/roomPreviewAsset.ts). Nessuna nuova voce da acquistare. Manifesto dei 136 ingombri verificato senza rigenerazione.

**Prestazioni.** Nella prima diagonale 4×3 a 1280×800 il renderer balanced passa da 162.214 a 150.562 triangoli e da 275 a 257 chiamate. A 390×844 da 175.372 a 163.720 triangoli e da 346 a 328 chiamate. Sono misure di scena in Chromium SwiftShader, non FPS.

**[Segnalazione 227](https://github.com/lallievi-cell/aurelia/issues/227).** Le sette immagini 240×180 del catalogo QC sono render di livello 1 eseguiti in anticipo con la funzione catalogPreview del gioco. [AureliaCatalog](../src/components/AureliaCatalog.tsx) carica gli URL con hash di Vite e conserva il percorso dinamico per gli altri oggetti. Le immagini vanno rigenerate quando cambiano modelli, camera o illuminazione delle miniature. Il banco sulla mappa rimane 3D e interattivo. Prova mirata in Chromium software a 1366×768 su QC 4×3 con QA, primo lotto e tecnologie di prova, preparando la seconda bilancia come nella sezione qc-capacity-dossier di aurelia-browser-smoke.mjs. Il clic su install-gear-bilancia, dopo il caricamento della miniatura, ha impiegato 0,38 s contro 15–26 s osservati in precedenza. Dal clic sullo slot al piazzamento manuale aperto 5,34 s, addebito singolo di 12.000 alla conferma. Un campione locale, con carico variabile. Verificare su telefono reale prima di chiudere la segnalazione.

### Rigenerazione e passaggio di consegne

Eseguire con Blender 4.3.2 e Node 22 con supporto TypeScript o Node 24. Aggiungere -- --save al comando Blender per avere il file locale qc.blend. Due esportazioni provate con lo stesso risultato. Avviare il server dal medesimo checkout della build.

```sh
blender -b -t 1 -P tools/blender/qc.py
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# In un altro terminale
node --experimental-strip-types scripts/qc-catalog.mjs
# Ricostruire il bundle dopo ogni modifica ai PNG
npx vite build --config vite.pages.config.ts
node scripts/office-detail.mjs test-results/hq-detail
node scripts/qc-views.mjs test-results/qc
```

Per riprodurre le immagini precedenti usare le due sonde con la build cd50318. La sonda QC affianca i due banchi con pose legali, assegna un QA e verifica l'identità selezionata. Per la miniatura aprire Costruisci → Stanza e controllare room-thumbnail-qc. La sonda non modifica i dati del giocatore.

**Ripresa G4.** Primo confronto sul bioreattore nei tre livelli e negli stati fermo, attivo e guasto. Prima verificare il deploy di G3d, le modifiche concorrenti ed eventuali riscontri reali sulla segnalazione 227. Il filone gestionale M5b.1 rimane separato.

## G4a · Bioreattore della Suite sterile

Base a64f61f, G3d pubblicato. Il giocatore deve distinguere livello e attività della macchina a distanza di gioco. Solo grafica per bioreattore. Preservare costo, ingombri, livelli, rotazione, salvataggi e condizioni di arresto. Verificare tutte le combinazioni dei tre livelli e dei tre stati visivi, confronto alla stessa camera su desktop e in verticale, indicatori leggibili anche senza colore e rilascio risorse.

### Confronti e costi

| Inquadratura | Cosa leggere |
|---|---|
| [Confronto desktop](art/g4a/bioreattore.webp) | Prima sopra, dopo sotto. Livelli 1, 2 e 3 da sinistra |
| [Tre stati e vista dal retro](art/g4a/stati.webp) | Attesa, lavoro, fermo, lavoro dal retro a livelli invertiti |
| [Confronto verticale](art/g4a/verticale.webp) | Prima al lavoro, dopo al lavoro, dopo in fermo |

- [Modello Blender](../tools/blender/bioreattore.py) per corpo, console e pedana. Il [file generato](../src/tycoon/art/bioreactor.generated.ts) contiene tre geometrie con tinte per faccia. Il caricatore in [productionAssets](../src/tycoon/art/productionAssets.ts) è condiviso con la scrivania HQ. Il motore aggiunge il rotore, le curve e i moduli per livello. Le tacche sulla pedana indicano il livello. Il secondo ha una cintura dorata e una maniglia laterale, il terzo ha anche una corona e due elementi ai lati.
- Doppia barra in attesa, triangolo e rotore in movimento durante il lavoro, croce a macchina non operativa. Gli stessi simboli sono riportati sul retro, con anello luminoso sulla sommità. Il valore offline comprende guasto, arresto, assenza di energia o stanza non operativa. Consultare lo stato della stanza per la causa precisa. Nessun nuovo allarme.
- Le curve tubolari hanno sostituito gli snodi a sfera della prima prova. Conteggio di tutti i triangoli del modello comprese le icone nascoste, ai livelli 1/2/3, da 5.220/5.328/5.904 a 4.214/4.676/5.216. Mesh dopo il raggruppamento da 27/28/32 a 22/25/29. Un solo rotore per variante. Ingombri registrati invariati.
- Chromium SwiftShader balanced con tre modelli in lavoro. Desktop 1280×800 da 146.446 a 144.016 triangoli e da 237 a 214 chiamate. Verticale 390×844 da 154.262 a 151.832 e da 289 a 266. Bundle JS principale Pages compresso da 775,53 a 789,79 kB. Misurare separatamente il tempo di avvio e gli FPS su dispositivo reale.

### Riproduzione

Blender 4.3.2, due esportazioni identiche. Con -- --save si conserva la scena sorgente locale bioreattore.blend. Orientamento Y verticale, coordinate in millesimi. Sul file esportato verificare la corrispondenza tra facce e materiali. Conservare il manifesto degli ingombri e il limite di una macchina per stanza.

```sh
blender -b -t 1 -P tools/blender/bioreattore.py
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/aurelia-production-art.test.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# In un altro terminale
node scripts/bioreactor-views.mjs test-results/g4a
```

La [sonda Chromium](../scripts/bioreactor-views.mjs) affianca tre livelli in una suite sintetica 4×3 in pausa e forza pose visive a tempo costante nel solo browser di prova. Il messaggio di stanza spenta nell'inquadratura completa appartiene alla partita simulata. I confronti ritagliano i modelli alla stessa scala. Per il prima usare la sonda sul bundle a64f61f. Non usare questa scena per collaudare la progressione o le cause di fermo. Nessun accesso di prova viene aggiunto al gioco pubblicato.

**Proposta precedente, rinviata a G4c.** Confrontare il reattore GMP della Produzione con il bioreattore della Suite sterile assicurando sagome diverse. Verificare anche la miniatura di acquisto, la leggibilità del livello in verticale e le pose in un normale salvataggio. Non cambiare in blocco gli altri strumenti. M5b.1 gestionale resta indipendente.

## G4b · Dotazioni delle tre stanze iniziali

Priorità di Luca su base f2b58be, prima del reattore GMP. Rendere distinguibili i 3 strumenti della Direzione, i 5 del Locale pilota e i 7 del QC e le 33 decorazioni uniche compatibili, anche quelle da sbloccare. Conservare luci, rotori, stati dei pannelli, ingombri, livelli e regole. Confrontare i modelli in Three, verificare gli acquisti e riallineare le immagini del catalogo.

### Risultato ed evidenze

[Prima](art/g4b/prima.webp) · [Dopo](art/g4b/dopo.webp) · [Confronto desktop](art/g4b/desktop.webp) · [Confronto telefono](art/g4b/telefono.webp)

Nelle due tavole, i primi 15 modelli sono strumenti al livello 1 e i successivi 33 sono decorazioni. Nei ritagli di gioco, a sinistra la build di partenza e a destra G4b. Dall'alto si vedono Locale pilota, QC e Direzione. L'illuminazione delle tavole è neutra per il confronto. In partita varia con il campus.

| Stanza | Strumenti | Decori ammessi |
| --- | --- | ---: |
| Direzione | Scrivania, Agenda rinnovi, Sala contratti | 30 |
| Locale pilota | Reattore da banco, Cappa, Filtro in linea, Tabellone turni, Carrello modulare | 11 |
| Laboratorio QC | Bilancia e pH, HPLC, Portacampioni, Smistatore, Analizzatore rapido, Autoverifica, Microbiologia | 12 |

Il conteggio usa la stanza del catalogo strumenti e il filtro decorZoneBlock. Include gli sblocchi futuri. Sono 22 varianti di livello, 11 decori da terra e 22 da parete. Le 53 associazioni decoro-stanza includono gli oggetti condivisi. Ciascun oggetto conserva il proprio costo, la sua tecnologia e le sue funzioni. L'arredo fisso della stanza resta separato.

- [Atelier Blender](../tools/blender/atelier.py) genera quattro raccolte di parti statiche in src/tycoon/art, pilotInlays.generated.ts, officeInlays.generated.ts, floorInlays.generated.ts e wallInlays.generated.ts. La scala di esportazione usa millesimi di unità con Y verticale e fronte +Z. Un'unica mesh colorata per aggiunta. [Decodifica](../src/tycoon/art/atelierGeometry.ts) condivisa con le basi QC e Direzione.
- [Starter](../src/tycoon/art/starterAssets.ts) e [Production](../src/tycoon/art/productionAssets.ts) conservano il funzionamento di console, luci, vetri e rotori. Il corpo del reattore da banco è rastremato, la cappa ha una griglia ribassata, la bilancia ha un telaio e la camera di Microbiologia segue i livelli. Tocchi più piccoli sulla scrivania già passata in Blender. La migrazione resta ibrida. I pezzi Three esistenti, comprese le parti mobili, non sono stati tutti convertiti.
- [Decorazioni](../src/tycoon/art/roomDecor.ts) integra foglie piegate e rami, intarsi, fregi e indici degli orologi. Le decorazioni da parete interessate rientrano nella propria sede con un ridimensionamento locale che conserva la profondità. Ordini, scadenze e spie restano dinamici. Gli oggetti condivisi usano lo stesso modello anche nelle altre stanze compatibili.
- [Miniature](../src/components/atelier/DecorPortrait.tsx) disposte su 9 × 6 celle da 192 px, invece di una striscia di 10 368 px. Rigenerati tutti i 54 ritratti per mantenere l'ordine del catalogo, comprese 21 voci esterne al pacchetto. Sette PNG QC rigenerati dalla build Pages. Le anteprime degli altri strumenti usano i modelli in tempo reale.

### Riproduzione

Dalla radice del repo, con Blender 4.3.2 e Chromium Playwright. Aggiungere `-- --save` al comando Blender per conservare la scena delle sole parti statiche in atelier.blend. Il codice Python è il sorgente versionato. La seconda build Pages incorpora i PNG appena generati.

```sh
blender -b -t 1 --python-exit-code 1 -P tools/blender/atelier.py
node scripts/aurelia-decor-portraits.mjs
REVIEW=dopo.webp node scripts/aurelia-decor-portraits.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/aurelia-{engine,campus-layout,starter-art,interiors,production-art,staff-glb}.test.mjs
npm run typecheck
npm run build:dev
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# Da un altro terminale
node --experimental-strip-types scripts/qc-catalog.mjs
# Dopo aver fermato la preview
npx vite build --config vite.pages.config.ts
```

[Regressioni](../scripts/aurelia-interiors.test.mjs) su tutte le varianti, acquisto singolo, serializzazione JSON, collocazione, spazio parete e vendita per le 53 associazioni. Superati 461 test, controllo di 136 ingombri, typecheck, build dev e Pages locali. Nessuna riscrittura del manifesto degli ingombri.

In Chromium con WebGL software sono state usate le sonde pilot-views, qc-views e hq-views, primo salvataggio e prima angolazione. Larghezze 1280 e 390 px, zoom rispettivamente 7/13, 11/14, 7/12. Selezione del personale riuscita nelle sei viste. Con QC a zoom 7 su desktop la testa dell'analista finiva dietro la barra strumenti già nella build di partenza. Per il confronto si è usato lo zoom desktop ordinario 11 su entrambe le versioni. Il comportamento della barra rimane da esaminare separatamente.

| Scena | Triangoli desktop prima → dopo | Chiamate desktop | Chiamate verticali |
| --- | ---: | ---: | ---: |
| Pilota | 148 954 → 151 138 | 207 → 209 | 232 → 232 |
| QC | 150 562 → 153 254 | 257 → 261 | 227 → 227 |
| Direzione | 122 812 → 123 880 | 170 → 169 | 166 → 165 |

Il JavaScript principale locale cresce di circa 82 kB gzip. Queste misure puntuali non sono FPS. Manca una prova su telefono fisico, soprattutto in un campus ricco di decorazioni. Prossimo controllo consigliato prima della Produzione GMP, verificare gli acquisti in partite dense e gli oggetti di fronte ai pannelli HUD a forte ingrandimento. Riprendere il reattore GMP come G4c, distinto dal reattore da banco e dal bioreattore sterile.

Verificato anche il percorso utente di [aurelia-decor-smoke.mjs](../scripts/aurelia-decor-smoke.mjs) sulla build Pages locale. Nuova partita, costruzione del Locale pilota, acquisto della Stazione inox doppia, riscontro di costo e comfort, ricarica e vendita. Passato a 390 × 844 e 1366 × 768. [Catalogo su mobile](art/g4b/catalogo.webp).

## G4b.1 · Arredi fissi e luce interna

Su base 8b18158, priorità approvata prima di G4c. Rendere distinguibili la credenza della Direzione, il lavello del Locale pilota e il banco del QC dalla visuale di gioco. Modellare in Blender entro FURNITURE. Conservare il bersaglio delle pause, gli ingombri di passaggio, la rinuncia al mobile se manca posto e la resa del Magazzino. Luce diurna dalle aperture esistenti, con impronta sul pavimento indipendente dalla camera. Le viste diagnostiche e gli stati disalimentati conservano i colori funzionali. Nessuna nuova azione, modifica ai salvataggi o migrazione. Verificare anche ambienti piccoli, porte, pareti cieche, rotazione, selezione del personale e costo di rendering su desktop e in verticale.

[Arredi da vicino](art/g4b1/arredi.webp) · [Desktop](art/g4b1/desktop.webp) · [Telefono](art/g4b1/telefono.webp)

A sinistra G4b, a destra G4b.1. Dall'alto Direzione, Locale pilota e QC. Ritagli di catture WebGL. I dettagli usano una camera più vicina e nascondono solo nella sonda le etichette delle attività. Le altre due tavole mantengono le normali condizioni di gioco.

### Implementazione e consegna

- [Generatore Blender](../tools/blender/atelier.py) e [mesh](../src/tycoon/art/fixedStations.generated.ts). Piano in pietra, frontali verde bottiglia, portadocumenti e macchina da caffè con tazzine in Direzione. Nel Locale pilota ci sono una vasca incassata, un rubinetto ad arco e dispenser. Il QC ha un portacampioni a gradini, cassetti indicizzati e un lettore con grafico ornamentale. Sono arredi fissi, senza nuovi slot, bonus o dati di simulazione.
- [Montaggio](../src/tycoon/art/starterInteriors.ts) con un materiale per mobile e due mesh in Direzione per mantenere la destinazione aurelia-hq-refreshments. Il percorso delle pause continua a usare i limiti del gruppo padre. Resta attivo il piano di occupazione esistente. Magazzino invariato.
- [Pareti](../src/tycoon/art/roomEnvelope.ts) registra le aperture effettive prima del taglio delle pareti. [Luce](../src/tycoon/art/interiorDaylight.ts) proietta le aperture nord ed est sul pavimento lungo l'azimut solare del campus. Lunghezza stilizzata, bordo morbido, montanti e tenue riflesso alla base del mobile. È una mappa statica locale, senza luci dinamiche aggiuntive, che non cambia quando ruota la camera. Non simula occlusione da edifici vicini né riflessi su persone e macchinari.
- [Integrazione](../src/tycoon/threeCampus.ts) solo con stanza operativa e vista normale. La mappa lineare usa il secondo canale UV della sola faccia superiore e al massimo 192 × 192 texel RGBA per stanza, circa 144 KiB. Viene liberata con il materiale quando si ricostruisce la scena. JS principale della build Pages locale da 875,55 a 911,18 kB gzip secondo Vite.

### Verifiche G4b.1

Passati 464 test, 136 ingombri, typecheck, build dev e build Pages locali. Le quattro raccolte Blender di G4b sono identiche dopo la rigenerazione. [Test aggiunti](../scripts/aurelia-interiors.test.mjs) su geometrie, ingombri, aperture, esclusione dello stemma, UV, limite e rilascio della mappa. [Sonda dei mobili](../scripts/fitted-views.mjs) sulle tre stanze con passaggio da vista normale a energia, qualità, personale e ritorno. Controlla che la prima mappa sia rilasciata una volta. BASELINE=1 consente di riprendere la versione precedente senza quei controlli.

```sh
blender -b -t 1 --python-exit-code 1 -P tools/blender/atelier.py
node --experimental-strip-types --test scripts/aurelia-{engine,campus-layout,starter-art,interiors,production-art,staff-glb}.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
npm run typecheck
npm run build:dev
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# Da un altro terminale
node scripts/fitted-views.mjs test-results/fitted
```

Per riprodurre le due tavole di gioco usare le stesse sonde, salvataggi e zoom elencati in G4b. Chromium software, profilo balanced. Personale selezionato con successo su desktop e in verticale nelle tre scene.

| Stanza | Triangoli del mobile | Chiamate desktop prima → dopo | Chiamate verticali prima → dopo |
| --- | ---: | ---: | ---: |
| Direzione | 2 124 | 169 → 153 | 165 → 149 |
| Locale pilota | 1 872 | 209 → 201 | 232 → 224 |
| QC | 2 352 | 261 → 252 | 227 → 215 |

Sono conteggi per scena, non misure di fluidità. Rimangono da provare un campus affollato su telefono fisico e la selezione sotto la barra HUD a zoom elevato. Passo grafico successivo G4c, reattore GMP e relativa anteprima, distinto dal reattore pilota e dal bioreattore sterile.

## G4c · Reattore GMP

Base ece366a. Distinguere il reattore dell'Impianto GMP dal modello pilota e da quello sterile, inclusi i tre livelli osservati su desktop e in verticale. Riconoscere a colpo d'occhio stato e livello anche da dietro. Usare l'asset effettivo nel catalogo. Mantenere interazione, salvataggi, costi, spazi e potenziamenti esistenti, compreso il limite di un reattore per impianto. Verificare rotazione, stato spento, selezione, anteprima, rilascio risorse e costo grafico.

### Risultato e confronti

Il modello del livello 1 poggia su una pedana blu scuro, con due oblò, fasce ambra e leggio inclinato. Al livello 2 quattro montanti allargano il profilo. Al livello 3 la corona dentata cambia anche il profilo dall'alto. Da entrambi i lati si vedono una, due o tre tacche e il simbolo dello stato. Il volantino gira solo durante il lavoro. Il catalogo usa lo stesso modello al livello 1. Nessuna modifica alle regole o ai salvataggi.

[Desktop](art/g4c/desktop.webp) · [Telefono emulato](art/g4c/telefono.webp) · [Catalogo prima e dopo](art/g4c/catalogo.webp) · [Tre famiglie](art/g4c/famiglia.webp) · [Stati](art/g4c/stati.webp)

Nei ritagli della mappa la fila superiore mostra ece366a, quella inferiore G4c. In catalogo il prima è a sinistra. Nelle tre famiglie, da sinistra, si vedono il pilota, il GMP e lo sterile. La tavola degli stati mostra attesa, lavoro, fermo e lavoro da dietro. Nell'ultima riga la rotazione della camera inverte l'ordine dei livelli.

| Livello | Triangoli del modello prima → dopo | Parti dopo il raggruppamento prima → dopo |
| --- | ---: | ---: |
| 1 | 5 076 → 4 166 | 24 → 19 |
| 2 | 5 652 → 4 750 | 28 → 20 |
| 3 | 5 868 → 5 562 | 30 → 21 |

I triangoli includono tutti i simboli, anche quelli nascosti. Nella scena di confronto frontale in attività, Chromium software con profilo balanced, le chiamate di disegno passano da 234 a 200 a 1280×800 e da 278 a 244 a 390×844. Il JavaScript principale cresce di circa 20 kB con gzip. Mancano misure di fluidità su telefono fisico.

### Riproduzione G4c

Il [generatore Blender](../tools/blender/bioreattore.py) produce anche [gmp.generated.ts](../src/tycoon/art/gmp.generated.ts). Due esportazioni con Blender 4.3.2 hanno dato file identici e conservato il modello sterile byte per byte. Con l'opzione facoltativa `-- --save` Blender salva anche le due scene di lavoro locali. Le parti di livello 2 e 3 sono separate per l'ispezione. [productionAssets.ts](../src/tycoon/art/productionAssets.ts) le assembla, collega gli stati e ruota il volantino.

Eseguire i comandi di G4a dalla radice fino al server di anteprima incluso, poi in un altro terminale eseguire `node scripts/bioreactor-views.mjs --gmp test-results/g4c`. Usare un bundle locale dist-pages corrispondente al server. Per il confronto con ece366a usare la sonda aggiornata sul vecchio bundle solo per catturare le immagini, poiché il vecchio modello è privo dei simboli verificati nel test di ripristino.

La [sonda](../scripts/bioreactor-views.mjs) affianca tre reattori solo nella scena di confronto, forza le pose e nasconde le etichette della stanza per evitare che coprano il modello centrale. Clic e tocco dal retro devono selezionare il secondo slot. Verifica anche tre immagini diverse di catalogo a 240×180. A parte, carica un salvataggio di prova con un solo reattore installato tramite le azioni del gioco, contratto introduttivo accettato e una settimana trascorsa. Al caricamento controlla lo stato di lavoro e il relativo simbolo senza forzare la posa.

Verifiche locali superate con 465 test, controllo TypeScript, build dev e Pages e 136 ingombri invariati. [Test di regressione](../scripts/aurelia-production-art.test.mjs) per sagoma, dimensioni, stato sui due lati, movimento e costo dei tre livelli. Per il percorso completo di gioco e la pubblicazione controllare la CI Pages del merge.

Proposta per G4d, Filtro pressa e CIP dello stesso impianto. Verificare insieme le sagome, le anteprime, la selezione con personale presente e il costo della scena. Conservare gli identificatori e gli ingombri. Il lavoro gestionale M5b.1 rimane separato.

## G4d · Filtro pressa e CIP

Base 33abdd9. Rendere distinguibili i due strumenti a livello unico nella stessa inquadratura del reattore GMP e nelle rispettive anteprime. Conservare limiti, ingombri, animazioni previste e selezione con personale in stanza. Il CIP resta un supporto passivo in partita, senza un nuovo ciclo da gestire. Verificare anche la mancanza di energia, la ripresa dal salvataggio, il costo grafico e la compatibilità della disposizione esistente. Nessun nuovo acquisto o migrazione.

### Confronti in gioco

- [Impianto in attesa, desktop](art/g4d/desktop.webp) e [impianto al lavoro, telefono emulato](art/g4d/telefono.webp). In alto la base 33abdd9, in basso G4d. I ritagli mantengono scala, orientamento, arredi e personale.
- [Anteprime di acquisto](art/g4d/catalogo.webp). Sopra la base, sotto G4d. Da sinistra reattore GMP, Filtro pressa e CIP. Il gioco genera le immagini a 240×180 dai modelli. Il PNG del reattore è identico prima e dopo.
- [Stati e retro](art/g4d/stati.webp). In alto il filtro al lavoro con un operatore. Al centro la vista posteriore a riposo, con ordine invertito. In basso l'energia basta per il reattore, mentre filtro e CIP mostrano la croce rossa.

Il filtro ha sette piastre arancioni, un telaio scuro e la propria console. Il CIP ha due corpi turchesi con gocce in rilievo su entrambi i lati. La spunta del CIP indica disponibilità, le barre del filtro indicano attesa e il triangolo indica lavoro. L'animazione del quadrante CIP rimane disponibile per la posa di lavoro del modello. Il gioco continua a trattarlo come supporto passivo. Stessi ID, prezzi, livelli, ingombri e salvataggi.

### Sorgenti e prove G4d

Il [generatore Blender](../tools/blender/plant.py) esporta [sette parti](../src/tycoon/art/plant.generated.ts) riutilizzabili. [productionAssets.ts](../src/tycoon/art/productionAssets.ts) compone gli strumenti, applica lo stato alle console e riusa la geometria di piastre e corpi gemelli. Due esportazioni con Blender 4.3.2 hanno prodotto file identici. Il generatore controlla l'area dei triangoli dopo l'arrotondamento in millesimi. L'opzione facoltativa `-- --save` salva la tavola dei componenti in plant.blend.

```sh
blender -b -t 1 --python-exit-code 1 -P tools/blender/plant.py
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/aurelia-production-art.test.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4689
# In un altro terminale
node scripts/plant-views.mjs test-results/g4d
```

La [sonda Chromium](../scripts/plant-views.mjs) parte dal campus di prova con due operatori assegnati. Installa e sposta le macchine con le funzioni del gioco. Carica tre salvataggi di prova per verificare il lavoro dopo il contratto introduttivo, l'attesa con energia e la carenza di energia. Osserva la selezione dello slot dopo clic e tocco, senza forzare pose né rimuovere etichette. Per ripetere il prima, puntare AURELIA_TEST_URL al server della base e PAGES_DIST alla directory del relativo bundle locale.

| Modello | Triangoli prima → dopo | Parti dopo il raggruppamento prima → dopo |
| --- | ---: | ---: |
| Filtro pressa | 5 796 → 4 718 | 22 → 15 |
| CIP | 6 120 → 4 566 | 25 → 19 |

Conteggi con tutti i simboli, incluse le copie istanziate. Nella stessa scena di lavoro Chromium software con profilo balanced, le chiamate di disegno passano da 233 a 212 a 1280×800 e da 272 a 251 a 390×844. Il JavaScript principale cresce di circa 20 kB gzip. Mancano misure di fluidità su telefono fisico.

Superati 466 test locali, controllo TypeScript, build dev e Pages. Il controllo delle 136 varianti di 99 strumenti conferma il manifesto invariato. I [test degli strumenti](../scripts/aurelia-production-art.test.mjs) coprono anche i due simboli di attesa distinti, gli indicatori anteriori e posteriori, la rotazione e il costo dei modelli. Per il percorso completo di gioco e il rilascio, verificare il run Pages del merge.

Proposta per G4e, completare gli strumenti dell'Impianto GMP con Linea di riempimento, HVAC di sala e Banco IPC. La funzione di disegno della linea è condivisa con la Suite sterile. Proteggere la variante sterile con un confronto prima e dopo. Lasciare separato il lavoro gestionale M5b.1.

## G4e · Linea di riempimento, HVAC di sala e Banco IPC

Base 12f6f80. Completare i sei strumenti dell'Impianto GMP con tre profili leggibili in stanza e in catalogo, anche da dietro e su schermo stretto. Conservare il comportamento della simulazione e distinguere la disponibilità dalla mancanza di corrente. Nessun cambiamento a costi, capienza, ingombri, livelli o salvataggi. Controllare le anteprime delle varianti affini che condividono il codice, la selezione con personale in stanza e il costo grafico delle tre sostituzioni.

### Risultato in gioco

I sei strumenti acquistabili dell'Impianto GMP hanno ora modelli Blender. La Linea di riempimento ha un arco corallo con frecce e un nastro visibile, l'HVAC di sala due ventole azzurre sulla sommità, il Banco IPC un lettore viola e un monitor. La spia del banco è montata in alto per tenerla libera dal bordo del piano. Le ventole e il nastro sono elementi statici. La simulazione non assegna un ciclo animato distinto a queste tre dotazioni. La spunta ne indica la disponibilità e la croce rossa il fermo. Nessun cambiamento alle regole o ai salvataggi.

- [Anteprima della stanza arredata](art/g4e/stanza.webp). A sinistra 12f6f80, a destra G4e. Immagini a 240×180 generate dal catalogo con roomCatalogPreview per la stanza plant. Le anteprime delle stanze sterile e discovery sono rimaste identiche byte per byte.
- [Catalogo prima e dopo](art/g4e/catalogo.webp) e [sei strumenti insieme](art/g4e/impianto.webp). Le tre nuove anteprime sono cambiate. Sono identiche quelle di reattore GMP, Filtro pressa, CIP, Riempimento asettico, HVAC classe B e banco del laboratorio di ricerca.
- [Desktop](art/g4e/desktop.webp) e [telefono emulato](art/g4e/telefono.webp). Ritagli alla stessa scala della stanza con sei strumenti e due operatori assegnati. In alto la base, in basso G4e. Nella vista mobile di lavoro, il cartello Produzione copre parte del filtro in secondo piano in entrambe le versioni.
- [Stati e retro](art/g4e/stati.webp). Dall'alto, strumenti disponibili, retro dopo rotazione della telecamera, arresto per carenza di energia.

### Riproduzione G4e

Il [generatore Blender](../tools/blender/plant.py) aggiunge sette componenti a [plant.generated.ts](../src/tycoon/art/plant.generated.ts). Due esportazioni identiche con Blender 4.3.2, parti G4d invariate e controllo delle facce dopo l'arrotondamento. [productionAssets.ts](../src/tycoon/art/productionAssets.ts) separa il disegno dei tre strumenti da quello delle varianti affini. Le parti ripetute condividono la geometria. I [test degli strumenti](../scripts/aurelia-production-art.test.mjs) verificano anche le dimensioni, il costo e la visibilità dei segnali tramite raggi da entrambi i lati. La console della linea è arretrata rispetto al nastro.

Eseguire i comandi di G4d fino al server di anteprima incluso, poi in un altro terminale eseguire `node scripts/plant-views.mjs test-results/g4e --full`. La [sonda](../scripts/plant-views.mjs) carica salvataggi di prova usando il motore per installazioni, spostamenti, alimentazione e contratto introduttivo. Controlla la selezione di tutti e tre gli slot con clic e tocco, gli stati effettivi e nove PNG di catalogo. Senza --full resta disponibile il confronto G4d.

Per il confronto automatico produrre prima le immagini di riferimento con la stessa sonda e lo stesso Chromium sul bundle 12f6f80. Impostare PAGES_DIST e AURELIA_TEST_URL per puntare alla build di riferimento e al suo server. Tornare alla build nuova e impostare PLANT_REFERENCE sulla cartella contenente i PNG precedenti. Il confronto esige che cambino solo le tre anteprime previste.

| Modello | Triangoli prima → dopo | Parti dopo il raggruppamento prima → dopo |
| --- | ---: | ---: |
| Linea di riempimento | 4 896 → 4 070 | 23 → 11 |
| HVAC di sala | 4 500 → 3 614 | 12 → 11 |
| Banco IPC | 2 808 → 2 498 | 15 → 11 |

Il conteggio include le istanze e tutti i simboli di stato. Nella scena di lavoro Chromium software con profilo balanced, le chiamate di disegno passano da 247 a 218 a 1280×800 e da 276 a 247 a 390×844. Il JavaScript principale aumenta di circa 35 kB gzip. Mancano misure di fluidità su telefono fisico.

Superati 467 test, controllo TypeScript, build dev e Pages locali. Le 136 varianti di ingombro corrispondono al manifesto invariato. Verificare la CI Pages del merge per i percorsi completi di gioco e il rilascio.

Proposta per G4f, passare all'involucro dell'Impianto GMP. Iniziare dal cartello Produzione che può coprire il filtro a 390×844, quindi verificare pareti, vetrate, segnaletica e rotazioni in stanze di misure diverse. Usare la scena completa di G4e prima e dopo. Preservare i percorsi e l'area selezionabile delle macchine. M5b.1 gestionale rimane separato.

## G4f · Impianto GMP, visibilità della stanza

Base ceeb79e. Riprodurre il cartello Produzione sopra filtro e personale nella scena completa di G4e. Spostare il cartello in uno spazio libero durante zoom e rotazione, conservando le priorità. Dare un profilo dedicato alle vetrate, al varco e alle targhe nel campus e in catalogo. Mantenere liberi gli spazi delle decorazioni esistenti, le porte e il pavimento. Verificare livelli, dimensioni, selezione e visibilità dei modelli. Nessuna modifica alle regole o ai salvataggi.

### Risultato del 26 dicembre 2026

[Telefono, prima a sinistra](art/g4f/telefono.webp) · [Desktop, prima in alto](art/g4f/desktop.webp) · [Quattro rotazioni](art/g4f/rotazioni.webp) · [Livello 3, prima in alto](art/g4f/vetrate.webp) · [Anteprima arredata, prima a sinistra](art/g4f/stanza.webp). Catture del gioco con la stessa scena 4×3, sei strumenti e due operatori.

- Rigenerare con `blender -b -t 1 -P tools/blender/plant_window.py` dalla radice con Blender 4.3.2. Aggiungere `-- --save` per aprire il modello locale plant-window.blend in Blender. Due esportazioni identiche di src/tycoon/art/plantWindow.generated.ts. La vetrata a due facce usa 232 triangoli. In roomEnvelope.ts si adatta alla larghezza della campata ed entra nella geometria delle pareti. Il varco ha fasce ambra. roomSignage.ts e interiorDaylight.ts coordinano targa e luce sul pavimento. Le pareti seguono il taglio della camera ai tre livelli.
- In threeCampus.ts e roomReadability.ts l'etichetta dell'impianto tiene conto degli ingombri proiettati, delle teste degli operatori, dell'area visibile e delle priorità delle altre etichette. Se necessario si sposta sotto i comandi. Dove nessuna posizione è libera può sparire. Verificare anche la continuità in movimento su un campus affollato.
- `node --experimental-strip-types --test --test-name-pattern G4f scripts/aurelia-interiors.test.mjs` controlla la leggibilità e la geometria a 3×4, 4×3, 5×4 e 6×6, su quattro lati e tre livelli. Le dimensioni extra sono prove geometriche, senza sbloccare il ridimensionamento in partita.
- Per riprodurre le viste eseguire `npx vite build --config vite.pages.config.ts`, poi `npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4801 --strictPort`. In un altro terminale eseguire `AURELIA_TEST_URL=http://127.0.0.1:4801/aurelia/ PAGES_DIST=dist-pages node scripts/plant-views.mjs test-results/g4f --walls`. Impostare CHROMIUM_PATH se necessario. Per registrare il riferimento usare lo stesso script sulla build di ceeb79e, indicando la sua cartella in PAGES_DIST e servendola sullo stesso URL. Aggiungere `--baseline` soltanto per misurare i vecchi conflitti.

### Verifiche locali

A 1280×800 e 390×844, sulle quattro rotazioni e nella vista di lavoro, il cartello incontrava almeno un ingombro in 10 viste su 10. Ora è visibile e libero in tutte e dieci. Provati anche cambio di stato, inversione della camera, livelli 2 e 3 e selezione di linea, HVAC e banco IPC. Immagini identiche per nove anteprime di strumenti e per le stanze sterile e discovery.

| Scena balanced | Triangoli G4e → G4f | Chiamate di disegno G4e → G4f |
| --- | ---: | ---: |
| Desktop panoramica | 193470 → 189226 | 400 → 395 |
| Desktop lavoro | 352938 → 344894 | 533 → 526 |
| Telefono simulato lavoro | 361056 → 352904 | 562 → 554 |

Misure di scena in Chromium software. Il JavaScript principale cresce di circa 2,8 kB gzip. Fluidità su dispositivo reale da misurare. Superati 469 test, controllo TypeScript, build dev e Pages locali e confronto delle 136 varianti di ingombro. Verificare il run Pages del merge prima del prossimo incremento.

G4g proposto per gli arredi fissi dell'Impianto, iniziando dal banco e controllando che ogni intervento lasci liberi i percorsi e le posizioni personalizzate. Evitare di duplicare i sei strumenti già completati.

## G4g e G5a · Impianto e Laboratorio di ricerca

Incremento unico da b812d83 del 26 dicembre 2026. [Banco GMP prima e dopo](art/g5a/impianto.webp) · [Cinque modelli prima e dopo](art/g5a/oggetti.webp) · [Catalogo arredato](art/g5a/stanza.webp) · [Telefono](art/g5a/telefono.webp) · [Due allestimenti in partita](art/g5a/ricerca.webp). Nelle immagini affiancate il riferimento è a sinistra. Nei confronti verticali è in alto.

**G4g.** Il vecchio banco standard con display staccato dalla base lascia spazio a una consolle di reparto con grafico, tasti, cassetti e raccoglitori. Il laboratorio ha una cassettiera con quaderni e vassoio. Questi arredi non occupano posti acquistabili. Il pianificatore in engine/interiorPlan.ts ora espone planWallFurniture. Il componente art/serviceCounter.ts riutilizza le riserve esistenti, evita anche le decorazioni, i posti automatici spostati dalla porta e gli ingombri personalizzati. Se tutte le pareti sono occupate, omette l'arredo. Non cambiare il piano dei salvataggi per farlo entrare.

**G5a.** In art/productionAssets.ts il Banco chimico ha una struttura verde con quaderno e ampolle, LC-MS ha un oblò e tre livelli di display, il Sintetizzatore un arco viola. La Lavagna idee ha due facce con appunti collegati, l'Archivio studi ha ripiani e raccoglitori. Gli indicatori leggono lo stato di gioco sui due lati. Le vetrate con losanga ambra, la luce e la targa R&D sono gestite in art/roomEnvelope.ts, interiorDaylight.ts e roomSignage.ts. threeCampus.ts e art/roomReadability.ts riusano anche per Ricerca le posizioni alternative del cartello GMP. Se lo spazio è esaurito, restano prioritari gli strumenti.

Il laboratorio ha tre posti. Il catalogo mostra il banco con LC-MS e Sintetizzatore. La seconda scena sostituisce gli ultimi due con lavagna e archivio. Non servono migrazioni. Non cambiano costi, sblocchi, capacità, percorsi logici o progressione scientifica.

### Rigenerare e verificare

Dalla radice con Blender 4.3.2, eseguire `blender -b -t 1 --python-exit-code 1 -P tools/blender/discovery.py`. Aggiungere `-- --save` per il file Blender locale. Il generatore produce src/tycoon/art/discovery.generated.ts. Due esportazioni identiche. Le funzioni comuni in tools/blender/atelier_parts.py sono condivise con plant.py, che rigenera plant.generated.ts identico al precedente. Le mesh statiche usano colori per vertice. Le luci di stato, i simboli e i livelli restano gestiti da Three.js.

Superati 472 test locali, TypeScript, build dev e Pages. Eseguire anche `node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs` senza riscrivere il manifesto. Verificati 99 tipi e 136 varianti. I test in scripts/aurelia-interiors.test.mjs controllano fra gli altri i quattro accessi, le pareti sezionabili, l'assenza del mobile in caso di ingombro, i due lati degli indicatori e la geometria a tre livelli.

Servire il bundle della revisione da provare sulla porta 4801 con il comando di preview Pages descritto in G4f. Eseguire entrambi i controlli.

```sh
export AURELIA_TEST_URL=http://127.0.0.1:4801/aurelia/
export PAGES_DIST=dist-pages
node scripts/plant-views.mjs test-results/g4g --walls
node scripts/plant-views.mjs test-results/g5a --research
```

Per ripetere il confronto su b812d83, servire il suo bundle e usare lo script nuovo con `--baseline`. A 1280×800 e 390×844, il cartello Ricerca intersecava almeno un oggetto in 8 viste su 10. Adesso è libero e dentro l'area utile in tutte e dieci, oltre alle due prove con lavagna e archivio. Confermate le dieci viste GMP. Selezione con mouse e tocco su LC-MS, lavagna, linea di riempimento, HVAC e banco IPC. Immagini identiche per i sei strumenti GMP, fill-sterile, hvacb, micro e saggi e per le anteprime arredate delle stanze plant e sterile.

| Vista di lavoro, profilo balanced | Triangoli prima → dopo | Chiamate di disegno prima → dopo |
| --- | ---: | ---: |
| Ricerca desktop | 336270 → 329000 | 594 → 513 |
| Ricerca telefono simulato | 337660 → 329402 | 606 → 525 |
| GMP desktop | 344894 → 346834 | 526 → 523 |
| GMP telefono simulato | 352904 → 354844 | 554 → 551 |

I conteggi riguardano il campus visibile in Chromium software. Il nuovo arredo aumenta i triangoli nella vista GMP. Il JavaScript principale cresce di circa 46 kB gzip. Restano da misurare fluidità e leggibilità su telefono fisico, soprattutto su campus affollati. La CI Pages verifica il percorso di gioco completo sul merge.

**Ripresa proposta G5b.** Esaminare in partita le decorazioni acquistabili della Ricerca, a partire da quelle a parete, verificando gli stati della lavagna e il posizionamento libero sui due allestimenti. Tenere separata la parte gestionale M5b.1.

## G5b e G6a · Decorazioni della Ricerca e Magazzino

27 dicembre 2026, base 8102940. Prima la Ricerca, poi il Magazzino per priorità indicata da Luca. [Cinque strumenti](art/g6a/strumenti.webp) · [Scena desktop](art/g6a/magazzino.webp) · [Magazzino ampliato su telefono](art/g6a/telefono.webp) · [Catalogo](art/g6a/catalogo.webp). Prima in alto nei confronti verticali, a sinistra in quelli affiancati.

### Decorazioni e segnali

Le due stanze ammettono ciascuna 11 decorazioni acquistabili, di cui 10 condivise già dotate di inserti Blender in G4b. Ora anche i due indicatori esclusivi hanno una struttura modellata in Blender. In art/roomDecor.ts i simboli sono disegnati in rilievo in base allo stato reale fornito da roomDecorLayout.

- Il [Portaschede della Ricerca](art/g6a/ricerca.webp) mostra una linea a lavagna libera, una clessidra ambra durante l'ideazione e una spunta verde quando la proposta è pronta.
- La [Tabella finestre del Magazzino](art/g6a/arrivi.webp) distingue la prima e la seconda settimana con una e due tacche. Una spunta indica uno slot libero, una barra rossa indica uno scarico prenotato. Le due immagini seguono la stessa prenotazione dopo il passaggio di una settimana.

Prima, in entrambe le stanze 3×2 con ingresso a ovest, gli indicatori finivano sulla parete sud nascosta nella vista iniziale. Il pianificatore in engine/decorPlan.ts ora riserva prima i posti manuali, poi assegna i segnali e le decorazioni acquistate prima di orologio e poster di serie. Nelle scene verificate i segnali passano a nord e restano solidali alla parete quando la camera ruota. In Ricerca nella stessa disposizione entrano anche quattro decorazioni da parete, contro le tre di prima. Restano validi il limite complessivo di quattro acquisti e i vincoli fisici di ciascuna stanza. La modifica può ridisporre gli oggetti automatici nei vecchi salvataggi.

### Magazzino

In art/roomEnvelope.ts e roomSignage.ts il Magazzino ha pannelli chiari, protezioni blu e ambra, targa LOG e montanti laterali. Il centro dei pannelli rimane libero per le bacheche. In starterInteriors.ts lo scaffale fisso a parete usa la prenotazione esistente. In productionAssets.ts i cinque modelli acquistabili sono Scaffale, Banco accettazione, Pianificatore arrivi, Transpallet e Carrello compatto. Le tre famiglie di contenitori distinguono il materiale su tutti e tre i livelli dello scaffale. Il numero di colli disegnati è illustrativo. Gli indicatori di stato si leggono da entrambi i lati.

### Riproduzione

Dalla radice del progetto con Blender 4.3.2, Node e Chromium disponibili, eseguire i comandi seguenti.

```sh
blender -b -t 1 --python-exit-code 1 -P tools/blender/depot.py
node --experimental-strip-types --test scripts/aurelia-interiors.test.mjs scripts/aurelia-production-art.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4801 --strictPort
```

Aggiungere `-- --save` al comando Blender per ottenere il file locale depot.blend. Due esportazioni hanno prodotto lo stesso src/tycoon/art/depot.generated.ts. Con la preview in esecuzione, aprire un secondo terminale ed eseguire `AURELIA_TEST_URL=http://127.0.0.1:4801/aurelia/ PAGES_DIST=dist-pages node scripts/depot-views.mjs test-results/g6a`. Impostare CHROMIUM_PATH se necessario. Per il riferimento precedente servire il bundle di 8102940, indicarne il percorso e aggiungere `--baseline` allo script nuovo.

Le sei suite locali hanno superato 474 test. Superati anche TypeScript, build dev e Pages locali e confronto delle 136 varianti di ingombro. La suite interni verifica acquisto, ripristino, modello e vendita di ciascuna decorazione, il rispetto delle posizioni scelte e i diversi segnali. Il controllo Chromium usa stati costruiti con le azioni del modello e caricati nel renderer. Provate 20 viste a 1280×800 e 390×844, incluso il Magazzino ampliato in quattro rotazioni. Invariati i PNG di controllo del Banco chimico e del Banco IPC.

| Scena Magazzino | Triangoli prima → dopo | Chiamate di disegno prima → dopo |
| --- | ---: | ---: |
| Desktop 3×2 | 262112 → 257814 | 334 → 294 |
| Telefono simulato 3×2 | 267854 → 263556 | 370 → 330 |
| Desktop ampliato | 281044 → 279446 | 433 → 381 |
| Telefono simulato ampliato | 293990 → 292392 | 503 → 451 |

Conteggi di scena in Chromium software, senza misura degli FPS. Il JavaScript principale cresce di circa 33 kB gzip. Restano da verificare su telefono fisico la selezione degli strumenti, il trascinamento degli arredi e la lettura delle tacche con zoom lontano. Ripresa proposta G6b sul Magazzino prima di cambiare reparto.

## G6b · Scorte e scarico in Magazzino

Il giocatore vede dove resta spazio per API, solvente ed eccipiente. La simulazione continua a tenere un totale per materiale. Nessun cambio a costi, capienza, requisiti, tempi o salvataggi.

![Scaffale di livello 3 vuoto, a metà e pieno](art/g6b/scorte.webp)

- `src/tycoon/model.ts` espone con `activeRacks` gli stessi contributi usati da `capOf`, inclusi i livelli e il bonus del transpallet. Le 12 unità di capienza base restano disponibili anche senza scaffali.
- `src/tycoon/art/rackStock.ts` assegna solo per la vista le unità intere agli scaffali attivi, fino a saturazione. Ripartizione proporzionale alla capienza con maggiori resti e parità risolte in ordine di stanza e posizione. L'eccedenza resta nella riserva del campus. Se cambia la disponibilità degli scaffali cambia anche questa ripartizione.
- `src/tycoon/art/productionAssets.ts` mostra tre posti per ripiano, partendo dal basso. Un contenitore indica una fascia di riempimento. La barra sul tetto dello scaffale rappresenta la frazione continua. Nel catalogo e durante il posizionamento rimane il modello pieno.

![Ingresso con merce, deposito, uscita a vuoto](art/g6b/scarico.webp)

- `tools/blender/unloading.py` produce `src/tycoon/art/unloading.generated.ts`. Due esportazioni da Blender 4.3.2 hanno dato lo stesso SHA-256. Telaio, forche e pallet totalizzano 1196 triangoli, esclusi ruote e colli. `src/tycoon/art/unloading.ts` riusa i tre tipi di contenitore di G6a. Uno o due colli rappresentano il carico, il numero esatto compare sul cartellino.
- `src/tycoon/threeCampus.ts` anima per 2,35 secondi un arrivo prenotato riuscito al cambio settimana. Nessun viaggio su acquisto istantaneo, prenotazione, errore o semplice ricarica. Con moto ridotto o varco ostruito restano scorte e cartellino. Un nuovo arrivo allo stesso ingresso sostituisce il movimento precedente. Il mezzo occupa solo la zona di accesso, senza un tragitto simulato fino allo scaffale. La merce entra nel totale al tick di gioco.

### Riproduzione delle verifiche

```sh
blender -b -t 1 --python-exit-code 1 -P tools/blender/unloading.py
node --experimental-strip-types --test scripts/aurelia-{engine,campus-layout,starter-art,interiors,production-art,staff-glb}.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
npm run typecheck
npm run build:dev
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4801 --strictPort
```

In un secondo terminale eseguire `AURELIA_TEST_URL=http://127.0.0.1:4801/aurelia/ node scripts/depot-stock-views.mjs test-results/g6b`. Impostare CHROMIUM_PATH se necessario. La sonda Playwright viene iniettata solo nel browser di prova. Per le immagini si ferma la posa a tre istanti del viaggio.

- Le sei suite locali superano 477 test. In `scripts/aurelia-interiors.test.mjs` si controllano la ripartizione tra due magazzini, la disattivazione, gli ingombri di tutti i livelli e materiali e il passaggio del carico in 101 pose. Invariati 99 tipi e 136 varianti. Il bundle principale cresce di circa 5,5 kB gzip.
- Chromium a 1280×800 e 390×844 con touch simulato. Verificati arrivo riuscito, fallimento per capienza, aggiornamento ripetuto, due arrivi consecutivi, moto ridotto e selezione dei cinque strumenti dopo spostamento e ricarica. Controllo separato nel modello sulle quattro rotazioni per strumento. Con due magazzini e prenotazioni consecutive la tabella passa da due finestre occupate a una e poi a zero, mentre lo stock cresce di 2 e poi di 3.
- [Vista telefono simulato](art/g6b/telefono.webp). Restano da misurare fluidità e leggibilità su dispositivo fisico. Il movimento verifica gli ostacoli fissi all'ingresso, senza riservare il passaggio contro il traffico del personale.

## G6c · Dal varco allo scaffale

27 dicembre 2026, base 284722c. Lo scarico prenotato riuscito raggiunge uno scaffale compatibile quando lo spazio lo permette. Rimangono invariati l'accredito al tick, il totale per materiale e la ripartizione visiva tra magazzini. Il mezzo indica una destinazione locale plausibile. Non esiste un inventario salvato per scaffale.

![Andata, deposito e ritorno nella scena WebGL](art/g6c/percorso.webp)

Stessa partita con quattro unità di API in arrivo, stessa inquadratura e posa al 63% del tragitto. [Desktop, G6b sopra e G6c sotto](art/g6c/confronto.webp) · [Telefono simulato, G6b a sinistra e G6c a destra](art/g6c/telefono.webp). La sequenza animata usa 85 pose del modello nel bundle Pages locale, campionate a intervalli regolari e riprodotte a 12 fotogrammi al secondo. Non misura gli FPS del dispositivo.

### Percorso e vincoli

- `src/tycoon/threeCampus.ts` usa le coordinate della porta, gli ingombri delle mesh di attrezzature e arredi a pavimento e gli scaffali attivi dello stesso magazzino per il materiale ricevuto. Un cambio di disposizione interrompe il viaggio precedente. Il controllo di vicinanza al personale dà precedenza ai personaggi interrompendo l'effetto visivo. Nessuna prenotazione dei corridoi e nessuna modifica alle mansioni.
- `src/tycoon/engine/rackDelivery.ts` usa il grafo di circolazione con un margine maggiore per la rotazione del mezzo carico. Prova quattro lati e privilegia percorsi brevi con poche svolte. L'ultimo tratto rettilineo lascia spazio per estrarre le forche. Se manca uno scaffale adatto o l'accesso è troppo stretto si usa G6b alla porta. Con varco ostruito o movimento ridotto resta il cartellino.
- `src/tycoon/art/unloading.ts` riusa telaio, forche e pallet generati da `tools/blender/unloading.py`. Il mezzo ruota sul proprio ingombro, posa il pallet sul pavimento accanto allo scaffale e ripercorre la traiettoria in retromarcia. Il pallet svanisce al termine. I singoli colli non vengono sollevati sui ripiani.

### Riproduzione

Usare i comandi G6b per test, ingombri e build. Con la preview locale eseguire `AURELIA_TEST_URL=http://127.0.0.1:4801/aurelia/ node scripts/depot-stock-views.mjs test-results/g6c`. La sonda legge il renderer solo nel browser di prova.

- `scripts/aurelia-interiors.test.mjs` controlla materiale, ostacoli, passaggi stretti e presenza di personale. In 201 pose verifica separatamente il pallet e il veicolo, inclusa la posizione delle forche rispetto ai pattini. Verifica la vicinanza dei personaggi nei quattro orientamenti.
- `scripts/depot-stock-views.mjs` prova anche lo scarico alla soglia per materiale diverso, la destinazione dopo spostamento e rotazione dello scaffale di livello 3 e l'interruzione se il giocatore lo ruota durante il viaggio. Test in Chromium a 1280×800 e 390×844 con touch simulato. Lo spostamento passa dal modello, la selezione usa click e tap sul canvas.
- 479 test superati, TypeScript e build dev e Pages locali riusciti, 99 tipi e 136 ingombri invariati. Da verificare sul telefono fisico lo scorrimento e la fluidità in presenza di personale.

## Luce e materiali del campus

27 dicembre 2026, su base 910b264. Priorità di Luca dopo G6c. Il giocatore deve poter distinguere meglio i volumi, le basi degli strumenti e i personaggi al cambiare dello zoom e della qualità. Intervento sul renderer del campus. Nessun aggiornamento richiesto alle partite o ai modelli Blender. La numerazione G6a–G6c identifica i lavori del Magazzino. Le verifiche generali sul personale, sulle anteprime e sull'hardware restano aperte.

### Confronti in gioco

Versione precedente a sinistra, revisione a destra. Stessa partita di prova, posizione della camera, angolo e profilo per ciascuna coppia. Ritagli del bundle Pages eseguito in Chromium con SwiftShader.

- [Telefono simulato](art/luce/telefono.webp) con Magazzino, Direzione e Impianto GMP nei tre profili.
- [Panoramica](art/luce/overview-balanced.webp), [ingresso](art/luce/gate-balanced.webp), [Direzione](art/luce/hq-balanced.webp) e [Laboratorio QC](art/luce/qc-balanced.webp).
- [Magazzino in modalità leggera](art/luce/warehouse-low.webp) senza mappa delle ombre. [Impianto GMP bilanciato](art/luce/plant-balanced.webp) e [Impianto in alta qualità](art/luce/plant-high.webp) da due angoli diversi.

### Implementazione

- `src/tycoon/art/campusLighting.ts` mantiene le quattro luci e la direzione del sole. Il cielo illumina le superfici rivolte in alto, il rimbalzo più caldo apre le ombre sulle facce verticali. Il raggio del filtro e lo scostamento delle ombre dipendono dalla dimensione della scena coperta e dalla risoluzione. Rimangono le mappe da 1024 e 2048 e le precedenti frequenze di aggiornamento.
- Un panorama lineare procedurale di 128×64 pixel è condiviso dai materiali metallici e dai vetri lucidi delle attrezzature. Three.js ne prepara la versione filtrata. Nessuna seconda ripresa del campus per fotogramma. Non serve un file esterno. Il profilo leggero e i contesti senza `EXT_color_buffer_float` escludono i riflessi. Su un dispositivo già passato dagli altri profili la mappa rimane in memoria per il riuso fino alla chiusura della scena.
- `src/tycoon/threeCampus.ts` riutilizza le misure degli ostacoli a pavimento, comprese rotazioni e miglioramenti. Le ombre morbide di mobili e strumenti sono limitate alla stanza e condividono un unico gruppo di istanze. Il conteggio `contactShadows` resta dedicato alle postazioni. `furnitureShadows` distingue gli altri arredi. I personaggi conservano un gruppo mobile separato.
- `src/tycoon/art/wallBatch.ts` sfuma i colori dei vertici dei pannelli e degli inserti verso il pavimento. La prima prova modificava anche il colore originale delle fasce alte del Locale pilota. Corretto il gradiente mantenendo il test di identità cromatica. Nessun cambiamento alle mesh selezionabili o alle regole dei filtri energia, qualità e personale.

### Misure e riproduzione

| Inquadratura | Profilo | Chiamate prima e dopo | Triangoli prima → dopo |
| --- | --- | ---: | ---: |
| Campus desktop | Bilanciato | 1023 | 446486 → 446512 |
| Magazzino desktop | Leggero | 215 | 157724 → 157750 |
| Direzione 390×844 | Bilanciato | 213 | 156770 → 156796 |
| Impianto 390×844 | Alto | 686 | 388538 → 388564 |

Nel campus a sei stanze di prova le tredici ombre aggiunte costano due triangoli ciascuna. In tutte le 14 viste il contatore di chiamate resta invariato. Il renderer segnala tre texture in più dopo il primo impiego dei riflessi. Questi dati non misurano il tempo GPU né gli FPS su dispositivo. La priorità della prova fisica è misurare l'avvio e la tenuta della qualità durante rotazione e zoom prolungati.

```sh
node --experimental-strip-types --test scripts/aurelia-{engine,campus-layout,starter-art,interiors,production-art,staff-glb}.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
npm run typecheck
npm run build:dev
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4815 --strictPort
```

In un secondo terminale, eseguire `AURELIA_TEST_URL=http://127.0.0.1:4815/aurelia/ node scripts/lighting-views.mjs test-results/lighting`. Impostare CHROMIUM_PATH se necessario. Per il confronto con la base avviare la preview della build 910b264 su un'altra porta e usare lo stesso script con `--baseline` e una cartella separata.

Superati 482 test nelle sei suite, 99 tipi e 136 varianti di ingombro invariati. In `scripts/aurelia-interiors.test.mjs` le nuove prove coprono limiti della stanza, orientamento, filtri, riuso, compatibilità e rilascio del panorama. `scripts/lighting-views.mjs` controlla la scena a 1280×800 e 390×844, i tre profili, il ritorno alla vista normale dopo i filtri e la ripresa del disegno dopo perdita e ripristino del contesto WebGL.

## Finiture e bordi del campus

27 dicembre 2026 · Base 01f0f58, dopo la revisione delle luci. L'obiettivo è distinguere i reparti anche da vicino e ridurre le scalettature sui profili di mobili e pareti. Il secondo intervento riguarda il renderer e le superfici comuni. Regole, interazioni, posizioni, salvataggi e modelli restano invariati.

### Confronti dalla build Pages locale

A sinistra la base e a destra la nuova versione. Stessa partita, inquadratura e qualità per ciascuna coppia. Sul [telefono simulato](art/finiture/telefono.webp) confrontare il bracciolo della sedia, lo spigolo della scrivania e i bordi del banco di ricevimento. La differenza è più evidente a zoom ravvicinato che nella [panoramica](art/finiture/overview-balanced.webp).

| Esempio | Finitura | Lato della texture | Rilievo in qualità media e alta |
| --- | --- | --- | --- |
| [Direzione](art/finiture/hq-balanced.webp) | Rovere con venature, nodi e giunti sfalsati | 512 px | Sì |
| [Magazzino](art/finiture/warehouse-low.webp) | Lastre industriali con bordi e fissaggi incassati | 512 px | Sì, disattivato nel confronto in qualità bassa |
| [Laboratorio QC](art/finiture/qc-high.webp) | Graniglia con scaglie irregolari | 512 px | No |
| [Impianto](art/finiture/plant-balanced.webp) | Resina satinata continua | 256 px | No |
| [Centrale](art/finiture/power-balanced.webp) | Gomma con bolli arrotondati | 256 px | Sì |
| [Spogliatoio](art/finiture/gown-balanced.webp) | Vinile con giunzioni chiare | 256 px | Sì |

### Implementazione e limiti

- `floorCharacter.ts` definisce finitura, risoluzione e intensità del rilievo. `floorDetail.ts` e `textures3d.ts` generano le superfici una volta con seme fisso. Campus e anteprime del catalogo condividono le texture. Conservata la resina dedicata all'impianto pilota.
- `threeCampus.ts` usa la stessa immagine per colore e rilievo dei pavimenti. Rimuove il rilievo sul profilo basso e nelle viste diagnostiche. I materiali vengono aggiornati quando cambia il profilo e i riferimenti vengono rilasciati quando si ricostruisce la scena.
- `campusAntialias` in `renderBudget.ts` richiede il multisampling WebGL su desktop e sui telefoni con al massimo 1,6 milioni di pixel stimati all'avvio, considerando il DPR massimo del gioco pari a 2. Se il browser segnala meno di 4 GB di RAM viene escluso su mobile. Se la memoria è ignota si usa il limite di pixel. Il browser decide i campioni effettivi. La scelta resta fissa per la vita del contesto, anche a qualità bassa.
- Nel test su Chromium con SwiftShader a 390×844, touch e DPR 2, i campioni misurati sono passati da 0 a 4. A 1280×800 sono rimasti 4. Nelle 14 coppie coincidono DPR, chiamate di disegno, triangoli, geometrie e numero di texture. Le tre texture più grandi richiedono circa 3 MiB aggiuntivi per un insieme completo in RGBA8 con mipmap, oltre ai buffer del multisampling e al lavoro aggiuntivo dello shader. I test software non misurano il frame rate su telefono fisico.

### Riproduzione

Usare la build e la preview della sezione precedente. In un secondo terminale eseguire il comando seguente con la stessa porta della preview.

```sh
AURELIA_TEST_URL=http://127.0.0.1:4815/aurelia/ node scripts/lighting-views.mjs test-results/finiture --floors
```

Per la base 01f0f58 usare lo stesso script aggiornato, puntare alla preview della base, cambiare cartella di uscita e aggiungere `--baseline`. La prova aggiornata controlla risoluzioni, rilievo e riuso delle mappe sui tre profili, selezione del banco di ricevimento con mouse e tocco, viste energia, qualità e personale, ritorno alla vista normale e ripristino del contesto WebGL. Superata anche la sequenza originale senza `--floors`. Controlli locali completati con 484 test in sei suite, 99 tipi e 136 varianti di ingombro senza sforamenti, TypeScript e build dev e Pages.

## Cella frigo · prima prova dei modelli

29 dicembre 2026, lavoro separato durante la pubblicazione WG9. [Prima](art/cella/prima.webp) · [Nuovi modelli](art/cella/modelli.webp). Le immagini di studio mostrano da sinistra il freezer al primo livello spento, al secondo in attesa, al terzo in funzione e la console di allarme in funzione.

- Il doppio portello coibentato e il fiocco di neve indicano la destinazione della macchina. I moduli aggiuntivi corrispondono ai potenziamenti del freezer. Tenerli indipendenti dalle giacenze. La torretta, le spie su entrambi i lati e i display seguono gli stati del gioco.
- Nessun cambiamento a regole o ingombri. In `model.ts` la capienza dei flaconi dipende dai freezer attivi, dai livelli di stanza e apparecchiatura e dalla padronanza del freddo. Il controllo della protezione da perdite è globale. Evitare di dedurre la capienza o lo stato di protezione di tutto il campus dalla sola stanza inquadrata.
- Ripetere l'esportazione da radice con `blender -b --factory-startup --python-exit-code 1 --python tools/blender/cold.py`. Un secondo export con Blender 4.3.2 ha dato il medesimo file. `node scripts/cold-preview.mjs` produce sei viste, comprese fronte e retro. Con Chromium e SwiftShader il gruppo di quattro apparecchiature con ombre passa da 266 a 200 chiamate con le ventole mobili e da 28.594 a 25.410 triangoli. Sono misure della galleria.
- Prove locali superate con `node --experimental-strip-types --test scripts/aurelia-production-art.test.mjs` e `node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs`. Tutti i 104 test e 136 ingombri, senza rigenerare il registro delle dimensioni. Verificati TypeScript, build Pages ed ESLint sui due file del modello e dell'anteprima.
- [In stanza su desktop](art/cella/stanza.webp) e [in verticale](art/cella/stanza-touch.webp). La prova locale con `scripts/cold-room-check.mjs` usa una partita di controllo, costruisce il locale, installa le due apparecchiature al primo livello e centra la telecamera per il confronto. In entrambe le immagini sono attive. Impostare `AURELIA_TEST_URL` con l'indirizzo dell'anteprima Pages. Rimangono da provare interazione manuale e telefono fisico.
- **Capienza e allarme**. Nello scenario con un solo freezer la prova controlla nove coppie di livelli, con e senza padronanza, e una sospensione. La capienza per la stanza al livello 1 è 18, 36 o 54 flaconi. Al livello 3 arriva a 162, oppure 186 con padronanza. Durante una sospensione la capienza passa a zero e la spia segnala lo stato spento. In `model.ts` l'evento di perdita verifica `hasGear` sul campus, che controlla solo la presenza. L'allarme installato conta anche se spento. Prima di mostrare una protezione attiva, distinguere stato elettrico, possesso e regola dell'evento. Nessun cambio al bilanciamento in questo intervento.

### B1 · Integrazione della Cella frigo

[Anteprima di acquisto](art/cella/anteprima.webp) · [In partita](art/cella/stanza.webp) · [Vista touch](art/cella/stanza-touch.webp) · [Scheda delle scorte](art/cella/scorte.webp).

- La resina con giunti isolanti, i paracolpi, i pannelli ghiaccio e le bocchette seguono le pareti ribassabili. Per rigenerare il modulo fisso eseguire anche `blender -b --factory-startup --python-exit-code 1 --python tools/blender/cold_vent.py`. I supporti per le decorazioni restano liberi.
- Le due ventole del freezer girano soltanto in funzione. La barra sul coperchio indica l'occupazione del campus a passi di un sesto. Il primo segmento si accende con la prima unità, l'ultimo solo a piena capacità. Il segno di spunta identifica l’allarme installato, il punto esclamativo indica che manca. A macchina spenta si spengono i segmenti. La scheda Operativa conserva quantità e motivi anche senza corrente.
- Verificati acquisto da 5 a 6 su 18, bonus da 18 a 21 posti, stanza vuota, assenza di allarme, spegnimento e ripristino. In Chromium, simulazione touch a 320×680, 390×844, 667×375 e desktop a 1280×800. In `scripts/cold-room-check.mjs` il salvataggio contiene 12 flaconi, con controllo di 4 segmenti su 6 e selezione diretta dopo quattro rotazioni. La galleria di studio misura il costo dei modelli, non gli FPS del telefono.

## B1-P · Corpi e movimento del personale

Dopo la Cella frigo, Luca ha chiesto di ripartire dalle spalle, dal busto e dai gesti visibili nel filmato WG9. Confronto con gli stessi cinque dipendenti, divise, luce, fotocamera e cronologia. [Video WG9](art/campus-staff/personale-wg9.mp4) · [Video B1-P](art/campus-staff/personale-b1p.mp4) · [Fermi](art/campus-staff/cast-b1p.webp) · [In azione](art/campus-staff/action-b1p.webp) · [In cammino](art/campus-staff/walk-b1p.webp).

![In alto i personaggi WG9, in basso gli stessi dopo B1-P](art/campus-staff/confronto-b1p.webp)

- **Corpo e abiti.** Spalla raccordata al collo, manica continua al gomito con bordo integrato, camice svasato, colletto della polo e giacca più aderente. Bacino, ginocchio e polpaccio ridisegnati insieme alla suola e alla punta della scarpa. Quattro profili di busto variano spalle, vita, profondità e lunghezza sulle tre larghezze esistenti. Si ricavano dall'identificativo stabile del dipendente. Nessun nuovo dato nel salvataggio.
- **Mani.** Due articolazioni in più, una per mano, per aprire o raccogliere le dita durante il gesto. La valigia, la tavoletta e la cassetta degli attrezzi bloccano solo la presa della mano occupata. Le dita di ciascuna mano si muovono insieme. Per i contatti precisi sui singoli strumenti resta B13.
- **Movimento.** Rifatte 12 animazioni a 24 fotogrammi al secondo, con attesa, passo, lavoro e ispezione, seduta e lavoro da seduti, conversazione, ascolto, saluto, stanchezza, stretching ed esultanza. I piedi seguono la distanza percorsa e il peso si sposta anche quando la persona si ferma. Il limite di cadenza già presente per il tempo accelerato può ancora produrre slittamenti. Non cambia la velocità di simulazione.
- **Costo.** In studio, da 482.280 a 647.848 byte per il GLB. Sul campione Blender si passa da 3.854 a 5.302 triangoli su 5.500 previsti per quel campione. Sui cinque personaggi del filmato da 17.880 a 24.802 triangoli, con 12 chiamate di disegno. Su 36 persone in ingresso e al cambio di divisa rimangono 109 chiamate, comprese ombre e indicatori. Nessun aumento delle chiamate nel test, ma più geometria da elaborare. Misurare i tempi dei fotogrammi sul dispositivo reale.
- **Riproduzione.** Eseguire `blender -b --factory-startup --python-exit-code 1 --python tools/blender/generate_staff_glb.py` con Blender 4.3.2, poi `node --experimental-strip-types --test scripts/aurelia-staff-glb.test.mjs scripts/wg9-staff.test.mjs`. La prova verifica cambi d’abito, riuso, prese, appoggi, ritratti e interruzioni. `FRAMES=180 node scripts/crew-studio.mjs test-results/b1p` genera fotogrammi e misure. Usare `node scripts/crew.mjs` per selezione e inquadratura nella preview Pages.
- **Da valutare con Luca.** Confrontare posizioni di collo e mani, varietà dei corpi e lettura dei gesti nei primi piani. Riprendere B2 dopo la revisione del personale e tenere B13 per l'interazione specifica con ciascuna macchina.

## B1-P2 · Abiti, postura e tre andature

Base di confronto [B1-P, f9c70ab](https://github.com/lallievi-cell/aurelia/commit/f9c70aba90ee0610fcaf1a3626a1ecee415aa607). I cinque dipendenti hanno gli stessi identificativi, ruoli e gesti nelle due riprese. La prima e la terza persona prima indossavano una giacca, anche se il loro guardaroba indicava camicia e maglione.

![Prima e dopo B1-P2, da sinistra camicia, polo, maglione, giacca e camice](art/campus-staff/confronto-b1p2.webp)

[Filmato di prova con tre persone nella stessa polo](art/campus-staff/personale-b1p2.mp4). Da sinistra, passo deciso con busto in avanti, regolare, rilassato con una spalla più bassa. La prova sincronizza le falcate per isolare il movimento di busto e braccia. In partita ciascun dipendente ha una fase di partenza propria.

- **Modelli.** Camicia con collo ripiegato, cravatta e cintura, polo a manica corta, maglione con bordo a coste e fascia bicolore, giacca con revers. Restano camice e tuta integrale. I quattro profili di busto modulano profondità, spalle, punto vita e lunghezza. Due ossa muovono il fondo del camice in ritardo rispetto alle cosce e lo lasciano assestare alla fermata.
- **Movimento.** Il generatore bilancia il bacino sugli appoggi e articola il polso nel saluto. Cambiano anche la pausa e l'ascolto. La variante di andatura deriva dall'identificativo, indipendentemente dal fisico, e conserva le tracce di bacino, gambe e piedi della stessa animazione. Chi porta una valigetta o una cassetta riduce l'arco del braccio impegnato. Gli occhi seguono la lettura e si spostano leggermente nelle pause. Il movimento ridotto neutralizza lo sguardo e le falde.
- **Soglie.** Il cambio di modello conserva la posizione precedente, il punto del passo, le animazioni in corso con i rispettivi pesi e la fase del battito delle palpebre. A metà falcata, nel passaggio dalla polo al camice a posizione invariata, la caviglia destra si spostava di 0,228–0,257 unità sui tre operatori. Dopo la correzione lo spostamento misurato è zero. Verificato anche il cambio di divisa a passo in corso e durante la transizione alla pausa.
- **Dimensioni.** Il GLB passa da 647.848 a 633.656 byte. L'esportatore riusa intervalli binari uguali verificando ogni blocco byte per byte. Sulle 12 animazioni la prova prima e dopo la compattazione confronta 8.387.652 posizioni dei vertici senza rilevare spostamenti. Restano un materiale e 12 animazioni. Lo scheletro passa da 24 a 27 ossa. Il campione del generatore ha 5.334 triangoli.
- **Verifiche.** Su tre operatori con la stessa polo il test confronta 24 istanti del passo e controlla che i piedi restino coerenti anche quando busti e braccia differiscono. La prova WebGL controlla le sagome in sei pose e alla scala della mappa. A quella scala le tre figure misurano 73–76 pixel in altezza nella scena di prova. Restano da giudicare a occhio sul dispositivo.

### Prova isolata con 120 dipendenti

Stesse identità nella stessa inquadratura, con ombre e indicatori. I triangoli sono quelli dei soli corpi attivi. Le chiamate di disegno includono pavimento, corpi, ombre e indicatori.

| Misura | B1-P | B1-P2 |
| --- | ---: | ---: |
| Triangoli in abiti da campus | 599.226 | 575.848 |
| Triangoli in camice o tuta | 581.436 | 583.996 |
| Geometrie in memoria nel campus | 68 | 87 |
| Geometrie in memoria in turno | 36 | 36 |
| Chiamate di disegno in entrambi i casi | 361 | 361 |

Dieci alternanze ulteriori tornano agli stessi conteggi per tenuta. Rimosse le 120 persone, il renderer torna da 243 a 3 texture e a 2 geometrie, come all'avvio. Il costo in geometrie distinte sul campus cresce con la varietà degli abiti. Questi conteggi non misurano la fluidità su un telefono fisico.

### Riprodurre il controllo

Usare Blender 4.3.2 e il comando di esportazione di B1-P. Per confrontare due revisioni, usare gli stessi script di ripresa su entrambi i codici con il relativo modello. Le immagini del confronto usano la vista `action`.

```sh
node --experimental-strip-types --test scripts/aurelia-staff-glb.test.mjs scripts/wg9-staff.test.mjs
WARDROBE=1 node scripts/crew-studio.mjs test-results/guardaroba
FRAMES=180 node scripts/crew-personality.mjs test-results/andature
```

Senza `FRAMES` il secondo studio produce le viste di controllo e la prova dei cambi d'abito. B2 riprende Quarantena e Spedizioni. Per B13 restano i contatti precisi con gli strumenti e il passaggio della tavoletta accanto agli arredi sui busti più larghi.


## B1-P3 · Volti, spalle e mani

**Ambito.** In partita e nei ritratti usare la stessa identità. Conservare percorsi, attrezzature, stati e formato dei salvataggi. La revisione riguarda la recitazione dei personaggi e non richiede comandi nuovi o migrazioni.

**Criteri di verifica.** A parità di inquadratura confrontare saluto, dialogo e presa con B1-P2. Verificare anche la mascherina, la tuta chiusa, il cambio di divisa sulla soglia, la pausa durante una frase, una mano occupata e il movimento ridotto. Controllare le risorse con 120 persone e ripetere selezione e inquadratura con mouse e touch.

[Filmato B1-P3 in studio](art/campus-staff/personale-b1p3.mp4) · [Confronto con B1-P2](art/campus-staff/confronto-b1p3.webp) · [Versione di partenza](https://github.com/lallievi-cell/aurelia/commit/147c4b185c8570bc90b8d8dce0837d92ffad1bab)

![Stessi personaggi e fotogrammi. Saluto e soddisfazione prima e dopo B1-P3](art/campus-staff/confronto-b1p3.webp)

- **Volto.** I quattro profili ora differiscono anche per mandibola e mento. Le iridi hanno cinque tonalità stabili, pupille e riflessi. Le sopracciglia e gli angoli della bocca sono indipendenti. Il parlato muove la mandibola e cambia la larghezza della bocca. Un sopracciglio sollevato segnala ascolto, la stanchezza abbassa gli angoli della bocca e la soddisfazione apre il sorriso. La mascherina lascia visibili le espressioni della parte alta del viso. La tuta chiusa conserva il visore.
- **Spalle.** Parte del peso della manica passa al petto e alla clavicola. Il saluto inizia dalla spalla, il gomito guida il gesto e il polso completa due archi. Nel dialogo il palmo si apre verso l'alto. Il personale con la cassetta nella destra saluta con la sinistra. Il movimento si inverte sul solo braccio interessato, conservando passo e appoggi.
- **Mani.** Il palmo si raccorda alle tre dita stilizzate. Il pollice si apre nel saluto e si oppone alle altre dita sul manico o sul bordo del taccuino. Rifatti i manici delle borse e la posizione del taccuino. Corrette le traiettorie vicino al camice nelle pause, nel saluto, durante gli stiramenti e nel parlato.
- **Continuità.** La pausa congela i controlli facciali. Il cambio di distintivo a metà frase conserva l'espressione. Con movimento ridotto il volto rimane in posa neutra. Il ritratto usa lo stesso modello della mappa, con la propria posa e senza ereditare l'espressione temporanea del personaggio.
- **Copertura e limiti.** Il controllo locale ha campionato mani, impugnature e taccuino e tutte le dodici animazioni su quattro profili del busto. Nella verifica del taccuino rimangono contatti sotto il polsino, nella giuntura con la manica. Nessuna intersezione rilevata nei campioni delle dita con il camice. Restano da verificare i punti di contatto sulle macchine reali della mappa in B13 e la leggibilità dei gesti su telefono fisico.

### Confronto tecnico

| Misura | B1-P2 | B1-P3 |
| --- | ---: | ---: |
| Modello GLB in byte | 633.656 | 649.480 |
| Ossa dello scheletro | 27 | 35 |
| Animazioni esportate | 12 | 12 |
| Triangoli del campione Blender | 5.334 | 5.402 |
| Triangoli dei corpi di 120 persone sul campus | 575.848 | 584.712 |
| Triangoli delle stesse persone in turno | 583.996 | 589.868 |
| Chiamate di disegno con ombre e indicatori | 361 | 361 |

La prova isolata mantiene una sola mesh attiva per persona e un materiale per il modello. Dopo altre dieci alternanze di abito, le geometrie in memoria restano 87 sul campus e 36 in turno. Dopo il rilascio si torna a due geometrie e tre texture. Queste misure non sono una prova di fluidità sull'hardware del giocatore.

### Riprodurre il confronto

Usare la stessa versione di `crew-acting.mjs` e `crew-acting-scene.mjs` nelle due copie del gioco e il rispettivo GLB. Il saluto e la risposta occupano i primi quattro secondi. Dal secondo 4 al secondo 8 si vedono parlato, ascolto, fatica ed esultanza. Gli ultimi quattro secondi mostrano taccuino e valigetta. In primo piano gli indicatori di ruolo sono nascosti e una luce di riempimento rende visibile il profilo dei visi.

```sh
blender -b --factory-startup --python-exit-code 1 --python tools/blender/generate_staff_glb.py
node --experimental-strip-types --test scripts/aurelia-staff-glb.test.mjs scripts/wg9-staff.test.mjs
FRAMES=288 node scripts/crew-acting.mjs test-results/recitazione
node scripts/crew-personality.mjs test-results/andature
```

Senza `FRAMES` lo studio produce tredici viste di controllo. La sequenza completa verifica i limiti dell'inquadratura in tutti i 288 fotogrammi. Per la prova in partita usare `scripts/crew.mjs` sulla build Pages. La prossima tappa della roadmap è **B2 · Quarantena e Spedizioni**.

## B2 · Quarantena e Spedizioni

**Scopo.** Nelle due sale logistiche il giocatore deve poter distinguere ingresso, controllo e uscita dalla forma degli strumenti e dai segni a pavimento. La Gabbia e il Registro servono la Quarantena. La Baia e il Logger GDP servono Spedizioni. Usare gli stessi quattro modelli nel negozio e nella mappa. Conservare regole, bilanciamento, inventario, impronte, ingressi, salvataggi e posizione delle decorazioni.

**Criteri.** Confrontare sale vuote e attrezzate, impianti pronti, attivi e spenti, le quattro rotazioni e gli ampliamenti. Provare gli accostamenti al Magazzino e l'accesso a stanza piena. Verificare anche la leggibilità dei quattro pannelli segnalati da Luca, con tocco e mouse. Usare i dati di gioco già disponibili per le animazioni, senza introdurre nuove operazioni manuali.

[Prima e dopo, le due sale](art/b2/furnished.webp) · [Prima e dopo, i quattro strumenti](art/b2/working.webp) · [Base B1-P3](https://github.com/lallievi-cell/aurelia/commit/f70a3a395e89d1769b08e17ca3504aef65825ab1)

![Quarantena a sinistra e Spedizioni a destra. In alto la versione precedente, in basso B2](art/b2/furnished.webp)

- **Quarantena.** Il lucchetto smaltato e le barre gialle distinguono la zona di attesa. La Gabbia riutilizza i colli del Magazzino. Il Registro ha raccoglitori, lettore e una pagina su cui passa la luce dello scanner. Un ricevimento riuscito nella settimana corrente mette in attività gli strumenti accesi. Prenotazioni, scarichi falliti e ricevute vecchie non avviano la scansione.
- **Spedizioni.** Corsie verde petrolio, doppie frecce e protezioni arancioni. La Baia orienta il collo di un quarto di giro con una breve sosta sotto il lettore. Il Logger GDP usa un monitor inclinato e due terminali. Le ultime vendite registrate dei prodotti propri animano il reparto. I colli illustrano la funzione degli strumenti. Non rappresentano un conteggio delle scorte o una nuova simulazione di trasporto.
- **Segnali.** Spunta su entrambi i lati quando la postazione è pronta, triangolo durante l'attività e croce quando è fuori servizio. Lo spegnimento ha precedenza sul segnale del reparto. La segnaletica a pavimento si nasconde nelle viste diagnostiche e lascia libero il lato dell'ingresso. Gli inserti a parete si abbassano insieme al muro e non occupano gli spazi delle decorazioni acquistate.
- **Rotazioni a stanza piena.** Con la gabbia e la baia a 90° o 270° il basamento poteva attraversare il banco opzionale sulla parete nord. Il banco adesso si accorcia in profondità secondo gli ingombri reali e si nasconde se manca lo spazio per il monitor. La stessa prova include gli armadietti e la climatizzazione della Suite sterile in vista di B3.
- **Inventario.** 38 attrezzature con contributi Blender su 99. Rimangono 61 tipi dal B3 al B10. Le 54 decorazioni acquistabili sono invariate. Nelle 136 varianti misurate il solo cambiamento del manifesto è il perno rotante della Baia. Le dimensioni occupate restano uguali.
- **Confronto.** Con la stessa camera e le stesse luci nello studio, le chiamate di disegno dei quattro strumenti attivi scendono da 120 a 75, comprese le ombre. Le due anteprime arredate insieme passano da 151 a 103 chiamate e da 33.246 a 35.534 triangoli. Sono misure della scena di prova. Restano da verificare prestazioni e leggibilità su dispositivo fisico.

### Riprodurre B2

Dalla radice del progetto con Blender 4.3.2, Node e Chromium di Playwright. I due ultimi comandi richiedono la build Pages in anteprima su `http://127.0.0.1:8080/aurelia/` oppure `AURELIA_TEST_URL`. Per il confronto con B1-P3 copiare i soli script di cattura e impostare `B2_BASELINE=1` per il vecchio comportamento dei segnali.

```sh
for part in quarantine shipping logistics_signs; do
  blender -b --factory-startup --python-exit-code 1 --python "tools/blender/$part.py"
done
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/b2-logistics.test.mjs
node scripts/b2-studio.mjs
node scripts/b2-browser.mjs
node scripts/b2-mobile.mjs
```

**Prossimo passaggio.** B3, Suite sterile e Spogliatoio. Riprendere la stessa prova su ingressi e passaggi, soprattutto al cambio di divisa.

## B3 · Suite sterile e Spogliatoio

**Obiettivo di gioco.** Capire dalla mappa dove si cambiano gli addetti e dove stanno lavorando, anche a muri abbassati. Riconoscere le due sale prima dell'acquisto e i sei strumenti nuovi accanto al bioreattore già disponibile. Il cambio deve essere leggibile anche se un addetto attraversa il corridoio o riprende la partita a metà tragitto.

**Ambito.** Solo rappresentazione. Restano invariati prezzi, ricette di gioco, percorsi, capienza, regole di accesso, posizionamento e salvataggi. Riutilizzare i dati di movimento e di attività delle stanze. Nessuna nuova azione da effettuare a mano. Conservare segnaletica, decorazioni acquistate, finestre della Suite e passaggi liberi.

**Prove previste.** Confrontare sale vuote e piene, le quattro rotazioni, le anteprime e gli strumenti spenti, pronti e in movimento. Controllare le corse delle parti mobili e le dimensioni in ogni variante. Riprodurre una coda, l'uscita dallo Spogliatoio, il passaggio in corridoio e l'arrivo in divisa. Provare la selezione con tocco e mouse.

[Prima e dopo, le due sale](art/b3/furnished.webp) · [Sei modelli in movimento](art/b3/working.webp) · [Quattro momenti del percorso](art/b3/attire.webp) · [Base B2](https://github.com/lallievi-cell/aurelia/commit/76fc50dda1ea44725b34a0c2cfc7185c307ce6a0)

![Spogliatoio e Suite nelle anteprime del negozio. In alto B2, in basso B3](art/b3/furnished.webp)

- **Spogliatoio.** Pannelli avorio, cuciture a pavimento, insegna con la casacca e gruccia sugli armadietti. Quando un dipendente ammesso attraversa la soglia, si apre la serrandina e scorre il varco. La sola coda, un comando o un caricamento non ripetono il gesto. Il movimento è una rappresentazione del turno, indipendente dall'istante esatto del singolo passo.
- **Suite sterile.** Vetri azzurri con riflessi, battiscopa indaco e soglia con impronte. Il banco presenta il cambio quando entra un addetto. La ventola segue l'attività della sala. La giostra si muove insieme all'isolatore. Si conservano gli stati di riposo e arresto con indicatore leggibile su entrambe le facce. Le animazioni in studio mostrano tutti i movimenti insieme per confrontare i modelli.
- **Divisa.** Il dipendente in coda resta in abiti del campus. Dopo il cambio conserva la tuta nel tragitto verso il reparto, anche se la settimana termina nel corridoio. Il ritratto usa la stessa regola. Restano distinti le uscite per la pausa, le riassegnazioni e gli spostamenti normali. Le prese specifiche degli strumenti e le interazioni puntuali restano in B13.
- **Ingombri.** Verificati 99 strumenti e 136 varianti. Il controllo misura l'intera corsa delle quattro parti scorrevoli includendo entrambi i fine corsa. Il manifesto aggiunge i perni della giostra e della ventola. Invariate tutte le dimensioni. Provate le 28 rotazioni delle sette attrezzature installate, il ripristino della disposizione e gli aumenti di livello. La prova in browser usa una partita con un addetto in coda e il varco senza corrente per distinguere il movimento del personaggio da quello della macchina.
- **Rendering.** A parità di vista e illuminazione, lo studio passa da 191 a 94 chiamate di disegno con i sei nuovi strumenti attivi, da 44.906 a 42.906 triangoli. Per le due anteprime arredate le chiamate scendono da 264 a 163 e i triangoli salgono da 59.466 a 61.614. Sono dati di scena. Verificare fluidità e leggibilità anche su telefono fisico.
- **Inventario.** 44 tipi di attrezzatura con parti Blender su 99. Rimangono 55 tipi tra B4 e B10. Le 54 decorazioni acquistabili sono invariate.

### Riprodurre B3

Dalla radice del progetto con Blender 4.3.2, Node e Chromium di Playwright. Per il confronto con B2 copiare il solo script di studio sulla versione precedente e confrontare le stesse viste. L'ultimo comando richiede l'anteprima Pages su `http://127.0.0.1:8080/aurelia/` oppure `AURELIA_TEST_URL`.

```sh
for part in gown sterile ward_signs; do
  blender -b --factory-startup --python-exit-code 1 --python "tools/blender/$part.py"
done
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/b3-*.test.mjs
node scripts/b3-studio.mjs
node --experimental-strip-types scripts/b3-attire-browser.mjs
```

**Prossimo passaggio.** B4, Confezionamento e Stabilità. Distinguere le cinque attrezzature da lontano e provare visibilità degli addetti, arresto e riavvio anche nelle sale minime.

## B4 · Confezionamento e Stabilità

**Obiettivo di gioco.** Distinguere le due sale a distanza e riconoscere oggetti, ruoli e attività quando il locale è al minimo delle dimensioni. Rendere visibili i tre livelli della blisteratrice, distinguere prodotti e strumenti, mostrare l'arresto e il riavvio anche dopo una rotazione.

**Ambito.** Aggiornare solo la rappresentazione delle cinque attrezzature esistenti, dal catalogo alla mappa. Usare le azioni già registrate dal gioco, senza introdurre nuove richieste al giocatore. Stesse regole economiche, stessi salvataggi, nessun cambio di ingombri o di accesso.

**Criteri.** Confrontare sale vuote e piene, provare le attrezzature in ogni orientamento e a corrente interrotta. Verificare che arredi automatici e acquistati, addetti, porte, finestre e pareti abbassate restino compatibili. Controllare le corse delle parti mobili, la selezione con tocco e la lettura delle scene in formato telefono.

[Prima e dopo, le due sale](art/b4/furnished.webp) · [Cinque attrezzature in funzione](art/b4/working.webp) · [Tre livelli della blisteratrice](art/b4/levels.webp) · [Sale minime in partita](art/b4/mobile.webp) · [Base B3](https://github.com/lallievi-cell/aurelia/commit/fe1aa33c5e26c0b88171b70d5ac93d4d2468e706)

![Anteprima del negozio con le due sale arredate. In alto B3, in basso B4](art/b4/furnished.webp)

- **Confezionamento.** Un cartone aperto identifica l'astucciatrice. La bobina della blisteratrice e il codice a barre sul portale della serializzazione si riconoscono anche dall'alto. Sulle pareti compaiono targhe a forma di pacco e sul pavimento frecce e fasce arancioni. I due potenziamenti della blisteratrice aggiungono una calotta e una spia rialzata.
- **Stabilità.** La clessidra sulle vetrate lilla e le tacche sul pavimento riprendono il tema del tempo. Il sole, il termometro e il ripiano dietro il vetro distinguono la camera climatica dallo schedario con calendario e cartelle colorate.
- **Attività.** La pressa si abbassa e gli astucci avanzano quando il resoconto della settimana registra una consegna, anche senza incasso. Lo scanner si sposta sulle tre confezioni in caso di vendite. La camera, che dà un bonus passivo, segnala i controlli qualità svolti in settimana. L'archivio apre il cassetto durante il lavoro su un dossier. Sono segnali visivi del campus. Nessun nuovo processo, requisito o premio. In assenza di attività le macchine restano ferme. Un guasto, la mancanza di corrente o il fermo hanno la precedenza.
- **Ingombri.** Confermate le misure di 99 strumenti e 136 varianti. Verificate 60 combinazioni di posizione e livello con ripristino della disposizione, sette varianti animate, 24 configurazioni dei muri e 96 viste. La decorazione a pavimento lascia sgombro il lato d'ingresso e scompare nelle viste informative. Le fasce e le targhe lasciano spazio agli arredi acquistabili.
- **Rendering.** Nello studio WebGL a inquadratura e luce fisse le cinque macchine attive passano da 155 a 85 chiamate di disegno e da 51.564 a 45.602 triangoli. Le due anteprime arredate passano da 194 a 114 chiamate e da 56.874 a 55.826 triangoli. A sale vuote i dettagli delle pareti aumentano i triangoli da 5.322 a 10.206, con 31 chiamate contro 41. Questi dati riguardano le singole scene di confronto. La fluidità su telefono fisico resta da misurare.
- **Inventario.** 49 tipi di attrezzatura con componenti Blender su 99. Rimangono 50 tipi tra B5 e B10. Le 54 decorazioni acquistabili sono invariate.

**Prova su mappa.** La prova in Chromium carica una partita di test e invia al renderer gli stati del turno successivo. Nelle immagini il gioco è in pausa e la barra superiore riporta il turno di partenza. I locali occupano 3 × 2 e 2 × 2 caselle. Gli addetti restano visibili vicino alle porte. Quando i locali sono affiancati, la parete del vicino può coprire la parte inferiore dello strumento più vicino al muro. Controllare anche la vista ruotata nella verifica complessiva B14.

### Riprodurre B4

Usare Blender 4.3.2, Node e il Chromium di Playwright. Per confrontare B3 e B4, eseguire lo stesso script di studio in entrambe le versioni e confrontare le viste `working`, `empty` e `furnished`. Per l'ultima prova servire l'anteprima Pages all'indirizzo `http://127.0.0.1:8080/aurelia/` oppure indicare la base in `AURELIA_TEST_URL`.

```sh
for part in pack stability finishing_signs; do
  blender -b --factory-startup --python-exit-code 1 --python "tools/blender/$part.py"
done
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/b4-*.test.mjs
node scripts/b4-studio.mjs
node --experimental-strip-types scripts/b4-browser.mjs
```

**Prossimo passaggio.** B5, Prototipazione, Sviluppo prodotti e Preclinico. Distinguere gli otto strumenti, soprattutto i diversi banchi e i freezer, a zoom di gioco e nelle anteprime del negozio.

## B5 · Prototipazione, Sviluppo prodotti e Preclinico

**Obiettivo di gioco.** A colpo d'occhio, riconoscere il banco delle proposte, lo studio con i campioni e gli strumenti del Preclinico. Capire quali postazioni stanno lavorando e distinguere gli armadi dai freezer anche nelle sale minime.

**Ambito.** Otto strumenti già presenti, inclusi i tre livelli della piattaforma saggi. Modelli, pareti, soglie, pavimenti e animazioni per mappa e negozio. Conservare scelte, regole, percorsi, ingombri, economia e salvataggi. Usare solo i dati delle attività già presenti, senza nuovi comandi.

**Criteri.** Confrontare B4 e B5 nella stessa luce. Verificare anteprime vuote e piene, rotazioni e accessi, decorazioni, lavoro, inattività, pausa, guasto, ripristino, selezione al tocco e coerenza degli ingombri. Distinguere macchina attiva da una scelta che aspetta il giocatore.

[Prima e dopo, le sale](art/b5/furnished.webp) · [Otto strumenti](art/b5/working.webp) · [Tre livelli](art/b5/levels.webp) · [Mappa su telefono emulato](art/b5/mobile.webp) · [Base B4](https://github.com/lallievi-cell/aurelia/commit/87bb3929f3e043df5ea49282f8b171f5be15e390)

![Anteprime arredate delle tre sale, B4 sopra e B5 sotto](art/b5/furnished.webp)

- **Prototipazione.** Le tacche da righello sul bordo della stanza richiamano il banco e le matite sulle vetrate. Il modello verde acqua e quello dorato si alternano in primo piano. Il cursore del comparatore percorre il quadrante. I due colori rappresentano le alternative disponibili. Il cursore non anticipa la scelta.
- **Sviluppo prodotti.** La lente segue i tre campioni sul banco. Il simulatore ha uno schermo curvo con un indicatore scorrevole. L'armadio presenta un vassoio e riprende la tenda a righe delle finestre. Il grafico è illustrativo e non rappresenta una previsione numerica.
- **Preclinico.** Lo scudo verde identifica il reparto. Durante un progetto attivo scende l'obiettivo della piattaforma saggi, scorre il cursore sotto lo scudo e si apre il freezer a pozzetto. La piattaforma acquista una seconda calotta e poi due oculari. L'armadio e il freezer seguono l'attività della sala e non introducono cicli o scorte.
- **Personale.** Il segnale che muove le macchine controlla anche le postazioni dei ricercatori. I due studi da una settimana liberano i banchi quando la scelta spetta al giocatore. I ricercatori già arrivati prendono una postazione attiva disponibile, senza sovrapporsi o occupare armadi e freezer. I gesti al banco, alla console e sulla piattaforma usano le animazioni del personale. Non vengono creati ordini fittizi.
- **Prove.** Verificati 99 strumenti e 136 varianti di ingombro. I test B5 coprono 10 varianti animate, 96 configurazioni di livello e rotazione con ripristino, 36 configurazioni di porte e pareti e 144 viste. Prova mappa su Chromium a 390 × 844 e 1280 × 800 con tre addetti, attività, fermo, guasto, ripristino e attesa della scelta. Il tocco sulla piattaforma seleziona il Preclinico. La prova inietta i turni di una partita di test nel renderer locale, con la barra superiore in pausa.
- **Costo grafico.** A luce, vista e attrezzature uguali, le tre sale arredate passano da 346 a 162 chiamate di disegno e da 60.176 a 72.064 triangoli. Gli otto strumenti attivi passano da 275 a 118 chiamate e da 49.302 a 52.726 triangoli. La maggiore complessità delle sagome e delle vetrate aumenta i triangoli. Le superfici raggruppate e gli inserti piatti riducono le chiamate. Misurare la fluidità su telefono fisico, in particolare a campus affollato.
- **Inventario.** 57 tipi di attrezzatura con componenti Blender su 99. Rimangono 42 tra B6 e B10 e 19 decorazioni a parete da completare in B11.

### Riprodurre B5

Eseguire dalla radice con Blender 4.3.2, Node e Chromium di Playwright. Per il confronto con B4 copiare solo lo script di studio nella versione precedente. L'ultima prova richiede la build Pages in anteprima su `http://127.0.0.1:8080/aurelia/` oppure `AURELIA_TEST_URL` con l'indirizzo dell'anteprima.

```sh
for part in prototype devstudio preclinical design_windows; do
  blender -b --factory-startup --python-exit-code 1 --python "tools/blender/$part.py"
done
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/b5-*.test.mjs
node scripts/b5-studio.mjs
node --experimental-strip-types scripts/b5-browser.mjs
```

**Prossimo passaggio.** B6, Unità cliniche di fase I e fase II/III. Distinguere le due sale, modellare nove strumenti e controllare visibilità dei posti, monitor, ingressi e passaggi con la camera ruotata.

## B6 · Unità cliniche

- Due reparti riconoscibili a stanza vuota, nove strumenti animati e tre livelli per ciascun monitor. La fase I si distingue per il battito dorato e la fase II/III per gli istogrammi su indaco.
- Il giocatore deve vedere quando il personale è al lavoro e quando aspetta una scelta. Animare solo le attrezzature disponibili nella sala interessata. Conservare regole, salvataggi e ingombri.
- Controllare ingressi, pareti, decorazioni, accesso alle postazioni, spostamenti, fermo, ripresa e selezione. Confrontare mappa, catalogo, livelli installati, albero delle tecnologie e relative schede.

[Sale vuote](art/b6/empty.webp) · [Sale arredate](art/b6/furnished.webp) · [Attrezzature](art/b6/working.webp) · [Potenziamenti](art/b6/levels.webp) · [In partita](art/b6/mobile.webp) · [Albero e schede](art/b6/technology.webp)

![Le due anteprime arredate, B5 in alto e B6 in basso](art/b6/furnished.webp)

- **Unità di fase I.** Il battito attraversa il vetro e ritorna sul bordo del pavimento. La coperta segue il movimento del letto. Monitor con cursore e farmacia con cassetto scorrevole hanno profili diversi. Gli accessori dei livelli 2 e 3 sono visibili anche da dietro.
- **Unità di fase II e III.** La centrale guadagna schermi laterali e spie. Si muovono anche le colonne della biostatistica, il campanello di farmacovigilanza, il pacco sul nastro di Unit dose, il montacarichi e il cassetto dell’archivio. Archivio attivo solo in fase III.
- **Segnali in partita.** Il clinico arrivato in sala usa una postazione libera durante uno studio attivo. Un guasto, la mancanza di corrente o una scelta in sospeso fermano le animazioni interessate. Si può lavorare con il secondo reparto mentre il primo aspetta. Le regole di avanzamento e i costi non cambiano.
- **Anteprime.** Il livello e il materiale fanno parte della chiave della miniatura installata. Dieci coppie di oggetti hanno posizioni separate nell’albero, comprese otto che prima condividevano la stessa origine. La camera verifica i margini verticali dei modelli, compresi quelli alti. Il negozio mostra il livello iniziale. La scheda mostra il livello acquistato. I nodi tecnologici mantengono il livello rappresentativo previsto dal disegno di ciascuna tecnologia.
- **Misure.** A parità di vista delle due sale arredate, 357 → 165 chiamate di disegno e 93.510 → 84.150 triangoli. A sale vuote i dettagli sulle finestre portano i triangoli da 7.758 a 16.854 e le chiamate da 49 a 31. Sono misure della scena di confronto in Chromium. Fluidità su telefono fisico ancora da misurare.
- **Prove.** 13 varianti animate, 97 fotogrammi per variante, 108 disposizioni e 24 combinazioni di pareti, livelli e ingressi. Inventario degli ingombri invariato. La prova in partita esercita guasti, ripristino, scelta, pausa e tocco sul monitor, con viste desktop e quattro rotazioni su mobile.

### Riprodurre B6

Dalla radice del progetto con Blender 4.3.2, Node e Chromium di Playwright. Per confrontare B5 e B6 usare il medesimo script di studio su entrambe le versioni. Per le ultime due prove avviare l’anteprima della build Pages e impostare `AURELIA_TEST_URL` sul relativo indirizzo con percorso `/aurelia/`.

```sh
for part in phase1 clinical_hub clinical_storage clinical_windows; do
  blender -b --factory-startup --python-exit-code 1 --python "tools/blender/$part.py"
done
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node --experimental-strip-types --test scripts/b5-walls.test.mjs scripts/b6-*.test.mjs
node scripts/b5-studio.mjs test-results/b6 --clinical
node scripts/b6-browser.mjs
node scripts/b6-catalog.mjs
```

**Prossimo passaggio.** B7, Centralina, Acque e Officina. Nove strumenti da rifare con le tre stanze e le relative anteprime in tutta l’app.

## B7 · Centralina, Acque e Officina

**Obiettivo visivo.** Riconoscere i tre locali anche vuoti, distinguere alimentazione e interruzione da entrambi i lati, leggere gli interventi del tecnico. Verificare porta, passaggio, pareti arredabili, livelli e corrispondenza delle miniature in tutta l’app, albero incluso.

[Prima e dopo a stanza vuota](art/b7/empty.webp) · [Arredi](art/b7/furnished.webp) · [Nove macchine](art/b7/working.webp) · [Livelli](art/b7/levels.webp) · [In partita](art/b7/mobile.webp) · [Albero e schede](art/b7/technology.webp)

![Centralina, Acque e Officina arredate. B6 sopra e B7 sotto](art/b7/furnished.webp)

- **Centralina.** Fulmini smaltati su fondo giallo, doppia canalina e bordo blu. Il gruppo elettrogeno ha un rotore e il trasformatore due bobine. Entrambi cambiano aspetto a ogni livello. Il quadro ha un cursore mobile. Le frecce dell'accumulatore seguono la carica del campus e pulsano nella direzione del trasferimento. A riserva piena senza prelievo restano ferme. La dimostrazione di studio mostra tutta la corsa. La stanza parte con due posti e arriva a tre con Riserva. Verificare i quattro modelli in configurazioni alternative.
- **Acque.** Onde e gocce riprendono le due tubazioni della parete. Il PW ha due corpi turchesi e il WFI un arco in rame. Le bolle hanno un ritmo diverso dall'onda. I due circuiti possono perdere alimentazione separatamente.
- **Officina.** Chiavi smaltate, griglie, pavimento caldo e bordo a bande oblique. Il tecnico rientra al banco dopo un intervento. Il registro del turno indica se ha usato il carrello e i ricambi. Si muovono la morsa e solo gli accessori coinvolti. Il campo facoltativo per i ricambi conserva la lettura delle vecchie partite. Prezzi, capacità e percorsi sono invariati.
- **Stanze e decorazioni.** Le pareti restano piene. I rilievi occupano il lato del pannello e le canaline passano sotto l'area riservata alle decorazioni. La parete con la porta resta senza bordo stampato. Controllare i quattro orientamenti e i tre livelli. Le targhette fisse sono parte dell'architettura. Le decorazioni acquistabili restano nel conteggio B11.
- **Anteprime.** Il catalogo delle stanze mostra un possibile arredo. La scheda installata mostra il livello della macchina. Energia del campus affianca generatore e trasformatore, Acque i due circuiti e Manutenzione banco e carrello. Il quadro e la riserva hanno nodi dedicati. Aprire gli sblocchi per le singole miniature, incluso l'armadio ricambi. Il test di catalogo confronta ora anche i livelli di tutti gli strumenti potenziabili. Copre 292 immagini, di cui 130 viste di catalogo, 47 ritratti dei livelli, 60 viste delle stanze, 49 tecnologie, tre materiali e tre fasi di ricerca. Le 136 varianti di ingombro restano una misurazione distinta.
- **Misure.** A parità di vista nello studio le chiamate di disegno delle tre stanze arredate passano da 285 a 150 e i triangoli da 74.456 a 76.608. Per i nove strumenti in attività si passa da 302 a 128 chiamate e da 85.916 a 83.150 triangoli. Sono misure della scena in Chromium, senza stime di FPS sul telefono.

### Riprodurre B7

Usare Blender 4.3.2 dalla radice del progetto. Per lo studio comparativo eseguire lo stesso script su entrambe le versioni. Per le prove in partita e nell'albero avviare il server di anteprima di Pages e impostare `AURELIA_TEST_URL` sul percorso `/aurelia/`. Eseguire il test dell'albero con lo stesso Chromium e la stessa build del catalogo per confrontare i PNG.

```sh
for source in power water workshop utility_signs
do
  blender -b --factory-startup -t 2 --python-exit-code 1 --python "tools/blender/$source.py"
done
node --experimental-strip-types --test scripts/b5-walls.test.mjs scripts/b7-art.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node scripts/b5-studio.mjs test-results/b7 --utilities
node scripts/b7-browser.mjs
node scripts/b6-catalog.mjs test-results/b7-catalog
node scripts/b7-tree.mjs test-results/b7-catalog
```

**Prossimo passaggio.** B8, Affari regolatori, Ufficio personale e Sala incontri. Sei strumenti. Coordinare sedute e pose nei colloqui e nelle riunioni, poi verificare le tre stanze anche vuote e controllare anteprime e sblocchi.

## B8 · Uffici, sedute e proporzioni del personale

[Locali vuoti](art/b8/empty.webp) · [Arredati](art/b8/furnished.webp) · [Strumenti](art/b8/working.webp) · [Livelli](art/b8/levels.webp) · [Mappa mobile](art/b8/mobile.webp) · [Tecnologie e schede](art/b8/technology.webp) · [Braccia e sedute](art/b8/arms.webp)

![Le tre sale con gli arredi. B7 sopra e B8 sotto](art/b8/furnished.webp)

### Sale e attrezzature

| Locale | Dettagli visibili anche a stanza vuota | Arredi e attività |
| --- | --- | --- |
| Affari regolatori | Sigillo, blu e oro | Archivio dossier con cassetto scorrevole e tre livelli. Banco brevetti con doppio colpo del timbro nella settimana del deposito riuscito. |
| Ufficio personale | Cuore, turchese e corallo | Banco colloqui con scheda mobile e Terminale candidature con scansione. Il candidato compare al tavolo nella settimana del colloquio. |
| Sala incontri | Fumetti accoppiati e vetri prugna | Tavolo negoziale con penna e Terminale accordi con pressa. Il cliente partecipa quando l’accordo è attivo nella sala. |

Il commerciale cerca il lato opposto alla seduta, poi i fianchi accessibili. Il visitatore segue posizione e rotazione del mobile. I piedi poggiano sulla pedana, le mani restano sopra il piano e i movimenti si fermano in pausa. Nessuna valigetta, cartellina o indicatore di ruolo sugli ospiti seduti. Il campo facoltativo `patentWeek` conserva la settimana del deposito per la sola rappresentazione nel locale. Costi e regole di avanzamento invariati.

### Braccia e contatti

![Personale prima e dopo la revisione delle braccia, con dettaglio dei visitatori](art/b8/arms.webp)

Nel GLB la somma dei segmenti spalla–gomito e gomito–polso passa da 0,29663 a 0,26605 unità, circa il 10,3% in meno. La correzione coinvolge maniche, avambracci e accessori. Mani e gambe conservano le dimensioni originali. Blender ricalcola la piega dei gomiti e l’orientamento dei polsi prima di esportare le animazioni. I dodici nomi delle clip restano invariati. Il modello procedurale di riserva ha proporzioni proprie, con braccia da 0,362 a 0,302 unità e avanzamento della spalla per mantenere la profondità di lavoro.

| Clip nel GLB | Confronti B7–B8 | Scarto massimo del polso in unità del modello |
| --- | ---: | ---: |
| Work | 98 | 0,000106 |
| Work_Inspect | 98 | 0,000346 |
| Sit_Work | 98 | 0,00000022 |

Misura in Three.js a 24 fotogrammi al secondo, da 0 a 2 secondi inclusi, su entrambe le mani. Il confronto verifica la traiettoria precedente nello spazio del personaggio. Non certifica la posizione delle dita su ogni comando di ciascuna delle 99 attrezzature, né le transizioni fra clip. In B9 verificare anche la presa di tazze, i pasti e l’appoggio sul banco durante la lezione.

### Verifiche e riproduzione

- Provate 72 configurazioni di collocamento in Node e gli scenari in partita in Chromium a 390×844 e 1280×800. Verificati quattro orientamenti dei tavoli, piedi e mani, fine colloquio, fermo, ripristino e selezione al tocco. Nessun ingombro da aggiornare su 136 varianti.
- 292 immagini del catalogo, poi confronto con Affari regolatori, Brevetti, Partnership, Selezione mirata e Licensing nell’albero e nelle rispettive schede. Controllati anche i nove sblocchi di stanze e attrezzature. L’Archivio dossier installato cambia anteprima a entrambi i potenziamenti.
- Inquadratura di studio delle tre sale arredate, da 299 a 134 chiamate di disegno e da 59.876 a 75.102 triangoli. Sei strumenti in attività, da 228 a 90 chiamate e da 49.910 a 50.442 triangoli. Non sono misure di fluidità sul dispositivo.

Per rigenerare gli asset usare Blender 4.3.2. I tre comandi finali di verifica in partita richiedono un’anteprima Pages già avviata, con `AURELIA_TEST_URL` e `PAGES_DIST` riferiti alla stessa build.

```sh
for source in conversations regulatory office_windows generate_staff_glb
do
  blender -b --factory-startup -t 2 --python-exit-code 1 --python "tools/blender/$source.py"
done
node --experimental-strip-types --test scripts/b5-walls.test.mjs scripts/b8-*.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node scripts/b5-studio.mjs test-results/b8 --offices
node scripts/b8-browser.mjs
node scripts/b6-catalog.mjs test-results/b8-catalog
node scripts/b7-tree.mjs test-results/b8-catalog test-results/b8-tree --offices
```

Il test dei polsi include cinque istanti per clip. Per ripetere il confronto su tutti i fotogrammi, fornire il modello della revisione B7 tramite `B8_REFERENCE_GLB`.

```sh
mkdir -p test-results
git show eb83c49306979142204df6631df136864231239b:public/models/staff_character.glb > test-results/b7-staff.glb
B8_REFERENCE_GLB=test-results/b7-staff.glb node --experimental-strip-types --test scripts/b8-arm.test.mjs
```

**Prossimo passaggio.** B9, Mensa, Aula di formazione e Sala relax. Dodici arredi da rivedere con le sale e le anteprime, comprese le azioni di sedersi e rialzarsi, gli spazi di passaggio e la visibilità delle mani.

## B9 · Mensa, Aula di formazione e Sala relax

**Ambito e criteri.** Dodici arredi esistenti, tre sale anche vuote, gesti delle persone sedute e anteprime nel catalogo e nell’albero. Nessun costo, bonus, sblocco o dato del salvataggio da modificare. I pasti e il riposo seguono le visite effettive. Verificare che gli arredi ruotati rispettino sedute, porte e passaggi, che gli oggetti in mano spariscano al rientro e che pausa e movimento ridotto siano rispettati. Controllare anche i corsi a coppie e il caso senza partecipanti.

[Locali vuoti](art/b9/empty.webp) · [Arredati](art/b9/furnished.webp) · [Dodici arredi](art/b9/working.webp) · [Mappa mobile](art/b9/mobile.webp) · [Tecnologie e schede](art/b9/technology.webp) · [Pose](art/b9/poses.webp)

Nei confronti delle stanze la prima riga mostra B8, la seconda B9. Da sinistra si vedono Sala relax, Mensa e Aula di formazione.

| Stanza | Ambiente e arredi | Interazione in partita |
| --- | --- | --- |
| Mensa | Vetri con campana da portata, bordo a scacchi, tavolo apparecchiato per quattro e bancone con tenda a righe | Il vassoio si muove durante il servizio. La persona porta la focaccia o la tazza alla bocca, secondo il posto e la settimana. |
| Aula di formazione | Libri sui vetri, pavimento con tacche, postazione docente, lavagna, simulatore, banco qualifiche, postazione tutor e banco a coppie | Animazione della postazione in uso. L’ultima lezione resta visibile anche se il corso accelerato termina nella settimana di arrivo. Ai banchi la matita segue il foglio. |
| Sala relax | Lune e stelle, legno con intarsi, distributore di caffè, poltrona, divano e angolo lettura | Due posti sul divano e libro aperto in poltrona. Il distributore segue le visite se in servizio. |

**Personale e contatti.** B9 usa lo scheletro e le braccia di B8. La posa delle persone sedute corregge gomiti e ginocchia dopo il campionamento delle animazioni. I quattro accessori condividono geometrie e materiale. Cartellina e valigetta lasciano libere le mani e riappaiono alla ripresa del lavoro. Piani del tavolo e dei banchi abbassati nei sorgenti Blender. Rimosso un terminale di contorno che ostruiva l’accesso laterale alla quarta sedia in mensa.

**Anteprime.** Il nodo Formazione mostra cattedra e lavagna. Il catalogo, i ritratti delle tecnologie e le attrezzature installate usano i modelli 3D del gioco. Le 12 attrezzature di B9 hanno un solo livello. La stanza arredata del catalogo illustra una disposizione d’esempio.

**Verifica locale.**

- 724 test superati. Inclusi 61 fotogrammi per ciascuna delle quattro pose con oggetto, 48 combinazioni di arredo e orientamento, tre livelli delle pareti in quattro orientamenti e 136 ingombri invariati.
- In Chromium a 390 × 844, 26 sedute e rientri in quattro configurazioni con verifica di pausa, oggetti, selezione al tocco e stato delle postazioni. Alcuni muri vicini possono coprire i posti da un lato. Riprodurre il caso della Mensa a 180° con il laboratorio 4 × 2 adiacente nella revisione della visibilità dei muri.
- 292 immagini del catalogo. Confronto delle miniature di tutte e 12 le attrezzature installate con le immagini del catalogo. Nell’albero verificati Formazione, Tutoraggio, Didattica pratica, Specializzazione e Benessere, le cinque schede e gli otto sblocchi di stanze e attrezzature.

| Inquadratura di studio | Chiamate di disegno B8 → B9 | Triangoli B8 → B9 |
| --- | ---: | ---: |
| Tre sale arredate | 258 → 118 | 56.528 → 101.620 |
| Dodici arredi in attività | 381 → 116 | 89.702 → 99.746 |

Il maggior dettaglio aumenta il numero di triangoli. Misurare i tempi dei fotogrammi e la memoria su telefono fisico, anche con tutte le sedute occupate.

Per ripetere la prova usare Blender 4.3.2 e Node 24. Per gli ultimi tre comandi avviare prima l’anteprima Pages con `AURELIA_TEST_URL` e `PAGES_DIST` riferiti alla stessa build.

```sh
for source in classroom leisure social_windows
do
  blender -b --factory-startup -t 2 --python-exit-code 1 --python "tools/blender/$source.py"
done
node --experimental-strip-types --test scripts/b5-walls.test.mjs scripts/b9-*.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node scripts/b5-studio.mjs test-results/b9 --social
node --experimental-strip-types scripts/b9-browser.mjs
node scripts/b6-catalog.mjs test-results/b9-catalog
node scripts/b7-tree.mjs test-results/b9-catalog test-results/b9-tree --social
```

**Prossimo passaggio.** B10 completa le 99 attrezzature con Macchina espresso e Banco servizio rapido in Caffetteria, Postazione recupero e Console appuntamenti nel Centro benessere, Tavolo da gioco e Cabinato cooperativo in Sala giochi. Verificare anche la variante vuota delle stanze, la coppia di giocatori, i comandi e tutte le anteprime. Seguono le 19 decorazioni a parete di B11.

## B10 · Caffetteria, Centro benessere e Sala giochi

**Ambito e criteri.** Completare i sei arredi esistenti, con le tre sale vuote e arredate. Legare servizio rapido, recupero e gioco di coppia alle attività reali. Confrontare modelli, catalogo, schede e tecnologie. Verificare che gli arredi ruotati rispettino sedute, comandi e passaggi, con fermo, pausa, rientro e movimento ridotto. Conservare requisiti, costi, durata e benefici delle attività, ingombri, identificativi e salvataggi.

[Locali vuoti](art/b10/empty.webp) · [Arredati](art/b10/furnished.webp) · [Sei arredi](art/b10/working.webp) · [Mappa mobile](art/b10/mobile.webp) · [Tecnologie e schede](art/b10/technology.webp) · [Pose](art/b10/poses.webp)

Nei confronti di studio la prima riga mostra B9 e la seconda B10. Da sinistra si vedono la Caffetteria, il Centro benessere e la Sala giochi.

| Stanza | Ambiente e arredi | Interazione in partita |
| --- | --- | --- |
| Caffetteria | Smalto ciliegia, ottone, tazzine in rilievo, macchina espresso e banco con vassoio scorrevole | Il barista usa la macchina durante una pausa breve. Il cliente beve in piedi al banco e lascia la tazzina quando riparte. |
| Centro benessere | Legno chiaro, giada, fiori di loto, seduta imbottita e console appuntamenti | La prenotazione mostra l’ospite in arrivo. La seduta e la console si attivano quando entra. Il busto si appoggia allo schienale, le mani si rilassano e i piedi restano a terra. |
| Sala giochi | Vetrate con controller, percorso a pixel, tavolo con pedine e cabinato a due posti | Le due coppie possono usare le postazioni contemporaneamente. I giocatori spostano le pedine a turno oppure usano leve e pulsanti per passarsi un pacco sullo schermo. |

**Modelli e movimenti.** Il tavolo e il cabinato condividono l’orologio di gioco con le mani. Il secondo giocatore usa riferimenti locali speculari sul tavolo e comandi indipendenti al cabinato. Le braccia conservano la lunghezza di B8. Il busto si inclina e la presa compensa le diverse corporature. La pausa congela la scena. Con movimento ridotto gli arredi in funzione e le prese usano lo stesso istante fisso. Un rapporto scaduto, una coppia incompleta o l’interruzione del servizio non devono tenere in funzione gli strumenti. Il calcolo del passaggio sul fronte della macchina espresso distingue lo zoccolo a pavimento dal corpo del mobile. I dati di collocamento rimangono invariati.

**Anteprime e verifiche.** Le tre sale e i sei arredi usano gli stessi modelli nel campus e nel catalogo. Rigenerate 292 immagini. Le sei miniature installate corrispondono ai PNG del catalogo. Confrontati anche Pause brevi, Recupero programmato e Socialità nell’albero a 390 × 844, comprese le schede e tutti i nove sblocchi di stanze e attrezzature. I sei strumenti hanno un solo livello.

- Verificati 136 ingombri, 72 spostamenti, 25 percorsi di avvicinamento e 36 combinazioni di pareti, livelli e orientamenti. Il controllo della presa usa sei personaggi su 97 fotogrammi per gesto, con 12 fotogrammi iniziali di transizione.
- In Chromium, sette persone in quattro disposizioni. Provati i rientri delle due coppie, dell’ospite del Centro benessere e del cliente, oltre alla presenza del barista. Nei fotogrammi a regime lo scarto massimo fra le dita e i riferimenti locali era 0,00831 sulla leva, 0,00716 sul pulsante e 0,00383 sulla pedina. In una disposizione manuale con il fronte contro il muro il barista conserva una posizione laterale sicura.

| Inquadratura di studio | Chiamate di disegno B9 → B10 | Triangoli B9 → B10 |
| --- | ---: | ---: |
| Tre sale arredate | 267 → 120 | 46.916 → 94.796 |
| Sei arredi in attività | 196 → 76 | 36.950 → 65.200 |

L’accorpamento delle geometrie riduce le chiamate di disegno. Il dettaglio aggiunto aumenta i triangoli. Restano da misurare memoria e tempi dei fotogrammi su telefono fisico, soprattutto a campus pieno.

Per ripetere la prova usare Blender 4.3.2 e Node 24. Avviare l’anteprima Pages prima degli ultimi tre comandi con `AURELIA_TEST_URL` e `PAGES_DIST` riferiti alla stessa build.

```sh
for source in coffee recovery arcade break_windows
do
  blender -b --factory-startup -t 2 --python-exit-code 1 --python "tools/blender/$source.py"
done
node --experimental-strip-types --test scripts/b5-walls.test.mjs scripts/b9-seating.test.mjs scripts/b10-*.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node scripts/b5-studio.mjs test-results/b10 --breaks
node --experimental-strip-types scripts/b10-browser.mjs
node scripts/b6-catalog.mjs test-results/b10-catalog
node scripts/b7-tree.mjs test-results/b10-catalog test-results/b10-tree --breaks
```

**Prossimo passaggio.** B11 completa le 19 decorazioni a parete rimanenti. Ricontrollare tutte le 54 decorazioni con le pareti abbassate, porte, finestre, quattro rotazioni e anteprime. Conservare il caso B9 dei muri vicini che nascondono alcune postazioni. B12 riprende le prime stanze.

## B11 · Decorazioni e visibilità degli interni

**Criteri prima dell’intervento.** Chi arreda deve riconoscere lo stesso oggetto nella scelta, nello spostamento e una volta installato. Completare le 19 decorazioni a parete, ricontrollare le 43 a parete e le 11 a pavimento insieme ad arredi fissi, porte e finestre nelle quattro viste. Se una parete copre un ospite seduto, abbassare il tratto necessario con i suoi ornamenti e ripristinarlo al cambio di vista. Controllare anche il caso senza ospiti. Conservare limiti, associazioni alle sale, prezzi, benefici e salvataggi esistenti senza migrazione. Confrontare catture delle stesse scene e verificare la selezione su schermo stretto.

[Confronto delle 19 decorazioni](art/b11/reliefs.webp) · [Catalogo completo](art/b11/decor.webp) · [Confronto in mappa](art/b11/walls.webp) · [Decoro, posizionamento e Socialità](art/b11/mobile.webp)

### Cosa vede il giocatore

- **Officina e utenze.** Indicatore di riserva, Schema utenze, Pannello attrezzi, Ruota dentata da parete, Placca smaltata, Poster delle invenzioni, Orologio industriale e Applique a gabbia. Restano visibili le tacche di carica e le chiavi appese o in uso.
- **Ricerca e uffici.** Cassettiera modelli, Pannello profili, Portafascicoli clienti e Bacheca posizioni ricevono etichette, simboli e finiture metalliche.
- **Studio e pause.** Albo competenze, Portabadge tutor, Portadispense, Leggio riviste, Paravento acustico, Mensola tazze e Segnapunti ricevono rilievi differenziati. Il segnapunti mantiene i due canali di gioco.
- **Spostamento.** L’anteprima a parete mostra lo stesso modello con la tinta di validità anche se il muro è abbassato. La sagoma originale e l’eventuale bacheca automatica nella nuova posizione vengono nascoste durante lo spostamento. Un altro acquisto che blocca la posizione resta visibile. Il testo dei bonus comfort è leggibile sul verde.
- **Mobili fissi.** Alcune combinazioni nelle stanze piccole facevano intersecare il retro del mobile e il pannello a parete. In questi casi viene ridotta la profondità del mobile dal lato del muro mantenendo fermo il fronte, anche con la parete abbassata. Verificati Direzione, Locale pilota, QC, Magazzino, Impianto GMP e Laboratorio di ricerca.
- **Visibilità.** Per ogni lato alto, la proiezione verso la telecamera parte dalla posizione reale del personaggio dopo l’animazione. Il controllo include lo spessore della parete, gli angoli e un margine per stabilizzare il passaggio. Quando il lato nasconde l’ospite si abbassa insieme ai suoi ornamenti, lasciando lo zoccolo. Il lato risale quando non serve più. Il calcolo usa coordinate e dimensioni delle stanze. Le intersezioni con le singole maglie 3D sono misurate solo nei test.

### Riscontri e riproduzione

- I due generatori producono 19 rilievi di massimo 1.500 triangoli ciascuno. I 43 modelli a parete e gli 11 a pavimento hanno superato 216 configurazioni di montaggio o posa. Verificate le dimensioni, le porte, i vetri, la rotazione della telecamera, la presenza del rilievo nel modello in movimento e il rilascio delle risorse grafiche.
- La prova B9/B10 segue 15 persone in sei ambienti, con quattro orientamenti e rientro. Per ogni persona si controllano testa, torace e bacino. Confrontando i due rami nelle stesse pose si passa da 63 intersezioni coperte da pareti alte a zero, sommando 390 × 844, 1280 × 800 e 390 × 844 con movimento ridotto. Le 63 intersezioni includono ripetizioni tra viste e profili. Controllati anche i muri lontani.
- In Chromium a 390 × 844 e 1366 × 800 sono stati spostati Neon dadi e Ulivo in vaso e controllate le posizioni nel salvataggio. Verificate le 54 miniature, il contrasto dei bonus comfort (6,96 a 1) e i sei sblocchi di decoro di Socialità su mobile. Rigenerate anche le 292 immagini del catalogo generale, comprese le stanze vuote e arredate e le tecnologie.
- Usare Blender 4.3.2 e Node 24. Per il catalogo di decoro, il primo comando di rendering aggiorna il foglio WebP, il secondo confronta ogni ritaglio con il relativo modello e salva i PNG. Gli ultimi tre comandi usano una build Pages avviata in anteprima. Impostare PAGES_DIST e AURELIA_TEST_URL sulla stessa build. Per il confronto B10 usare lo stesso script b11-browser con --baseline sulla build precedente.

```sh
for source in hospitality_inlays operations_inlays
do
  blender -b --factory-startup -t 2 --python-exit-code 1 --python "tools/blender/$source.py"
done
node --experimental-strip-types --test scripts/b11-decor.test.mjs
node scripts/aurelia-decor-portraits.mjs
DECOR_GALLERY=test-results/b11-decor node scripts/aurelia-decor-portraits.mjs
node --experimental-strip-types scripts/b11-placement.mjs
node --experimental-strip-types scripts/b11-browser.mjs
node scripts/b6-catalog.mjs test-results/b11-catalog
```

**Prossimo passaggio.** B12 parte da Direzione, Locale pilota e QC e confronta GMP, Ricerca e Magazzino con gli ultimi ambienti. Valutare i mobili fissi anche a distanza di gioco. In B13 verificare la leggibilità dei giocatori dal retro del cabinato, dove la scocca può coprirli. In B14 misurare su telefono fisico la fluidità a campus popolato e la frequenza dei cambi di parete durante gli spostamenti.

## B12 · Seconda revisione delle sei stanze iniziali

**Criteri prima dell’intervento.** Rendere riconoscibili Direzione, Locale pilota, QC, Impianto GMP, Ricerca e Magazzino anche senza attrezzature. Migliorare sagoma, materiali e leggibilità degli strumenti che avevano ricevuto solo dettagli. Verificare arredi integrati, spazi ridotti, livelli, pareti abbassate, porte, vetri e decorazioni. Usare gli stessi modelli in mappa, negozio, schede e tecnologie, inclusi i PNG del QC. Conservare le regole, le posizioni salvate, gli ingombri e i punti di lavoro. Nessuna migrazione. Confrontare immagini prima e dopo e provare le attività in Chromium.

[Stanze vuote](art/b12/empty.webp) · [Stanze arredate](art/b12/furnished.webp) · [Strumenti al lavoro](art/b12/working.webp) · [Mappa mobile](art/b12/mobile.webp) · [Schede degli strumenti](art/b12/installed.webp) · [Nodi e schede tecnologia](art/b12/technology.webp)

| Ambiente | Elementi riconoscibili a stanza vuota | Secondo passaggio sulle attrezzature |
| --- | --- | --- |
| Direzione | Sole, intarsi in legno, ottone e verde petrolio | 3. Scrivania con cassetto scorrevole, agenda e tavolo dei contratti. |
| Locale pilota | Ampolla, bordo turchese e inserti ambra | 5. Girante, filtro e vetro della cappa, tabellone turni e carrello. |
| Laboratorio QC | Lente, scala graduata e pannelli blu | 7. Bilancia, portacampioni, HPLC, smistatore, analizzatore rapido, autoverifica e microbiologia. Rigenerati i sette PNG del catalogo. |
| Impianto GMP | Ruota, telai blu e inserti arancioni | 6. Carter, griglie, finiture dei serbatoi, lettore IPC in movimento. |
| Laboratorio di ricerca | Motivo molecolare e bordo verde e oro | 5. Fianchi, pannelli, vani e dorsi di banchi e mobili. |
| Magazzino | Pacco, bande da carico e frecce a terra | 5. Rinforzi distinti per tre livelli di scaffale, accettazione con lettore mobile e nuovi dettagli di logistica. |

**In gioco.** La finitura del pavimento usa una sola mesh, condividendo il disegno con il negozio. In mappa il lato della porta rimane libero. Il motivo di Ricerca riserva spazio alle estremità inclinate anche quando la porta è in fondo alla parete. I simboli hanno misura indipendente dalla larghezza del vetro e seguono la parete durante le rotazioni. I mobili fissi esistenti sono stati valutati negli ambienti arredati. Rimangono invariati gli spazi previsti per arredi e passaggi. I 17 meccanismi controllati si fermano quando lo strumento è inattivo o guasto.

**Costi.** Il campione Pilota 7,2 × 4,8 passa dai 4.936 triangoli di WG7 a 5.308 con rilievi e intarsi, entro il limite esistente di 310.000 byte. Le normali usano interi a 16 bit quando conservano la lunghezza entro la tolleranza del renderer. Il corpo fisso della scrivania occupa 1.992 triangoli. Cassetto e intarsi portano le superfici verniciate a 2.576 triangoli. Nessuna modifica a salvataggi, prezzi, requisiti, sagome di collocamento o lunghezza delle braccia.

**Riproduzione.** Con Blender 4.3 e Node 22. Usare lo stesso Chromium e la stessa build Pages per le immagini del catalogo e la prova dell’albero. I comandi per il catalogo richiedono il server di anteprima su 8080, oppure la variabile AURELIA_TEST_URL. Per rigenerare anche i PNG QC usare scripts/qc-catalog.mjs su una prima build e ricostruire Pages prima della verifica.

```sh
for source in founding_badges first_benches front_desks campus_fittings
do
  blender -b --factory-startup -t 2 --python-exit-code 1 --python "tools/blender/$source.py"
done
node --experimental-strip-types --test scripts/b12-*.test.mjs
node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs
node scripts/b12-studio.mjs test-results/b12-rooms
node --experimental-strip-types scripts/b12-campus.mjs test-results/b12-campus
node scripts/b6-catalog.mjs test-results/b12-catalog
node scripts/b7-tree.mjs test-results/b12-catalog test-results/b12-tree --founding
```

**B13 inizia dai gesti.** Riprendere le braccia accorciate in B8 e misurare il contatto fra mani, oggetti e comandi di ciascuna postazione. Cominciare con scrivania, bilancia e cappa, che richiedono altezze diverse. Osservare in sequenza avvicinamento, presa, lavoro, interruzione e rientro. Usare appoggi dei piedi, piega del gomito, sguardo e inclinazione del busto per correggere le distanze. Verificare anche la visibilità dei giocatori dal retro del cabinato. In B14 confrontare prestazioni e leggibilità del campus popolato su telefono fisico, con priorità a ombre, esterni e inquadrature lontane.

| Prima prova B13 | Profilo attuale in staffWorkMotion | Contatto da controllare |
| --- | --- | --- |
| Scrivania | console | Mani sulla tastiera e sguardo sul monitor. Verificare anche la scelta della posa in Direzione senza un ordine in corso. |
| Bilancia e pH | weighing | Appoggio sul banco e mano libera dalla corsa della sonda, ai due livelli. |
| Cappa | aseptic | Altezza dei polsi rispetto al bordo del vetro durante la salita e la discesa. |

## B13 · Comportamento del personale e contatti con gli arredi

**Estensione del 30 dicembre, richiesta da Luca.** Rivedere insieme scelta della destinazione, attività e gesti. Distinguere chi è libero, chi attende nella sala assegnata e chi è al lavoro. Le relazioni con i colleghi devono riflettere ciò che accade nella stanza. Le attività di attesa non producono lotti, bonus o avanzamenti gratuiti. Dare precedenza a ordini, assenze, lezioni, turni, accessi e pause effettive. Verificare anche la vista da dietro il cabinato.

[Il personale in mappa](art/b13/campus.webp) · [Contatti, gesti e cabinato](art/b13/gestures.webp) · [Telefono](art/b13/mobile.webp) · [Regole di gioco](GDD.md#b13--vita-del-personale-30-dicembre-2026)

| Situazione | Comportamento disponibile | Prova da ripetere |
| --- | --- | --- |
| Libero | Può raggiungere relax, mensa, sala giochi o caffetteria. I colleghi si salutano, parlano a turno, poi riprendono attività distinte. | Chiudere una destinazione, salvare, riaprire, assegnare durante una visita e verificare la partenza dalla posizione reale. |
| In attesa nel reparto | Sceglie al massimo due mete fra postazioni disponibili, bacheche e altri punti raggiungibili. Controlla gli ostacoli e i tragitti dei colleghi. | Ruotare la cappa, fermare la stanza e verificare che lo strumento indisponibile sia escluso. |
| Impegnato | L'operatore ha la precedenza sulla postazione. Un assistente vicino sullo stesso incarico segue il gesto e risponde con un cenno solo dopo essere arrivato. | Seguire un ordine dalla conversazione iniziale al lavoro, fino al rientro di entrambi in attesa. |

**Contatti e interruzioni.** Scrivania, bilancia e cappa hanno punti per le mani, appoggio del busto e direzione dello sguardo. La postazione ruota insieme ai punti di avvicinamento. Un fronte irraggiungibile lascia spazio all'osservazione da un lato. L'uscita dalla scrivania inverte il movimento della seduta prima del cammino. Resta il braccio più corto di B8. I due modelli del personale condividono i gesti per indicare, annuire, prendere appunti e sistemarsi le maniche. In sala giochi il cabinato occupato lascia visibili le persone anche da dietro.

**Verifica riproducibile.** Eseguire i comandi dalla radice con Chromium disponibile per Playwright. La prova in mappa usa la build Pages servita alla porta 8080. Per un server diverso impostare AURELIA_TEST_URL. La sonda rimane nella pagina di prova.

```sh
node --experimental-strip-types --test scripts/b13-*.test.mjs
node scripts/b13-contact-studio.mjs test-results/b13-contact
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080 --strictPort &
server=$!
trap 'kill "$server"' EXIT
for i in $(seq 1 30)
do
  curl -fsS http://127.0.0.1:8080/aurelia/ >/dev/null && break
  sleep 1
done
node scripts/b13-campus.mjs test-results/b13-campus
```

**Prossimi interventi.** In B13.2 estendere i contatti a reattore, HPLC e banco di accettazione. Far variare il partner nei gruppi di tre o più persone e collegare le reazioni alle attese vere del reparto. Verificare anche la resa da lontano e con più operatori su una macchina. B14 resta dedicata alla revisione globale del campus e alle prestazioni su telefono fisico, con verifica delle ombre, delle viste lontane e della densità di personaggi.

## B13.2 · Colleghi, attese e comandi di reparto

**Obiettivo del 30 dicembre.** Dalla mappa deve essere più facile capire chi sta aspettando un lavoro, chi ha bisogno di aiuto e chi è già alla macchina. Il giocatore può intervenire assegnando un collega, risolvendo il blocco o liberando un accesso. Restano invariati incarichi, capacità, costi e salvataggi.

- Far cambiare compagno nei gruppi di almeno tre persone, solo dopo il ritorno dai rispettivi giri. Rispettare ostacoli, postazioni occupate, interruzioni e modalità con movimento ridotto.
- Collegare le reazioni al motivo effettivo dell’attesa. Distinguere il personale libero da chi aspetta un ordine o un controllo e da chi è bloccato. Tenere libera la mano durante la camminata e disattivare la reazione quando il lavoro riprende.
- Misurare i gesti su reattore del locale pilota, HPLC e banco di accettazione. Verificare appoggi, sguardo, rotazioni e interruzioni, sia nel modello principale che in quello di riserva. Nessuna produzione aggiuntiva durante l’osservazione.

[Il personale in mappa](art/b13-2/campus.webp) · [Primi piani](art/b13-2/gestures.webp) · [Viste verticali](art/b13-2/mobile.webp)

| Verifica | Comportamento osservato |
| --- | --- |
| Direzione, tre persone libere | In 96 secondi simulati si formano tutte le tre coppie. La persona che rimane libera svolge un giro individuale. I due interlocutori si alternano nel parlare e ascoltare. |
| Pilota, commessa da due lotti | Sara mantiene le mani al reattore e si volta verso Davide. L’assistente risponde con un cenno dopo l’arrivo di entrambi. |
| Passaggio al controllo qualità | Marco raggiunge l’HPLC. Sara guarda il polso e Davide si volta verso di lei. In assenza di una postazione utilizzabile Marco cerca aiuto. |
| Magazzino | Alla prenotazione il banco resta libero. Durante lo scarico riuscito il corriere segue il pacco e il lettore. Se lo scarico fallisce il corriere non compare. |

**Prova.** Usare lo stesso server Pages indicato per B13. Il campus Riviera Tre in `scripts/b13-life-fixture.mjs` parte con 32 punti di conoscenza aggiunti per sbloccare le tecnologie di prova. Il resto passa dagli ordini, dalle assunzioni e dalle consegne del gioco. Le catture della mappa mostrano le persone nella scena di test. Le riprese di studio servono a controllare mani, polsi e sguardo.

```sh
node --experimental-strip-types --test scripts/b13-*.test.mjs
node scripts/b13-campus.mjs test-results/b13-campus --audit
node scripts/b13-campus.mjs test-results/b13-life --life
B132=1 node scripts/b13-contact-studio.mjs test-results/b13-contact-2
node scripts/b13-wait-studio.mjs test-results/b13-wait
```

## B14 · Luce e leggibilità del campus

**Obiettivo di gioco.** Ruotando e avvicinando la visuale si devono distinguere chi sta lavorando, cosa sta facendo e dove si può spostare un oggetto. Allargando la vista devono rimanere riconoscibili le stanze e il paesaggio. La visuale non modifica i turni, le scelte dei personaggi, l'economia o i salvataggi. Nessun comando aggiuntivo.

**Casi da verificare.** Pareti condivise, passaggi agli angoli, corrieri, anteprime di spostamento, ombre in pausa e durante la rotazione. Chi è appena fuori campo deve rientrare con il gesto corretto. Controllare anche lo spostamento con un tocco sul pavimento dopo aver inquadrato la stanza.

**Prova di accettazione.** Stessa partita vista da vicino, da gioco e dall'alto. Confrontare geometrie, texture, chiamate di disegno e pose effettive prima e dopo. Provare gruppi numerosi, passaggio verticale-orizzontale, zoom durante il turno e movimento ridotto. Distinguere le prove in Chromium da quelle su telefono fisico.

[Confronto](art/b14/comparison.webp) · [Tre distanze](art/b14/campus.webp) · [Rotazione e collocamento](art/b14/mobile.webp)

### Decisioni sulla mappa

- **Luce e interni.** Sole più caldo, ombre più fredde e appoggio più leggibile sotto le scarpe. Le chiazze di luce delle finestre rispettano l'ingombro dei mobili. Se la pausa cade fra due aggiornamenti delle ombre, un ultimo aggiornamento le allinea alle figure.
- **Pareti e posizione.** La parete della stanza vicina si abbassa se nasconde un ospite, il corriere o anche solo il bordo della sagoma selezionata. Le misure del rettangolo seguono le rotazioni di 90°. Annullando la selezione si rialzano soltanto i lati che non nascondono più nessuno. Durante la centratura della camera il test di collocamento aspetta la proiezione aggiornata.
- **Parco.** Le file di punti sui sette lotti liberi lasciano posto a gruppi di cespugli fioriti. Rimangono i 21 alberi, gli accessi, i cartelli e lo spazio per le stanze. L'acquisto del terreno libera il lotto. Con tutti i prati in campo si passa da 7 a 6 chiamate e da 18.128 a 17.364 triangoli.
- **Pavimento.** Stessa geometria, materiali e giunture, con gruppi di massimo 8 × 8 celle per materiale. Il tocco identifica l'istanza dentro il gruppo. Una sola lastra evidenziata segue la selezione. Lo spostamento della visuale e lo zoom evitano di visitare gli scheletri per calcolare il punto sul suolo.
- **Persone.** Fuori dall'inquadratura si conservano identità, arredi in uso, orologio delle animazioni e posizione. Oltre un margine di sicurezza di 2,4 unità si sospende il calcolo della posa completa. Al rientro si aggiornano postura e ombra prima del disegno. I modelli assegnati restano in memoria.

### Misure e limiti

Partita Riviera, 6 stanze e 7 persone. Stesso salvataggio, stesso orientamento e stessa area visibile per ciascun confronto. Chromium con SwiftShader a 1280 × 800, superficie 3D 1280 × 605, scala 1 e profilo bilanciato. I contatori di Three.js includono il passaggio delle ombre nei fotogrammi in cui la mappa viene aggiornata. Il numero di geometrie e texture indica risorse caricate, non memoria video in byte.

| Inquadratura | Chiamate B13.2 | Chiamate B14 | Triangoli B13.2 | Triangoli B14 | Geometrie B14 | Texture B14 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bar | 168 | 128 | 89.772 | 90.588 | 382 | 43 |
| Sei stanze | 432 | 345 | 188.478 | 188.730 | 382 | 43 |
| Sei stanze dal retro | 590 | 497 | 344.548 | 344.764 | 398 | 43 |
| Isola | 882 | 766 | 564.045 | 559.697 | 492 | 53 |

Alcune piastrelle fuori dallo schermo entrano nel gruppo visibile. Questo spiega gli 816 triangoli in più nel primo piano. Nel test a quattro orientamenti sono state controllate tutte le 768 celle di una griglia completa. Nel browser touch, selezione, spostamento e demolizione hanno inviato la stessa coordinata (9, 9) senza applicare le operazioni al salvataggio. Nella prova separata del reattore sono stati eseguiti acquisto, spostamento effettivo, rotazione e ripristino.

Nel passaggio 390 × 844 → 844 × 390 → 390 × 844 il contesto 3D resta attivo. Con movimento ridotto e partita in corso, lo zoom dal bar a una zona libera, poi all'intera mappa e di nuovo al bar, ha richiesto 6, 0, 7 e 6 pose complete su 7. Nella vista desktop delle sei stanze rimangono attive tutte e 7.

La prova sintetica in Node usa i modelli reali e una camera ortografica di 8 × 8 unità dall'alto. Con 60 e 120 figure, comprese quelle nel margine, 16 richiedono la posa completa. Mediana su 200 campioni alternati, dopo riscaldamento, per aggiornare solo il gruppo 3D e le sue matrici. Con 60 persone si passa da 1,483 a 0,393 ms e con 120 da 2,345 a 0,502 ms. Restano esclusi logica di gioco, resto del campus e GPU.

**Cambio di orientamento.** Nel primo passaggio verticale si scende da 456 a 412 chiamate e in orizzontale da 401 a 334. Al ritorno in verticale il fotogramma campionato costa di più, da 192 a 412. La differenza fra i due fotogrammi verticali di B13.2 è di 160.140 triangoli. In B14 le due letture coincidono. Le ombre ora possono essere ricalcolate al rientro di un personaggio o all'arresto della scena. Separare il costo di questo aggiornamento da quello a visuale stabile nella prossima prova.

**Fluidità.** [Dati grezzi](art/b14/metrics.json) rilevati in Chromium con rendering software su macchina condivisa. Dopo 5 fotogrammi iniziali, 24 intervalli per vista e nessuna cattura nella finestra di misura. La prova in verticale e parte di quella orizzontale hanno condiviso la macchina con il secondo controllo di B13.2. La memoria JS è una stima del browser.

| Formato | Mediana | 95° percentile | Heap JS |
| --- | ---: | ---: | ---: |
| 1280 × 800 | 25 ms | 2.406 ms | 73 MiB |
| 390 × 844 | 1.490 ms | 3.317 ms | 73 MiB |
| 844 × 390 | 1.577 ms | 3.686 ms | 73 MiB |

I ritardi di più secondi osservati con SwiftShader impediscono di concludere che la risposta sia fluida. Questi tempi sono specifici del banco di prova. Restano da misurare gli intervalli su GPU fisica e la memoria video. Sul telefono ripetere una panoramica a partita in corso, ruotare lo schermo e tornare sullo stesso operatore. Verificare anche la selezione dopo uno zoom rapido.

### Riproduzione

Usare la build Pages in locale. Per il confronto avviare anche la build del commit 73021bd su una seconda porta, passare il relativo AURELIA_TEST_URL allo stesso script e aggiungere --baseline. I tempi vengono campionati in una sessione separata, senza catture di schermate.

```sh
node --experimental-strip-types --test scripts/b14-*.test.mjs
B14_PROFILE=1 node --experimental-strip-types --test scripts/b14-staff.test.mjs
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/b14-campus.mjs test-results/b14-campus
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/b14-campus.mjs test-results/b14-campus --timings
```

## B15 · Personalità e vita di reparto

**Obiettivo.** Distinguere dalla mappa chi è disponibile, chi sta aspettando nel proprio reparto e chi sta collaborando. Lasciare che disposizione delle sale, arredi, persone presenti e impegni orientino il comportamento. Nessun nuovo ordine obbligatorio.

**Regole.** Le visite libere rispettano orari, capienza, percorsi e prenotazioni. In attesa si osservano gli oggetti effettivamente disponibili. I colleghi che lavorano insieme devono essere arrivati e potersi vedere. La produzione ha sempre priorità. Le interazioni locali non danno bonus e non sono salvate. Restano invariati salvataggi, costi e comandi di assegnazione.

**Prove previste.** Controllare scelte ripetibili riordinando il personale, accessi impediti, reparto senza arredi, nuove assegnazioni durante una visita, dialogo a tre, intervento dell'assistente, interruzione e rientro. Confrontare i gesti con e senza movimento ridotto. Ripetere le verifiche di B13 e B14. La misura su GPU fisica di B14 resta aperta.

### Verifiche del 30 dicembre 2026

[Fotogrammi del gioco](art/b15/gestures.webp) · [Direzione e sala relax a 390 × 844](art/b15/mobile.webp) · [Campo e controcampo a 1280 × 800](art/b15/campus.webp) · [Regole di gioco](GDD.md#b15--personalità-e-vita-di-reparto-30-dicembre-2026)

| Situazione | Risultato osservato |
|---|---|
| Due sale relax a 4 e 6 passi | In 18 settimane, con energia a 100 l'operatore alterna le due sale. Con energia a 20 sceglie tre volte quella vicina. La rotazione vale tra mete comparabili. |
| Sei persone libere e una barista | In 21 settimane Emma incontra due compagne diverse in Sala giochi. Ricaricando e invertendo persone e stanze le scelte restano uguali. |
| Visite e pause | In Chromium sono stati usati angolo lettura, tavolo da gioco, tavolo mensa e banco rapido. Test separati coprono 13 punti di accesso per 7 arredi nelle 4 rotazioni. Al tavolo mensa ogni persona può occupare un posto distinto e il quinto è escluso. |
| Nuova assegnazione | Leo interrompe la lettura, si alza e lascia la sala. Nessun salto al cambio d'ordine. Il percorso del turno seguente comprende anche una vera pausa per la sua energia bassa, seguita dal ritorno in reparto. |
| In attesa | Il motivo dell'attesa e il ruolo cambiano la scelta di tabellone, bacheca, strumento o finestra. I test coprono anche assenza di vetrate, arredi inaccessibili, passaggi occupati e rientro prima del dialogo successivo. |
| Direzione | Tre persone prendono la parola a turno. Chi ascolta segue l'interlocutore e risponde con un ritardo diverso. Un incarico o un ostacolo escludono il gruppo a tre. |
| Lavoro in coppia | Prima l'operatore si rivolge all'assistente, poi l'assistente indica il pannello e l'operatore risponde mantenendo il contatto. Al cambio di fase verso il controllo qualità lo scambio si ferma. |
| Accessibilità e mappa | Il movimento ridotto sospende le visite animate, i dialoghi e i gesti di collaborazione. Verificate dieci viste di B14, selezione, spostamento, rimozione, zoom e passaggio verticale–orizzontale–verticale in Chromium. |

Per ripetere le prove usare una build Pages in preview con AURELIA_TEST_URL e CHROMIUM_PATH configurati. Eseguire i comandi separatamente.

```sh
node --experimental-strip-types --test scripts/b15-*.test.mjs
node scripts/b13-campus.mjs test-results/b15-people --people --audit
node scripts/b13-campus.mjs test-results/b15-life --life --audit
node scripts/b13-campus.mjs test-results/b15-shift --audit
node scripts/b14-campus.mjs test-results/b15-map
```

**Limiti.** Le immagini dei gesti usano una camera ravvicinata di prova. Le schermate touch sono emulazioni, la fluidità su telefono fisico resta da misurare. La capienza per posto e i percorsi locali sono verificati nella stanza. La precedenza fra persone in transito agli incroci e alle porte è la prossima area da osservare a velocità diverse.

## B16 · Incroci e precedenze

**Obiettivo.** Quando il giocatore sposta più persone tra reparti, rendere leggibile il percorso di ciascuna. In corsia tenere un lato, lasciare uscire chi è già nella stanza, fare spazio quando due percorsi si incrociano e riconoscere il collega con un gesto breve. Nessuna nuova gestione delle code a carico del giocatore.

**Vincoli.** Rispettare il percorso deciso dalla simulazione, le porte effettive e gli arredi. La precedenza è visiva. Conservare tempi di produzione, capacità di accesso, salvataggi, assegnazioni, pause, contatti al banco e corredi del personaggio. Non far dipendere la priorità dall'ordine di disegno. Nessun movimento a gioco in pausa.

**Prove previste.** Confrontare B15 e B16 sulla stessa partita con gente in uscita, andata e ritorno sullo stesso corridoio e arrivi contemporanei. Provare inversione del roster, attese, cambio di velocità, modalità con movimento ridotto e conclusione dei percorsi. Ripetere le verifiche di interazione di B15 e le prove di visibilità a più distanze.

### Verifiche del 30 dicembre 2026

[Confronto ravvicinato](art/b16/comparison.webp) · [Due partite alla stessa inquadratura](art/b16/campus.webp) · [Regole di gioco](GDD.md#b16--incroci-e-precedenze-30-dicembre-2026)

La scena calcola gli spazi liberi quando cambiano i tragitti. Ogni personaggio segue il proprio lato del corridoio e ritorna al centro della cella in stanza. La distanza laterale dal centro scende da 0,34 a 0,305 unità sulla soglia. Se due colleghi arrivano alla stessa porta nello stesso istante, passa prima chi esce. All'incrocio si può aspettare prima di impegnare lo spazio comune. Le partenze in gruppo sono scaglionate, con un passaggio centrale anche per chi arriva in seconda fila. Il saluto, il cenno di risposta e il gesto di precedenza rispettano gli oggetti in mano. La modalità con movimento ridotto conserva i percorsi e disattiva i gesti aggiuntivi.

**Confronto con B15.** Due campus costruiti tramite i comandi di gioco, cinque situazioni a tre velocità, simulazione a 30 campioni al secondo. A ogni istante si misura la distanza sul piano tra due persone in viaggio finché almeno una delle due ha ancora tappe da compiere. I campioni sotto 0,55 unità possono riferirsi allo stesso incontro per più fotogrammi. I due totali differiscono perché la durata del movimento visivo cambia con le precedenze.

| Situazione | Campioni sotto soglia in B15 | B16 | Minimo in B16 a 1× | 2× | 4× |
|---|---:|---:|---:|---:|---:|
| Due direzioni opposte | 6 | 0 | 0,680 | 0,769 | 0,769 |
| Tre persone in uscita dalla Direzione | 112 | 0 | 0,648 | 0,648 | 0,669 |
| Due percorsi che confluiscono e un collega in senso opposto | 52 | 0 | 0,680 | 0,706 | 0,769 |
| Rientro di tre colleghi | 119 | 0 | 0,611 | 0,660 | 0,681 |
| Incrocio perpendicolare | 14 | 0 | 0,700 | 0,714 | 0,875 |
| Totale | 303 su 1.481 | 0 su 1.730 | | | |

In B16 la distanza minima interpolata linearmente tra due campioni è 0,606. Anche estendendo il controllo alle persone già in stanza fino all'arrivo dell'ultimo collega, la distanza campionata resta sopra soglia. In pausa, posizioni, avanzamento e gesti restano fermi. Un'ulteriore prova di rientro a velocità variabile da 1× a 4× e poi a 2× ha mantenuto la separazione fino all'arrivo. La ripetizione del primo percorso produce la stessa sequenza. Sono verificati anche la pausa programmata in una sala comune, le rotazioni delle porte, il cambio di divisa e la conservazione dei corredi.

**Riproduzione.** Avviare la preview della build Pages, impostare AURELIA_TEST_URL e CHROMIUM_PATH ed eseguire i comandi dalla radice. Per il riferimento puntare la stessa prova alla build B15 con l'opzione --baseline. Il confronto visivo ravvicinato allinea l'istante di minimo distacco. Le viste del campus confrontano lo stesso istante dopo la partenza.

```sh
node --experimental-strip-types --test scripts/b16-*.test.mjs
node --experimental-strip-types scripts/b16-campus.mjs test-results/b16-campus
node scripts/b13-campus.mjs test-results/b16-people --people --audit
node scripts/b13-campus.mjs test-results/b16-life --life --audit
node scripts/b14-campus.mjs test-results/b16-map
```

**Limiti e prossimo intervento.** Le verifiche coprono i tragitti del personale nelle scene indicate. La ricerca di attese è limitata per evitare blocchi, quindi non garantisce spazio sufficiente in ogni configurazione. Ospiti e corrieri seguono ancora i propri percorsi. Estendere la prova all'accoglienza e alle consegne, con persone in attesa davanti a uno sportello e un operatore al lavoro. Resta aperto il controllo della fluidità su telefono fisico.

## B17 · Accoglienza e consegne

**Obiettivo.** Quando si attiva un colloquio, un incontro con un cliente o una consegna riuscita, vedere chi arriva, dove aspetta e come viene accolto. Conservare il significato della prenotazione e dei blocchi del gioco. Percorsi e gesti devono rispettare porte, ingombri, pausa, velocità e movimento ridotto. Verificare su scene di gioco le tre situazioni, anche quando si cambia selezione, si interrompe il servizio o manca un interlocutore.

**Cosa osservare.** [Sequenza a distanza ravvicinata](art/b17/visite.webp) · [Tre scene in verticale](art/b17/mobile.webp). Nella partita di prova, Chiara Costa arriva per un colloquio. Saluta il selezionatore, aspetta l'invito e accede alla sedia dal fianco. Dopo l'assunzione è lei a ricevere Lumen nella Sala incontri. Lo scarico in Magazzino mostra una situazione diversa. Il corriere si ferma prima del lettore, effettua il controllo e lascia il banco senza richiedere un addetto dedicato.

**Movimento.** La visita mostra l'ultimo tratto del corridoio collegato alla Direzione, fino a tre celle esterne. Gli attraversamenti già in corso mantengono la precedenza. Dentro la stanza il percorso considera l'arredo, la posizione riservata al personale e l'orientamento del tavolo. L'attesa richiede un punto libero fuori dalla soglia. Se lo spazio è troppo corto, l'ospite prosegue direttamente. Senza accesso, alimentazione o servizio valido la scena non viene creata. L'apertura di una partita in pausa e il movimento ridotto mostrano il servizio già in corso. Cambiare selezione o continuare lo stesso accordo conserva la fase del gesto.

**Risultati nella partita di prova.** Le posizioni sono state campionate nel renderer della build Pages a intervalli simulati di 1/30 s. La distanza è la minima sul piano del pavimento fra l'ospite visibile e il personale nelle tre velocità. La soglia usata nei test è 0,55 unità. L'inizio del servizio comprende il movimento per sedersi o avvicinarsi al lettore.

| Scena | Inizio del servizio a 1× | A 2× | A 4× | Distanza minima |
| --- | ---: | ---: | ---: | ---: |
| Colloquio | 3,17 s | 1,60 s | 0,80 s | 1,280 |
| Accordo | 3,13 s | 1,57 s | 0,80 s | 1,114 |
| Consegna | 2,97 s | 1,50 s | 0,77 s | 1,820 |

Nella consegna osservata il corriere è uscito al fotogramma simulato 272, 136 e 68 rispettivamente. A 1× impiega 9,07 secondi sui 10 della settimana. Verificati anche la prenotazione annullata, il guasto, l'assenza del personale necessario, la pausa durante il tragitto, il movimento ridotto, la continuità del cliente al cambio settimana e la selezione della sala con un tocco. Nei due uffici del campus B8 sono state controllate tutte le quattro rotazioni del tavolo. Le etichette del personale mancante ora usano una dicitura breve sulla mappa. La descrizione completa resta nella scheda della stanza.

**Riproduzione** con una build locale servita su AURELIA_TEST_URL e il browser Playwright disponibile.

```sh
node --experimental-strip-types --test scripts/b17-*.test.mjs
node --experimental-strip-types scripts/b17-campus.mjs test-results/b17-mobile --mobile
node scripts/b8-browser.mjs test-results/b17-uffici
node --experimental-strip-types scripts/b16-campus.mjs test-results/b17-incroci --audit
node scripts/b13-campus.mjs test-results/b17-vita --life --audit
```

**Limiti e B18 proposta.** Il test fornisce i punti ricerca necessari prima degli acquisti e avanza direttamente la scena 3D con stati validi. L'interfaccia generale resta alla settimana iniziale. Le immagini verticali mostrano il solo campus. La sequenza ravvicinata usa la seconda build, prima dei ritocchi all'orientamento degli addetti e alle sedute vicino alla parete. Restano da verificare prestazioni su telefono fisico, campus affollati e percorsi particolarmente lunghi. Si vede un solo candidato per colloquio. Per B18 seguire l'alternanza dei due candidati della rosa e mostrare chi aspetta e chi viene chiamato, con un posto libero per ciascuno e precedenza al passaggio alla porta.

## B18 · Il turno di colloquio

**Obiettivo.** Nel turno di selezione mostrare entrambi i candidati, con una sola persona alla scrivania. Dare al secondo un posto in cui aspettare senza intralciare la porta, poi farlo chiamare quando il primo è uscito. Mantenere identità, assunzione e decisioni del giocatore indipendenti dalla durata dei gesti. Nessun campo salvato o costo aggiuntivo. Verificare su partite reali le stanze strette, la pausa, le velocità di gioco, la preferenza di movimento ridotto, le interruzioni e l'assunzione di ciascun candidato durante lo scambio.

[Sequenza del colloquio](art/b18/turni.webp) · [Tre momenti in verticale](art/b18/mobile.webp)

**In ufficio.** Chiara saluta e si accomoda al tavolo. Pietro entra quando il percorso è libero. Se c'è spazio si siede su una poltroncina a parete, altrimenti attende in piedi fuori dal passaggio. In un ufficio troppo stretto entra dalla porta solo a uscita conclusa. Quando Chiara supera la soglia, il selezionatore invita Pietro al tavolo. Pietro alza lo sguardo, risponde, si alza e si avvicina. In modalità a movimento ridotto gli ospiti mantengono pose stabili su posti separati.

**Implementazione.** interviewRoute cerca spazio fra arredi, persone e percorso di uscita. interviewSeat costruisce una seduta temporanea con una sola mesh e allinea le pose GLB e procedurali al cuscino. interviewTurn e guestVisit coordinano attesa, invito e ingresso rispetto alla soglia e alla disponibilità dell'addetto. threeCampus distingue le persone con l'identità della rosa. Assumere l'una o l'altra conserva la posizione e la posa di chi rimane. Spostando il tavolo durante l'uscita si ricalcola il tragitto nella stanza. Una volta in corridoio si conserva il percorso in corso se il corridoio è lo stesso.

**Misure.** Chromium a 390 × 844 con passi simulati di 1/30 s. Tempi dall'inizio della settimana di selezione, sullo stesso allestimento. Ogni seduta è misurata a posa completa.

| Velocità | Primo al tavolo | Chiamata del secondo | Secondo al tavolo |
| --- | ---: | ---: | ---: |
| 1× | 3,43 s | 6,83 s | 8,77 s |
| 2× | 1,73 s | 3,43 s | 4,40 s |
| 4× | 0,87 s | 1,73 s | 2,20 s |

Negli altri tre orientamenti a 1×, la seconda persona si è seduta entro 9,30 s su 10. Distanza minima lungo i segmenti delle sei prove di base, 1,146 unità fra candidati e 0,761 rispetto al personale, con soglia 0,55. Verificati 14 casi di assunzione in sette momenti, pausa, interruzioni del servizio, cambio di settimana, ricostruzione della scena e rotazione della scrivania durante il turno. Un caso dedicato controlla la continuità in corridoio e uno l'uscita ancora dentro la stanza.

**Riproduzione** con una build Pages su AURELIA_TEST_URL e Playwright disponibile.

```sh
node --experimental-strip-types --test scripts/b18-*.test.mjs
node --experimental-strip-types scripts/b18-campus.mjs test-results/b18-mobile --mobile
node --experimental-strip-types scripts/b17-campus.mjs test-results/b18-ospite --audit
node scripts/b8-browser.mjs test-results/b18-uffici
```

**Limiti.** La partita di prova aggiunge punti ricerca prima degli acquisti e avanza direttamente la scena 3D. Le immagini verticali mostrano il campus ritagliato. La sequenza ravvicinata usa la seconda build, prima dei ritocchi alle interruzioni e alla rotazione del tavolo. Ruotando i mobili, le persone ancora nella stanza possono riposizionarsi di colpo sul nuovo tragitto. Le durate simulate non misurano la fluidità su un telefono fisico. Da verificare anche gli uffici molto affollati.

## B19 · Pausa in caffetteria

**Obiettivo.** Seguire un dipendente in pausa dal banco a un posto libero. Mostrare l'ordine, la preparazione, la consegna della tazza e la scelta del tavolo. Rispettare disponibilità dei posti, turni, tempo di rientro e precedenze in corridoio. Verificare anche la pausa interrotta e il banco già occupato.

[La pausa di Chiara in sei immagini](art/b19/pausa.webp) · [La consegna e il sorso in verticale](art/b19/mobile.webp)

**Cosa cambia in partita.** In una Caffetteria aperta, con operatore arrivato, macchina per espresso e Banco servizio rapido, il barista si volta verso chi ordina, prepara il caffè e porge la tazzina. Il cliente si sporge per riceverla, la porta al tavolino, si siede, beve e riparte. Si muove una sola tazzina per ordine, anche quando entrambe le mani la toccano. La presa si adatta alla corporatura senza cambiare la lunghezza delle braccia. In movimento ridotto si vede la posa di riposo.

- **Precedenza.** La pausa breve usa la prenotazione e il tempo di rientro della simulazione. Solo in assenza di una prenotazione il banco può servire un dipendente libero già in visita. Due locali attivi possono lavorare contemporaneamente. Energia, morale, costo, capienza e salvataggi restano invariati.
- **Spazio.** Un solo tavolino di scena con sedia per locale servito, collocato automaticamente se restano liberi accesso, percorso del barista, altri visitatori e spazio per sedersi e uscire. In assenza di spazio si beve in piedi. Se il barista non può aggirare il banco, si cerca il contatto vicino alla macchina o il ritiro al banco. Se manca un percorso utilizzabile rimane il comportamento ordinario. La sedia e il tavolo formano una sola mesh, con meno di 2.500 triangoli in totale.
- **Porte.** Durante la sosta alla postazione, la cella di arrivo resta il riferimento della simulazione. Prima il calcolo del traffico la considerava occupata per tutta la pausa e poteva separare i due giocatori della Sala giochi. Ora si riservano ingresso e uscita effettivi. Le attese in coda continuano a occupare spazio.
- **Interruzioni.** Verificare la vendita del banco durante la consegna, lo spostamento del barista durante il sorso e durante il trasporto, la perdita di corrente durante la preparazione. La scena deve liberare oggetti e gesti. Una selezione o una rotazione lasciano proseguire il turno. Ricaricando un salvataggio, un servizio già contabilizzato non riparte.

### Verifiche del 30 dicembre 2026

Nella prova Chromium a 390 × 844, il tempo avanza a passi simulati di 1/30 s. La pausa breve di Marco copre i passi 54–144, cioè 3 s. Chiara arriva in caffetteria al passo 83 della visita libera e termina al 286 su 300. A 2× e 4× termina al 143 e al 72. Provati anche cambio di velocità, pausa e ripresa.

| Prova | Risultato osservato nella scena di riferimento |
| --- | --- |
| Consegna a Marco, passi 91 e 92 | Il possesso passa da Davide a Marco. Le dita dei due modelli GLB distano rispettivamente 0,074 e 0,082 unità dal centro della tazzina, di raggio 0,072. |
| Consegna a Chiara, passi 169 e 170 | Distanze dal centro di 0,074 e 0,076 unità. Durante il sorso il modello resta seduto e la tazzina segue il viso. |
| Una prenotazione e due visitatori | Un solo ordine, quello prenotato. Distanza minima tra le persone di 0,552 unità. |
| Due visitatori liberi | Un solo servizio e distanza minima di 0,551 unità, con soglia 0,55. |
| Due caffetterie | Due addetti e due ordini indipendenti. Entrambi i clienti completano la pausa e ripartono. |

La prova B10 ripete i quattro orientamenti dei mobili. A ogni rotazione sette partecipanti tornano al proprio reparto. Le due coppie in Sala giochi condividono rispettivamente il cabinato e il tavolo. Il tocco sul cabinato seleziona la stanza. Nella Caffetteria, lo scarto fra bocca e bordo della tazzina al sorso è inferiore a 0,007 unità nelle quattro prove.

### Riproduzione

Preparare la build Pages con la configurazione del progetto e impostare `AURELIA_TEST_URL` sul relativo indirizzo locale, incluso il percorso `/aurelia/`. Se serve indicare l'eseguibile Chromium con `CHROMIUM_PATH`.

```sh
node --experimental-strip-types --test scripts/b19-*.test.mjs scripts/b16-traffic.test.mjs
node --experimental-strip-types scripts/b19-campus.mjs test-results/b19-mobile --mobile
node --experimental-strip-types scripts/b10-browser.mjs test-results/b19-servizi --audit
node --experimental-strip-types scripts/b13-campus.mjs test-results/b19-routine --people --audit
```

**Limiti della prova.** La partita di riferimento assegna i punti ricerca necessari agli acquisti e imposta a 30 l'energia dell'addetto al controllo qualità prima che il gioco scelga la pausa. Le destinazioni e le prenotazioni provengono dal motore di gioco. Le immagini verticali sono ritagli dello schermo emulato. La ripresa ravvicinata usa una telecamera dedicata e precede la correzione delle precedenze alle porte. I tempi simulati non misurano la fluidità di un telefono fisico. Rimangono da provare le code più dense nei campus avanzati e il costo su dispositivo in G2.

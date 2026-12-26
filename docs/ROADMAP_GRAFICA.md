# Pharma Campus Tycoon · Direzione grafica e passaggio di consegne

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
2. **G3** — pilota G3a, corridoi G3b, Direzione G3c. Proseguire con QC G3d. Verificare pianta libera, rotazioni e passaggio di livello senza tetto visibile.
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

**Ripresa G3d**. Controllo qualità con profilo cromatico proprio, due banchi affiancati, raccordo al corridoio e anteprima arredata. Confrontare prima e dopo sulle due risoluzioni e verificare la pianta minima e ampliata. Evitare sostituzioni globali delle altre stanze. Il filone gameplay M5b.1 resta separato.

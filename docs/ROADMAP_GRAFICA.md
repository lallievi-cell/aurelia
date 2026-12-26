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

## Prossimi pacchetti in ordine suggerito

1. **G1b e G2b** — valutare materiali e luce su un campus costruito. Prima prova su ingresso, viale, fondazione e ombre delle sedute. Confrontare interni, esterni e zoom ravvicinato. Eliminare eventuali dettagli che nascondono porte e operatori.
2. **G3** — kit modulare per pareti e corridoi. Stanza campione pilota. Verificare pianta libera, rotazioni e passaggio di livello senza tetto visibile.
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

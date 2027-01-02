# Pharma Campus Tycoon · Roadmap v3.1 e Piano di Integrazione Multi-AI

## Integrazione della [v3.2](ROADMAP_GAMEPLAY_V32.md) · 2 gennaio 2027

**Ultima base grafica verificata.** [ANIM.4 #352](https://github.com/lallievi-cell/aurelia/pull/352) integrata in `a654d8a` e [pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/53178253380). Comprende [UX8.8](https://github.com/lallievi-cell/aurelia/actions/runs/53143572987). La v3.2 cambia la sequenza di lavoro e conserva politiche persistenti, consolidamento, file esclusivi e prove dei paragrafi 2, 4 e 5. Le consegne precedenti sotto sono storiche.

- **WORLD.0** integrata con [#353](https://github.com/lallievi-cell/aurelia/pull/353) in `078c3c8`. [Prove di riferimento](implementation/WORLD.0.md).
- **[WORLD.1a](implementation/WORLD.1a.md)** integrata con [#354](https://github.com/lallievi-cell/aurelia/pull/354) in `bc5cae8`. Regole delle promesse, ricevute, rinnovi, accordi e concorrenti attivi. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53188064205).
- **[WORLD.1b](implementation/WORLD.1b.md)** integrata con [#355](https://github.com/lallievi-cell/aurelia/pull/355) in `5a51d63`. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53191965137).
- **[WORLD.1c](implementation/WORLD.1c.md)** integrata con [#356](https://github.com/lallievi-cell/aurelia/pull/356) in `aec74de`. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53196749848).
- **[WORLD.2a](implementation/WORLD.2a.md)** integrata con [#357](https://github.com/lallievi-cell/aurelia/pull/357) in `32d0bb4` dopo sei controlli superati. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53200924583).
- **[WORLD.2b](implementation/WORLD.2b.md)** integrata con [#358](https://github.com/lallievi-cell/aurelia/pull/358) in `39e7bab` dopo sei controlli superati. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53204108633).
- **[WORLD.2c](implementation/WORLD.2c.md)** integrata con [#359](https://github.com/lallievi-cell/aurelia/pull/359) in `51d8fa0` dopo sei controlli verdi. Il primo tentativo di responsive (0) è scaduto, la ripetizione sullo stesso commit è riuscita. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53208805164).
- **[ECO.1a](implementation/ECO.1a.md)** ramo gameplay `feat/eco1a-priorita-ritmo` riallineato a `51d8fa0`. Punti condivisi con grafica e interfaccia in `AureliaGame.tsx`, comando velocità di `AtelierCommandDeck`, `campusHud.css`, stati e schede delle tecnologie. Conservare il riferimento della barra durante modifiche al comando e lo stato di progetto finanziato nelle viste dell’albero. Nessun cambio di modello 3D, destinazione o durata dei percorsi. Prima di provare un’altra durata 1× coordinare i test di percorso con grafica. Salvataggio facoltativo `adoption` nel modello, nessun cambio di chiave. Controllare nuovamente PR e base prima di ECO.1b.
- **[ECO.1a #360](https://github.com/lallievi-cell/aurelia/pull/360)** integrata in `afc0141` dopo sei controlli superati. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53211287385).
- **[ECO.1b](implementation/ECO.1b.md)** ramo gameplay `feat/eco1b-scelte-campus` riallineato a `afc0141`. In comune `AureliaGame.tsx` per Offerte, Ricerca e pausa durante il confronto. In `model.ts` stato facoltativo `campusPriority`, lavoro effettivo, previsioni e calendario neutro alla generazione. Nessun ritocco a modelli, orologio o percorsi. Prima di intervenire verificare PR e base.
- **[ECO.1b #361](https://github.com/lallievi-cell/aurelia/pull/361)** integrata in `752ee65` dopo sei controlli superati. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53216541997).
- **[ECO.1c](implementation/ECO.1c.md)** ramo gameplay `feat/eco1c-stelle-ritmo` riallineato a `752ee65`. In comune `AureliaGame.tsx` per Offerte e Catalogo, `model.ts`, `balance.ts`, schede Obiettivi e Progetti, test di durata e documenti. Usare `weekDurationMs` a partire da `BALANCE.session.weekMs` anche per i tragitti, ora 12.000 ms a 1×. Nessuna modifica a modelli, percorsi, scene o clip. [S41](implementation/eco1c/ritmo.json) copre il saluto di Marco e Sara. Concordare con grafica un controllo dell’Impianto e delle fasi brevissime su telefono. Riallineare i rami prima di toccare i file comuni.
- **Prova da condividere con grafica.** Riprodurre il [passaggio S40–42](implementation/ECO.1b.md) con ANIM.4, verificare la fine dello scambio e il tragitto dell’Impianto a 10 e 12 secondi. Per le fasi brevi leggere il registro degli eventi dell’ultimo turno, conservare una sola rappresentazione di ogni gesto e annullarla a cambio scena o caricamento. Evitare che un’animazione accrediti del lavoro. Durata di produzione invariata fino a prova su telefono.
- **Consegna a grafica.** [Nomi e monogrammi provvisori](LORE.md) per i dieci ID. Concordare referenti, ritratti, marchi e reazioni prima di creare asset. Il profilo resta utilizzabile anche in assenza delle immagini. Riusare i dieci ID, la memoria delle consegne e le condizioni firmate. Per Sofia distinguere attesa, fondi, rinvio e ritorno. Leggere i dati del progetto senza introdurre un secondo calendario.
- **[ECO.1c #362](https://github.com/lallievi-cell/aurelia/pull/362)** integrata in `029d6bf` con sette controlli verdi. [Pages della base](https://github.com/lallievi-cell/aurelia/actions/runs/53220216174).
- **[M5b.2a](implementation/M5b.2a.md)** su `feat/m5b2a-cambio-lotto` da `029d6bf`. Gameplay interviene in `model.ts`, `balance.ts`, `dispatchDesk.ts`, `AureliaGame.tsx` (Contratti), `RoomOperations.tsx`, `RoomSupplyPanel.tsx` e nel nuovo pannello isolato. Nessuna modifica a scena, animazioni o risorse. Per la grafica leggere `productionReport.lineChanges` alla consegna e `switchTime` solo quando inizia il lavoro. Non confondere con `handoffs` che descrive il tragitto ai controlli. Riallineare i file comuni prima di P3.
- **[M5b.2a #363](https://github.com/lallievi-cell/aurelia/pull/363)** integrata in `a8562d2` dopo sei controlli superati. [Distribuzione della base](https://github.com/lallievi-cell/aurelia/actions/runs/53224013191).
- **[M5b.2b](implementation/M5b.2b.md)** su `feat/m5b2b-centro-automazione` riallineato ad `a8562d2`. Finestra condivisa P3. Gameplay segue `model.ts`, `balance.ts`, attività, personale, salvataggi, diagnostica, operazioni e Contratti in `AureliaGame.tsx`. Integrazione con TECH su offerta, dossier, posa e atlanti, con grafica su `threeCampus.ts`, componenti di `art/`, ingombri, segnali e galleria. Sorgente dedicato in `tools/blender/automation.py`. Prima di rigenerare le tavole riallinearsi a questa revisione e includere i tre strumenti e Mappa segnali. Nessun intervento su clip o personaggi di ANIM.4.
- **[M5b.2b #364](https://github.com/lallievi-cell/aurelia/pull/364)** integrata in `5a377bb` dopo otto controlli. [Pages](https://github.com/lallievi-cell/aurelia/actions/runs/53227839691).
- **[M5b.2c #365](https://github.com/lallievi-cell/aurelia/pull/365)** integrata in `c469c90` con gli otto controlli superati. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53237926421).
- **[WORLD.3a #366](https://github.com/lallievi-cell/aurelia/pull/366)** integrata in `492a2fd` con gli otto controlli superati. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53238009979).
- **[WORLD.3b #367](https://github.com/lallievi-cell/aurelia/pull/367)** integrata dopo sei controlli in `5a03d78`. [Distribuzione](https://github.com/lallievi-cell/aurelia/actions/runs/53247655377) riuscita.
- **[M5b.3a #368](https://github.com/lallievi-cell/aurelia/pull/368)** integrata in `016d3b9`, otto controlli superati. [Pages](https://github.com/lallievi-cell/aurelia/actions/runs/53251992884).
- **[M5b.3b con WORLD.3c](implementation/M5b.3b.md)** integrata con [#369](https://github.com/lallievi-cell/aurelia/pull/369) in `bb19805` dopo otto controlli. [Distribuzione Pages](https://github.com/lallievi-cell/aurelia/actions/runs/53277162694). Studio e quarto posto invariati in WORLD.4.
- **[WORLD.4a](implementation/WORLD.4a.md)** su `feat/world4a-inverno-riviera` da `bb19805`. Finestra gameplay su `balance.ts`, `model.ts`, `engine/winter.ts`, `engine/areaDemand.ts`, `engine/marketStudy.ts`, `AureliaGame.tsx`, `FinanceView.tsx`, `WinterPanel.tsx` e relativo CSS. Avvisi di calendario indipendenti dai dilemmi. Contratti e Mercato leggono la medesima partita. Nessun cambio a Blender, TECH, movimenti, stanze, file 3D o salvataggio di base.
- **[WORLD.4a #370](https://github.com/lallievi-cell/aurelia/pull/370)** integrata in `ee17b94` dopo sei controlli superati. [Distribuzione Pages](https://github.com/lallievi-cell/aurelia/actions/runs/53287777848).
- **[WORLD.4b](implementation/WORLD.4b.md)** su `feat/world4b-inverni-e-strategie` da `ee17b94`. Modello, bilanciamento, motore del mercato e inverno, avvisi in `AureliaGame`, materiali e schede Contratti e Mercato. Nessuna modifica a grafica, modelli, scene, personaggi, atlante o cronometro.
- **Prossima finestra condivisa.** M5b.4a, L3. Controllare prima PR, main e distribuzione. Coordinare nuova stanza, catalogo e posizione degli oggetti, percorso delle scorte e rappresentazione sulla mappa con chi segue la grafica. Isolare le prove di capacità in script dedicati. Un solo ramo alla volta su modello, cataloghi, TECH e superfici condivise.
- Per M5b.2 e ogni nuova stanza pianificare una finestra comune per modelli, ingombri e collegamento alla scena. Stesso contratto per stanza, alimentazione, operatore e stato. Le animazioni leggono l’esito del motore. Un gesto non accredita produzione, fiducia o denaro. Chi integra aggiorna lo stato una volta sola e verifica il diff rispetto al nuovo main.
- WORLD.1–2 precedono P3/P4. WORLD.3 precede Q3/R7. WORLD.4 precede L3/L4. WORLD.5–6 precedono M5c. La matrice dei nodi resta in [CAMPAGNA_75](CAMPAGNA_75.md).

## Consegna tra gameplay e grafica · 1 gennaio 2027

**[ANIM.4 · appoggi, svolte e prese](implementation/ANIM-4.md)** · Grafica lavora su `fix/anim4-appoggi-svolte-prese` dalla [PR #351](https://github.com/lallievi-cell/aurelia/pull/351) integrata in `978641e`. Riservati alla grafica i moduli visivi di locomozione e presa, le routine e la loro integrazione in `threeCampus.ts`, le prove e i documenti associati. Regole, traiettorie del simulatore, salvataggi e UI restano invariati. Prima di intervenire sul campus, controllare le PR aperte e riallinearsi.

**[ANIM.3 · continuità dei movimenti](implementation/ANIM-3.md)** · Grafica lavora su `fix/anim3-continuita-campus` dalla [PR #350](https://github.com/lallievi-cell/aurelia/pull/350) integrata in `0ee3f16`. Riservati alla grafica `threeCampus.ts`, i moduli visivi di cast, sedute, bar e traffico, le prove di animazione, lo stato e la roadmap grafica. Nessun intervento sulle regole o sui salvataggi. Per riprendere da un altro ramo controllare le PR e riallinearsi prima di modificare la scena.

**[ANIM.2 · passaggi e consegne](implementation/ANIM-2.md)** · Grafica lavora su `fix/anim2-passaggi-campus` dopo [Direzione #348](https://github.com/lallievi-cell/aurelia/pull/348) e [ANIM.1 #349](https://github.com/lallievi-cell/aurelia/pull/349). In carico a grafica `threeCampus.ts`, i moduli visivi di ospiti, magazzino, traffico e spogliatoio, le relative prove, lo stato e la roadmap grafica. Nessuna modifica alle regole, al modello, ai salvataggi o all’interfaccia. Prima di intervenire sulla scena, riallinearsi al risultato di queste PR.

**[ANIM.1 · interazioni del campus](implementation/ANIM-1.md)** · Ramo `fix/campus-interazioni-anim1`, dipende dalla [Direzione #348](https://github.com/lallievi-cell/aurelia/pull/348) a `aeeb4bf`. Grafica prende in carico `threeCampus.ts`, le pose, alcuni modelli e prove B3–B19 e `DEVELOPMENT_STATUS.md`. Nessun cambio a catalogo, ingombri pubblicati, economia, turni dei dipendenti o salvataggi. Prima di intervenire sulla scena, integrare i due pacchetti in ordine e riallinearsi a main.

**[Direzione · seduta](implementation/ANIM-HQ.md)** · Grafica riparte da [UX8.8 #347](https://github.com/lallievi-cell/aurelia/pull/347), `a4553bf` [pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/53143572987). Ramo `fix/hq-desk-seating`. Grafica prende in carico `threeCampus.ts`, `productionAssets.ts`, i moduli della scrivania e del contatto, il modello Blender, le prove B4/B12/B13 e questa voce in `DEVELOPMENT_STATUS.md`. Nessun intervento su `model.ts`, `AureliaGame.tsx`, salvataggi o regole degli eventi. Riallinearsi a main prima di toccare nuovamente i file condivisi.

**[UX8.8](implementation/UX8.8.md)** · [UX8.7 #346](https://github.com/lallievi-cell/aurelia/pull/346) integrata in `727f200` dopo sei controlli. [Pages della base](https://github.com/lallievi-cell/aurelia/actions/runs/53130205055). Ramo gameplay `feat/ux88-eventi` per modello, eventi, Radio, suggerimenti di campagna, conferma, ripresa e test. Nessun intervento su Blender, animazioni, albero tecnologico o mappa. Rileggere PR e stato di pubblicazione prima di M5b.2. Il nuovo riferimento è di 37 dilemmi e 93 testi radio. Il ramo grafico deve ripartire da main aggiornato e coordinarsi prima di toccare i file condivisi.

**[UX8.7](implementation/UX8.7.md)** · [PR #345](https://github.com/lallievi-cell/aurelia/pull/345) integrata dopo sei controlli in `e0d1cd5` ([Pages](https://github.com/lallievi-cell/aurelia/actions/runs/53127064157)). Ramo `feat/ux87-collaudo` riallineato alla stessa revisione. Gameplay gestisce in esclusiva `model.ts`, `AureliaGame.tsx` e `DEVELOPMENT_STATUS.md`. Riusa gli stati del percorso e la geometria esistenti. Nessuna modifica ad asset, scena, ingombri o albero TECH.8. Verificare eventuali nuove PR prima del merge. Per M5b.2 partire da main aggiornata e confrontare P3 e P4 sui casi riproducibili di Fabbrica. Collaudo umano pendente.

**Base verificata** · [`87e54e8` pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/53112797355). Include [TECH.8 #329](https://github.com/lallievi-cell/aurelia/pull/329), [G3.6 #335](https://github.com/lallievi-cell/aurelia/pull/335) e [UX8.3a–c](implementation/UX8.3-verifica.md). Restano da provare le prestazioni su GPU fisica. Il catalogo in gioco è a 51 tecnologie e 31 stanze.

**Gameplay** · [Ordini #340](https://github.com/lallievi-cell/aurelia/pull/340), [costruzione #341](https://github.com/lallievi-cell/aurelia/pull/341), [personale #342](https://github.com/lallievi-cell/aurelia/pull/342) e [linguaggio #343](https://github.com/lallievi-cell/aurelia/actions/runs/53121190864) pubblicati. [Progressione #344](https://github.com/lallievi-cell/aurelia/pull/344) integrata in `970af75` dopo sei controlli. [Stato Pages](https://github.com/lallievi-cell/aurelia/actions/runs/53123430421).

**[UX8.6](implementation/UX8.6.md)** · Ramo separato `feat/ux86-ritmo-campus` da `970af75`. Gameplay prende in carico `model.ts`, `AureliaGame.tsx` e `DEVELOPMENT_STATUS.md`. Nessun intervento su scena, modelli, ingombri o layout di TECH.8. I pannelli distinguono una linea guasta da un percorso bloccato usando le informazioni di movimento già disponibili. Le rappresentazioni e le animazioni 3D restano al gruppo grafico. Verificare PR, controlli, Pages e titolarità dei file della sezione 4 prima di riprendere.

### Storico delle consegne pubblicate

**Gameplay · [M6.0 #304](https://github.com/lallievi-cell/aurelia/pull/304) integrata e pubblicata.** [Pages 52786199746](https://github.com/lallievi-cell/aurelia/actions/runs/52786199746), build e deploy riusciti su [0d37f7d](https://github.com/lallievi-cell/aurelia/commit/0d37f7db3f5e6ba570038a2783d352cedbd1bb35) dopo B19, M5b.1, stemma e G2.0. Tre scenari, record, quattro slot e Sandbox. I dati dei paragrafi del 25 dicembre sono storici.

**Cambio di ordine concordato.** [UX8.0](implementation/UX8.0.md) precede M5b.2. Prima correzione separata [R1](implementation/UX8.0-ricerca.md), poi [UX8.1–7](ROADMAP_INTERFACCIA.md). Automazione e Linee flessibili restano nel piano. Per la parte gestionale valuteremo le politiche confrontando il lavoro evitato e il costo effettivo sullo stesso campus.

**Integrazione.** [G2.1 #307](https://github.com/lallievi-cell/aurelia/pull/307) e [audit #308](https://github.com/lallievi-cell/aurelia/pull/308) riuniti in `ffc8125`. [G2.2 #310](https://github.com/lallievi-cell/aurelia/pull/310) e [R1 #309](https://github.com/lallievi-cell/aurelia/pull/309) riuniti in [50e9a1b](https://github.com/lallievi-cell/aurelia/commit/50e9a1b0dfe2ef78c81d2cb36588eddab9429dcc) dopo [motore, browser e calibrazione](https://github.com/lallievi-cell/aurelia/actions/runs/52796910870) e [HUD](https://github.com/lallievi-cell/aurelia/actions/runs/52796910753) riusciti per R1. Il [deploy cumulativo](https://github.com/lallievi-cell/aurelia/actions/runs/52799110752) comprende il movimento di G2.2 e il recupero della ricerca. Il run della sola G2.2 è stato sostituito nella coda.

**Integrazione gameplay.** G2.2 e R1 [pubblicati insieme](https://github.com/lallievi-cell/aurelia/actions/runs/52799110752). [UX8.1 #311](https://github.com/lallievi-cell/aurelia/pull/311) integrata in `030c7b2` dopo i sei controlli superati, compresi [motore e calibrazione](https://github.com/lallievi-cell/aurelia/actions/runs/52800553195) e [HUD](https://github.com/lallievi-cell/aurelia/actions/runs/52800553208). [Pages UX8.1](https://github.com/lallievi-cell/aurelia/actions/runs/52803481124). [G2.3 #312](https://github.com/lallievi-cell/aurelia/pull/312) integrata in `5c51cd3`. [Pages cumulativo](https://github.com/lallievi-cell/aurelia/actions/runs/52804406729).

**Consegna grafica TECH.** [G2.12 #322](https://github.com/lallievi-cell/aurelia/pull/322) pubblicata in [da0ec99](https://github.com/lallievi-cell/aurelia/actions/runs/52849843690), build e deploy verificati. [TECH.1 e TECH.2](implementation/TECH.1-2.md) integrate con la [PR #323](https://github.com/lallievi-cell/aurelia/pull/323) in [bc751bc](https://github.com/lallievi-cell/aurelia/actions/runs/52859132500). [TECH.3](implementation/TECH.3.md) integrata in 53e1ff2 con la [PR #324](https://github.com/lallievi-cell/aurelia/pull/324). [TECH.4](implementation/TECH.4.md) integrata in 014a476 con la [PR #325](https://github.com/lallievi-cell/aurelia/pull/325). [TECH.5](implementation/TECH.5.md) integrata in cb87934 con la [PR #326](https://github.com/lallievi-cell/aurelia/pull/326). [TECH.6](implementation/TECH.6.md) integrata in `c1c806e` con la [PR #327](https://github.com/lallievi-cell/aurelia/pull/327) e pubblicata con [Pages 52869779904](https://github.com/lallievi-cell/aurelia/actions/runs/52869779904). [TECH.7](implementation/TECH.7.md) integrata in `4019ac8` con la [PR #328](https://github.com/lallievi-cell/aurelia/pull/328) e pubblicata con [Pages 52875965334](https://github.com/lallievi-cell/aurelia/actions/runs/52875965334). [TECH.8](implementation/TECH.8.md) sul ramo `ui/tech-8-prestazioni` da `4019ac8` chiude le ottimizzazioni, la scalabilità a 75 tecnologie, il recupero e il misuratore `?prestazioni=1`. Nessuna modifica al modello o ai salvataggi. Integrazione in `e3a1153`.

**Storico G2 dopo [UX8.2 #313](https://github.com/lallievi-cell/aurelia/pull/313)**, integrata in `47878bb`. La base di [G2.9](implementation/G2.9.md) comprende [G2.7 #317](https://github.com/lallievi-cell/aurelia/pull/317) in 82546f8 e [G2.8 #318](https://github.com/lallievi-cell/aurelia/pull/318) in f716b76. [G2.9 #319](https://github.com/lallievi-cell/aurelia/pull/319) è integrata in f2902d1. [G2.10 #320](https://github.com/lallievi-cell/aurelia/pull/320) è integrata in 9bb35d5. [G2.11 #321](https://github.com/lallievi-cell/aurelia/pull/321) è integrata in fb979de. [G2.12](implementation/G2.12.md), ramo art/g2-12-prestazioni, interviene sul renderer del campus, sulle anteprime condivise con stanze, negozio, ricerca e tecnologie, sui consumatori React e sui test grafici. La diagnostica è facoltativa. Nessuna modifica a regole, catalogo di gioco o salvataggi. Prima di riaprire i file condivisi verificare main, PR e Pages. Rimane il collaudo con GPU fisiche, incluso il Pixel 10 Pro se disponibile.

Data: **25 dicembre 2026** · Base precedente: `main` [`c605d31`](https://github.com/lallievi-cell/aurelia/commit/c605d31) ([PR #219](https://github.com/lallievi-cell/aurelia/pull/219) M5.3 + [PR #220](https://github.com/lallievi-cell/aurelia/pull/220) fix camera settle smoke CI, Pages `51833718795`). Pacchetto completato su branch `feat/m54-living-game`: **[M5.4](implementation/M5.4.md)**.  
Complementa [AGENTS.project.md](../AGENTS.project.md), [GDD](GDD.md), [ROADMAP](ROADMAP.md), [CAMPAGNA_75](CAMPAGNA_75.md), [CONTENT_INVENTORY](CONTENT_INVENTORY.md) e [DEVELOPMENT_STATUS](DEVELOPMENT_STATUS.md).

---

## 1. Stato verificato della base (post-M5.4)

- **Catalogo**: **30 stanze**, **49 tecnologie** (**26 restanti** al traguardo di 75), **99 attrezzature**, **34 decorazioni**, **20 supporti**, **47 voci di glossario**, **29 eventi decisionali**.
- **Moduli chiave già pronti nel repository**:
  - Motore simulazione e stato: `src/tycoon/model.ts` (`commerce()`, `launchProduct()`, `worldEvent()` con cooldown esplicito di 7 sett. e Radio Campus ogni 5 sett.).
  - Bilanciamento centralizzato: `src/tycoon/balance.ts` (incluso `BALANCE.events`).
  - Dilemmi ed eventi decisionali: `src/tycoon/events.ts` (**29** `DECISION_EVENTS` contestuali con scelte gratuite garantite).
  - Annunci PA non modali: `src/tycoon/engine/campusAnnouncements.ts` (**22** annunci italiani stile *Two Point*).
  - Audio procedurale WebAudio (zero asset esterni): `src/tycoon/audio.ts` (13 cue sintetizzati inclusi `soundPartnership`, `soundPrototype`, `soundLaunch`, `soundDecision`, `soundMilestone` + tappeto lounge procedurale `AudioSettings.music`).
  - Calibrazione automatica: `scripts/aurelia-calibration.mjs` + `src/tycoon/engine/strategyCalibration.ts` (3 bot strategici legali su 52/104/260 settimane, 0/18 bancarotte).
  - Arte 3D e pipeline: personaggi Blender `.glb` (`public/models/staff_character.glb`) con ritratti UI unificati (`PersonnelPortrait`), HUD flottante di piazzamento su mappa 3D (`src/components/atelier/MapPlacementHud.tsx`), pannelli stanza a 5 tab.
  - Deploy continuo: `.github/workflows/pages.yml` su `https://lallievi-cell.github.io/aurelia/`.

### Debito strutturale rilevato (da risolvere prima di spingere fino a 75 tecnologie)
1. ~~**Prodotti propri scollegati dalla fabbrica**~~ → **RISOLTO in [M5.3](implementation/M5.3.md)**: `commerce()` scarica scorte fisiche reali (`lastSold <= stock`), accoda lotti interni su linee GMP/QC o copre con terzista al 62%.
2. **Rischio di micro-gestione ripetitiva**: molti nodi residui di `M5b–M6b` rischiano di trasformarsi in azioni manuali settimanali invece che scelte strategiche.
3. **Stanze ridondanti**: arrivare a 41 stanze rischia di affollare la mappa `32×24` con locali quasi doppioni.
4. ~~**Ritmo lungo periodo**~~ → **RISOLTO in [M5.4](implementation/M5.4.md)** (restano gli scenari **1–3 stelle + Sandbox** in `M6.0`).

---

## 2. Principi di design v3.1 (vincolanti da M5.3 a M6b)

### A) Politiche persistenti, zero micro-clic
Ogni tecnologia nuova deve introdurre una **regola configurabile di reparto o di campus** che personale e linee eseguono autonomamente ogni settimana (stile *Paradox* / *Two Point*).
- Il giocatore imposta la politica (1–2 tap) e vede gli operatori, i flussi e i costi adattarsi in 3D.
- Nessun nuovo nodo deve obbligare il giocatore a entrare in una stanza ogni settimana per premere "Avvia" su un compito di routine.

### B) Consolidamento stanze: da 41 a **38 stanze** (mantenendo tutte le **75/75 tecnologie**)
Applicando la regola di [CAMPAGNA_75.md](CAMPAGNA_75.md) (*«Se due proposte finiscono per svolgere lo stesso lavoro, unirle e aggiornare i totali»*), tre tecnologie si integrano in stanze già esistenti o condivise invece di creare locali doppioni:

| Tecnologia | Scelta v3.1 | Motivo |
|---|---|---|
| **R7 · Scenari di mercato** | Integrata in **Studio sviluppo prodotti** (`devstudio`) | Apre il **4° posto** con `Proiettore comparativo` + `Archivio ipotesi`, evitando una 4ª stanza R&S separata |
| **C7 · Eventi di settore** | Integrata in **Sala incontri** (`meeting`) | Espande `meeting` con `Podio multimediale` e `Regia eventi`, evitando una sala conferenze doppione |
| **C8 · Dimostrazioni** | Integrata in **Centro visitatori & Showroom** (`visitors`) | Condivide la stanza con `C3 · Visite` aggiungendo `Isola dimostrativa` + `Teche prodotti` |

Il piano da 30 a 38 stanze prevede **8 aggiunte**. Le prime tre sono implementate con M5b.1, M5b.2b e M5b.3a. Restano cinque stanze.

1. **Centro gestione energetica** (`I4` + `I6`)
2. **Centro di automazione** ([P3](implementation/M5b.2b.md) implementata, P6 prevista)
3. **Sala verifiche** ([Q3](implementation/M5b.3a.md) implementata, Q5 prevista)
4. **Deposito intermedio** (`L3`, 2×2 posizionabile vicino alle linee lontane)
5. **Ufficio gestione progetti** (`R6` + `R8`)
6. **Reparto specialistico** (`P5`)
7. **Centro distribuzione** (`C5` + `C6` + `L6`)
8. **Centro visitatori & Showroom** (`C3` + `C8`)

---

## 3. Contratti tecnici v3.1 · ordine aggiornato nella v3.2

### Track A — `M5.3 · Ponte Fabbrica ↔ Prodotti propri` *(✅ COMPLETATO — [scheda](implementation/M5.3.md))*
- **Obiettivo**: collegare i farmaci lanciati dalla ricerca (`Product`) a scorte reali, produzione GMP e QC.
- **Contratto dati retrocompatibile su `Product`** (`src/tycoon/model.ts`):
  ```ts
  stock?: number;
  targetStock?: number;
  productionMode?: "inhouse" | "outsource";
  weeklyDemand?: number;
  lastSold?: number;
  stockoutWeeks?: number;
  modality?: Modality;
  ```
- **Decisione giocatore (1 tap per prodotto nella vista Ricerca/Prodotti)**:
  - **Produzione interna (`inhouse`)**: quando `stock < targetStock`, il campus accoda lotti interni sulle linee GMP e nel QC condiviso. Margine pieno, ma compete fisicamente con gli ordini CDMO.
  - **Terzista esterno (`outsource`)**: nessun consumo di linee GMP o QC del campus; scorte reintegrate automaticamente a pagamento con margine ridotto (**~62%**).
- **Migrazione salvataggi legacy (`normalize()`)**: i prodotti esistenti privi di `stock` ricevono un buffer iniziale pari a **4 settimane di domanda** e default `outsource` se il campus non dispone di capacità libera, evitando crolli improvvisi di cassa nei vecchi salvataggi.
- **Modulo puro consigliato**: `src/tycoon/engine/productSupply.ts` (calcolo domanda, deficit scorte, priorità coda interna/esterna, margine, validazione migrazione).
- **Criteri di accettazione & test**:
  1. Nessun ricavo in `commerce()` senza scorte disponibili (`lastSold <= stock`, `stockoutWeeks` incrementato a secco).
  2. Competizione reale su linee GMP e QC con gli ordini CDMO in modalità `inhouse`.
  3. Switch pulito `inhouse ↔ outsource` senza perdita/duplicazione di scorte o cassa.
  4. Conservazione dei modificatori di profilo commerciale `broad`/`niche` di M5a.
  5. Compatibilità salvataggio legacy (reload dopo `normalize()`).
  6. UI mobile/desktop chiara (badge scorte, stato *Produzione interna / Terzista*, avviso esaurimento).

### Track B — `M5.4 · Gioco Vivo` *(✅ COMPLETATO — [scheda](implementation/M5.4.md))*
- **`M5.4a · Calibrazione economica lunga durata`**:
  - Estendere `scripts/aurelia-calibration.mjs` con **3 bot strategici legali**: (1) *CDMO Volume*, (2) *Qualità & Partnership*, (3) *R&S & Prodotti propri*, simulati su **52 / 104 / 260 settimane**.
  - Tarare `src/tycoon/balance.ts` affinché tutte e 3 le strategie siano vitali, senza strategia dominante o accumulo infinito di cassa nel primo anno.
- **`M5.4b · Eventi contestuali M4–M5a + Campus Ticker`**:
  - Estendere `src/tycoon/events.ts` (oggi **19** eventi) con **8–10 nuovi dilemmi** collegati ai sistemi reali M4–M5a: Partnership attiva (`C2`), picco elettrico con riserva (`I3`), guasto/richiesta in Officina (`I2`), confronto preventivi prototipo (`R3`), lancio profilo *Mercato ampio* / *Nicchia* (`R4`), corsia rapida QC (`Q2`), recupero e socialità (`S6`/`S8`).
  - Aggiungere **cooldown esplicito** (`lastEventWeek?: number`, minimo **6–8 settimane** tra dilemmi) in `worldEvent()`.
  - Brevi annunci di campus opzionali stile *Two Point* (solo feed non modale, tono italiano leggero).
- **`M5.4c · Audio & Feedback vitale`**:
  - Estendere `src/tycoon/audio.ts` (WebAudio sintetizzato, zero asset esterni) con cue dedicati per: firma/completamento partnership, preventivo prototipo pronto, lancio farmaco proprio, apertura dilemma strategico, conquista stella scenario.
  - Aggiungere un tappeto musicale procedurale discreto e caldo con **toggle separato** rispetto a SFX (oltre al controllo volume esistente).

### Track C — `M5b · Infrastrutture, Automazione, Qualità e Logistica` *(8 tech in 4 pacchetti, tutte con politiche persistenti)*

| Pacchetto | Tecnologie | Stanze / Supporti | Politica persistente |
|---|---|---|---|
| **[M5b.1 pubblicata](implementation/M5b.1.md)** | `I4 · Rete campus` + `I5 · Interventi coordinati` | **Centro gestione energetica** (nuova) + `Terminale manutenzioni` in `Officina` | Ripartizione automatica riserva kW tra reparti collegati + accorpamento automatico guasti vicini |
| **M5b.2** | `P3 · Automazione` + `P4 · Linee flessibili` | **Centro di automazione** (nuova) + `Selettore di linea` in `Impianto GMP` | Supervisione automatica di una linea collegata + politica cambio lotto intelligente (riduzione fermi) |
| **M5b.3** | `Q3 · Controlli specialistici` + `R7 · Scenari di mercato` | **Sala verifiche** (nuova) + 4° posto in **`devstudio`** (`Proiettore comparativo`, `Archivio ipotesi`) | Instradamento automatico verifiche specialistiche + simulazione scenari domanda con banda di incertezza |
| **M5b.4** | `L3 · Deposito intermedio` + `L4 · Spedizioni coordinate` | **Deposito intermedio** (nuova, 2×2) + `Console spedizioni` in `Spedizioni` | Rifornimento a soglia automatica verso linee lontane + consolidamento automatico di due ordini in uscita |

### Track D — `M5c · Scala Industriale, Portafoglio e Commerciale su Scorte Reali` *(8 tech in 4 pacchetti, richiede M5.3)*

| Pacchetto | Tecnologie | Stanze / Attrezzature | Impatto chiave |
|---|---|---|---|
| **M5c.1** | `P5 · Capacità specialistica` + `Q5 · Rete laboratori` | **Reparto specialistico** (nuova) + `Console rete QC` in `Sala verifiche` | Linea dedicata ad alto valore + instradamento automatico tra QC compatibili |
| **M5c.2** | `R5 · Collaborazioni` + `R6 · Portafoglio` | `Terminale partner` in `devstudio` + **Ufficio gestione progetti** (nuova) | Cofinanziamento progetti con quota ricavi + budget separato per progetti paralleli |
| **M5c.3** | `R8 · Diritti commerciali` + `L5 · Consegne protette` | `Registro licenze` in `Ufficio gestione progetti` + `Contenitore protetto` in `Cella frigo` | Scelta anticipo vs royalty + rotazione contenitori termici tracciata |
| **M5c.4** | `C4 · Marchio proprio` + `C5 · Distribuzione` | `Console promozioni` in `Direzione` + **Centro distribuzione** (nuova) | Campagne marketing e apertura territori **su scorte fisiche reali (`M5.3`)** |

### Track E — `M6 · Scenari a 1–3 Stelle e Chiusura Campagna 75/75`

| Pacchetto | Contenuto | Risultato |
|---|---|---|
| **[M6.0 pubblicata](implementation/M6.0.md)** | Infrastruttura scenari (`src/tycoon/engine/scenarios.ts` + selettore dal menu iniziale): 3 scenari giocabili con obiettivi 1–3 stelle persistenti + modalità Sandbox | Progressione stile *Two Point* |
| **M6.1–3** | Completare il primo campus sulle fondamenta di M6.0. Verificare premi unici, mappa, avvio, recupero, rigiocabilità e salvataggi | L’officina giocabile da 1 a 3 stelle, con collaudo umano |
| **M6a.1** | `I6 · Risparmio programmato` + `P6 · Livellamento carichi` | Politiche orarie anti-picco su `Centro gestione energetica` e `Centro di automazione` |
| **M6a.2** | `P7 · Finiture personalizzate` + `Q6 · Certificazioni` + `L6 · Logistica inversa` | Finiture premium, audit periodici e rientro contenitori |
| **M6a.3** | `C3 · Visite` + `C7 · Eventi di settore` | **Centro visitatori & Showroom** (nuova) + espansione `Sala incontri` (`Podio multimediale`, `Regia eventi`) |
| **M6b** | `C6 · Mercati avanzati` + `C8 · Dimostrazioni` + `C9 · Assistenza clienti` | Gare multi-territorio, demo in `visitors` e gestione reclami → **75/75 tecnologie, 38 stanze** |

---

## 4. Protocollo Multi-AI e Matrice di Proprietà File

Quando due AI lavorano in parallelo (o ci si passa il testimone tra sessioni), rispettare questa matrice per evitare conflitti di merge e regressioni.

### File a lock esclusivo (MAI modificati da 2 AI in parallelo)
- `src/tycoon/model.ts`
- `src/components/AureliaGame.tsx`
- `src/tycoon/threeCampus.ts`
- `src/tycoon/art/productionAssets.ts`
- `src/components/atelier/decor.webp`
- `src/tycoon/engine/equipmentFootprints.generated.ts`
- `docs/DEVELOPMENT_STATUS.md`

### Coppie storiche post-M5.4 · superate dalla consegna UX8 in apertura
1. **Coppia 1 (immediata, file disgiunti)**:
   - **AI-1**: **`M5b.1` (`I4 · Rete campus` + `I5 · Interventi coordinati`)** (lock esclusivo su `model.ts`, `AureliaGame.tsx`, `threeCampus.ts`, `productionAssets.ts`, `decor.webp`, `equipmentFootprints.generated.ts`).
   - **AI-2**: **`M6.0` modulo puro** (`src/tycoon/engine/scenarios.ts` + unit test dedicato, zero modifiche ai file a lock esclusivo).
2. **Coppia 2 (dopo M5b.1)**:
   - **AI-1**: **`M5b.2` (`P3 · Automazione` + `P4 · Linee flessibili`)**.
   - **AI-2**: **UI scenari `M6.0`** (dopo chiusura `M5b.1`, integrazione selettore scenari 1–3 stelle + Sandbox nel menu iniziale).

*(Per collegare gli scenari `M6.0` alla UI principale, fare un piccolo PR di integrazione quando `model.ts` e `AureliaGame.tsx` sono liberi.)*

---

## 5. Checklist invarianti CI (obbligatoria prima di ogni PR)

- [ ] Conteggi catalogo aggiornati proattivamente in:
  - `scripts/aurelia-engine.test.mjs` (test `C1.1`: `ROOMS`, `GEAR`, `TECH`).
  - `scripts/aurelia-campus-layout.test.mjs` (`DECOR_CATALOG`, conteggi per zona, messaggi `decorZoneBlock`).
  - `scripts/aurelia-interiors.test.mjs` (`ROOM_SIGN_CODES`, test rilievo 3D decori, `roomFor`).
  - `scripts/aurelia-hud.test.mjs` (`tech-node-`, `[data-portrait]`, `path[data-edge]` = `TECH.reduce((s,t)=>s+t.need.length,0)`).
  - `scripts/aurelia-visual-baseline.mjs` (`expectedFamily`, `expectedFloor`, set `known`).
  - `scripts/aurelia-model-gallery.mjs` e `scripts/visual-gallery/main.ts` (nuove stanze e nuovi `GEAR`).
- [ ] Ogni nuova voce di `GEAR` in `src/tycoon/model.ts` resta su **una singola riga** (invariante regex).
- [ ] Nuove attrezzature non-arredo in `src/tycoon/art/productionAssets.ts`: `meshes >= 20`, `meshes <= 95`, `width >= 1.50` e `<= 1.85`, materiale `Finish` valido.
- [ ] Se cambiano modelli 3D o decori: rigenerare `src/tycoon/engine/equipmentFootprints.generated.ts` (`node --experimental-strip-types scripts/aurelia-equipment-footprints.mjs --write`) e `src/components/atelier/decor.webp` (`scripts/aurelia-decor-portraits.mjs`).
- [ ] Ogni pannello stanza React ha guardia esplicita `if (room.type !== "<tipo>") return null;`, target tattili `min-h-11`, numeri `whitespace-nowrap`.
- [ ] Audit visivo reale Chromium desktop (`1280×800`) e mobile (`390×844`): `PANEL_LEAK=false`, `MOBILE_OVERFLOW` con `sw <= cw`, `ZERO_ERRORS=true`.
- [ ] Eseguire `npm run typecheck`, `aurelia-equipment-footprints.mjs`, le 6 suite test unitari, `npx vite build --config vite.pages.config.ts` e `npm run build`.
- [ ] **Mai** committare `test-results/` o modifiche non richieste a `package-lock.json`; **mai** dichiarare la versione online finché il workflow **Pages** (`build` + `deploy`) non risulta `completed` e `success`.

---

## 6. Prompt storici del 25 dicembre · per la ripresa usare la consegna in apertura

### Prompt A — `M5b.1 · I4 Rete campus e I5 Interventi coordinati` *(integrato)*
> Lavora sul repository `lallievi-cell/aurelia` (Pharma Campus Tycoon) a partire da `main`. Leggi `AGENTS.project.md`, `docs/PIANO_INTEGRAZIONE_V31.md`, `docs/CAMPAGNA_75.md` (`I4` e `I5`) e la voce più recente di `docs/DEVELOPMENT_STATUS.md`. Implementa **M5b.1 (`I4 · Rete campus` e `I5 · Interventi coordinati`)** su branch `feat/m5b1-rete-interventi`, applicando il principio v3.1 **politiche persistenti, zero micro-clic**: (1) `Centro gestione energetica` con politica di ripartizione automatica della riserva kW fra reparti collegati; (2) `Terminale manutenzioni` in `Officina` con politica di accorpamento automatico dei guasti vicini. Rispetta tutti gli invarianti CI della sezione 5 di `docs/PIANO_INTEGRAZIONE_V31.md`, esegui `typecheck`, ingombri, 6 suite test, audit visivo Chromium desktop/mobile, aggiorna docs e apri PR fino al deploy Pages verde. Rispondi in italiano.

### Prompt B — `M6.0 · Modulo puro scenari 1–3 stelle e Sandbox` *(100% parallelizzabile con M5b.1)*
> Lavora sul repository `lallievi-cell/aurelia` (Pharma Campus Tycoon) in parallelo su branch `feat/m60-scenarios-core`. Leggi `AGENTS.project.md` e `docs/PIANO_INTEGRAZIONE_V31.md`. **NON modificare** `src/tycoon/model.ts`, `src/components/AureliaGame.tsx`, `src/tycoon/threeCampus.ts`, `src/tycoon/art/productionAssets.ts`, `src/components/atelier/decor.webp`, `src/tycoon/engine/equipmentFootprints.generated.ts` o `docs/DEVELOPMENT_STATUS.md`. Crea `src/tycoon/engine/scenarios.ts` (3 scenari giocabili con obiettivi 1–3 stelle deterministi + Sandbox, ID stabili, ricompense one-time) e relativo unit test dedicato. Verifica `typecheck` e build, e apri una PR pronta per l'integrazione UI. Rispondi in italiano.

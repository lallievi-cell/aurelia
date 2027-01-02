# AURELIA — Master roadmap v3.2

**[Piano operativo v3.2](ROADMAP_GAMEPLAY_V32.md)** · Clienti e relazioni, produzione, tendenze, crisi, logistica, concorrenti, Gazzetta e campagna. La prima verifica è [WORLD.0](implementation/WORLD.0.md). [UX8.8](https://github.com/lallievi-cell/aurelia/actions/runs/53143572987) e [ANIM.4](https://github.com/lallievi-cell/aurelia/actions/runs/53178253380) pubblicate. WORLD riguarda la simulazione economica. La [Riviera](ROADMAP_MONDO.md) ha un percorso grafico separato.

## Stato del gioco · 2 gennaio 2027

**[UX8.5 · Progressione](https://github.com/lallievi-cell/aurelia/pull/344)** · Integrata in `970af75` dopo sei controlli. [Stato della pubblicazione](https://github.com/lallievi-cell/aurelia/actions/runs/53123430421). In Classica bastano 16 tocchi per firmare il secondo ordine con il primo strumento incluso. [UX8.4](https://github.com/lallievi-cell/aurelia/actions/runs/53121190864) pubblicata.

**[UX8.6 · Una settimana nel campus](implementation/UX8.6.md)** · [#345](https://github.com/lallievi-cell/aurelia/pull/345) integrata in `e0d1cd5` dopo sei controlli. Una stella, l’incasso del cliente e una linea ferma si leggono insieme. Il diario conserva il riepilogo. La Sala incontri propone accordi adatti ai macchinari, una partenza durante un corso libera il collega e la Radio racconta chi ha davvero fatto qualcosa. Verifica delle due strategie di riparazione su due commesse e di una decisione simultanea su una terza.

**[UX8.7 · collaudo del gioco](implementation/UX8.7.md)** · 60 carriere prima della correzione di Scoperta e 60 dopo, 180 ripristini nella replica, 23 decisioni di mercato e 10 confronti sul credito in Fabbrica. Correzioni a presenza, ricavi, scorte, anticipi e comandi del personale. I riordini simultanei danno precedenza al prodotto che finirà prima. [Registro P0 e P1 e risultati](implementation/UX8.7.md). Collaudo umano pendente.

**[UX8.8 · Eventi e Radio Campus](implementation/UX8.8.md)** · Prima di M5b.2. Guasti legati al lotto esatto, acquisti entro capienza, ospedale con prelievo reale, 37 eventi con 74 risposte e 93 testi radio. [42 confronti](implementation/UX8.8-prove.md) e [60 carriere](implementation/ux8/ux88-carriere.csv). In Fabbrica le urgenze convenienti e fattibili compaiono nel consiglio esistente.

**[WORLD.1a · Promesse](implementation/WORLD.1a.md)** · Oster valuta la data, Marrow ricorda gli scarti. La scheda apre la stanza a rischio. La ricevuta spiega il cambiamento di fiducia e il Diario conserva l’esito. Una società acquisita resta nello storico.

**[WORLD.1b · Memoria](implementation/WORLD.1b.md)** · Dal nome si ritrovano scadenza, esito e prossima occasione. Lo storico resta disponibile quando la ricevuta esce dal Diario. Totali e incassi sono del singolo campus. Il profilo resta facoltativo.

**[WORLD.1c · Dieci comportamenti](implementation/WORLD.1c.md)** · Petra e Nordlicht chiedono la Suite, Siena può tornare subito, Quill scambia parte del prezzo per conoscenza. La firma fissa la proposta. [60 carriere a nove stelle](implementation/world1c/carriere.json). Verificare su giocatori quanto contano davvero le differenze nella scelta.

**[WORLD.2a · La fiducia si guadagna](implementation/WORLD.2a.md)** · Cinque livelli. Una consegna completa può cambiare la prossima offerta. Prima della firma si possono scambiare euro per tempo e vedere una possibile coda in laboratorio. In Fabbrica, Sintesi 6, sfalsare le firme porta la terza stella da S179 a S130.

**[WORLD.2b · A chi dare la precedenza?](implementation/WORLD.2b.md)** · Prima di firmare vedi il lavoro impegnato e i possibili ritardi. Puoi liberare una linea pagando il premio o recuperare un cliente con una piccola consegna. Nelle nuove partite il mercato cambia dopo il primo lotto. [20 mercati](implementation/world2b/varieta.json) diversi danno ancora le stesse due stelle nelle stesse settimane a parità di strategia.

**[WORLD.2c · I due futuri di Nara](implementation/WORLD.2c.md)** · Sofia dà quattro settimane di preavviso. Puoi tenere la linea libera o accettare altri lavori. Se i fondi vengono rinviati, un cliente che ricorda l’ultima promessa può anticipare un ordine. Nara torna dopo sei settimane. In [16 carriere abbinate](implementation/world2c/carriere.json) una strategia che prima chiudeva la campagna ora fallisce una volta. In quella partita, passare agli ordini piccoli dalla seconda stella della Fabbrica salva il campus.

**[ECO.1a · Quale progetto viene prima?](implementation/ECO.1a.md)** · Nelle nuove partite dieci tecnologie avanzate richiedono lavoro. Puoi anticiparne una vedendo quanto slitta quella in corso. Prezzi invariati. Pausa e cambio di velocità conservano la frazione di settimana trascorsa.

**[ECO.1b · A chi diamo tempo?](implementation/ECO.1b.md)** · Dalla prima stella di Crescita e Fabbrica puoi confrontare i tempi di due clienti, tenere la squadra in equilibrio o dare precedenza agli ordini regolari, alle urgenze o al tuo prodotto. Impegno minimo di quattro settimane. Ritorno gratuito a Equilibrio.

**[ECO.1c · La terza stella](implementation/ECO.1c.md)** · Una settimana dura 12, 6 o 3 secondi. Dopo la seconda stella di Crescita scegli fra più clienti e ordini ripetuti. La squadra può attivare subito due migliorie intermedie a settimana. [Prove su campagna e investimenti](implementation/eco1c/investimenti.json).

**[M5b.2a · Chi passa dopo questo lotto?](implementation/M5b.2a.md)** · Contratti → Linee. Due date stimate, una precedenza facoltativa e un quarto del primo turno per cambiare ordine. Su venti urgenze le coppie di ordini entrambe puntuali salgono da 1 a 11. Anticipare tutti gli ordini ordinari fa peggio.

**[M5b.2b · Centro di automazione](implementation/M5b.2b.md)** · Scegli una linea dal Centro o da Contratti → Linee. Prima di collegarla vedi di quante settimane si sposta la consegna. La produzione accelera mentre un operatore lavora alla console. I controlli conservano la loro durata.

**[M5b.2c · Linee flessibili](implementation/M5b.2c.md)** · In Contratti → Linee scegli Manuale, Scadenze o Solo urgenze. L’Impianto cambia cliente alla consegna. In Staff puoi vedere la prossima candidatura prevista e capire quanto tempo compri aprendo [l’Ufficio personale](implementation/m5b2c/assunzioni.md).

**[WORLD.3a · Dove cresce la domanda?](implementation/WORLD.3a.md)** · Confronta le otto aree in Ricerca e i tre prezzi vicini in Bilancio → Mercato. Domanda, incasso stimato e vendita conclusa si leggono separatamente. L’evento respiratorio resta locale per le vendite e comune per i costi. [Dieci percorsi dalla stessa partita](implementation/world3a/campus.json).

**[WORLD.3b · Chi è rimasto senza prodotto?](implementation/WORLD.3b.md)** · Apri la riga della settimana in Bilancio → Mercato. Nella partita 42 la stessa scorta iniziale porta a [una vendita su tre](implementation/world3b/perdita.webp), [tre con il terzista](implementation/world3b/terzista.webp) oppure [tre da magazzino](implementation/world3b/recupero.webp). La clientela si divide tra prodotti nelle nuove campagne con mercato. [Quando si ripaga un secondo lancio](implementation/world3b/campus.md).

**[M5b.3a · Sala verifiche](implementation/M5b.3a.md)** · In Contratti → Linee, confronta i controlli della prossima settimana con e senza delega. Nel mercato 42 a S89, Pietro segue Siena Labs e il Laboratorio QC consegna per Monteluce. Con il solo laboratorio, Siena resta al 92%. [Cinque investimenti alternativi](implementation/m5b3a/economia.md).

**[M5b.3b · Scenari di mercato](implementation/M5b.3b.md)** · In Bilancio → Mercato, confronta le richieste a tre prezzi e decidi se rifornire il magazzino. Lo Studio impiega uno scienziato per una settimana. Le sei osservazioni successive mostrano anche le richieste perse. [Prova in campagna](implementation/m5b3b/partita.md) · [Misure su 20 mercati](implementation/m5b3b/economia.md).

**[WORLD.4a · L’inverno della Riviera](implementation/WORLD.4a.md)** · Il campus riceve un avviso a S38. Puoi anticipare l’acquisto del materiale base o aspettare. A S50, nel [mercato 227](implementation/world4a/economia.md), una linea sola deve servire Nara e Quill. L’ordine di consegna cambia la cassa finale di 48.010 €. In un altro mercato il cambio provoca una penale.

**[WORLD.4b · Il giro delle farmacie](implementation/WORLD.4b.md)** · Per un prodotto stagionale, confronti un viaggio unico e due ritiri più piccoli o conservi la linea per i tuoi clienti. A otto settimane dal resoconto, su sedici mercati la cassa migliore premia due ritiri in otto, un viaggio solo in cinque e la rinuncia in tre. Con poca liquidità, prima di acquistare vedi quanto rimane per gli stipendi.

**Prossimo passaggio · M5b.4a, L3.** Verificare dove un deposito intermedio fa risparmiare tempo e dove costa solo spazio e denaro. Poi L4, spedizioni coordinate. Misurare l’effetto anche sui campus maturi che accumulano molta cassa.

**Catalogo con R7** · [55 tecnologie, 33 stanze, 109 attrezzature e 60 arredi](CONTENT_INVENTORY.md), tre scenari da tre stelle e Sandbox. Per la campagna a 75 nodi e 38 stanze rimangono 20 tecnologie e 5 stanze.

### Grafica e albero tecnologico

[TECH.1–8](ROADMAP_TECH.md) precede G3. [Prima consegna congiunta](implementation/TECH.1-2.md) per controlli, miniature e nuova disposizione dei rami. [TECH.3](implementation/TECH.3.md) distingue il costo del percorso da quello del nodo con tre distanze di lettura. [TECH.4](implementation/TECH.4.md) introduce cornici e simboli di stato per le 51 tecnologie. [TECH.5](implementation/TECH.5.md) aggiunge i percorsi interattivi e il ritorno all’obiettivo. [TECH.6](implementation/TECH.6.md) (online in `c1c806e`, [PR #327](https://github.com/lallievi-cell/aurelia/pull/327)) mostra le anteprime, gli effetti e il prezzo di ogni sblocco separato dalla ricerca. [TECH.7](implementation/TECH.7.md) (online in `4019ac8`, [PR #328](https://github.com/lallievi-cell/aurelia/pull/328)) aggiunge animazioni una tantum, suoni e fascia di conferma compatta con pulsanti rapidi. [TECH.8](implementation/TECH.8.md) chiude le verifiche software su prestazioni, scalabilità a 75 tecnologie, recupero e salvataggi, con misuratore `?prestazioni=1` pronto per smartphone fisico. [G3.6](implementation/G3.6.md) completa i controlli software della [Riviera](ROADMAP_RIVIERA_G3.md). Resta il collaudo fisico. Il salto ai prerequisiti fuori filtro in Catalogo (R3) è coperto da UX8.4.

## Percorso gestionale · dalla semplificazione al mondo dinamico

Il primo tratto punta a ridurre lettura e tocchi. Le verifiche successive riguardano il campus avanzato. Un ordine deve poter essere seguito dalla causa del blocco al comando utile e di nuovo alla commessa, con un risultato che corrisponde alla previsione.

| Stato | Percorso |
|---|---|
| Pubblicato | [M5b.1](implementation/M5b.1.md), [stemma](implementation/Logo.md), G2.0 e [M6.0](implementation/M6.0.md) integrati fino a [0d37f7d](https://github.com/lallievi-cell/aurelia/commit/0d37f7db3f5e6ba570038a2783d352cedbd1bb35). [Pages riuscito](https://github.com/lallievi-cell/aurelia/actions/runs/52786199746). Tre campus sulla mappa di fondazione, nove stelle, quattro slot e Sandbox. Nella versione M6.0 la prima scelta era Partita classica. |
| Audit UX8.0 eseguito | [Risultati, immagini e 50 schede](implementation/UX8.0.md) · [62 misure](implementation/ux8/misure.csv). Il rapporto conserva la versione iniziale, prima di R1. |
| [R1/U01](implementation/UX8-R1.md) integrato | [#309](https://github.com/lallievi-cell/aurelia/pull/309) con [G2.2](implementation/G2.2.md) in [50e9a1b](https://github.com/lallievi-cell/aurelia/commit/50e9a1b0dfe2ef78c81d2cb36588eddab9429dcc). [Pubblicazione cumulativa](https://github.com/lallievi-cell/aurelia/actions/runs/52799110752). |
| [UX8.1](implementation/UX8.1.md) e G2.3 | [#311](https://github.com/lallievi-cell/aurelia/pull/311) integrata in [030c7b2](https://github.com/lallievi-cell/aurelia/commit/030c7b22cc6b1da0cd93c39f84a5dbe6d25f4368) · [Pages UX8.1](https://github.com/lallievi-cell/aurelia/actions/runs/52803481124). [#312](https://github.com/lallievi-cell/aurelia/pull/312) porta le nuove stanze in [5c51cd3](https://github.com/lallievi-cell/aurelia/commit/5c51cd3e13c72bfeebddd0215ea557ad1b6291a1) · [Pages cumulativo](https://github.com/lallievi-cell/aurelia/actions/runs/52804406729). |
| [UX8.2](implementation/UX8.2.md) pubblicata | [#313](https://github.com/lallievi-cell/aurelia/pull/313) in `47878bb`. Dal terreno al primo incasso, allestimento e personale nella stanza. |
| UX8.3a–c pubblicate | [Squadra e linee](implementation/UX8.3a.md) → [scorte, bilancio e ricerca](implementation/UX8.3b.md) → [costruzione e touch](implementation/UX8.3c.md). [Eccezioni riprodotte e prove mancanti](implementation/UX8.3-verifica.md). |
| UX8.3d pubblicata | [Ordini e scorte #340](implementation/UX8.3d.1.md) → [Ampliamenti e corridoi #341](implementation/UX8.3d.2.md) → [UX8.3d.3 · posti, assunzione e congedo](implementation/UX8.3d.3.md). [Pubblicazione #342](https://github.com/lallievi-cell/aurelia/actions/runs/53112797355). |
| Pubblicazioni UX8 | [UX8.4 · costi, ricerca e testi](implementation/UX8.4.md) → [UX8.5 progressione e scelte](implementation/UX8.5.md) → [UX8.6 ritmo e personalità](implementation/UX8.6.md) → [UX8.7 collaudo tecnico](implementation/UX8.7.md) → [UX8.8 eventi e Radio](implementation/UX8.8.md). Collaudo umano pendente. [Criteri di uscita](ROADMAP_INTERFACCIA.md). |
| Mondo e fabbrica | [WORLD.0](implementation/WORLD.0.md) → WORLD.1–2 → M5b.2 → WORLD.3 → M5b.3 → WORLD.4 → M5b.4 → WORLD.5–6. |
| Impresa e carriera | M5c → completare L’officina (M6.1–3) → M6a/M6b. [Progressione dei 75 nodi e 38 stanze](CAMPAGNA_75.md) e [accordi tecnici](PIANO_INTEGRAZIONE_V31.md). |
| Fino al rilascio | M7 accompagna sviluppo e accessibilità. Dopo la prima mappa completa, M8 caratterizza i campus 2 e 3 ed estende la campagna ai campus 4–6. M9 verifica bilanciamento, prestazioni, migrazioni e pubblicazione. [Criteri per i sei campus](AUDIT_GAMEPLAY.md). |

**Passaggio Multi-AI.** Rami distinti da `main` aggiornato. Controllare PR e [proprietà dei file](PIANO_INTEGRAZIONE_V31.md) prima di intervenire sul gioco. Coordinare esplicitamente le modifiche a Catalogo, HUD e componenti condivisi. Le sequenze seguenti conservano lo storico e i criteri delle fasi.

## Priorità storiche del 25 dicembre 2026 (v3.1)

Ultima implementazione [M5.4](implementation/M5.4.md) (*Gioco Vivo*: calibrazione 3 strategie su 52/104/260 sett., 10 nuovi eventi contestuali M4–M5.3 = 29 totali con cooldown 7 sett., 22 annunci PA non modali, 5 cue WebAudio + musica lounge procedurale; base `main` `c605d31` dopo PR #219 e #220 / Pages `51833718795`). La revisione v3.1 è dettagliata nel **[Piano di integrazione v3.1](PIANO_INTEGRAZIONE_V31.md)** (politiche persistenti zero micro-clic, consolidamento **41 → 38 stanze** mantenendo **75/75 tecnologie**, protocollo multi-AI). Per le aggiunte di contenuto restano validi i dettagli delle schede in [CAMPAGNA_75.md](CAMPAGNA_75.md). Ogni fase è un insieme di consegne da verificare separatamente.

1. **M3.4j.1 · Implementato** · R2 Ideazione, Lavagna idee, Portaschede e cinque decorazioni. Primo test del percorso R&S prima di M5.
2. **M3.4j.2 · Implementato** · S3 Benessere, Angolo lettura, Leggio riviste e cinque decorazioni.
3. **M4a.1 · Implementato** · I1 Monitoraggio, I2 Manutenzione e Officina. Verificare nel tempo la convenienza del servizio interno.
4. **M4a.2 · Implementato** · S1 Tutoraggio e S2 Didattica pratica. Due persone in aula, assenze e rientri individuali.
5. **M4a.3 · Implementato** · P2 Piano turni e S4 Specializzazione. Prenotazioni settimanali e qualifiche di reparto.
6. **M4a.4 · Implementato** · S5 Selezione mirata e S7 Pause brevi. Ufficio personale e Caffetteria.
7. **M4a.5 · Implementato** · C1 Clienti ricorrenti. Scelta tra rinnovo vincolante e capacità per commesse future.
8. **M4b.1 · Implementato** · L2 Ricevimento. Finestre di scarico e consegna prima della produzione.
9. **M4b.2 · Implementato** · Q2 Analisi rapida e Q4 Affidabilità. Corsia standard veloce con esclusione degli specialistici e autoverifica QC periodica.
10. **M4b.3 · Implementato** · S6 Recupero programmato e S8 Socialità. Centro benessere con sedute prenotate e Sala giochi per pause in coppia.
11. **M4b.4 · Implementato** · C2 Partnership e I3 Riserva. Sala incontri con accordi a obiettivi e clausole negoziabili; terzo posto in Centralina con Accumulatore per sostenere un reparto scelto durante i picchi.
12. **M5a · Implementato** · R3 Prototipi e R4 Sviluppo prodotto. Laboratorio di prototipazione con confronto preventivi Economico/Rapido e Studio sviluppo prodotti con scelta Mercato ampio/Nicchia specialistica e 5 decori *Sviluppo*.
13. **M5.3 · Implementato** · Ponte **Fabbrica ↔ Prodotti propri** (scorte fisiche, produzione interna su linee GMP/QC con riordino automatico vs terzista esterno al 62%, migrazione salvataggi legacy, `ProductSupplyCard` 1-tap, badge `Prodotto proprio` in Contratti). Prerequisito per `C4/C5/C6` soddisfatto.
14. **M5.4 · Implementato** · **Gioco Vivo**: calibrazione 3 strategie su 52/104/260 sett. (0/18 bancarotte, 0 errori riconciliazione), 10 nuovi eventi contestuali M4–M5.3 (29 totali, cooldown 7 sett.), 22 annunci Radio Campus non modali, 5 cue WebAudio + musica lounge procedurale.
15. **[M5b.1](implementation/M5b.1.md) e [M6.0](implementation/M6.0.md) pubblicati** · Rete campus, interventi coordinati, tre scenari e Sandbox.
16. **Contenuto dopo UX8** · 6 tecnologie M5b, 8 M5c su scorte reali, 7 M6a e 3 M6b. Vedi [piano v3.1](PIANO_INTEGRAZIONE_V31.md).

## Storico

2026-12-15. Supersedes R0–R8 ordering; preserves completed work. GDD.md is the gameplay contract; SYSTEMS_MATRIX.md traces existing systems. Work package means design acceptance + code + visual/UX + verification + release evidence. No arbitrary percentage progress; status: proposed, active, coded, automated-pass, playtested, released. Release coherent increments to existing Pages URL after gates; not every intermediate commit. Dependency graph: M0 → M1 → M2 → M3; M4 builds on M1–3; M5 builds on M2–4; M6 integrates M1–5; M7 runs throughout, full polish after slice; M8 after M6/M7; M9 final. Critical path first complete scenario, then campaign. Never start multiple large rewrites at once.

## Aggiornamento del 20 dicembre 2026

Il [piano di espansione](PIANO_ESPANSIONE.md) coordina M3–M8 e C3–C8. [M3.4a](implementation/M3.4a.md) introduce sette ambiti nel catalogo e tre arredi legati alla ricerca. [M3.4b](implementation/M3.4b.md) aggiunge il portacampioni al QC per i picchi di lavoro. [M3.4c](implementation/M3.4c.md) introduce l'aula di formazione con assenze temporanee e rientro in servizio. Migrare il grafo in M5.1. La sequenza logistica comprende [trasferimento al QC](implementation/M3.3b.1.md), [rifornimento dal magazzino e visuale delle stanze potenziate](implementation/M3.3b.2.md) e [percorsi della linea sulla mappa 3D](implementation/M3.3b.3.md). I pacchetti M3.3c.1–5 riguardano il campus esteso. [M3.4d](implementation/M3.4d.md) mostra le stanze allestite prima della costruzione ed estende la lettura dei percorsi al personale, alle pause e al rientro dall'aula. [M3.4e](implementation/M3.4e.md) introduce la Poltrona Alba e segnala le richieste senza posto. [M3.4f](implementation/M3.4f.md) introduce Memoria scientifica e Archivio studi. [M3.4g](implementation/M3.4g.md) introduce sette corsie e il salto al primo requisito. [M3.4h](implementation/M3.4h.md) sblocca il Carrello modulare per i cambi commessa. [M3.4i](implementation/M3.4i.md) introduce priorità QC e carrello per tratte brevi. Segue M3.4j (oggetti). La verifica del tavolo da gioco resta in sospeso.

M7.4b, M3.2c.4 e [M3.3a.1](implementation/M3.3a.1.md) pubblicate con verifica Pages fino a 550c0b1. [Stato aggiornato e prossimo passo](DEVELOPMENT_STATUS.md). Restano da verificare su dispositivo fisico fluidità e leggibilità nei campus affollati.

## M0 — Product contract and baseline [design ready; baseline released]
M0.1 Audit GDD, system inventory, scope, competitor principles, target audience and platform. Deliver GDD, matrix, roadmap, instructions. This reset retains R0–R1.2 verified. M0.2 Evidence: public deploy Pages run 49638783118 success, 30 tests, first delivery feedback, desktop/mobile smoke, no physical-device FPS/human test. Snapshot main commit 3438d53c71915eb40f1e2b0da4d3796e310d6c0b. Next M1.1. Do not redo proven accounting foundations.
Exit: one source of truth; measurable gates; migration plan and backlog; no misleading claims.

## Cross-cutting C0–C8 — Content design and calibration
Normative companion docs/CONTENT_DESIGN.md; full existing ID inventory docs/CONTENT_INVENTORY.md. C0 census completed, design proposals only. C1 accompanies M1.3/M1.4: catalog validation, active/local effects, starter pilot/QC and supply calibration; use baseline before new families. C2/M2 lounge, comfort, training and staff tasks. C3/M3 shared objects, construction/door/stock/power/maintenance, parallel workstations. C4/M4 contract/client/event variation and reliability. C5/M5 research graph, distinct families, product routes and stock-constrained market. C6/M6 first scenario content lock and playtest. C7/M7 art and UI asset coverage continuously. C8/M8 progressive expansion. No package is complete without catalog consistency, actual effect, UI/visual evidence, cost/dependency checks, save compatibility and tests. Do not add content merely to hit counts.
 
## M1 — Core loop / first 15 minutes [highest priority]
M1.1 First-session flow: audit currently compressed clock, guided construction, next action, pause/speed; show actual first-delivery upgrade choices, highlight legal build/gear/assignment targets; skip/reopen help; no mandatory legacy tutorial. Compare 6/10/15s week pacing with scripted flow, choose provisional value with visible motion; preserve deterministic tick. Add UI test for tutorial skip/recovery/first upgrade. Do not silently remove old saves.
M1.2 Contract board and onboarding contract: routine/rush/specialist templates, clear payoff/time/readiness, guaranteed viable introductory order, forecast and actual consistency, remove unnecessary clause negotiation from default. Add no-QC and recovery UI case; prevent double payout/penalties.
M1.3 Production experience: lot rail, actual queue cues, handoff and payout, remove misleading decorative state. Preserve finite QC and atomic materials; test blocked/cancel/room move. Choose first upgrade speed vs reliability with clear effect.
M1.4 First-loop economy tune (not financial overhaul): setup cost share, payback, downtime grace; paired 20 seeds, check idle vs sensible vs overloaded. First interactive sessions with target 3–5 min payout and 15–25 min first star. If human testing unavailable mark it so.
Exit: beginner completes first contract and upgrade, understands next decision, no forced micro, static build smoke and old save. Release M1 alpha.

## M2 — People and autonomous activity [depends on M1; door graph first]
M2.1 Navigation foundation: room doors and corridor graph match visuals, reachability cache, pathfind cardinal adjacency, no transit through other rooms, save migration and disconnected fixes. Shared movement representation, avoid conflicting legacy onlineSet. Build regression fixtures including dead ends, deletion, two rooms and unreachable targets.
M2.2 Task/station reservation: operator and analyst select eligible jobs, walk/work/handoff/wait, priority, cancellation/recovery; state-driven animation interpolation, no teleport on tick/selection. Science tasks reserved later M5. Existing simulated work remains authoritative until task model validated. Test no duplicate station assignment, lost workers, blocked queue.
M2.3 Needs and comfort: energy/happiness, breaks with hysteresis, simple rest zone, workload and training. Bound productivity effect; avoid all staff breaking simultaneously. Add stable defaults to old saves; UI needs/intent. Playtest workload and recovery.
M2.4 Personality: distinct names/appearance, 6 traits with mechanical/visual effects, skill/XP/training, hiring comparison, occasional anecdotes. No fake perks. Role unlocks and auto assignment; no mandatory individual tasks.
Exit: actual staff behaviors correlate with engine work; routes and breaks work, player can diagnose, no starvation; screenshots and device/UX evidence where possible. Release M2.

## M3 — Construction, layout, logistics and campus charm [depends on M2.1]
M3.1 Build interaction: tool palette, rotate/move/expand, valid footprint/door/cost preview, cancel, undo safe actions, snapping, phone touch gestures, camera focus. Preserve legacy layout; no automatic deletion.
M3.2 Room design: catalog by function, furniture placement (comfort/decor/workstation), unique decor diminishing returns, attractive vs efficient layout. First rest room, practical storage, original props; no dozens of purely decorative placeholders. Flexible footprint only after fixed-room UX verified.
M3.3 Capacity and service flow: station/QC queue visibly distributed, route distance/congestion bounded, simple power shortage and maintenance with actionable fix; auto supplies default; introduce repair staff only if task adds real choice.
M3.4 Construction and scene polish: transitions, doors, equipment shape, lighting, environment variety. Profile rebuild costs, cache static geometry and preserve agents; no visual-quality regression. Use screenshot comparisons, frame budget and touch tests.
Exit: different legal layouts meaningfully affect operation; no clipping/shortcuts; can build a campus that looks unique; old save works. Release M3.

## M4 — Economic decisions, quality, orders and events [depends on M1–3]
M4.1 Balance simple cash economy and prices; weekly net, loans and fair loss/recovery. Remove default rank/IPO pressure; legacy finance optional/migration, no new accounting. Simulate 20 paired seeds 52/104/260 weeks; report distribution, insolvency, exploitation, utilization.
M4.2 Quality as reliability: evaluate risk formula, staff/QC/equipment effects, visible reasons and counterplay. Remove audit grinding; predictable warning, limited consequence.
M4.3 Contract variety and loyalty: distinct work/capacity/due/reward; queue priority, reputation and return clients; tuning volume vs premium. Introduce product categories only with actual production capabilities.
M4.4 Context events: 8 original situation-driven incidents, cooldown, choice and consequence, nonmodal unless critical; staff humor, repair or rush opportunities. Test repeated event, recovery, no impossible costs.
Exit: at least two viable strategies (volume vs reliability), no dominant exploit; tradeoffs clear. Release M4.

## M5 — Research, specialization and market [depends on M2–4]
M5.1 Typed tech tree with seven campaign areas and three initial pathways, preview and unique unlocks; finite staffed research allocation, no idle free science after migration. Keep legacy research state mapped.
M5.2 Discovery/Develop/Launch prototype with fiction and simple choices, license vs own production. Three product families; distinct machine, work/cost/risk/demand. Do not copy real protocols or introduce dozens of trial gates.
M5.3 Supply-constrained own products: stock in/out, demand per family, simple price tier, rivalry/loyalty; compete for production/QC capacity. Verify no sales without stock, no duplicate product revenue.
M5.4 Strategy calibration: volume/premium/innovation bots use legal actions; meaningful opportunity costs, no mandatory investor; compare common seeds and human play. Reveal systems progressively.
Exit: three play styles make different layouts and choices, all viable within tuned conditions. Release M5.

## M6 — Complete scenario 1 and campaign infrastructure [depends on M1–5; prototype objectives earlier in M1]
M6.1 Scenario definition/goal engine, stable objective IDs, 1–3 stars and one-time rewards, persist career separately. Tutorial campaign with first star as teaching, later stars mastery; do not gate on IPO.
M6.2 Campaign map, scene intro/outro, original advisor characters and short dialogue, retry/continue, sandbox, save slots and legacy migration. Reward visual/sound.
M6.3 Finish L'officina as vertical slice: handcrafted map, content unlock pacing, complete win/recovery loop, humor, tutorial and star conditions. Test 1→3 stars, repeat, save and reopen. Human onboarding and first star evidence.
Exit: first campus feels like a complete small game. STOP expansion if slice not compelling. Release scenario 1 beta.

## M7 — Presentation and UX [continuous; final pass before M8]
M7.1 Art bible: original silhouette, materials, color, iconography, character and room design; actual reference boards only with appropriate assets. Build asset catalog + licensing/provenance, no generic icons as final art.
M7.2 UI design system: HUD, room/staff/contract/tech panels, menus, tooltips, feedback, portrait and landscape layouts, accessible settings and controls. Screenshot audit at each release, no arbitrary layout rewrites.
M7.3 Animation/camera/audio: state-driven work, walk, break, construction, celebrations; blend transitions, stable camera and selection, original music/ambience/effects, mute/reduced motion. Quality checks on real scenes.
M7.4 Performance: measure desktop/mobile early and late maps, frame percentiles/draw calls/memory, optimize static scene caching, reuse and LOD without degraded quality; 30-minute session/rotate/resize/context recovery. No claims of 60fps until measured.
Exit: consistent polished direction with screenshots and physical-device observations; complete accessibility/UX review.

## M8 — Campaign expansion [depends on M6/M7 slice gate]
M8.1 Campus in crescita (people/comfort). M8.2 Fabbrica in fermento (capacity/traffic). M8.3 Nuova frontiera (research/choices). M8.4 Sfida dei biologici (quality). M8.5 Campus dei sogni (combined strategy).
For each separately: unique map layout and visual theme, one primary new challenge, tailored 3-star objectives, narrative and content, balance across seeds, UI/asset review, complete playtest, release. No bulk reskins, no unchecked five-map commit. Sandbox and difficulty tuning after core campaign. Optional content only after core is good.

## M9 — Release candidate
M9.1 Regression suite: all scenarios/stars, old saves/migrations, no-QC recovery, late campus performance, mobile controls, accessibility, audio, browser compatibility, crashes and WebGL loss. Lockfile reproducible; verify actual Pages bundle.
M9.2 Balance/playtests: at least 5 new players if available, observe actions not self-reported satisfaction only; revise targets based on evidence; paired seed simulation and long sessions. Fix critical bugs first.
M9.3 Final content QA, localization/copy, onboarding, credits, release notes, rollback instructions, exact public deployment verification. No false AAA rating. Publish release candidate then final only after gates.

## Execution protocol
For each work package: read GDD + status + source → write a brief implementation contract (rules, data migration, edge cases, UI, tests) → implement coherent changes → verify engine/typecheck/static build/browser → update status → merge PR/release if validated → record public URL and evidence → next. If CI fails stop next feature until repaired. Report concrete changes and evidence rather than aspirational percentages. Luca can test online throughout. Any changed design rule goes in GDD before code; acceptance criteria cannot be weakened merely to pass. Legacy R0–R1.2 already released; do not rerun them as new milestones. For current progress see DEVELOPMENT_STATUS.md.

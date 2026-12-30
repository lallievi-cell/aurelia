# UX8.0 · Giocare un campus, dal primo terreno alla nona stella

30 dicembre 2026 · [Roadmap](../ROADMAP.md) · [Interfaccia](../ROADMAP_INTERFACCIA.md)

## Contratto di verifica

Si misura il lavoro richiesto al giocatore per decidere, eseguire e capire l’esito di una scelta. Si confrontano l’avvio senza dati e il ritorno in una partita popolata, con attenzione al telefono. Il ramo di audit aggiunge prove e documentazione. Regole, prezzi, interfaccia, formati dei quattro salvataggi e carriera restano invariati. Ogni sessione usa un profilo temporaneo isolato.

Verificare comandi concorrenti, avvisi, destinazione di ritorno, spazio e parole a schermo. Includere errori, crisi, rotazione, salvataggi occupati e progressi dopo la terza stella. Ogni proposta deve preservare libertà di gioco, costi e alternative, avere una fase responsabile e una verifica osservabile. Tenere separati misure, lettura del codice, ipotesi e prove con persone.

## Esito e ordine di intervento

**Prima assicurare che chi ha investito ore nella partita possa proseguire.** Abbiamo riprodotto un blocco alla settimana 118. Poi ridurre le decisioni premature, togliere i passaggi in cui la scelta è già nota e allineare le promesse ai risultati. M5b.2 resta in programma dopo UX8. La difficoltà desiderabile è scegliere quale ordine rimandare per formare un analista. Scoprire a posteriori che una «preferenza» obbliga a usare una linea ferma è un problema di interfaccia.

| Fascicolo | Copertura | Primo caso da rivedere |
|---|---|---|
| [Campus e mappa](UX8.0-campus.md) · C01–C09 | Acquisto, terreno, porte, accessi, telecamera, arredi, spostamenti, prova per ciascuna delle 31 stanze | [Allestimento proposto](ux8/preview.webp) e [stanza acquistata](ux8/room.webp) |
| [Persone ed eventi](UX8.0-persone.md) · PE01–PE12 | Reclutamento, carriere, corsi, turni, riposo, tono, notizie, eventi | Due premi veterano senza effetto misurato e due significati diversi di morale |
| [Ordini ed economia](UX8.0-economia.md) · E01–E11 | Firma, code, qualità, approvvigionamento, manutenzione, debito, mercato, fallimento | In Sfida un contratto indica circa 67 mila € di rischio e ne addebita 90.207 |
| [Tecnologie e prodotti](UX8.0-ricerca.md) · R1–R6 | Albero, progetti, sviluppo, licenza, produzione e vendite | Il brevetto può bloccare il campus. Riproduzione con e senza acquisti |
| Questo rapporto · U01–U12 | Avvio, ritorno, salvataggi, tre scenari, messaggi, input e accessibilità | Dare precedenza al vero blocco, anche dopo il primo ordine |

Sono **50 schede** raggruppate per decisione, alcune collegate fra loro. Non sono 50 difetti indipendenti. **P0** indica partita bloccata o perdita provata. **P1** indica un'informazione inaffidabile, una scelta costosa o una difficoltà di comprensione con conseguenze rilevanti. **P2** copre attriti ricorrenti. **P3** completa presentazione e personalità. Una priorità indica il danno possibile. I test automatizzati non stimano quante persone lo incontreranno.

### Il caso da correggere per primo

| [1 · Mappa, S118](ux8/hold.webp) | [2 · Ricerca](ux8/study.webp) | [3 · Dossier](ux8/patent.webp) |
|---|---|---|
| ![Tempo disattivato. La guida suggerisce Tecnologie](ux8/hold.webp) | ![AUR-140 risulta bloccato alla tappa Brevetto](ux8/study.webp) | ![Per Clinica I mancano punti che richiedono un turno](ux8/patent.webp) |

Con 62 lotti già consegnati, il giocatore può spendere i punti disponibili in altre tecnologie. A 12,8 punti rimasti, Clinica I ne richiede 18. Lo studio non può procedere né essere ceduto. Il resto del campus non può generare i punti necessari. Il pulsante di avvio e quello della singola settimana sono disabilitati. Dopo la ricarica anche Spazio lascia lo stato `blocked`. Il percorso di controllo con la riserva corretta arriva alla licenza. Dati, passaggi e condizioni di recupero sono in [R1](UX8.0-ricerca.md).

**U01 · P0 · Continuità prima di UX8.1.** Aggiungere una via di recupero per le partite già ferme. Il [suggerimento](../../src/tycoon/engine/guidance.ts) controlla lo studio in attesa dentro il percorso della prima consegna. A S118 il comando in evidenza resta «Tecnologie» con «Fai crescere il campus». Portare il motivo della pausa e il relativo comando anche nel gioco avanzato e a guida nascosta. Conservare scadenze, scelte, premi e casualità. Nella stessa prova riaprire dal salvataggio, lasciare il progetto in attesa, generare punti facendo lavorare il campus e tornare al progetto. Il blocco è la stessa anomalia di R1. Un messaggio da solo non la risolve.

## Che cosa succede sul telefono

Build Pages di [main 0d37f7d](https://github.com/lallievi-cell/aurelia/commit/0d37f7db3f5e6ba570038a2783d352cedbd1bb35), taglio dopo [M6.0](M6.0.md) e G2.0. [Pubblicazione completata](https://github.com/lallievi-cell/aurelia/actions/runs/52786199746). G2.1 è rimasta sulla [PR grafica separata](https://github.com/lallievi-cell/aurelia/pull/307). Chromium in emulazione, 62 catture in sette percorsi su cinque dimensioni. [Righe originali](ux8/misure.csv). Le misure del campus affollato provengono dalla scena di prova [Riviera Festival](../../scripts/g20-fixture.mjs) con capitale, candidati e progressi preparati, 15 stanze, 13 persone, 19 tecnologie, guida nascosta. È una prova di carico dell'interfaccia. La settimana 7 di questa scena non rappresenta una progressione normale.

### Prima partita e secondo ordine

Partita classica, Standard, Sintesi, parametri proposti, 390 × 844. Per rendere il confronto ripetibile, la prova segue la guida, accetta le posizioni suggerite e passa da Gestione per l'analista. Esistono scorciatoie. Il totale misura questo percorso senza errori, non il minimo matematico né il comportamento di una persona inesperta.

| Passaggio | Tocchi aggiunti | Totale | Lettura |
|---|---:|---:|---|
| Menù e configurazione | 2 | 2 | 14 controlli e 82 parole o numeri visibili nella configurazione, pur potendo accettare i valori iniziali |
| Prima stanza, reattore e operatore | 9 | 11 | 3 per il locale, 4 per l'attrezzatura, 2 per l'operatore |
| Controllo, bilancia, assunzione e assegnazione | 13 | 24 | 7 per costruire e attrezzare, 6 per ottenere e assegnare la persona attraverso Gestione |
| Bacheca, offerta e firma | 3 | 27 | 25 controlli nella bacheca, 18 nell'offerta inclusa la cornice del gioco |
| Avviare il tempo e incassare | 1 | 28 | Primo incasso Quill a S4. Tre controlli nella conferma. La ricompensa è facile da isolare visivamente |
| Tornare e aprire i contratti | 2 | 30 | [Tre offerte](ux8/second.webp), 26 controlli, 96 parole o numeri. Il suggerimento in evidenza propone «Migliora». Nessuna seconda firma inclusa |

**U02 · P1 · UX8.1.** [Nuova partita](../../src/components/atelier/FoundationCampaign.tsx) comprende modalità, nome, difficoltà, slot e specializzazione. Prima di giocare richiede di interpretare «GMP sbloccata» e il doppio significato di «lotto». Proporre «Inizia da L’officina» e «Personalizza». Lasciare visibili Continua, scelta classica e accesso ai salvataggi. Conservare nome modificabile, indirizzi, livelli di difficoltà e Sandbox. Il ramo rapido dichiara i valori usati e sceglie uno spazio libero. Con quattro posti occupati nessuna sostituzione implicita. Obiettivo di progetto da verificare, al massimo due tocchi dal menu al campus sul profilo vuoto.

**U03 · P1 · UX8.2.** In [partita](../../src/components/AureliaGame.tsx) Contratti ha già un segno rosso mentre la guida chiede il Locale pilota. Nelle quattro partenze Standard e Sfida verificate non si può ancora comprare alcuna tecnologia. Nella Fondazione si possono proporre tre tipi di stanza in Sintesi e quattro in Biologici, prima della verifica sulla casella. Le sei sezioni complete restano disponibili. Evidenziare una sola prossima azione e riservare gli allarmi a ciò che esige una decisione adesso. Testare la guida saltata, riaperta e una costruzione spontanea in ordine inverso. Dopo il pagamento provare «Altro ordine» e «Migliora», senza obbligare a spendere.

**U04 · P2 · UX8.2–3.** Nella [guida a campus popolato](ux8/guide.webp) gli otto passi completati occupano ancora due file, anche con consigli nascosti. Ripiegare il percorso completato e usare lo spazio per il problema attuale. Selezionare un reparto dalla causa, correggere e tornare all'ordine di partenza. Lasciare accessibili risorse, glossario, preferenze, notizie e possibilità di riprovare il salvataggio in caso di errore. Testare anche quando non ci sono problemi. Nessun avviso permanente per una disponibilità facoltativa o per il solo fatto che esista un prestito.

### Orientarsi in un campus che cresce

| Pagina | 320 × 640 | 390 × 844 | 844 × 390 | 1280 × 800 | 1440 × 900 |
|---|---:|---:|---:|---:|---:|
| [Albero](ux8/tech.webp) | 12,3 | 7,1 | 16,1 | 6,3 | 5,1 |
| Squadra | 6,5 | 3,9 | 3,5 | 2,6 | 1,6 |
| [Bilancio](ux8/finance.webp) | 7,2 | 4,8 | 10,7 | 3,2 | 2,8 |

Ogni valore è il rapporto fra altezza totale e altezza visibile del contenitore verticale più lungo rilevato, in apertura. Non è un numero di gesti. L'albero è una mappa bidimensionale con zoom, ricerca e minimappa. La sola lunghezza non prova un difetto dello scorrimento. Serve misurare se chi cerca la soluzione riesce a raggiungerla e ritrovare il proprio punto.

**U05 · P1 · UX8.3–4.** A 390 px ci sono 31 controlli con centro esposto nell'albero, 33 dopo la selezione del nodo di rete. Una parte sono i nodi stessi. Restano 13 tecnologie disponibili nella scena. Conservare l'esplorazione libera, aggiungere il percorso dal problema al nodo e il ritorno alla stanza. Esporre anche terreno e impianti richiesti, oltre alla sola catena di tecnologie. In orizzontale provare ricerca di una soluzione a un guasto, trascinamento con inerzia, selezione, cambio orientamento e ritorno allo stesso ramo. Misurare distanza del dito e spostamento del contenuto sul dispositivo. Vedere [R2–R3](UX8.0-ricerca.md).

**U06 · P2 · UX8.3–4.** A 390 px la pagina Mercato in finanza avanzata ha 140 parole o numeri esposti anche senza un prodotto proprio. La scheda Bilancio propone due file di navigazione. A 1440 px la squadra ne espone 194. Non risolvere riducendo il carattere. Mostrare prima l'eccezione che cambia una decisione, poi il confronto e infine lo storico. Mantenere i confronti affiancati quando c'è larghezza. Provare riconciliazione di incasso e variazione settimanale, scelta del sostituto e apertura della finanza facoltativa. Il giocatore deve saper spiegare perché i numeri differiscono.

## Ritornare dopo una pausa e finire la campagna

**U07 · P1 · UX8.1 e UX8.5.** [Menù](../../src/components/atelier/MainMenu.tsx) e [salvataggi](../../src/tycoon/save.ts) separano quattro partite, copia locale attiva, record e backup. Un backup di campagna include i record condivisi. Il ripristino accetta solo un posto libero e può aumentare i record. Eliminare una partita e perdere la carriera sono eventi distinti. Prima dell'importazione mostrare nome, settimana, scenario e record che cambieranno. All'ingresso dare una frase sul lavoro in sospeso. Alla mancata scrittura mantenere visibile lo stato e un comando per riprovare, anche dopo la scomparsa della notifica. Verificare annullamento, errore sulla seconda scrittura, backup guasto, partita precedente, due aziende omonime, copia più vecchia, ricompensa unica e ripresa in pausa. [Test di riferimento](../../scripts/aurelia-career-browser.mjs).

**U08 · P2 · UX8.5.** Distinguere i passi di apprendimento, le stelle dello slot, il miglior risultato della carriera e i traguardi aziendali. Raggiungere 8/8 nella guida non dà la prima stella. Nel primo scenario occorrono tre consegne e un miglioramento. Una sola stella apre il campus successivo disponibile. Dopo la terza si continua. In [CampaignProgress](../../src/components/atelier/CampaignProgress.tsx) il comando contestuale dipende dal primo requisito mancante. Permettere di esaminare anche gli altri e raggiungere la causa esatta. Verificare chi ripete un campus già completato e chi chiude il premio senza passare al successivo.

| Campus e settimane delle tre stelle | Attrito da osservare | Criterio di uscita UX8.5 |
|---|---|---|
| L’officina · 8, 26, 49 | La terza stella richiede due coppie di settimane in utile. Un saldo in crescita grazie a un prestito può ingannare. | Identificare quale coppia manca, distinguere margine e cassa, installare anche tardi la miglioria. |
| Campus in crescita · 50, 56, 71 | La prima pausa utile può arrivare molto tardi. Le persone visibili in sala e le visite registrate sono segnali diversi. | Sapere se una persona ha bisogno di fermarsi, se può raggiungere il posto e se ha recuperato. Contare l'allievo, distinguere il tutor e indicare chi rientra nel morale. |
| Fabbrica in fermento · 21, 23, 35 | La seconda linea vuota non basta. I conteggi su quattro settimane possono calare quando una consegna esce dalla finestra. | Evidenziare le due linee, la consegna che uscirà dal conteggio e le settimane consecutive entro il limite della coda. Continuare oltre 9/9. |

I tempi vengono da una singola sequenza ripetibile di M6.0 con strategie prestabilite e ricarica, documentata in [M6.0](M6.0.md). Non sono medie né tempi umani. **U09 · P2 · UX8.5.** Confrontare più percorsi prima di cambiare soglie. Distinguere il tempo per costruire da quello per aspettare una pausa. I primi tre campus condividono la mappa. I campus 4–6 sono obiettivi futuri. Prima di Nuova frontiera verificare licenza e lancio propri, prima di Sfida dei biologici verificare qualità e risorse, prima di Campus dei sogni provare il campus misto su lunga durata. Sandbox ha capitale finito e insolvenza disattivata. Il suo uso non deve concedere stelle.

## Parole, segnali e accessibilità

**U10 · P1 · UX8.4.** Il [glossario](../../src/tycoon/engine/glossary.ts) comprende 47 voci, 9 iniziali. Le sintesi hanno una mediana di 27 parole o numeri, le voci con esempio, consiglio e numeri una mediana di 80. Sono livelli facoltativi. Il problema principale è che la ricerca presuppone già il nome corretto. In 9 delle 22 ricerche scelte per la prova non compare alcuna voce, fra cui «perdo soldi», «prestito», «guasto», «stelle» e «come assumere». «Assumere» restituisce prima «Capacità QC». «Corrente» trova l'energia elettrica. Conservare le sigle come sinonimi e far comparire il termine corrente nel testo di gioco. La voce arredi somma 9 + 16 + 20 = 45. Il catalogo conta 9 con comfort, 22 supporti e 25 estetici. Derivare le quantità dai dati. [Riproduzione](../../scripts/ux8-catalog.mjs).

| Espressione attuale | Testo da provare | Precisione da mantenere |
|---|---|---|
| Apri il lotto | Inizia la partita | Terreno sulla mappa, ordine del cliente, lotto prodotto. Un ordine può contenere più lotti. |
| GMP sbloccata | Parti con la tecnologia di base per l’impianto | Non promettere impianto costruito, personale o produzione già attivi. |
| Preferisci linea | Usa solo questa linea | Mostrare come tornare all'assegnazione automatica e cosa resta in attesa. |
| Margine stimato | Quanto può restare dopo i costi | Resta una stima. Indicare costi considerati e incasso lordo distinto. |
| Prima l'unità di fase I, con la pharmacy | Per continuare serve la farmacia nell’unità di fase I | Esporre il prossimo requisito raggiungibile, non soltanto l'ultimo. |
| Mancano 6 scienza | Servono ancora 6 punti di conoscenza | Usare una sola unità, esplicitare la regola di arrotondamento e come generare punti. |
| Morale medio | Morale di produzione e controllo | Separare dal morale di tutta la squadra che vale per la stella. |
| Quota, margine, prestito | Esplicitare sempre soggetto, durata e conseguenza | Evitare «guadagno» per ricavi, «premio» per denaro preso a prestito e incrementi oltre il tetto. |

**U11 · P2 · UX8.3 e UX8.7.** Nessuno sforamento orizzontale della pagina nelle 62 misure. In due catture la maniglia di ridimensionamento misura 386 × 22, con comandi alternativi. La scheda del locale ha 40 su 57 parole o numeri rilevati sotto 12 px. Usare questi valori come segnali per il collaudo, non come certificazione. I comandi frequenti dovrebbero offrire almeno 44 × 44 px utili. Provare dito, tastiera, focus di ritorno, testo ingrandito, tastiera virtuale, tasto indietro, area sicura e lettore di schermo. Su mappa e albero verificare accesso alternativo alle informazioni anche senza trascinamento o distinzione cromatica. Su desktop provare Spazio fuori e dentro un campo.

**U12 · P2 · UX8.6.** [Avvisi](../../src/components/atelier/CampusFeedback.tsx), Radio, decisioni, rapporti e ricompense possono coesistere. Al primo posto il motivo che impedisce di giocare, poi il rischio con scadenza, quindi il premio e infine il colore locale. In un turno con consegna, stella e guasto, garantire un solo invito prioritario e un riepilogo ritrovabile. Riprovare dopo ricarica, con audio spento, movimento ridotto e pagina in secondo piano. Usare una battuta solo se coerente con un fatto accaduto, mai al posto di un costo o una via di recupero. [PE10–12](UX8.0-persone.md).

## Riprodurre e leggere le misure

Dalla radice del progetto con dipendenze installate e Chromium Playwright disponibile, compilare la versione Pages con `npx vite build --config vite.pages.config.ts` e servirla con `npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080`. In una seconda shell eseguire i comandi sotto. Si può indicare il browser con `CHROMIUM_PATH`. Ogni profilo crea un contesto usa e getta e non legge dati del dispositivo del giocatore.

```bash
node scripts/ux8-catalog.mjs
export AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/
for profilo in avvio campus piccolo orizzontale desktop1280 desktop brevetto
do
  node scripts/ux8-audit.mjs "test-results/ux8/$profilo" "$profilo" || exit 1
done
```

[Lo script](../../scripts/ux8-audit.mjs) salva PNG, JSON con etichette e misure, CSV per profilo. Il CSV nel repository riunisce i sette risultati. `actions` conta tocchi o clic effettuati dallo script, non tasti o scorrimenti automatici. `controls` conta i controlli DOM col centro raggiungibile, inclusi quelli disabilitati. `enabled` esclude i disabilitati e `small` rileva dimensioni arrotondate inferiori a 44 px. `words` stima parole e numeri dal centro dei rettangoli di testo, `under12` quelli sotto 12 px CSS. `scroll` è il rapporto verticale massimo descritto sopra. `overflow` è l'eccedenza orizzontale della pagina in px. Testi in immagini o canvas, bersagli 3D e contenuti fuori vista sfuggono al conteggio. Le misure possono variare con font, scorrimento, densità del dispositivo e istante della cattura.

**Limiti.** Il percorso iniziale è un'azione browser completa. La prova del brevetto carica uno stato riprodotto dal motore. I confronti economici ai limiti usano anche dati preparati. Le schede separano prove di motore, osservazioni a video e lettura dei componenti. Restano il collaudo sui telefoni fisici, la prova con persone nuove ed esperte e la verifica di tutte le combinazioni di reparti, guasti e salvataggi. Non sono misurati FPS, difficoltà percepita o gradimento. [Piano e criteri per la fase successiva](../ROADMAP_INTERFACCIA.md).

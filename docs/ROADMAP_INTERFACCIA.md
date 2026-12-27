# Aurelia · Interfaccia e comandi di gioco

Decisione del 27 dicembre 2026. Luca dà precedenza all'interfaccia, soprattutto su telefono, prima di riprendere la Cella frigo e gli altri modelli Blender. La sequenza qui sotto riguarda la presentazione del gioco e gli input. Per le regole della simulazione vale il GDD e per le dipendenze resta valido il [piano v3.1](PIANO_INTEGRAZIONE_V31.md). Alla ripresa controllare la voce più recente in [DEVELOPMENT_STATUS](DEVELOPMENT_STATUS.md), le PR aperte e Pages.

## Come deve giocarsi

- Il giocatore deve vedere il campus, sapere se il tempo scorre, capire cosa sta bloccando un reparto e poterlo raggiungere. Dare priorità ad azioni concrete, con un verbo e l'oggetto su cui agiscono.
- Usare forme riconoscibili a dimensioni ridotte. Le sei miniature di navigazione devono funzionare anche senza colore. Blu profondo per i comandi permanenti, azzurro chiaro per gli strumenti, oro per la scelta o l'azione principale, verde acqua per l'avvio e corallo per l'attenzione. Affiancare sempre testo o simbolo al colore.
- Un tocco apre un dettaglio. Comprare, licenziare o demolire richiede un'azione esplicita, anche dopo uno scorrimento. Conservare prezzo, effetto e motivo del blocco vicino alla scelta. Usare le immagini dell'oggetto in gioco quando aiutano a sceglierlo.
- Sulla mappa restano disponibili trascinamento e pizzico. Limitare i gesti aggiuntivi al titolo o alla maniglia del pannello. Scorrere un elenco, muovere l'albero delle tecnologie o ispezionare una carta non deve cambiare sezione. Accompagnare i gesti con comandi visibili e accessibili da tastiera.
- Misurare i bersagli in pixel CSS. Obiettivo di almeno 44×44, aree sicure su tutti i lati, nessuno scorrimento dell'intera pagina. Progettare prima il caso verticale stretto e quello orizzontale basso. Sul desktop sfruttare lo spazio disponibile e tenere accessibili le scorciatoie.

## UI1 · Campus e navigazione — implementato

Base c25ed72. A 390×844 la schermata iniziale aveva 11 pulsanti sovrapposti alla mappa, il suggerimento finiva con i puntini di sospensione e la scheda ripeteva nome del lotto e budget prima delle scelte. Nei reparti si ripetevano anche la riga dell'obiettivo e quella del titolo. Una trascinata lunga poteva saltare due altezze della scheda e la riduzione smontava il contenuto.

| Percorso | Modifica verificabile |
| --- | --- |
| [Campus in verticale](art/hud/390-map.webp) | Due pulsanti permanenti al posto di undici nella partita iniziale su telefono. Sei destinazioni illustrate, settimana e velocità leggibili, pulsante di avvio distinto dal singolo turno. |
| [Strumenti e Camera](art/hud/comandi.webp) | Il primo raccoglie filtri e demolizione. Il secondo contiene rotazione, zoom, panoramica, ricentraggio e inquadratura della selezione quando disponibile. Si richiudono al tocco esterno o con Esc. Sul desktop ampio restano aperti. |
| [Costruzione](art/hud/390-build.webp) · [320 px](art/hud/320-build.webp) | Sulla casella raccomandata e disponibile, toccare la miniatura apre direttamente l'anteprima arredata. Da «Costruisci» all'anteprima bastano due tocchi invece di tre. Il catalogo resta accessibile. L'acquisto avviene solo alla conferma. |
| [Testate dei reparti](art/hud/reparti.webp) | L'azione successiva e la guida condividono la riga del titolo. Gli avvisi che richiedono attenzione conservano il testo in una riga dedicata. Dalla testata si torna al campus con la freccia o scorrendo il titolo verso destra. |
| [Mappa orizzontale](art/hud/844-map.webp) · [Costruzione orizzontale](art/hud/844-build.webp) · [Desktop](art/hud/1366-build.webp) | Navigazione laterale sui telefoni in orizzontale. La scheda iniziale di costruzione si adatta al contenuto su desktop. |

Nei confronti verticali la versione iniziale è a sinistra e quella nuova a destra. In orizzontale e su desktop la versione iniziale è in alto. Il confronto dei reparti è un ritaglio delle testate in una partita appena avviata. La tavola dei comandi mostra entrambe le aperture nella nuova versione.

Sulla scheda in verticale una trascinata del titolo o della maniglia cambia una sola posizione tra ridotta, intermedia ed estesa. L'azione viene risolta al rilascio, oltre 26 px e solo se prevale la verticale. La selezione resta montata mentre la scheda è ridotta. La freccia e la chiusura restano indipendenti. Nessuna nuova preferenza persistente, migrazione, regola economica o modifica ai modelli 3D.

### Dove intervenire

- `src/components/AureliaGame.tsx` ospita l'obiettivo condiviso, la navigazione e le schede. `src/components/atelier/AtelierWorkspace.tsx` gestisce la testata dei reparti. `AtelierMapTools.tsx` governa i due gruppi di strumenti e `AtelierBuildCatalog.tsx` l'anteprima raccomandata. Il catalogo usa lo stesso preventivo e lo stesso comando di acquisto del percorso normale.
- `src/components/atelier/CampusBadge.tsx` contiene le sei illustrazioni vettoriali originali. `campusHud.css` limita il nuovo stile alla partita. Il font locale Nunito latino variabile viene da @fontsource-variable/nunito 6.0.1, licenza SIL OFL 1.1 in `Nunito-OFL.txt`. Il percorso di prova funziona anche senza Google Fonts.
- `scripts/campus-tools.mjs` apre i gruppi nelle prove esistenti prima di interagire con i comandi. Le verifiche di selezione, rotazione e posizione della telecamera restano necessarie. Non aggiungere scorciatoie al motore per i test.

## UI2 · Stanze e attivazione — implementato

Base ed0ab59. Nella versione UI1 a 390×844, aprendo il Locale pilota dal catalogo, il corpo della scheda mostrava 196 px su 1.453. Per il Reattore da banco mostrava 197 px su 1.615. Il pulsante di acquisto finiva fuori vista. Ora il preventivo e la conferma restano fermi. Solo le opzioni al centro scorrono. Lo spazio occupato dalla scheda intermedia in verticale passa al 63% dell'area di gioco quando si consulta il catalogo o si valuta un acquisto. È ancora possibile ridurre la scheda per controllare la mappa.

| Percorso | Cosa verificare |
| --- | --- |
| [Catalogo](art/stanze-ui/catalog.webp) · [Confronto](art/stanze-ui/comparison.webp) | Le famiglie scorrono lateralmente. «Confronta» sotto due miniature affianca costo, spesa settimanale, spazio, postazioni e ruolo. Una stanza bloccata resta confrontabile. La freccia dall'anteprima riapre la coppia. Tornando all'elenco si conservano filtri e posizione. |
| [Locale pilota](art/stanze-ui/pilot.webp) · [Posizione bloccata](art/stanze-ui/blocked.webp) | Il tocco sulla miniatura alterna esempio e struttura vuota. La cifra con il segno più è il totale delle dotazioni di esempio a parte. Provare le misure e la rotazione, spostare la sagoma fuori dal lotto e ripristinarla. Distinguere il blocco da un avvertimento di accesso mancante. |
| [Dopo la costruzione](art/stanze-ui/room.webp) · [Prima postazione](art/stanze-ui/slot.webp) · [Installazione](art/stanze-ui/gear.webp) | La stanza appena costruita rimane selezionata. Se manca uno strumento l'azione apre la prima postazione libera. «Installa» acquista, «Posiziona» apre la scelta manuale. Un vincolo sulla posizione rapida lascia attiva la scelta manuale quando consentita. |
| [Personale](art/stanze-ui/staff.webp) · [Laboratorio QC e bilancia](art/stanze-ui/qc.webp) | Dopo l'installazione si torna in cima alla scheda. Con un addetto libero del ruolo giusto si va alla scelta. Senza candidati interni si apre Staff. Il preventivo mostra la cassa residua prima dei premi. Contare un solo esborso in conto capitale anche quando un premio compensa la spesa. |
| [Telefono orizzontale](art/stanze-ui/landscape.webp) · [Desktop](art/stanze-ui/desktop.webp) | Mappa a sinistra e acquisto a destra. Verificare anche la leggibilità dei nomi lunghi e dei motivi di blocco con la tastiera virtuale. |

Nei confronti verticali UI1 è a sinistra e UI2 a destra. In orizzontale e su desktop UI1 è in alto. Confronto stanze e posizione bloccata mostrano solo UI2. La coppia QC mostra due momenti della nuova partita. Nella [prova a 667 px](art/stanze-ui/notifica.webp) si vede in alto la sovrapposizione della notifica nella prima versione di UI2, in basso il posizionamento corretto tra Strumenti e la scheda. Le immagini sono catture Chromium della build Pages locale.

### Manutenzione

- `OrderPanel.tsx` e `roomOrders.css` in `src/components/atelier` tengono il prezzo accanto all'azione. Il pannello usa l'altezza della scheda esistente. Conservare scorrimento interno, ritorno esplicito, accesso alla mappa e accessibilità da tastiera anche quando si aggiungono opzioni.
- `AtelierBuildCatalog.tsx` mantiene il confronto in memoria e legge i preventivi da `roomBuildQuote`. `AureliaCatalog.tsx` distingue vincoli generali e vincoli di posizionamento rapido. `AureliaGame.tsx` apre la stanza creata e segue la diagnosi. Stessi comandi della simulazione, nessuna migrazione o variazione di prezzi, personale o modelli.
- `scripts/campus-rooms.mjs` prova i cinque formati sotto indicati. A 390 px verifica anche scorrimento con eventi touch, ritorno dal dettaglio attrezzature, acquisto QC, assunzione e assegnazione. Le prove leggono lo stato salvato senza modificarlo direttamente. Per la parte successiva partire da «Apri Staff» nel QC e misurare quanti passaggi separano quel comando dall'arrivo dell'analista.

## Interventi successivi proposti

| Fase | Esperienza da completare | Prova di uscita |
| --- | --- | --- |
| UI3 · Personale e vita del campus | Portare ritratto, destinazione reale, incarico e problema corrente in primo piano. Riunire confronto, assunzione e assegnazione in un percorso breve. | Trovare un operatore sul campus, assegnarlo, verificare arrivo e attività. Una scheda con nome lungo deve mantenere leggibili costo e azione. |
| UI4 · Contratti, produzione e bilancio | Evidenziare ordine, progresso, margine e primo blocco. Collegare l'avviso al reparto che può risolverlo. Rendere distinguibili consegna e incasso. | Seguire il primo ordine fino all'incasso e risolvere un blocco QC senza perdere la posizione. Verificare anche la cassa negativa. |
| UI5 · Ricerca e tecnologie | Riprogettare i contenuti interni per schermi stretti. Mettere sulla mappa dipendenze, sblocchi e strumenti, ridurre i filtri sempre visibili. | Provare trascinamento lungo, pizzico, selezione di un nodo e ritorno al ramo. Nessun conflitto con lo scorrimento di un pannello. |
| UI6 · Guida, decisioni, notifiche e menu | Uniformare stile e interazione delle superfici rimaste, compresi salvataggi e prima partita. | Sessione completa in verticale e orizzontale con tutorial, interruzione, ripresa, decisione e una notifica mentre è aperta una scheda. |

Gli interni di Contratti, Personale, Ricerca, Tecnologie e Bilancio hanno ancora elementi della versione precedente. Il lavoro sui modelli resta in pausa. Non considerare conclusa una fase perché è stata aggiornata la barra esterna.

## Riproduzione e limiti

Compilare con `npx vite build --config vite.pages.config.ts` e avviare `npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080 --strictPort`. In un altro terminale eseguire le prove seguenti. Impostare CHROMIUM_PATH se necessario.

```sh
export AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/
node scripts/campus-touch.mjs test-results/campus-touch
node scripts/campus-rooms.mjs test-results/campus-rooms
node scripts/aurelia-browser-smoke.mjs
AURELIA_EXPANDED=1 node scripts/aurelia-browser-smoke.mjs
```

La prova campus-touch genera dieci immagini per profilo. Si può aggiungere la larghezza in coda per isolare 320×640, 390×844, 667×375, 844×390 o 1366×768. Verifica gli ingombri delle barre, apertura e chiusura degli strumenti, l'anteprima e l'acquisto del Locale pilota, la persistenza al ricaricamento e il ritorno dai reparti. I gesti usano eventi touch di Chromium. Restano da verificare su hardware reale le aree sicure, la tastiera virtuale, la facilità di raggiungere i comandi con una mano e la fluidità durante le transizioni. Confrontare in particolare il vantaggio della mappa libera con il tocco in più per accedere ai comandi della camera.

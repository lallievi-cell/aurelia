# Aurelia · Interfaccia e comandi di gioco

## Clienti, notizie e rientro · v3.2

[Misure e schermate WORLD.0](implementation/WORLD.0.md) · [Sequenza dei lavori](ROADMAP_GAMEPLAY_V32.md). In WORLD.1a spiegare l’effetto della promessa sulla ricevuta esistente. In WORLD.1b raggiungere la scheda cliente direttamente dal nome, senza perdere filtro, posizione o ordine. Leggere «Fiducia» e causa anche se le tacche non cambiano. Un controllo accessibile riporta il valore esatto. Non aggiungere pulsanti alla navigazione principale. In WORLD.6 aprire la Gazzetta dal Diario e tornare al fatto pertinente.

Contare tocchi e parole prima della firma, verificare conferma e rientro con caratteri ingranditi, solo tastiera, audio spento, movimento ridotto, touch e pausa a 4×. Usare nuove e vecchie partite, prima e dopo il primo prodotto. Tendenze e conseguenze importanti restano disponibili a Radio spenta. Conservare il percorso di 16 tocchi di UX8.5 a condizioni identiche e ripetere il protocollo umano sotto.

## Albero tecnologico · ciclo TECH pubblicato

[Roadmap TECH completa e prove di accettazione](ROADMAP_TECH.md) · [TECH.1 e TECH.2](implementation/TECH.1-2.md) insieme. [TECH.3](implementation/TECH.3.md) distingue panoramica, percorso e dettaglio. [TECH.4](implementation/TECH.4.md) aggiorna cornici, modelli sullo sfondo del nodo e simboli di stato. [TECH.5](implementation/TECH.5.md) aggiunge i percorsi interattivi e il ritorno all’obiettivo. [TECH.6](implementation/TECH.6.md) (online in `c1c806e`) mostra le anteprime, gli effetti e il prezzo di ogni sblocco separato dalla ricerca. [TECH.7](implementation/TECH.7.md) (online in `4019ac8`) aggiunge animazioni una tantum, suoni e conferme compatte con pulsanti rapidi. [TECH.8](implementation/TECH.8.md) chiude prestazioni, scalabilità a 75 tecnologie, recupero e misuratore `?prestazioni=1` (collaudo fisico aperto). Il percorso gestionale UX8 resta separato.

## UX8 · Decisioni leggibili dall'avvio al campus avanzato

**1 gennaio 2027. Riferimento del ciclo UX8.** [Audit UX8.0](implementation/UX8.0.md) · [Misure](implementation/ux8/misure.csv) · [Stanze](implementation/UX8.0-campus.md) · [Ordini e bilancio](implementation/UX8.0-economia.md) · [Personale](implementation/UX8.0-persone.md) · [Ricerca](implementation/UX8.0-ricerca.md).

La prima prova mostra cosa accade dopo un incasso. La guida chiede di investire, la bacheca offre tre ordini e la ricevuta resta nella testata. Un giocatore può preferire tenere liquidità per la prossima scadenza. Deve poter confrontare le conseguenze prima di scegliere. Nelle ore successive la stessa regola vale per l'analista che lascia la linea per un corso, per il progetto che assorbe tutti i punti e per una linea destinata a un prodotto proprio.

### Consegne in ordine di lavoro

Il [recupero R1](implementation/UX8-R1.md) è integrato in main. [UX8.1](implementation/UX8.1.md) introduce l’avvio rapido e le protezioni degli slot. [UX8.2](implementation/UX8.2.md) porta le proposte sulla mappa e nei due reparti. [La verifica del 1 gennaio](implementation/UX8.3-verifica.md) distingue pubblicazione e criteri di uscita. [UX8.3d.3 pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/53112797355). Per [UX8.4](implementation/UX8.4.md) e [UX8.5](implementation/UX8.5.md) restano da verificare la comprensione alla prima partita e il comfort su dispositivi fisici.

| Passo | Cosa cambia per chi gioca | Prova prima di chiuderlo |
|---|---|---|
| UX8.0 · audit eseguito | Punto di confronto su M6.0. 62 viste misurate, 50 schede, mappa di verifica delle 31 stanze | [Dati e limiti](implementation/UX8.0.md). I problemi restano aperti fino alle prove delle rispettive correzioni. |
| [R1/U01 · implementata](implementation/UX8-R1.md) | Rinviare una decisione scientifica senza bloccare il resto del campus. Far emergere il vero motivo della pausa anche a guida chiusa. | Riprendere il salvataggio S118. Produrre conoscenza, riaprire il dossier, depositare e partire verso licenza o sviluppo. Due progetti simultanei, comandare Spazio, avanzamento singolo, 4× e ricarica. Niente premi ripetuti né altre pause aggirate. |
| [UX8.1 · implementata](implementation/UX8.1.md) | Avvio consigliato in L’officina, accesso completo in Personalizza, ripresa con problema attuale. Anteprima dei record e conferma prima di importare. Riprova e copia di emergenza se manca spazio. U02 e prima parte di U07. | Da profilo vuoto arrivare al campus in due tocchi sul percorso rapido. Con quattro slot pieni verificare anteprima, conferma e annullamento senza modifiche. Ripetere da vecchio salvataggio, Campagna, Classica, Sfida e Sandbox. |
| [UX8.2 · primi dieci minuti](implementation/UX8.2.md) | Una proposta sul terreno, prezzo veritiero, strumenti e personale dalla stanza. Primo ordine, ricompensa, scelta autonoma fra investimento e nuova commessa. U03–04, C01–03, E02, PE05 e importo della penale E01 nella scheda offerta. | Obiettivo sperimentale ≤20 azioni raggiunto sul percorso guidato. [Nuova misura](implementation/ux8/misure-ux83.csv) di 17 in Classica contro 28 iniziali e 16 in L’officina. Resta la prova spontanea della seconda scelta a guida chiusa. |
| UX8.3 · operazioni ricorrenti · pubblicata, con verifiche aperte | **[UX8.3a](implementation/UX8.3a.md)** (`PE03–06`, `E02–03`, `U04` + `U10`), **[UX8.3b](implementation/UX8.3b.md)** (`E05`, `E06`, `E09–11`, `R3–6`, `E07` + `U10`) e **[UX8.3c](implementation/UX8.3c.md)** (`C04–09`, `U11` + `U10`) in `main` fino a `8bcd01e`. | Usare due reparti simili e un collo di bottiglia. Dall'avviso raggiungere il comando pertinente in massimo due azioni dove il destinatario è univoco. Rientrare con stato, selezione, camera e posizione nell'elenco conservati. Confrontare i passaggi ripetuti in tre turni. |
| [UX8.3d.1 · ordini e scorte](implementation/UX8.3d.1.md) | [PR #340](https://github.com/lallievi-cell/aurelia/pull/340) · Previsioni delle linee, materiale condiviso e ritorno alla stessa commessa (E03, E02, E05). | Con 0, 1 e 2 unità verificare chi lavora. Con una sola, rifornire Lumen per 7.800 €, rientrare sulla stessa commessa e ricaricare dopo tre turni. Ridurre gli scorrimenti su telefono orizzontale. |
| [UX8.3d.2 · integrata con #341](implementation/UX8.3d.2.md) | Ampliamenti e corridoi (C04–05). Ingombro reale, postazioni, saldo e tratti già posati. | Confrontare preventivo, conferma e ricarica su entrambe le mappe. 43 ampliamenti e 550 percorsi verificati. Controllare anche riduzione e annullamento della proposta. |
| [UX8.3d.3 · personale e turni](implementation/UX8.3d.3.md) | Posti disponibili, assunzione libera e congedo durante corso o recupero (PE03–05). | Controllati 76 incastri di organico su una, due e tre postazioni. Verificati il cambio di turno dalle viste Staff e Stanza, poi la liquidazione senza un secondo addebito del corso. Da provare la comprensione con nuovi giocatori. |
| **[UX8.4 · Capire ogni scelta](implementation/UX8.4.md)** | Credito (E09), penali (E01), ricerche (R3, R5, R6), vantaggi dei veterani, obiettivi e linguaggio dal primo ordine alle vendite. | Secondo ordine su telefono da 26 a 21 comandi e da 99 a 78 parole o numeri. Il percorso fino alle offerte resta di 18 azioni. 22 ricerche su 22 con il risultato atteso in testa. Riprovare con persone nuove al settore. |
| **[UX8.5 · progressione](implementation/UX8.5.md)** | Stanza con o senza strumento, utile per coppia di settimane, pause raggiungibili, consegne per linea, coda e confronto fra licenza e lancio. C07, E06–08 e 10, PE01–02 e 07–08, R2 e R4–6, U07–09. | [14 tocchi fino alle offerte, 16 alla firma](implementation/UX8.5-avvio.md). [Quattro carriere a 9/9](implementation/UX8.5-campagna.md). [12 confronti](implementation/UX8.5-ricerca.md), 11 lanci con nuovi rifornimenti e un insuccesso. In UX8.7 verificare con giocatori se sanno prevedere costi e prossima azione. |
| **[UX8.6 · personalità e ritmo](implementation/UX8.6.md)** | PE09–12, U12. Nel premio, prima il fermo e le alternative, poi cliente, incasso e stella. Persone riconoscibili, Radio facoltativa, esiti di Ricerca distinti dall’archivio. | Ilex S50 a 4× e Nara S48 manuale. Un invito utile e nessuna spesa automatica. A 390 px riapertura dal diario con riparazione confermata. A 320 px attesa gratuita. Con Quill S44 la decisione precede la stella. Scheda nascosta simulata, cantiere, silenzio e movimento ridotto. |
| **[UX8.7 · collaudo tecnico](implementation/UX8.7.md)** | [Misure prima e dopo](implementation/ux8/ux87-misure.csv), [personale](implementation/UX8.7-personale.md), [mercato](implementation/UX8.7-mercato.md), [carriera e prestiti](implementation/UX8.7-carriera.md). | Nessun P0 riprodotto rimasto aperto. Registro delle decisioni P1 nel rapporto. Collaudo umano pendente, compresa la scelta fra ripristino gratuito e intervento a pagamento a Radio spenta. |
| **[UX8.8 · Eventi e Radio](implementation/UX8.8.md)** | Riferimento a lotto, cliente o prodotto anche in conferma. Un solo esito nel diario. Gli avvisi superati non applicano alcun costo. | [42 partite](implementation/UX8.8-prove.md), 37 situazioni al rientro e [93 testi radio](implementation/UX8.8-radio.md). Verificare con nuovi giocatori il ritmo e la comprensione delle urgenze. |
| M5b.2 · dopo WORLD.2 | Contare le azioni manuali ripetute e la cassa dopo rimborso nella stessa Fabbrica. Confrontare con P3 e P4. | La politica si deve poter cambiare o fermare. Nessuna conferma ripetuta a ogni lotto. Tenere separati i vantaggi del credito e dell’automazione. |

### E09 · interessi dopo un rimborso, confronto prima della correzione

Caso E09 ripetuto prima di UX8.4 il 1 gennaio 2027 sul motore con una partita Classica nuova, percorso Sintesi e prestito di 200.000 €. Nella stessa settimana del prestito, [la previsione](../src/tycoon/engine/financeCapital.ts) del primo addebito poteva usare un tasso diverso da quello già fissato. I risultati sotto sono importi del gioco. Le ultime due colonne provengono da due avanzamenti effettivi della stessa partita dopo il rimborso.

| Quando si rimborsa | Rimborso richiesto | Prima stima | Primo addebito | Secondo addebito |
| --- | ---: | ---: | ---: | ---: |
| Stessa settimana | 50.000 € | 340 € | 155 € | 340 € |
| Stessa settimana | 150.000 € | 113 € | 52 € | 113 € |
| Settimana dopo | 50.000 € | 340 € | 340 € | 340 € |
| Settimana dopo | 150.000 € | 113 € | 113 € | 113 € |
| Entrambe | 200.000 € oppure 250.000 € | 0 € | 0 € | 0 € |

Nel caso da 250.000 € il rimborso effettivo è limitato ai 200.000 € dovuti. [UX8.4 · esiti sui due addebiti](implementation/UX8.4-bilancio.md) separa l’importo della settimana dalla stima successiva. Dopo un prestito di 200.000 € e un rimborso immediato di 50.000 € la [prova nel browser](../scripts/ux84-browser.mjs) conferma 155 € e poi 340 € in condizioni invariate.

### Protocollo di collaudo con persone

Proposta per il primo ciclo di osservazione, coerente con M9. Cercare almeno cinque persone nuove quando disponibili e coinvolgere anche chi ha già giocato. Raccogliere solo esiti anonimi. Nessuna registrazione o telemetria automatica. Se una persona ha visto la prima versione, indicarlo nel confronto per distinguere l'effetto dell'apprendimento.

| Situazione e consegna al giocatore | Osservare senza suggerire la risposta |
|---|---|
| Partita vuota. «Ottieni il primo incasso e decidi tu come proseguire.» | Tempo dal primo tocco, esitazioni sulla configurazione e sul prezzo, primo errore, secondo ordine avviato senza aiuto. Obiettivo da provare, almeno 4 su 5 incassano in meno di 5 minuti senza suggerimenti esterni. |
| Rientro a metà carriera. «Trova cosa si è fermato e rimetti il campus al lavoro.» | Causa identificata, primo comando scelto, ritorni inutili, assenza di spese accidentali. Ripetere su collo di bottiglia del controllo e sul caso S118 dopo la correzione. |
| Due ordini e una persona da formare. «Scegli cosa fare e dimmi chi rischia di aspettare.» | Se distingue prenotazione, presenza e capacità. Confrontare previsione con quanto accade nel turno. Accettare strategie differenti. |
| Ricerca e cassa stretta. «Scegli tra cedere e arrivare sul mercato. Mostrami il costo che ti preoccupa.» | Se trova prerequisiti, tempi, costo residuo e dipendenza dalle scorte. Chiedere di motivare l'eventuale prestito. |
| Stella vicina. «Dimmi cosa manca, poi chiudi e ritrova il campus.» | Comprensione di obiettivo, periodo di calcolo e record. Provare due slot con lo stesso nome. Verificare anche importazione annullata. |

Per ogni prova registrare revisione, scenario, dispositivo, orientamento, esperienza pregressa, durata, tocchi, passaggi ripetuti, prima azione sbagliata, aiuto, esito ed eventuale costo inatteso. Conservare mediana e intervallo con denominatore e fallimenti. Un gruppo piccolo guida il design, non dimostra l'efficacia sull'intera utenza.

### Quando riaprire M5b.2 dopo WORLD.2

Nessun P0 aperto. Per ogni P1, correzione verificata o decisione motivata e riportata nel registro. Ripetere le prove prima/dopo su smartphone e desktop, compresa la continuità dei salvataggi. Se mancano partecipanti, scrivere «collaudo umano pendente» e proseguire le verifiche indipendenti. Non dichiarare raggiunto un tempo umano sulla base di Playwright. La prima prova di automazione dovrà confrontare lavoro manuale e politica persistente nella Fabbrica, con costi leggibili e nessuna nuova conferma a ogni lotto.

## Cronologia UI1–UI7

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

## UI3 · Personale e vita del campus

Base 79335e6. La prova del primo QC ha mostrato una perdita di contesto. «Apri Staff» apriva l'elenco dell'intera squadra. Seguendo Gestione si doveva trovare l'analista, assumerlo, riaprire il laboratorio e assegnarlo. Ora la stanza si conserva sia dal suo pulsante sia dal suggerimento della guida. Dopo «Apri Staff» bastano due tocchi nel caso iniziale con un solo analista.

| Percorso | Risultato atteso |
| --- | --- |
| [Dal QC al candidato](art/staff-ui/qc.webp) | A sinistra l'ingresso generico precedente. A destra l'ingresso del QC con ruolo richiesto, posto, ritratto, abilità, tratto, scadenza, spesa e stipendio settimanale. Chiudendo la selezione si torna alla stanza. |
| [Confronto a 320 px](art/staff-ui/320.webp) · [Orizzontale](art/staff-ui/667.webp) | Se ci sono più candidati adatti si affiancano in ordine di abilità. Le informazioni scorrono dentro il profilo. Stipendio e acquisto sono nello stesso piè di scheda. Le prove aggiungono un secondo profilo QC con nome lungo solo nel salvataggio di test. Non presumere che ogni ruolo abbia due candidati nella partita vera. |
| [Assunzione e assegnazione](art/staff-ui/azioni.webp) | «Assumi» addebita una sola volta e lascia la persona libera. «Assegna e segui» la assegna a quella stanza e la seleziona sul campus. Lasciare la schermata tra i due passaggi mantiene la persona disponibile. Gestione e Squadra restano accessibili. |
| [Prima e dopo sulla mappa](art/staff-ui/mappa.webp) · [Spostamento e arrivo](art/staff-ui/tragitto.webp) | La posizione fisica e il reparto assegnato possono differire. Il pulsante di percorso visualizza il piano di movimento esistente. Quando il turno è già terminato mostra il percorso registrato. Avere un incarico non implica essere arrivati o avere un ordine da eseguire. |
| [Squadra](art/staff-ui/squadra.webp) · [Profilo](art/staff-ui/profilo.webp) · [Candidature](art/staff-ui/candidati.webp) | Ritratti dei personaggi in gioco, livello, condizione, destinazione e bisogni. Dalla scheda si può inquadrare la persona, rivedere la carriera o raggiungere il reparto. Ricerca e filtri restano disponibili. |

Le immagini sono catture della build Pages locale in Chromium. Il confronto delle schermate di squadra e di selezione mostra a sinistra la versione precedente prima della prima assunzione QC e a destra UI3 dopo l'arrivo dell'analista. Il numero di persone cambia con il momento della partita.

### Regole e manutenzione

- `src/tycoon/engine/guidance.ts` indica la stanza da coprire negli obiettivi iniziali. `AureliaGame.tsx` porta il riferimento alla sezione Personale e lo elimina uscendo. Il contesto è temporaneo. Nessun campo aggiunto al salvataggio.
- `src/components/atelier/RoomRecruitment.tsx` ricava i posti da `staffVacancies` e i candidati da `recruitmentOverview`. Restano validi capienza della Direzione, spesa, ruolo, prenotazioni e limiti della stanza. Nessun cambio a `hire`, `assign`, alle retribuzioni o ai movimenti. La candidatura scaduta sparisce con i dati del turno. Se manca personale idoneo si può aprire la squadra. Si può scegliere un dipendente già disponibile senza assumerne un altro.
- `src/tycoon/threeCampus.ts` usa il movimento effettivo del dipendente inquadrato per traslare la camera. Il movimento si ferma quando l'utente prende il controllo della visuale. La vista del percorso inquadra il tragitto intero. Il movimento della testa nei gesti a riposo non sposta la camera. Nessun aggiornamento dello stato economico o dei punti del percorso dipende dalla camera.
- `staffCampus.css` adatta il confronto, le gallerie e la scheda su mappa a verticale e orizzontale. In `scripts/campus-staff.mjs` il salvataggio iniziale è costruito usando la simulazione. La prova controlla costo, assegnazione separata, corrispondenza fra celle e percorso disegnato, arrivo, schede, limiti del contenuto e ricaricamento. Conservare anche il percorso tramite Gestione in `scripts/campus-rooms.mjs` e nella prova browser estesa.
- Restano da verificare su telefono reale scorrimento fra più di due candidati, tastiera e uso con una mano. La revisione interna continua in UI3.1.

## UI3.1 · Interni di Campus e Staff prima di UI4

Priorità di Luca del 27 dicembre dopo la prova su telefono. Usare le sei schermate come percorso di verifica. Dal menu Risorse leggere obiettivo e scorte. In Gestione passare direttamente fra dipendenti e candidati, trovare una postazione e controllare il benessere. Dal ritratto distinguere destinazione e posizione solo quando differiscono. Nel QC capire cosa limita il reparto, spostare un macchinario con un solo comando e poter annullare una vendita. Nessun cambio a salvataggi, catalogo, simulazione e costi. Controllare nomi lunghi, poca altezza, pausa prima della prima consegna, percorso in corso e QC piccolo.

**Cambio di priorità**. I sei esempi di Luca fanno parte di una revisione estesa a ogni sezione, modale e popup delle due aree. Non iniziare UI4 fino alla chiusura di questa revisione. Usare il lessico visivo originale del campus anche nelle viste meno frequenti. Conservare il controllo della partita e della telecamera, presentare il costo insieme alla decisione e ridurre la ripetizione del contesto.

| Percorso | Implementato e provato nel browser |
| --- | --- |
| [Personale](art/campus-staff/staff.webp) | Gestione alterna due elenchi indipendenti, con ritratto, ricerca, filtri e stato. Il ruolo arriva dal posto da coprire. Carriera e formazione si aprono sul dipendente. Benessere separa misure e azioni e collega direttamente alle stanze. |
| [Campus](art/campus-staff/campus.webp) | Guida con scorte e percorso, glossario, profilo sulla mappa, capacità QC a barre confrontabili, confronto degli strumenti con il personale. Un solo comando per muovere l’oggetto selezionato. |
| [Interni delle stanze](art/campus-staff/stanze.webp) | Decoro, Sviluppo, Struttura e Info aprono direttamente le attività. La scheda operativa conserva lo stato e la prima azione. Le immagini mostrano il QC di prova. |
| [Decisioni e conferme](art/campus-staff/scelte.webp) | Evento con cassa e pausa, conferma di vendita di un arredo e annullamento di un congedo. Escape annulla una vendita e lascia aperta la stanza. Gli eventi obbligatori attendono una scelta. |
| [Telefono stretto](art/campus-staff/stretto.webp) · [Orizzontale](art/campus-staff/orizzontale.webp) | Prove di puntamento e ingombro. Controllare che entrambe le destinazioni di Benessere risultino raggiungibili e che rotazione, pianta e conferma della posizione rientrino nel pannello. |

Le immagini sono catture delle build Pages locali, con scenari sintetici. Il test normale attiva le pause impostando un lotto consegnato. Il caso event forza una decisione reale del catalogo per verificare la finestra, senza attenderne l’estrazione in partita.

## UI3.2 · Servizi delle stanze e personale

Le scorciatoie da Staff aprono la scheda estesa sul servizio della stanza. Lo stesso vale per il ricevimento del magazzino dal pannello materiali. La selezione sulla mappa conserva la scheda compatta. Ricerca, ruolo, filtro e posizione della galleria Squadra durano per la sessione della partita. I pannelli Gestione e Assunzioni hanno i propri filtri.

| Prova | Risultato osservato |
| --- | --- |
| [Aula e coppia](art/campus-staff/formazione.webp) | Ritratti di gioco, benefici per entrambi, avviso per i due reparti scoperti e costo comune. Iscrizione, annullamento del ritiro, lezioni, ritorno e livelli verificati anche per il tutoraggio. Qualifica in aula e prenotazione del turno verificate dopo il caricamento. |
| [Recupero](art/campus-staff/recupero.webp) | Il settimo dipendente è raggiungibile. Verificati nome lungo, costo, conferma senza rimborso, inizio del rientro e annullamento con Esc. Una seconda prova segue la seduta fino al rientro. Provati anche partita in coppia, colloqui, assunzione e caffè. |
| [QC e magazzino](art/campus-staff/reparti.webp) | Percorso dalla linea al QC, capacità standard e specialistica, cambio corsia e autoverifica programmata con salvataggio e attivazione. Scorte, quantità, prezzo immediato e alternative di consegna. Verificati prenotazione, annullamento e scarico. |
| [Rotazione e dimensioni ridotte](art/campus-staff/magazzino.webp) | Prenotazione a 320 × 680 e annullamento a 667 × 375 nella stessa partita. Corretto lo sconfinamento del nome del materiale nel pannello laterale. |

Le immagini vengono dalla build Pages locale. Con anteprima Vite in esecuzione impostare AURELIA_TEST_URL e CHROMIUM_PATH e lanciare `node scripts/campus-specialists.mjs`. Il percorso usa una partita sintetica con tecnologie disponibili, Direzione di livello 2, nomi lunghi, sette persone idonee per ruolo e impianti alimentati. I test di ogni reparto sono separati per verificare le conseguenze nella simulazione. La verifica dei bersagli da 44 px riguarda i comandi dei pannelli visitati in questo percorso.

## UI3.3 · Strumenti, terreni e corridoi

28 dicembre 2026. La prima riga di Strumenti cambia la visualizzazione del campus. La seconda apre direttamente terreni, corridoi e demolizione. La camera conserva la panoramica da cui toccare i lotti in 3D.

| Percorso | Decisione e prova |
| --- | --- |
| [Strumenti](art/campus-staff/strumenti.webp) | Rete, qualità, personale e vista normale hanno selezione e legende. Verificati anche rotazione, zoom e ricentraggio. Demolisci mostra l’avviso e si chiude con Fine. Il tocco su una stanza vuota in 3D a 390 px apre la conferma e permette di annullare. |
| [Terreni](art/campus-staff/terreni.webp) | La pianta distingue proprietà, disponibilità e blocchi. Scegliere Scienza mostra i requisiti mancanti. Per Logistica confrontare costo, premi e saldo, annullare con Esc, riaprire e confermare. Controllare il saldo previsto, la spesa in conto capitale e la proprietà dopo il caricamento. |
| [Tracciato e collegamenti](art/campus-staff/corridoi.webp) | Dalla rete esistente scegliere in blu il punto di partenza. Ogni + aggiunge una casella ortogonale. L'oro indica l'ordine di posa, la freccia annulla un passo, la chiusura abbandona la bozza. Si può anche partire da una casella vuota con Costruisci → Corridoio. La pianta è orientata secondo la griglia, indipendentemente dalla rotazione della telecamera. Un solo addebito per l'intero percorso. |
| [Telefono stretto](art/campus-staff/costruzione-stretta.webp) · [Orizzontale](art/campus-staff/costruzione-orizzontale.webp) | Il tracciato si sposta con l'ultimo tocco. Su schermi bassi si vedono tre righe della griglia e si mantengono le quattro direzioni di posa. In orizzontale le azioni sono a lato della pianta. |

La prova usa un salvataggio sintetico con il primo lotto consegnato e traguardi ancora da incassare. I premi mostrati nelle immagini dipendono dalla partita. Il lotto Logistica costa 120.000 €. La posa costa 8.000 € per casella. Demolire un tratto pagato restituisce 4.000 €, un tratto gratuito non produce rimborso. La prova isola il QC, lo riconnette, posa due caselle in una volta, ricarica e verifica che la pausa temporanea della conferma rispetti lo stato del tempo di gioco. Usare `node scripts/campus-construction.mjs` con AURELIA_TEST_URL e CHROMIUM_PATH sul bundle Pages.

## UI3.4 · Struttura e pianta degli interni

28 dicembre 2026. Si entra da Campus → stanza → Struttura. Anche Staff → dipendente → stanza assegnata porta allo stesso pannello. Scelta e conferma rimangono separate. Si conservano i vincoli del simulatore e i salvataggi esistenti.

| Percorso | Cosa controllare |
| --- | --- |
| [Ingresso e perimetro](art/campus-staff/struttura.webp) | Il verde indica la porta in uso, l'oro quella in prova. Toccare il numero o il pulsante corrispondente e confrontare il percorso dalla Direzione, misurato in tratti fra gli accessi esterni. Confermare, poi ripristinare Automatico. Il cambio è gratuito. In Direzione l'ingresso rimane fisso. |
| Ridimensiona | Pilota e QC nel campus esteso. Trascinare un bordo o usare i pulsanti dei quattro lati. Il preventivo mostra le dimensioni, la spesa esatta, la manutenzione base e le postazioni. Il QC arredato della prova parte da 2×2. A ovest c'è un corridoio che blocca i lavori. A est si passa a 3×2 per 22.500 €. Ritornare a 2×2 non dà rimborsi. |
| [Sposta e smonta](art/campus-staff/trasloco.webp) | Toccare una destinazione, verificare gli effetti sui collegamenti e annullare il preventivo. Il secondo tocco deve aprire un nuovo preventivo. Confermare conserva gli arredi. Annulla sul pannello di spostamento riapre Struttura. Prima di smontare vendere le macchine. La conferma riepiloga personale coinvolto, rimborso comprensivo di decori e saldo. |
| [Piantina](art/campus-staff/piantina.webp) | Da Decoro e Operativa aprire Sposta, poi Piantina. Provare le pareti e i punti disponibili oppure le frecce e la rotazione per il pavimento. La freccia curva ripristina la posizione iniziale della sola bozza. Ripristina arredi richiede conferma e riporta tutti i decori alla disposizione automatica. |
| [Touch e orientamento](art/campus-staff/pianta-mobile.webp) | La larghezza del pannello determina il numero di comandi per riga. In orizzontale sui telefoni bassi la pianta si affianca ai comandi. Sui telefoni piccoli i controlli della mappa coperti dalla pianta ricompaiono con Vista 3D. |

I test usano partite sintetiche del laboratorio QC. Le immagini documentano la build locale durante lo sviluppo. Nelle conferme la dicitura sui collegamenti e sul personale è stata poi abbreviata. Restano da verificare su telefono reale la precisione del trascinamento, le pareti con molti punti, i casi con porte alternative e le aree riservate ai gesti di sistema. Non dedurre prestazioni su Android dall'emulazione.

## UI3.5 · Stanze e servizi del campus

Aprire **Campus → Strumenti → Stanze**. Il tempo si ferma mentre si consulta l’elenco. Scegliere una stanza per inquadrarla e aprire la scheda operativa. Gli arredi delle miniature illustrano la tipologia. Dimensioni, livello, occupazione delle postazioni e avvisi vengono dalla partita.

| Percorso e prova locale | Cosa verificare in partita |
| --- | --- |
| [Stanze e avvisi](art/campus-staff/elenco-stanze.webp) | Passare da Tutte a Da controllare. I blocchi hanno la precedenza sugli avvisi. Le stanze dello stesso tipo hanno un numero progressivo. Con un guasto aprire la linea interessata. |
| [Direzione e scorte](art/campus-staff/direzione-scorte.webp) | Controllare capienza e monte stipendi. In Magazzino cambiare il riordino per l’intero campus. Scegliere due unità, annullare, poi confermare e confrontare scorte e saldo. Lo spazio per gli arrivi prenotati può diminuire. |
| [Energia e laboratorio](art/campus-staff/energia-ricerca.webp) | Simulare la precedenza di un reparto prima di applicarla e ripristinare l’ordine automatico. Selezionare chi proteggere con l’accumulatore. Nel laboratorio alternare Progetti e Conoscenza per tutti i laboratori. |
| [Manutenzione e guasti](art/campus-staff/guasti.webp) | In Officina scegliere la priorità degli interventi. Confrontare il tempo di fermo con il costo dell’assistenza esterna. Riparare e ricaricare per verificare la persistenza. |
| [Ingressi ai reparti](art/campus-staff/accessi.webp) | Attivare l’accesso controllato in un impianto GMP. Avanzare di una settimana, seguire la coda nello spogliatoio e rientrare in reparto per tornare all’accesso diretto. |
| [Capacità e precedenza QC](art/campus-staff/qc-esteso.webp) | Su un QC da 12 caselle passare da due a quattro postazioni. Aprire Coda e smistamento, dare precedenza a una delle due commesse e ripristinare l’ordine di scadenza. |

Le immagini sono catture Chromium di partite di prova durante lo sviluppo a 320 e 390 px. Lo script controlla anche lo stato salvato, gli ingombri orizzontali e la destinazione della camera. Il pannello servizi riusa le funzioni del simulatore e non aggiunge passaggi obbligatori.

## UI3.6 · Squadra, carriera e spazi comuni

Da **Staff → dipendente** si passa fra Attività e Carriera. Il mirino inquadra il personaggio. Le conferme sospendono la simulazione e mostrano il costo esatto e il saldo previsto. Assumere e assegnare rimangono due azioni separate. Nessuna modifica alle regole o ai salvataggi.

| Percorso e prova locale | Controllo in partita |
| --- | --- |
| [Carriera](art/campus-staff/carriera-staff.webp) | Scorrere fino all’ultima persona della squadra, aprire Carriera e tornare alla stessa posizione. Nello scenario career annullare, poi confermare la formazione immediata al livello 5. Confrontare con xp, dove una settimana di lavoro sblocca la specializzazione e ne mostra l’effetto. |
| [Assunzioni](art/campus-staff/assunzioni-staff.webp) | Selezionare due profili, confrontare stipendio e cassa dopo l’ingresso. Chiudere la conferma con Esc e controllare il saldo. Confermare una sola assunzione e verificare il blocco del secondo candidato a 13/13. |
| [Fondi e Direzione](art/campus-staff/limiti-staff.webp) | Con 1.200 € in cassa leggere quanti euro mancano per assumere e formare. Con sette dipendenti e Direzione al livello 1 aprire l’ufficio dal confronto e raggiungere Sviluppo. |
| [Diario pause](art/campus-staff/diario-pause.webp) | In Benessere, confrontare posti attuali e visite registrate nella settimana. Nella partita di prova due persone cercano una poltrona. Aprire il rapporto, verificare una visita e una richiesta senza posto, poi entrare nella Sala relax. Le percentuali indicano quote di turno, non energia recuperata. |

Le immagini sono catture Chromium di partite predisposte durante lo sviluppo. I percorsi da stanza, confronto, Gestione e colloquio mirato usano la stessa conferma. Per i test che assumono con un pulsante, attendere la finestra e confermare con `confirm-campus-action` prima di controllare l’organico.

## UI3.7 · Decisioni e crisi di liquidità

| Percorso e prova locale | Comportamento |
| --- | --- |
| [Decisioni](art/campus-staff/decisioni.webp) | Le opzioni affiancate in orizzontale si dispongono in colonna in verticale. La scelta apre un riepilogo. Indietro conserva la decisione e non addebita nulla. L’importo è il costo iniziale, eventuali esiti restano da determinare. Il rinvio è riservato ai salvataggi in cui nessuna scelta è eseguibile. |
| [Liquidità](art/campus-staff/liquidita.webp) | Un solo avviso sostituisce l’obiettivo duplicato quando la cassa è negativa. Il piano di emergenza mostra capitale, quota residua, reputazione e debito prima della conferma. La modalità Sandbox esplicita che non c’è insolvenza. |
| [Fine partita](art/campus-staff/fine-partita.webp) | In caso di insolvenza si può tornare al menù o configurare una nuova azienda. Uno spazio occupato richiede conferma prima della sostituzione. Uscire dalla configurazione conserva la partita. |

Le immagini sono catture della build locale a 320 px. Per verificare il saldo esatto, il test paid parte con 50.000 € e conferma un intervento dello stesso importo. Il test legacy parte con 12.900 € e una vecchia decisione da almeno 15.000 €. Il test replace accetta la sostituzione solo in un contesto Chromium temporaneo. Il test closure la annulla e torna al menù.

## UI3.8 · Prima consegna e Radio campus

La prima consegna guidata conserva la precedenza sugli avvisi brevi e aspetta eventuali decisioni obbligatorie. Chiudendo si torna alla scheda sottostante. La scorciatoia per la crescita apre le opzioni senza comprare. Radio campus raccoglie gli ultimi 20 avvisi della sessione e il diario già salvato. Nessuna migrazione o modifica alle condizioni di pagamento. Il diario conserva fino alle 40 voci prodotte dal motore. Aprire Radio campus mette in pausa lo scorrimento delle settimane e azzera il contatore degli avvisi. Uscendo si riprende il ritmo precedente. La scelta di esaminare i potenziamenti mantiene la pausa.

| Prova | Risultato atteso | Cattura locale |
| --- | --- | --- |
| Staff a 320 px, consegna insieme a una notizia, rotazione a 667 × 375 e ritorno | Il traguardo resta leggibile. Esc torna al profilo. La ricevuta si ritrova da Risorse e apre i potenziamenti senza addebiti | [Prima consegna e crescita](art/campus-staff/prima-consegna.webp) |
| Notizie dalla barra Risorse e da Guida e risorse dopo la ricarica | Si distinguono gli avvisi di sessione e il diario dell’azienda. Nessun traguardo ripetuto | [Radio campus e diario](art/campus-staff/radio-campus.webp) |
| Vecchio contratto con saldo differito a 390 px | Il saldo ancora da ricevere viene distinto dal denaro incassato. La scorciatoia apre le opzioni e lascia invariata la cassa | [Saldo differito](art/campus-staff/saldo-differito.webp) |

Per ripetere sulla build Pages locale usare `AURELIA_TEST_URL` con `node scripts/campus-news.mjs test-results/news 320 staff`, poi `390 terms` e `1120 quiet` come ultimi due argomenti. La settimana 10 produce sia la consegna che la notizia. Il caso quiet verifica la consegna senza certificato con i suggerimenti disattivati.

## UI3.9 · Blackout, arrivi e smontaggio

Un tocco sull’avviso apre l’elenco delle utenze spente con accesso alla centralina e ai reparti. Prima di assegnare una priorità mostrare cosa riparte e cosa si spegne, anche per la cella frigo. Mostrare spazio prenotato e libero prima di un ordine immediato. Usare lo stesso motivo di blocco della demolizione su mappa e scheda. Nessuna modifica alle regole di rete, alla ricezione merci, ai rimborsi o ai salvataggi. Il contatore dei flaconi distingue le scorte già presenti dai posti attivi, anche con capacità a zero. La priorità si applica solo dopo conferma. La riduzione dell’ordine è facoltativa e usa lo spazio disponibile al momento, senza garantire la capienza dei turni successivi.

| Prova | Risultato osservato | Build locale |
| --- | --- | --- |
| 6 kW prodotti, 10 richiesti, due utenze spente | Dall’avviso si apre la cella frigo. Prima di confermare si vedono la ripartenza di freezer e allarme, il passaggio da 0 a 18 posti e il lotto che si fermerà. I 5 flaconi restano in scorta | [Rete e cella](art/campus-staff/rete-elettrica.webp) · [Orizzontale](art/campus-staff/rete-orizzontale.webp) |
| Locale pilota con reattore e lotto in lavorazione | La sezione Struttura spiega il blocco prima dello smontaggio. Il motore dà precedenza al lotto rispetto alla rimozione dell’attrezzatura | [Blocco linea](art/campus-staff/blocco-linea.webp) |
| 32 API su 37 e 4 prenotate | Riducendo da 2 a 1 arrivano tutte le 4 unità per 26.408 €. Comprandone subito 2 lo scarico viene saltato senza ulteriori addebiti | [Arrivi](art/campus-staff/arrivi.webp) |

Ripetere sulla build Pages locale con `AURELIA_TEST_URL` e `node scripts/campus-grid.mjs test-results/grid 320 power`. Altre coppie di argomenti sono `667 power`, `320 safe` e `390 stock`. Il caso safe verifica anche il blocco dello smontaggio. Le due prove di acquisto confrontano gli addebiti dei materiali nel turno di arrivo, separati dal costo immediato.

## UI3.10 · Rifornimenti e percorsi delle linee

La scheda Info mostra il primo lotto che deve ancora prelevare i materiali. Le scorte sono comuni a tutto il campus. Due linee possono quindi contare sulle stesse unità finché una delle due le preleva. Nessuna prenotazione aggiuntiva e nessun acquisto al tocco della riga.

| Percorso | Esito osservato in Chromium con input touch |
| --- | --- |
| [Impianto GMP → Magazzino → Impianto GMP](art/campus-staff/rifornimenti-gmp.webp) | Il solvente in difetto compare per primo. Con 1 su 4 la scheda apre il magazzino su +3. Annullare lascia la cassa invariata. Le due linee servite sono distinte. Confermare dalla linea interessata costa 6.600 € nella prova e rimuove il blocco nella stessa settimana. |
| [Struttura → Ingresso](art/campus-staff/ingressi-gmp.webp) | Tra 11 accessi, passare da Sud 1 a Ovest 1 mostra i passi verso QC da 10 a 6 e verso il magazzino da 13 a 9. L’anteprima lascia invariata la stanza. La preferenza confermata resta dopo la ricarica. |
| [Info → Mappa → Info](art/campus-staff/tratte-gmp.webp) | Scorrere tra le due tratte o usare i pulsanti. Verificati i percorsi sulla mappa e il rientro nella scheda Info, con cassa, ordini e settimana invariati. |

Per ripetere le prove con Playwright, impostare `AURELIA_TEST_URL` sull’anteprima Pages locale (predefinita `http://127.0.0.1:8080/aurelia/`). Lo script crea partite di prova in contesti separati.

```sh
node scripts/campus-flow.mjs test-results/flow 320 lines
node scripts/campus-flow.mjs test-results/flow 667 lines
node scripts/campus-flow.mjs test-results/flow 320 door
```

## UI3.11 · Incarichi, colloqui e diario pause

| Percorso | Verifica |
| --- | --- |
| [Squadra → Profilo → Laboratorio QC 2](art/campus-staff/incarichi-qc.webp) | Cercare “QC 1” e scegliere l’analista. Nel profilo si vedono l’incarico attuale, i posti e il comando Sposta. Dopo lo spostamento la persona esce dai risultati per QC 1. Cercare “QC 2”, aprire la stanza assegnata e ricaricare. Stesso incarico e stessa cassa. |
| [Ufficio personale → Confronta → Candidati](art/campus-staff/colloqui-mirati.webp) | Confrontare i due colloqui mirati, chiudere il confronto e controllare ruolo e ordinamento. Annullare la proposta conserva saldo e organico. Confermare addebita una sola volta e lascia la persona libera. Rientrando si ritrova il profilo ancora disponibile. |
| [Benessere → Diario pause → Energia](art/campus-staff/diario-attesa.webp) | Se manca il rapporto della settimana, il diario attende il prossimo aggiornamento e ignora le vecchie richieste senza posto. Un rapporto corrente vuoto mostra zero visite. Aprire Energia e chiudere con Esc restituisce il focus al diario. |

Per distinguere le stanze, la numerazione segue l’ordine del campus prima dei filtri. Se si smonta una stanza i numeri possono cambiare. L’assegnazione usa sempre l’ID salvato. I filtri della galleria candidati restano nella sessione e il confronto mirato apre solo i profili richiesti, anche se il filtro di partenza è diverso.

Con `AURELIA_TEST_URL` impostato come in UI3.10, eseguire le prove in contesti separati. A 390 px la prova riduce anche l’altezza a 495 px mentre si digita. La tastiera nativa richiede un controllo sul dispositivo.

```sh
node scripts/staff-returns.mjs test-results/staff-returns 320 rooms
node scripts/staff-returns.mjs test-results/staff-returns 390 rooms
node scripts/staff-returns.mjs test-results/staff-returns 320 hr
node scripts/staff-returns.mjs test-results/staff-returns 667 hr
node scripts/staff-returns.mjs test-results/staff-returns 320 missing
node scripts/staff-returns.mjs test-results/staff-returns 667 zero
```

## UI3.12 · Servizi occupati, forniture e riserva

| Percorso | Risultato da verificare |
| --- | --- |
| [Demolisci sulla mappa](art/campus-staff/servizi-occupati.webp) | Toccare un’aula durante un corso e un Centro benessere durante una seduta. La scheda identifica il dipendente. Annulla lascia attivo lo strumento. Apri corso o Apri seduta esce dalla demolizione e apre il servizio. Nessun ritiro, addebito o rimborso. |
| [Ingresso e fornitore](art/campus-staff/cambio-magazzino.webp) | Sull’impianto GMP selezionare Nord 4. L’anteprima separa il cambio di fornitore per materiale dal tragitto QC. Per le API si passa dal Magazzino 1 al 2, da 9 a 5 passi. Il QC passa da 6 a 9. Controllare la tratta in Info dopo la conferma. Le scorte restano condivise. |
| [Flaconi per un lotto sterile](art/campus-staff/scorte-sterili.webp) | Partendo da 1 flacone su 4, aprire la Cella frigo con +3. Annullare senza spese, poi confermare e verificare costo, scorte e rientro sulla stessa linea. Le richieste di flaconi non vanno agli scaffali del magazzino. |
| [Più utenze senza corrente](art/campus-staff/riserva-parziale.webp) | Con domanda 12 kW la rete ne eroga 6 e la riserva 1. Il freezer e uno strumento QC restano spenti. Dare precedenza alla Cella frigo riattiva il freezer e spegne il reattore. Controllare la capacità dei flaconi e i kW scoperti prima di confermare. Ripristina automatico riapplica l’ordine del motore. |

La barra indica quanti kW arrivano alle utenze. La Centralina mostra anche la produzione disponibile. Una macchina richiede l’intero carico, quindi parte della potenza può rimanere inutilizzata. Le anteprime non consumano la riserva.

Con la stessa anteprima Pages locale indicata in UI3.10, eseguire le prove in contesti separati. Il tocco delle stanze sulla mappa è calibrato a 390 × 844.

```sh
node scripts/campus-pressure.mjs test-results/pressure 390 course
node scripts/campus-pressure.mjs test-results/pressure 390 rest
node scripts/campus-pressure.mjs test-results/pressure 320 door
node scripts/campus-pressure.mjs test-results/pressure 320 cold
node scripts/campus-pressure.mjs test-results/pressure 320 grid
node scripts/campus-pressure.mjs test-results/pressure 667 grid
node scripts/campus-pressure.mjs test-results/pressure 667 door
```

## UI3.13 · Finestre condivise e avvisi

| Percorso | Risultato da verificare |
| --- | --- |
| [Decisione e prima consegna](art/campus-staff/decisione-consegna.webp) | Nella scheda di Marco Vitale avanzare alla settimana 12. Il bando precede la consegna. L’incasso di 380.000 € meno la spesa di 30.000 € dà 350.000 € netti. L’importo del lotto resta distinto. Tornando alla partita la scheda è ancora aperta. Ricaricando il salvataggio nessuna delle due finestre si riapre. |
| [Esito incerto](art/campus-staff/decisione-rischio.webp) | Con 25.000 € in cassa la perizia è bloccata. La documentazione interna richiede zero anticipo, con il 60% di rischio di un conguaglio di 40.000 €. Indietro conserva la scelta, la cassa e la sequenza casuale. Dopo la conferma il saldo è −15.000 € oppure 25.000 €. |
| Radio campus | Durante la lettura il tempo si ferma. Se la partita era in marcia riparte alla velocità indicata quando chiudi la radio. Scorri lateralmente fra Avvisi e Diario, poi torna indietro e verifica la posizione di lettura. Avvisi mostra gli esiti di questa sessione, il Diario conserva la cronaca del salvataggio. |

Le quattro probabilità corrispondono alle soglie del motore per l’offerta al ricercatore, il cambio filtri, la scheda posologica e i crediti R&S. Il controllo degli ispettori dipende invece da qualità e personale QA. Mostrare l’eventuale multa già nel riepilogo. La consultazione non esegue la decisione.

Con l’anteprima Pages di UI3.10 e un contesto pulito per ogni prova, eseguire i comandi seguenti.

```sh
node scripts/campus-interruptions.mjs test-results/events 320 collision
node scripts/campus-interruptions.mjs test-results/events 390 risk
node scripts/campus-interruptions.mjs test-results/events 667 safe
node scripts/campus-interruptions.mjs test-results/events 390 speed
node scripts/campus-alerts.mjs test-results/alerts 320 paid,legacy
```

## UI3.14 · Ingresso e costruzione in mappa

Decisione del 28 dicembre 2026. Prima di UI4 allineare titolo, menù, nuova partita e costruzione. Conservare i quattro salvataggi e la conferma prima della sostituzione. Presentare entrambe le vocazioni, le tre difficoltà e il primo obiettivo. Nessuna migrazione.

Dal catalogo, dal confronto e dal suggerimento si passa alla mappa libera. Il progetto deve seguire tocchi e trascinamento, senza addebitare la bozza. Consentire passi singoli, rotazione e dimensioni dove il motore lo permette. Controllare prezzo, accesso, area occupata, modifica e annullamento, conferma unica, ricaricamento e pinch. Verificare anche la vecchia mappa.

| Percorso | Verifica |
| --- | --- |
| [Menù, nuova partita e salvataggi](art/campus-staff/ingresso.webp) | La schermata iniziale dà priorità alla partita più recente. Senza salvataggi propone Nuova partita. Il glossario ha un solo accesso. Scegliere Biologici e Sfida, confermare il nome con Invio senza avviare, aprire il lotto, verificare GMP e capitale, tornare al menù e riprendere. |
| [Costruzione diretta](art/campus-staff/cantiere.webp) | Trascinare il centro per spostare la sagoma e il bordo giallo per ridimensionarla. Un tocco esterno seleziona la casella iniziale. Sulla planimetria del Locale pilota 3 × 2 → 4 × 2 il costo passa da 90.000 a 120.000 €. Solo Costruisci addebita la struttura. Gli arredi di esempio si possono nascondere. |
| [Comandi orizzontali](art/campus-staff/cantiere-orizzontale.webp) | L’area di comando si sposta a destra, resta riducibile e lascia spazio alla mappa. Su entrambe le orientazioni il pulsante centrale alterna misure e spostamento di una casella. Le due frecce di ripristino agiscono, rispettivamente, su dimensioni e posizione. La X annulla tutto. |

La rotazione scambia larghezza e profondità. Una sagoma quadrata non cambia. Per i salvataggi 20 × 16 restano le regole originali sulle misure, estensibili solo per il Locale pilota. La porta si gestisce da Struttura dopo la costruzione. Una casella occupata non impedisce di scegliere la stanza nel catalogo. Il preventivo sulla mappa continua a controllare lo spazio effettivo, i lotti e gli accessi.

Con l’anteprima Pages di UI3.10, eseguire le prove in contesti separati.

```sh
node scripts/campus-entry.mjs test-results/entry
node scripts/campus-rooms.mjs test-results/build 390
node scripts/campus-touch.mjs test-results/build-small 320
node scripts/campus-touch.mjs test-results/build-wide 667
node scripts/campus-alerts.mjs test-results/slots 390 replace
```

## UI3.15 · Revisione finale di Campus e Staff

Per valutare una candidatura deve bastare un colpo d’occhio su identità, livello, scadenza, stipendio, saldo e prezzo. Il confronto segue la settimana in corso. L’ultima settimana è valida fino al cambio turno. Una candidatura scaduta mantiene il suo posto, senza più un comando di acquisto. È possibile sostituirla o tornare alla lista. La selezione è locale alla schermata, senza nuovi dati nel salvataggio.

| Prova | Risultato atteso |
| --- | --- |
| [Cambio settimana](art/campus-staff/scadenze.webp) | Ordinare per scadenza, affiancare due candidati, avanzare due volte. Il secondo resta nella sua colonna. Sostituire il primo, chiudere e riaprire dalla lista senza perdere l’ordinamento. |
| [Ricerca della squadra](art/campus-staff/ricerca-staff.webp) | Digitare parte di un nome lungo e ruotare con il campo attivo. Con tastiera aperta servono il nome, il ruolo, il risultato e un modo per chiudere la tastiera. Verificare anche la selezione del dipendente. |
| [Progetto sulla mappa](art/campus-staff/rotazione-mappa.webp) | Ruotare il dispositivo con un progetto aperto. La sagoma mantiene posizione e dimensioni. Il comando Ruota modifica invece l’orientamento della stanza. Nessun addebito fino alla conferma. |

Riproduzione sul bundle Pages con Chromium, oltre alle prove di UI3.14. Lo script usa salvataggi di prova in contesti isolati, input touch, movimento ridotto e, per la rotazione, margini di sicurezza emulati. La riduzione della finestra simula lo spazio occupato dalla tastiera. Restano da verificare su Android fisico la tastiera nativa, i gesti di sistema ai bordi e la fluidità durante la rotazione.

```sh
node scripts/campus-review.mjs test-results/review 320 expiry
node scripts/campus-review.mjs test-results/review 667 expiry
node scripts/campus-review.mjs test-results/review 390 rotation
node scripts/campus-review.mjs test-results/review 320 build
```

Il prossimo pacchetto è UI4. Partire da una commessa reale e seguire il passaggio da ordine a lotto, controllo qualità, consegna e accredito.

## UI4.1 · Dall’offerta all’incasso

Primo intervento UI4. Il giocatore deve poter confrontare valore, margine e tempo prima di accettare, seguire il lotto senza cercarlo a ogni cambio di fase e raggiungere il reparto che lo blocca. Dopo un intervento in QC deve poter riaprire lo stesso ordine. Alla consegna distinguere valore del lotto, denaro incassato direttamente, contratti con termini precedenti e lotti destinati a scorta. In Bilancio collegare l’ultimo rapporto alla cassa vera e offrire un accesso ai prestiti quando è negativa.

Usare preventivo, stato di produzione e rapporto già calcolati dal gioco. Nessuna modifica alle regole, alle priorità di produzione, ai prezzi o ai salvataggi. Se il rapporto cambia, rimuovere i dati superati. Verificare anche più lotti, una selezione non più valida, ritorno dalla stanza, cassa negativa, tocco e scorrimento in entrambe le orientazioni.

| Percorso | Verifica |
| --- | --- |
| [Offerte e firma](art/campus-staff/contratti-ordini.webp) | Confrontare compenso, margine e durata. Il margine include le stime del preventivo esistente. Accettare, vedere la stessa commessa in coda, cambiare fase con un tocco o scorrendo su telefono verticale. |
| [Blocco QC e rientro](art/campus-staff/contratti-qc.webp) | Con un lotto in controllo e senza analista, aprire la commessa evidenziata, entrare nel laboratorio e assegnare la persona. Il tasto di ritorno in cima alla stanza riapre lo stesso ordine. |
| [Consegna e Bilancio](art/campus-staff/contratti-incasso.webp) | Tenere aperta la scheda fino al rilascio, leggere l’incasso del cliente e confrontarlo con la variazione della cassa settimanale. Toccare Consegne in Bilancio per tornare al rapporto completo. |

Prova sul bundle Pages con Chromium. Gli scenari partono da un campus di prova già attrezzato. Usare contesti isolati.

```sh
node scripts/contract-journey.mjs test-results/ui4 390 happy
node scripts/contract-journey.mjs test-results/ui4 1366 happy
node scripts/contract-journey.mjs test-results/ui4 667 qc
node scripts/contract-journey.mjs test-results/ui4 390 qc
node scripts/contract-journey.mjs test-results/ui4 320 cash
```

## UI4.2 · Gestione e assegnazione delle linee

Scegliere una commessa in coda, affiancarle una seconda e capire quale riceve una linea al prossimo turno. Mostrare prima del tocco se una preferenza fa aspettare un altro cliente. Conservare il ritorno alla scelta automatica. Distinguere l’assegnazione della linea dalla lavorazione effettiva, soggetta a scorte, personale, guasti e disponibilità del QC. L’ordine delle precedenze rimane rinnovo riservato, preferenza, scadenza e ID stabile. Nessun cambiamento a regole di produzione o salvataggi.

Gestione deve lasciare accessibili produzione, offerte, clienti con processi e scorte. Provare due ordini con una e due linee, ripristino automatico, rinnovo prioritario, linea non operativa, materiali insufficienti, assenza di QC e cambio settimana con confronto aperto. Controllare telefono verticale e orizzontale, desktop e ritorno alla bacheca.

| Percorso | Verifica |
| --- | --- |
| [Linee, confronto e cambio settimana](art/campus-staff/contratti-linee.webp) | In Contratti aprire Linee oppure scegliere una commessa in coda e toccare Confronta. Nel campus di prova Quill scade in S9 e Lumen in S10. Selezionare Lumen a sinistra. Prima di toccare Preferisci linea, controllare che l’anteprima mostri Quill in attesa. Tornare in automatico, ripetere la preferenza e avanzare. Lumen deve occupare la linea. La selezione scaduta deve richiedere un nuovo ordine prima di poter modificare Quill. |
| [Gestione](art/campus-staff/contratti-gestione.webp) | Linee mantiene il confronto, Offerte apre il preventivo, Clienti include i processi e Scorte riprende il magazzino operativo con costo e capienza. Su desktop il pannello produttivo resta a sinistra. Su telefono i quattro pulsanti cambiano pannello senza dover scorrere tutta la pagina. |

La previsione usa la disponibilità attuale. Se al cambio settimana cambia il personale, si verifica un guasto o si libera una linea, il risultato può cambiare. Il piano di carico su più settimane serve a leggere la coda. Non usare il suo ordine per decidere chi parte al turno successivo. Senza QC nascondere la stima di carico in settimane. I rinnovi riservati restano consultabili e non modificabili.

Per ripetere sul bundle Pages impostare AURELIA_TEST_URL all’URL della preview con base /aurelia/ e, se necessario, CHROMIUM_PATH. I contesti Playwright sono isolati dai salvataggi del giocatore.

```sh
for width in 320 390 667 1366; do
  node scripts/dispatch-desk.mjs test-results/dispatch "$width"
done
node scripts/aurelia-renewals-smoke.mjs
```

## UI4.3 · Bilancio e dettaglio delle settimane

Bilancio interno. Collegare l’andamento della cassa al dettaglio settimanale, separare fatture aperte e incassi, rendere leggibili il margine previsto e i costi contabilizzati. Riutilizzare i dati economici già esistenti senza attribuire a una singola commessa costi che il gioco registra solo a livello di campus. Verificare una settimana con vendite a termine, una con incasso e una in rosso. Conservare il ritorno alle consegne e provare il grafico al tocco.

Lettura dei registri esistenti, senza migrazioni. Confrontare ricavi lotti, pagamenti diretti, anticipi e saldo di fatture precedenti. Se mancano le transazioni conservare il saldo noto e indicare le voci non disponibili. Mostrare separatamente i movimenti ancora aperti. Il grafico deve rispondere a dito, mouse e tastiera e restare utilizzabile con una sola settimana o cambiando intervallo. Il dettaglio storico non deve mostrare le fatture di oggi come se fossero di allora.

| Percorso | Verifica |
| --- | --- |
| [Consegna, fattura e incasso](art/campus-staff/bilancio-incassi.webp) | Quill ha anticipato 15.000 €. In S4 il lotto vale 133.383 € e rimangono 118.383 € da incassare. In S7 la fattura scompare. I 118.383 € entrano in cassa senza generare un secondo ricavo. Il risultato del campus include anche costi e premi. |
| [Storico, margine e offerte](art/campus-staff/bilancio-storico.webp) | Da S7 toccare o trascinare fino a S4. Confrontare i dati col riepilogo alla consegna. Provare le frecce e il cambio periodo. In Margine selezionare un preventivo e controllare che in Contratti si apra la stessa offerta ancora da firmare. |
| [Altre sezioni](art/campus-staff/bilancio-avanzato.webp) | Altro mostra il valore aziendale, Investitori e Mercato. Provare il filtro Finanza nei traguardi, poi Registro e Riduci. Non accettare finanziamenti o acquisizioni durante questa prova. |

Il caso a termine serve a proteggere i vecchi salvataggi. I nuovi contratti standard pagano al rilascio. Il totale dei ricavi lotti comprende eventuali anticipi già ricevuti. Gli incassi clienti sommano pagamenti diretti, anticipi e saldo di fatture nella settimana, senza conteggiare vendite di prodotti, premi o prestiti. Le stime delle offerte usano il preventivo esistente e non entrano nei risultati del campus.

Come in UI4.2, eseguire sul bundle Pages con contesti isolati.

```sh
for width in 320 390 667 1366; do
  node scripts/finance-records.mjs test-results/bilancio "$width" terms
done
node scripts/finance-records.mjs test-results/primo-bilancio 320 empty
node scripts/contract-journey.mjs test-results/cassa 320 cash
```

## UI5.1 · Ricerca, requisiti e ritorno al programma

Partire da Ricerca. Su telefono rendere immediatamente visibili progetto in corso, prossima decisione, risorse richieste e ostacolo principale. Collegare un prerequisito mancante al relativo nodo di Tecnologie e prevedere il ritorno al progetto selezionato. Verificare anche la navigazione a una mano, il trascinamento sull’albero e il cambio di orientamento prima di estendere il lavoro agli altri rami.

Usare i requisiti già nel catalogo e i vincoli del motore. Distinguere il blocco corrente dalla preparazione della prossima fase e dalle scelte facoltative. Mostrare costo della fase, flaconi e costo tecnologico separatamente. La navigazione non spende risorse e non altera il salvataggio. Provare sblocco, ritorno senza acquisto, tecnologia già posseduta, scarsa liquidità, due programmi, cambio di orientamento, filtri di Gestione, dossier chiuso o archiviato. Verificare che l’albero continui a scorrere e che una nuova partita non erediti la selezione.

### UI5.1 · Percorsi riproducibili

| Percorso | Risultato atteso |
| --- | --- |
| [Programma in preclinica](art/campus-staff/ricerca-programma.webp) | Dalla scheda in basso entrare nel dossier. Aprire Preclinica e tornare con il codice del progetto senza acquistare. Verificare che cassa e tecnologie restino intatte. Ripetere confermando lo sblocco da 140.000 € e 16 punti. Al ritorno servono ancora il laboratorio e la piattaforma saggi. |
| [Telefono compatto e rotazione](art/campus-staff/ricerca-mobile.webp) | Selezionare Biologico e Oncologia. Aprire la tecnologia del primo laboratorio e tornare alla stessa scelta. Con due progetti scorrere le schede in basso per accedere al secondo. A fine lead la preclinica è un consiglio per prepararsi, distinto dal costo del passaggio. |
| Gestione | Selezionare Da verificare, aprire la tecnologia dal programma bloccato e tornare. Mantenere il filtro finché il progetto è visibile. Se cambia stato e il filtro lo esclude, riaprire tutti i progetti. |

Eseguire sul bundle Pages con AURELIA_TEST_URL impostato sull'indirizzo di anteprima. I casi partono da salvataggi sintetici in contesti separati e usano i pulsanti del gioco per acquisto, uscita e ritorno.

```sh
node scripts/study-journey.mjs test-results/study/start 320 empty
node scripts/study-journey.mjs test-results/study/two 320 pair
node scripts/study-journey.mjs test-results/study/turn 390 blocked
node scripts/study-journey.mjs test-results/study/lead 667 lead
node scripts/study-journey.mjs test-results/study/filter 1366 planning
```

La prova di rotazione cambia la finestra da 390×844 a 667×375 e ritorno. Controlla che il centro del nodo sia toccabile. Durante il trascinamento sull'albero verifica uno spostamento di almeno 55 px, senza aprire l'ispettore. Lascia terminare l'inerzia prima di tornare. Sul telefono reale riprovare il tocco immediato durante l'inerzia, il pizzico e la ripresa dopo interruzione.

### UI5.2 · Albero e catalogo

| In gioco | Verifica |
| --- | --- |
| [Obiettivo e dipendenze](art/campus-staff/tecnologie-percorso.webp) | In Catalogo cercare Reattore 200 L, poi Mostra nell’albero. Con il salvataggio di prova Scale-up è il quarto nodo. Il costo del percorso include GMP di base una sola volta. Aprire il primo passo e tornare a Scale-up. Ripetere confermando solo GMP. Devono restare tre passaggi e un costo inferiore. |
| [Anteprime e costi](art/campus-staff/tecnologie-sblocchi.webp) | Controllare il livello del reattore e il modello del sintetizzatore. Dal programma di ricerca aprire Preclinica e controllare il costo della tecnologia, quello del laboratorio e quello della piattaforma. Nessun acquisto di oggetti al momento dello sblocco. |
| Navigazione | Toccare Pronte per scorrere le tecnologie acquistabili. Se mancano le risorse o un traguardo, Requisiti porta a una tecnologia senza altri prerequisiti tecnologici. I numeri indicano un ordine valido per la ricerca. Un ramo indipendente già disponibile può essere suggerito prima di un altro ancora bloccato. |
| Catalogo | Ricerca globale per nome di tecnologia o contenuto. A campo vuoto i quattro filtri contano le tecnologie nel ramo attivo. Con testo inserito si riferiscono ai risultati di tutti i rami. Laboratori e Padronanze portano ai rispettivi comandi. |

Due colonne complete nei primi 320 px in verticale. I collegamenti e i dati sono gli stessi della versione orizzontale. Zoom, selezione e obiettivo rimangono locali alla vista. Il totale del percorso esclude modelli da installare, stanze, padronanze, stipendi e studi. I requisiti operativi vengono rivalutati dopo ogni acquisto.

Sul bundle Pages avviato in locale eseguire le prove seguenti. Il caso da 390 px esegue il pizzico con due punti di contatto. Il test di Ricerca verifica anche il trascinamento su un nodo, la rotazione e il ritorno al programma.

```sh
node scripts/technology-journey.mjs test-results/technology 320
node scripts/technology-journey.mjs test-results/technology 390
node scripts/technology-journey.mjs test-results/technology 667
node scripts/technology-journey.mjs test-results/technology 1366
node scripts/study-journey.mjs test-results/study/turn 390 blocked
```

### UI5.3 · Laboratori, precedenza ed esiti

[Prossimo turno, scambio e squadra](art/campus-staff/ricerca-laboratori.webp) · [Avviso, esiti e archivio](art/campus-staff/ricerca-esiti.webp)

- Pipeline → Laboratori, Gestione e Catalogo tecnologie condividono la stessa scelta. I due pulsanti mostrano il prossimo turno a risorse invariate. Cambiare priorità agisce sulla distribuzione dei laboratori di scoperta, senza anticipare il tempo o acquistare qualcosa.
- Con due programmi e un solo banco, **Dai precedenza** indica il codice che finirà in coda. La scelta vale per scoperta e lead. Rimane in memoria mentre si accumula conoscenza. Se la molecola richiede una decisione, il banco resta disponibile per gli altri progetti. La Lavagna idee conserva il proprio turno. **Ripristina ordine automatico** rimuove la preferenza.
- Un laboratorio privo di scienziati permette di assegnare una persona disponibile. Verificare che un guasto, un problema di alimentazione e l'assenza del banco abbiano messaggi distinti. La scheda riporta lo strumento e la squadra presenti. L'illustrazione della stanza senza banco è indicativa.
- Esiti mostra fino a 20 transizioni osservate nella sessione. Archivio legge i programmi conclusi del salvataggio, con filtri e accesso al prodotto lanciato. L'avviso in testata lascia aperta la scheda. Freccia ed Esc tornano al pannello precedente, X chiude l'intero pannello di ricerca.

La prova dossier segue una revisione a un turno dal verdetto fino al lancio. Riapre il farmaco dall’archivio e verifica il cambio di fornitura. La partita di prova usa uno stato preparato per raggiungere la revisione.

Avviare il bundle Pages in locale e impostare AURELIA_TEST_URL sul suo indirizzo completo, con il percorso /aurelia/. CHROMIUM_PATH è facoltativo quando Playwright ha già il browser.

```sh
node scripts/lab-journey.mjs test-results/labs/queue 390 queue
node scripts/lab-journey.mjs test-results/labs/events 320 events
node scripts/lab-journey.mjs test-results/labs/dossier 320 dossier
node scripts/lab-journey.mjs test-results/labs/staff 667 staff
node scripts/lab-journey.mjs test-results/labs/empty 1366 empty
node scripts/lab-journey.mjs test-results/labs/tech 390 tech
```

### UI5.4 · Gestione, trial e mercato

[Gestione, decisione e autorità](art/campus-staff/ricerca-decisioni.webp) · [Lancio, prezzo e ricaricamento](art/campus-staff/ricerca-mercato.webp)

- Gestione apre direttamente il dossier selezionato, anche quando il programma era fuori filtro. Nel percorso completo le 11 fasi restano selezionabili. Dentro il dossier la striscia compatta raggruppa le fasi in cinque tappe. Dopo una decisione esplicita si torna allo stato del programma. Un esito arrivato da solo non deve spostare la lettura.
- La decisione mostra importo complessivo, eventuale riordino automatico, rischio e saldi alternativi prima dei premi. Se necessario, distingue il reparto da preparare dopo il pagamento dai requisiti che impediscono il passaggio. Per la cessione si apre prima il riepilogo. Scegliere l'autorità mostra la durata effettiva. Solo l'invio addebita il costo.
- Dal dossier in commercio si passa al prodotto corrispondente in Bilancio → Mercato. Confrontare la domanda a prezzo diverso, cambiare prezzo, tornare con Dossier e verificare la persistenza del prezzo ricaricando la partita e riaprendo l'archivio. Le alternative mantengono costanti quota e mercato. La domanda registrata è l'ultimo dato del gioco, distinto dalle stime. La nuova formulazione mostra costo ed effetto sul brevetto prima della conferma.
- Nessun nuovo dato persistente o variazione al bilanciamento. Il passaggio tra viste usa ID temporanei, la corrispondenza prodotto-programma usa il codice salvato. Il normale listino è limitato a 70–160 €. Un prezzo sopra 160 € ottenuto con la formulazione mantiene il suo valore finché non viene modificato. Il pulsante di riduzione mostra il prezzo risultante.

Sul bundle locale con AURELIA_TEST_URL impostato come in UI5.3, eseguire le prove seguenti. I casi usano stati di gioco preparati. Il caso parallel cambia priorità a simulazione attiva e verifica la ripresa a due velocità diverse.

```sh
node scripts/lab-journey.mjs test-results/decisioni/trial 320 trial
node scripts/lab-journey.mjs test-results/decisioni/filtri 390 filters
node scripts/lab-journey.mjs test-results/decisioni/autorita 390 agency
node scripts/lab-journey.mjs test-results/decisioni/orizzontale 667 agency
node scripts/lab-journey.mjs test-results/decisioni/mercato 320 dossier
node scripts/lab-journey.mjs test-results/decisioni/due-lab 1366 parallel
node scripts/study-journey.mjs test-results/decisioni/rientro 390 planning
```

Per la verifica finale di UI5 restano gesti, tastiera, rotazione e scorrimento su telefono fisico.

## UI6.1 · Guida e primo lotto

Obiettivo del ciclo. Rendere ogni tappa consultabile sul telefono e dare accesso diretto all'azione attuale. Durante la lettura fermare la simulazione, conservare velocità e scheda sottostante, distinguere produzione, attesa e consegna. Usare solo dati già presenti nella partita. Verificare su un nuovo campus dalla fondazione al primo investimento, con interruzione, ripresa e Radio campus.

[Prima partita in verticale](art/campus-staff/guida-primo-lotto.webp) · [Guida e costruzione in orizzontale](art/campus-staff/guida-orizzontale.webp) · [Decisione e consegna, casi separati](art/campus-staff/guida-interruzioni.webp)

- Il comando con la «i» apre il percorso. In oro l'obiettivo attuale, in verde i requisiti soddisfatti, in viola la tappa che si sta consultando. Toccare una tappa mostra un consiglio, anche per i passi futuri. Per tornare al comando corrente toccare di nuovo la stessa tappa o «Torna all’obiettivo». Il preventivo del terreno suggerito riguarda la struttura. Gli arredi nell'immagine sono esempi.
- Le prime cinque tappe riflettono la disponibilità attuale. Le ultime tre si basano su ordini, lotti consegnati e investimento registrato. Cambiare l'assegnazione del personale può rendere di nuovo necessario un passaggio. Alla riapertura contano gli stessi dati del salvataggio, senza avanzamenti o premi ricostruiti dalla UI.
- «Avvia» fa partire il tempo. «Segui» porta alla scheda dell'ordine introduttivo o del primo ordine in elenco, con avanzamento del singolo lotto calcolato dal motore. In caso di impedimento hanno precedenza il reparto e la causa su cui intervenire. Per la consegna fanno fede la ricevuta e il registro.
- Durante la lettura il tempo si ferma. Chiudendo Radio campus sopra la guida si torna alla guida, ancora in pausa. Uscendo dalla guida riparte solo una partita già in corso. Il passaggio in background continua a interrompere l'avanzamento. La velocità è quella della sessione corrente. I pulsanti della guida rispettano le modifiche in corso sulla mappa.
- Tenere premuto un avviso breve ne sospende la scadenza. Scorrere orizzontalmente per archiviarlo o toccare l'icona per aprire Radio campus. La ricevuta del primo lotto richiede una scelta esplicita. In orizzontale controllare la separazione fra notifica e scheda stanza, oltre ai comandi di dimensionamento a 667 px.

Prove da eseguire sul bundle Pages con AURELIA_TEST_URL e CHROMIUM_PATH configurati come in «Riproduzione e limiti». Il caso fresh parte dalla schermata iniziale senza introdurre dati nella partita. I due casi con eventi concomitanti usano salvataggi preparati.

```sh
node scripts/campus-guide.mjs test-results/guida/partita 390 fresh
node scripts/campus-guide.mjs test-results/guida/stretto 320 quick
node scripts/campus-guide.mjs test-results/guida/orizzontale 667 quick
node scripts/campus-guide.mjs test-results/guida/desktop 1366 quick
node scripts/campus-news.mjs test-results/guida/staff 390 staff
node scripts/campus-interruptions.mjs test-results/guida/evento 320 collision
node scripts/campus-rooms.mjs test-results/guida/stanze 667
node scripts/campus-rooms.mjs test-results/guida/costruzione 390
```

## UI6.2 · Decisioni ed esiti

Obiettivo del ciclo. Confrontare prima della conferma il costo richiesto, il saldo, i cambiamenti effettivi nei limiti del campus e gli eventuali rischi. Mantenere in pausa il gioco e conservare la scheda aperta. Al ritorno leggere scelta ed esito nel Diario anche dopo il caricamento. Nessuna modifica a costi, frequenze, probabilità o premi. I vecchi registri privi dei dettagli restano leggibili. Verificare valori al limite, cassa insufficiente, conferma e annullamento, esiti casuali opposti, decisioni consecutive e prima consegna nella stessa settimana.

[Due decisioni nella stessa partita](art/campus-staff/decisioni-diario.webp) · [Confronto finanziario in orizzontale](art/campus-staff/decisioni-rischio.webp)

- Ogni opzione mostra il netto e i cambiamenti effettivi. Con qualità 98 il ciclo completo in camera bianca aggiunge 2 punti. Gli effetti sul personale sono medie calcolate sulle stesse persone. Per il mercato le variazioni di quota sono in punti percentuali.
- L'anticipo determina se si può confermare. Un contributo futuro non copre il costo di accesso. La previsione distingue il saldo dopo la scelta dal saldo nello scenario sfavorevole. Un controllo con esito già determinato dalla squadra mostra l'esito applicabile. Il sorteggio avviene solo alla conferma.
- Toccare A o B apre il dettaglio. Confrontare con uno scorrimento laterale, le frecce visibili o quelle della tastiera. Indietro o Esc torna al confronto senza spendere. La conferma riporta la lettera della scelta. Se un salvataggio non ha più opzioni praticabili resta il rinvio senza ricompense.
- Radio campus mostra l'esito negli Avvisi della sessione. In Diario, «Solo decisioni» filtra le scelte ancora presenti nelle ultime 40 voci. Il filtro conserva la posizione e funziona dopo la ricarica. Le voci storiche senza dettagli restano nel Diario completo.

Prove sul bundle Pages. Il nuovo scenario parte da una decisione preparata alla settimana 23, confronta le opzioni, conferma il miglioramento di qualità, apre Staff e avanza fino alla decisione successiva del motore. Dopo il caricamento controlla entrambe le ricevute e la cassa.

```sh
node scripts/campus-decisions.mjs test-results/decisioni/stretto 320
node scripts/campus-decisions.mjs test-results/decisioni/telefono 390
node scripts/campus-decisions.mjs test-results/decisioni/landscape 667
node scripts/campus-decisions.mjs test-results/decisioni/desktop 1366
node scripts/campus-interruptions.mjs test-results/decisioni/consegna 320 collision
node scripts/campus-interruptions.mjs test-results/decisioni/credito 390 safe
node scripts/campus-interruptions.mjs test-results/decisioni/conguaglio 667 risk
node scripts/campus-alerts.mjs test-results/decisioni/rinvio 320 legacy,paid
```

## UI6.3 · I miei campus

Obiettivo. Riconoscere il campus, scegliere tra quattro partite e riprendere in pausa. Continua usa lo slot attivo valido e ripiega sul più recente disponibile. La data resta quella della scrittura della partita. Nessun cambio al formato v1, al numero degli slot o alle regole di gioco.

Criteri. Verificare su telefono verticale e orizzontale un archivio vuoto e quattro slot occupati, il caricamento di un campus meno recente, una ricarica in pausa e il ritorno al menù. Annullare la sostituzione di un campus e la cancellazione senza modificare i salvataggi. Controllare anche la cancellazione dello slot attivo e il ripristino da un backup.

[Menù, selezione e importazione](art/campus-staff/salvataggi.webp) · [Gestione in orizzontale](art/campus-staff/ripresa.webp)

- Carica partita apre una griglia di quattro slot. Toccare uno spazio mostra l'azienda, il percorso illustrato, la difficoltà, il capitolo, la settimana, la cassa, le stanze e le consegne. L'illustrazione rappresenta la specializzazione e non la geometria del salvataggio. Uno spazio libero offre Nuova partita e Importa backup JSON.
- In Nuova partita i posti occupati hanno una tacca. Selezionando uno di questi e proseguendo si vedono l'azienda da sostituire, la settimana e la cassa. Annulla conserva il nome e le scelte della nuova partita. In Carica partita, Elimina apre una conferma dedicata. Esc torna al dettaglio. L'importazione ricontrolla lo spazio prima di scrivere.
- Caricare un campus non cambia l'ora di salvataggio. Se si elimina la partita attiva, Continua sceglie la più recente tra quelle rimaste. L'ultima eliminazione rimuove anche la copia di compatibilità. Dopo una ricarica nella stessa scheda, il gioco riparte dal campus attivo, in pausa.
- Se la scrittura fallisce, la simulazione si ferma e il gioco avvisa. Al ritorno al menù ritenta il salvataggio e in caso di errore chiede se uscire comunque. Chiudendo la scheda prima di un salvataggio riuscito si perdono le modifiche rimaste solo in memoria.

Prove sul bundle Pages. campus-entry parte senza dati. campus-saves prepara quattro campus con date differenti, apre il secondo, ricarica durante la simulazione, annulla la sostituzione, esporta un file, elimina lo slot attivo e importa il file con il selettore del browser. A 390 px simula anche l'esaurimento dello spazio sulla seconda scrittura, annulla l'uscita e controlla che il nuovo tentativo salvi la settimana successiva.

```sh
node scripts/campus-entry.mjs test-results/ingresso
for width in 320 390 667 1366
do
  node scripts/campus-saves.mjs "test-results/salvataggi/$width" "$width"
done
node scripts/campus-guide.mjs test-results/guida/partita 390 fresh
```

La [prova di sessione](art/campus-staff/sessione.webp) estende il primo ordine fino a una decisione del motore. Dopo il reinvestimento si esce dal campus, si ruota a 667×375 e si riprende dallo slot 1. Con la scheda dell’analista aperta si avanza alla prima decisione. Si ruota a 390×844, si conferma e si ritrova la scheda. Dopo un'altra ricarica il Diario deve mostrare una sola ricevuta coerente con la decisione e la cassa deve essere invariata rispetto al momento successivo alla conferma.

```sh
node scripts/campus-guide.mjs test-results/guida/sessione 390 session
```

Restano da verificare su telefono reale la tastiera, il selettore di file, la sospensione del browser e i gesti rapidi. Prossimo controllo software consigliato per UI6 sul Glossario e sugli aiuti contestuali, con ritorno alla scheda di provenienza.

## UI6.4 · Atlante del campus

Aprire un aiuto, capire cosa fare e tornare alla stessa scheda. L'indice raccoglie i sette temi, Per iniziare e tutte le voci. Una ricerca deve dare priorità al termine e alle sigle dirette. I collegamenti interni mantengono filtro, ricerca e posizione. La X chiude l'intero Atlante, Indietro risale di una scheda. Il gioco resta fermo durante la lettura. Non avviare una partita già in pausa. Nessuna modifica al formato dei salvataggi o all'economia.

Criteri di uscita. Verificare su telefono verticale e orizzontale, oltre che su desktop, ricerca con e senza risultati, navigazione tra temi diversi, rientro dalla Guida e da un aiuto di reparto, pressione di Esc e scorrimento. Controllare che la settimana non avanzi durante la lettura.

[Indice, ricerca e voce](art/campus-staff/atlante.webp) · [Dati della partita](art/campus-staff/atlante-aiuti.webp)

- Dal menù aprire Glossario. Nel campus scegliere Guida e risorse, poi Atlante del campus. L'indice offre 12 voci iniziali e 7 argomenti, con accesso all'intero catalogo di 53 voci. I conteggi derivano dal catalogo.
- Dall'indice la ricerca copre tutte le voci. In una sezione si può estendere la stessa ricerca con «Cerca ovunque». Accenti e ordine delle parole non sono vincolanti. Invio apre il primo risultato. I nomi e le sigle precedono le citazioni nel testo.
- La scheda mostra subito il consiglio e separa l'esempio dai valori di dettaglio. Aprendo dai collegamenti nel personale, in Nuovo progetto, nella capacità QC e nell'arredo si leggono anche i dati del contesto di provenienza. Il menù non usa dati di una partita precedente.
- Indietro o Esc risale un passaggio. La X e il pulsante di ritorno chiudono tutta la consultazione. La Guida o la scheda sottostante resta montata e conserva lo scorrimento. Il tempo resta fermo finché un pannello lo blocca. Se l'app viene nascosta resta valida la pausa di sicurezza.
- Prove Chromium sul bundle Pages locale con le variabili indicate in «Riproduzione e limiti». Il test apre una voce dopo aver scorso tutte le voci, segue due rimandi, espande i valori e verifica la posizione al ritorno. Il percorso a 390 px verifica anche Guida, Staff, pausa a 4× e rientro nel nuovo progetto di ricerca.

```sh
node scripts/campus-atlas.mjs test-results/atlante/stretto 320 menu
node scripts/campus-atlas.mjs test-results/atlante/telefono 390
node scripts/campus-atlas.mjs test-results/atlante/locale 390 room
node scripts/campus-atlas.mjs test-results/atlante/orizzontale 667 menu
node scripts/campus-atlas.mjs test-results/atlante/desktop 1366 menu
```

Per UI7 iniziare la revisione trasversale. Ripetere la stessa sessione su schermo stretto e in orizzontale. Controllare nomi lunghi, tastiera, dimensioni dei comandi, ritorno dai pannelli e differenze di stile tra reparti. Registrare i problemi con schermate riproducibili prima di riprendere i modelli 3D.

## Interventi successivi proposti

| Fase | Esperienza da completare | Prova di uscita |
| --- | --- | --- |
| UI4 · Contratti, produzione e bilancio | Evidenziare ordine, progresso, margine e primo blocco. Collegare l'avviso al reparto che può risolverlo. Rendere distinguibili consegna e incasso. | Seguire il primo ordine fino all'incasso e risolvere un blocco QC senza perdere la posizione. Verificare anche la cassa negativa. |
| UI5 · Ricerca e tecnologie | Riprogettare i contenuti interni per schermi stretti. Mettere sulla mappa dipendenze, sblocchi e strumenti, ridurre i filtri sempre visibili. | Provare trascinamento lungo, pizzico, selezione di un nodo e ritorno al ramo. Nessun conflitto con lo scorrimento di un pannello. |
| UI6 · Guida, decisioni, notifiche e menu | Uniformare stile e interazione delle superfici rimaste, compresi salvataggi e prima partita. | Sessione completa in verticale e orizzontale con tutorial, interruzione, ripresa, decisione e una notifica mentre è aperta una scheda. |

Dopo UI4.3 restano da verificare su telefono fisico la leggibilità dei grafici e le sezioni finanziarie avanzate. UI5.1 copre il passaggio da Ricerca a Tecnologie e ritorno. Il lavoro sui modelli resta in pausa. Non considerare conclusa una fase perché è stata aggiornata la barra esterna.

## Riproduzione e limiti

Compilare con `npx vite build --config vite.pages.config.ts` e avviare `npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080 --strictPort`. In un altro terminale eseguire le prove seguenti. Impostare CHROMIUM_PATH se necessario.

```sh
export AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/
node scripts/campus-touch.mjs test-results/campus-touch
node scripts/campus-rooms.mjs test-results/campus-rooms
node scripts/campus-staff.mjs test-results/campus-staff
node scripts/campus-interiors.mjs test-results/campus-interiors
node scripts/campus-interiors.mjs test-results/campus-event 390 event
node scripts/campus-layout-tools.mjs test-results/campus-layout
node scripts/campus-layout-tools.mjs test-results/campus-move 390 move
node scripts/campus-layout-tools.mjs test-results/campus-rotation 320 plan
node scripts/campus-operations.mjs test-results/ops 390
node scripts/campus-operations.mjs test-results/ops 320
node scripts/campus-operations.mjs test-results/ops 320 access
node scripts/campus-operations.mjs test-results/ops 667 access
node scripts/campus-operations.mjs test-results/ops 390 qc
node scripts/campus-operations.mjs test-results/ops 1366 directory
node scripts/staff-decisions.mjs test-results/staff-career 390 career
node scripts/staff-decisions.mjs test-results/staff-career 320 career
node scripts/staff-decisions.mjs test-results/staff-xp 390 xp
node scripts/staff-decisions.mjs test-results/staff-poor 320 poor
node scripts/staff-decisions.mjs test-results/staff-full 320 full
node scripts/staff-decisions.mjs test-results/staff-full 390 full
node scripts/staff-decisions.mjs test-results/staff-full 1366 full
node scripts/staff-decisions.mjs test-results/staff-rest 667 rest
node scripts/campus-alerts.mjs test-results/alerts 320 paid,closure,rescue,legacy,sandbox
node scripts/campus-alerts.mjs test-results/alerts 667 paid,closure
node scripts/campus-alerts.mjs test-results/alerts 390 replace
node scripts/aurelia-browser-smoke.mjs
AURELIA_EXPANDED=1 node scripts/aurelia-browser-smoke.mjs
```

La prova campus-touch genera dieci immagini per profilo. Si può aggiungere la larghezza in coda per isolare 320×640, 390×844, 667×375, 844×390 o 1366×768. Verifica gli ingombri delle barre, apertura e chiusura degli strumenti, l'anteprima e l'acquisto del Locale pilota, la persistenza al ricaricamento e il ritorno dai reparti. I gesti usano eventi touch di Chromium. Restano da verificare su hardware reale le aree sicure, la tastiera virtuale, la facilità di raggiungere i comandi con una mano e la fluidità durante le transizioni. Confrontare in particolare il vantaggio della mappa libera con il tocco in più per accedere ai comandi della camera.

## UI7.1 · Lettura e ritorno dopo la rotazione

Partire da una partita standard e usare lo stesso salvataggio per entrambi gli orientamenti. In Nuova partita, Invio sul nome deve lasciare la scelta del percorso al giocatore. Nell'Atlante, simulare lo spazio lasciato dalla tastiera orizzontale a 667×180. Mantenere la ricerca, i due comandi e almeno il primo risultato utilizzabili insieme. Da una stanza verificare Decoro → Comfort → rotazione → ritorno. Conservare il punto di lettura quando la geometria resta uguale e ritrovare il comando se cambia. Provare anche il cambio di reparto e il ritorno al campus. Nessun cambiamento a economia, progressione o formato dei salvataggi.

### Risultati su 55ca81c e correzioni

- [Ricerca QC](art/ui7/keyboard.webp). Prima in alto. Con 180 px di altezza rimanevano 40 px per l'elenco, occupati dal conteggio e dal bordo della prima voce. Con ricerca e navigazione su una sola barra lo spazio passa a 107 px. La ricerca resta montata e i primi due risultati sono leggibili e selezionabili.
- [Prima stanza](art/ui7/room.webp). Prima a sinistra. A 320×640, dopo la conferma, il corpo della scheda lasciava 118 px e il testo dell'azione era fuori vista. Ora ne lascia 154. La scheda intermedia evita di ripetere livello e misure già presenti nel titolo e sposta il comando Camera con il bordo della scheda. Il catalogo resta indipendente.
- [Ritorno da Comfort](art/ui7/return.webp). Prima in alto. Con l'aiuto aperto, passando da 320×640 a 667×375 il pulsante di origine finiva sotto la scheda (y 407). Il rientro lo riporta nella porzione visibile (y 317). A orientamento invariato si conserva lo scorrimento. Rivisti anche i numeri 56 e 64 sulla scala blu e i premi di morale.
- Contratti, Ricerca, Tecnologie, Staff e Bilancio condividono un breve movimento di ingresso del distintivo e del titolo. I pulsanti restano fermi. La preferenza di sistema per il movimento ridotto esclude entrambi gli effetti.

Ripetere con la preview Pages e `node scripts/ui7-check.mjs test-results/ui7`. Il controllo verifica i bersagli di almeno 44×44 px nei punti critici con una prova di tocco sui bordi interni, la selezione di Decoro, la navigazione fra reparti e il ritorno alla mappa. Il cambio di altezza simula solo lo spazio della tastiera. Non sostituisce le prove su dispositivo.

### Prosecuzione UI7

1. **UI7.2**. Provare gli stessi cinque reparti in orizzontale e con dati avanzati. Controllare i filtri che scorrono di lato, la leggibilità delle fasi di Ricerca, il selettore dei ruoli in Staff e gli avvisi aperti sopra una scheda.
2. **UI7.3**. Seguire una sessione standard completa fino al primo incasso, con salvataggio, ripresa e ritorno dalle notifiche. Verificare anche la preferenza di movimento ridotto. Registrare separatamente i limiti riscontrati con tastiera, gesti e aree sicure su hardware reale.
3. Chiudere la revisione con confronti visivi e limiti residui prima di riprendere la Cella frigo in Blender.

### Primo tocco sull'anteprima

Su Chromium touch a 320 px la sequenza di `scripts/campus-touch.mjs` (alza la scheda, abbassala, tocca la proposta) si fermava prima di aprire il progetto. La traccia riportava la coppia di eventi touchstart e touchend sulla stessa proposta, senza il successivo click. Anche togliendo il movimento del pulsante il difetto rimaneva.

In `BuildSheet` soltanto il pulsante di anteprima riconosce direttamente il rilascio del dito. Un gesto con più dita, annullato, spostato di oltre 9 px o terminato fuori bersaglio non viene convertito in un tocco dal gestore. La conferma di acquisto resta distinta. La prova UI7 controlla anche che una trascinata non apra l'anteprima, che la proposta non costruisca da sola e che la conferma aggiunga una sola stanza.

### Controlli incrociati di UI7.1

- [Strumenti a 667×375](art/ui7/tools.webp). Durante la costruzione l'ultimo comando finiva sotto il pannello del progetto. In orizzontale, fino a 720 px, le due file di strumenti usano tasti da 48 px con etichette compatte. Verificare che Demolisci sia raggiungibile ma disattivato, poi confermare l'acquisto e tornare da Struttura a Operativa.
- In pausa la vista 3D cambiava con il pizzico ma le coordinate pubblicate per i controlli potevano restare al valore precedente. In threeCampus.ts il primo fotogramma dopo il movimento aggiorna le misure finali anche quando la simulazione è ferma. Non cambiano limiti di zoom e sensibilità.
- La prova HUD passa da Bilancio a Staff per verificare il ritorno in cima dopo uno scorrimento anche quando l'elenco del personale sta in un'unica schermata. Prima di scegliere l'attrezzatura torna a Operativa come fa il giocatore.
- Provati anche `node scripts/campus-interruptions.mjs test-results/interruption 667 collision` e `node scripts/campus-saves.mjs test-results/saves 390` per la decisione simultanea alla consegna e la gestione degli archivi.

## UI7.2 · Scegliere una fase o un ramo

Su telefono i pulsanti di zoom nascondevano una parte dei rami. In Ricerca le ultime tappe erano fuori schermo. Quando le scelte superano la larghezza della barra, il pulsante a griglia le mostra insieme. Lo scorrimento orizzontale rimane disponibile. Il tempo di gioco si ferma durante la scelta e torna allo stato precedente alla chiusura.

- [Tecnologie in orizzontale](art/ui7/667-branches.webp). La frazione indica quante tecnologie del ramo sono già sbloccate. Il secondo valore conta quelle acquistabili ora. Il tocco centra la prima disponibile nel ramo o la prima del ramo se sono tutte bloccate o già possedute. L'acquisto resta separato.
- [Ricerca sul telefono stretto](art/ui7/320-chapters.webp). I cinque capitoli riportano i numeri delle undici fasi. La selezione segue la posizione sulla mappa, anche trascinando. Toccare Mercato porta alle due fasi finali.
- [Staff con tastiera simulata](art/ui7/320-keyboard.webp). Il filtro per ruolo mantiene almeno 116 px con la ricerca attiva. Dopo l'avviso sulla rete elettrica il profilo resta aperto. Esc chiude il profilo senza tornare al campus.

Con il bundle Pages in anteprima eseguire `node scripts/ui7-departments.mjs`. La prova usa un campus con due linee e un carico superiore alla disponibilità della rete. Attraversa Contratti, Ricerca, Tecnologie, Staff e Bilancio a 667×375 e 320×640. Verifica scelte, dimensioni dei comandi, ritorno da un avviso e ricerca con altezza ridotta. Per la verifica fisica restano tastiera Android, gesto Indietro di sistema e aree sicure.

## UI7.3 · Partita, notifiche e movimento ridotto

Partita standard con input touch emulato su Chromium. In verticale a 390×844, aprire la guida, creare la prima linea e firmare il primo contratto. Ricaricare e avanzare a 4×. Durante il lotto, aprire la guida e Radio campus e verificare che la settimana rimanga ferma. Tornare all'ordine, incassare e scegliere un miglioramento. Alla riapertura il premio non deve ricomparire e la guida deve avere otto passaggi completati.

- [Produzione e controllo](art/ui7/ordine.webp). Nel dettaglio della commessa l'icona d'attesa bianca si perdeva sul fondo chiaro. Ora è blu e il cambio di fase sostituisce la miniatura prima di caricare la successiva. Nella prova separata del contratto la ricevuta e il bilancio coincidono con l'importo pattuito.
- [Evento a 667×375](art/ui7/evento-orizzontale.webp). Riaperta la partita dal primo slot senza cambiare cassa e settimana. Con un profilo Staff aperto è comparsa la decisione della settimana 13.
- [Diario a 390×844](art/ui7/diario.webp). Dopo la rotazione, confermata la prima opzione e ritrovata la scheda del dipendente. Dopo la ricarica una sola registrazione, con cassa invariata rispetto al momento successivo alla scelta.
- Con movimento ridotto le due intensità di coriandoli seguono la preferenza attuale anche se cambia durante la sessione. Il test indipendente carica il codice reale e controlla la creazione del canvas con la preferenza attiva, disattivata e poi riattivata.

Prove da ripetere sul bundle Pages in anteprima, a parte la verifica dei coriandoli che costruisce il proprio modulo.

```sh
node scripts/campus-guide.mjs test-results/guide 390 session --reduced-motion
node scripts/contract-journey.mjs test-results/order 390 happy
node scripts/ui7-motion.mjs
```

La prova con movimento ridotto attiva Guida al primo avanzamento tramite il pulsante nel browser, per evitare che la consegna preceda il comando su macchine lente. La sessione completa ha preceduto le due correzioni grafiche, verificate con le prove dedicate. Restano da verificare su telefono reale tastiera, bordi sicuri, fluidità della mappa e gesto di sistema Indietro. Prossimo modello previsto dopo la revisione UI7, Cella frigo.

## 30 dicembre 2026 · Quattro correzioni mobile insieme a B2

- **Guida e risorse.** Le icone riposano su dischi separati. L'albero Conoscenza conserva i nodi inferiori. Valori e titoli hanno la stessa posizione nelle quattro tessere.
- **Audio del campus.** Audio, Ambiente e Musica hanno pulsanti allineati e la stessa convenzione visiva. Il pulsante principale risulta premuto quando l'audio è attivo. I due canali conservano le proprie preferenze anche se l'audio generale è spento. Il cursore mostra il livello e mantiene l'uso da tastiera.
- **Personale.** I quattro contatori occupano una riga di altezza uniforme. Gli assegnati sono un dato riepilogativo. Restano attivi i filtri, l'accesso ai candidati e la ricerca con campi coerenti.
- **Nuova partita.** Le illustrazioni di Sintesi e Biologici e la prima riga del testo iniziano alla stessa altezza anche con descrizioni di lunghezza diversa.
- **Controlli.** `node scripts/b2-mobile.mjs` usa il sito in anteprima e copre sei profili da 320 a 1440 pixel. Per una verifica mirata usare ad esempio `WIDTH=412`. Il test HUD continua a verificare anche la persistenza delle preferenze audio.

# UX8.7 · Collaudo prima dell’automazione

## Criteri definiti prima delle modifiche

- Ripetere apertura, firma, incasso, seconda firma e rientro. Visitare i reparti in partite avanzate, verificare gli interventi di UX8.0, i rischi per i salvataggi e i collegamenti tra sistemi. Per ogni problema P0 o P1 dare un riscontro o motivare il rinvio. Distinguere controlli del motore, browser e osservazioni umane.
- [Personale](UX8.7-personale.md). A 320 px la maniglia deve essere utilizzabile senza coprire titolo e comandi di assunzione e assegnazione. Confrontare verticale, orizzontale e desktop.
- [Carriera](UX8.7-carriera.md). Ottenere le stelle dei tre campus, misurare la prima pausa e il primo turno utile della seconda linea. Separare scelte di strategia e blocchi reali.
- [Mercato](UX8.7-mercato.md). Confrontare più aziende e due prodotti, con e senza premi unici. A quota nulla non si vendono unità, non si creano carenze o riordini e le scorte si conservano. Il prezzo può far ripartire la domanda. Un ordine già avviato può finire. Il ricavo della settimana è indipendente dall’ordine dei prodotti. Le scadenze dei brevetti cambiano la quota per il turno seguente. I benefici settimanali delle attrezzature seguono lo stato di servizio.
- Conservare ID, salvataggi, movimenti, ricompense e grafica. Verificare anche la riapertura di una partita con domanda zero. Nessuna riscrittura di vendite o accrediti storici. Non abbassare i prezzi per aggirare un errore della simulazione.

## Decisione del 1 gennaio 2027

Nessun P0 aperto fra i casi riprodotti. Le priorità P1 dell’[audit originale](UX8.0.md) sono riportate sotto, comprese le prove che mancano. **Collaudo umano pendente.** Il prossimo lavoro tecnico è confrontare in Fabbrica la gestione manuale con una politica persistente di M5b.2. Prima di ampliare il catalogo resta da osservare se i giocatori trovano da soli il prossimo comando e capiscono i costi.

Le due strategie arrivano a nove stelle. La latenza più alta è in Fabbrica a difficoltà Sfida. Anticipare la seconda linea con un prestito è una scelta utile ma espone a debito anche a obiettivo completato. Sul mercato la licenza libera cassa presto, il primo lancio dipende dai premi e il secondo beneficia della quota comune. Manteniamo prezzi, tassi, premi e obiettivi. I dati non giustificano una riduzione generale dei costi.

| Riscontro | Campione ed esito | Limite |
|---|---|---|
| [Campagna](UX8.7-carriera.md) | 40 combinazioni e 20 varianti, tre campus ciascuna. 60/60 carriere a nove stelle prima e dopo la correzione di Scoperta. Nella replica 11.269 avanzamenti, 540 premi, 180 esportazioni e ripristini con confronto del turno successivo. Sandbox separata. | Dieci semi. Non sono 120 giocatori diversi. |
| [Liquidità in Fabbrica](UX8.7-carriera.md) | In Sfida, dopo Classe C, attesa mediana di 94 settimane per assegnare la seconda linea nel percorso base. In dieci coppie con e senza prestito la terza stella arriva prima con il prestito, mediana di 55 settimane guadagnate. In tre casi alla vittoria il debito supera la cassa. Tutti rimborsano entro altre 11 settimane mantenendo almeno 200.000 €. | I 200.000 € sono una riserva scelta per la prova. Ripetere con margini diversi e con assunzioni anticipate. |
| [Mercato](UX8.7-mercato.md) | 23 decisioni, quattro rami, 52 settimane ciascuno. A sei mesi la licenza vince 23/23. A un anno il primo lancio vince 11/12 con premi e 4/12 senza. Il secondo prevale 10/11 in entrambe le condizioni. | Una strategia di produzione interna. Il vantaggio della quota comune sul primo prodotto va distinto dal guadagno del secondo. Provare anche il terzista. |
| [Personale](UX8.7-personale.md) | A 320 px il comando di espansione passa da 22 px di altezza, 18 a scheda ridotta, a 44 px. Su PC passiamo da 6 px di sovrapposizione con la barra a 10 px di separazione. | Chromium con tocco simulato. Manca una prova sul dispositivo con caratteri ingranditi. |

## Cinque situazioni riproducibili

1. **Chiara è in cammino.** Dopo il primo incasso si acquistano due terreni, si collega un laboratorio e si assegna Chiara a 32 passi. Alla settimana 5 restano otto passi. Prima la conoscenza passava da 1,4 a 2,55. Ora resta a 1,4. Dopo la riapertura, alla settimana 6 diventa 2,55. La previsione può riservare un banco raggiungibile nel prossimo turno. Lavoro, riduzioni del rischio e durata della domanda tengono conto della presenza. Il vantaggio dell’archivio rimane separato da quello del personale.
2. **Il cliente ha anticipato denaro.** Una consegna di 133.383 € con anticipo di 15.000 € genera un saldo di 118.383 €. Alla consegna entrano 0 €. La ricevuta, la notizia e il bilancio riportano le cifre corrispondenti. Prove a 390 px, anticipo integrale a 320, rapporto storico senza saldo a 1280. Il salvataggio prima e dopo la navigazione è identico. Il campo facoltativo `amountDue` conserva la fotografia del saldo alla consegna. Per un vecchio rapporto senza saldo si rimanda ai crediti correnti.
3. **La quota arriva a zero.** Dal salvataggio guadagnato alla settimana 159 si alza il prezzo al 160%. Alla 184, prima si passava da 46 a 44 unità senza ricavi. Ora rimangono 46. Un tocco riduce il prezzo all’85%. Il primo turno recupera quota, alla 186 si vendono due unità per 3.787 €. I lotti già in corso finiscono. Le sole prenotazioni automatiche superflue vengono rimosse. A parità di dati invertire i prodotti non cambia più il ricavo nella settimana della scadenza.
4. **Spedizioni è ferma.** Con identici prezzo al 125%, quota iniziale del 9% e domanda 40, il fermo abbassa la soglia dal 130% al 120%, i ricavi da 495.000 € a 371.250 € e la quota successiva all’8,7%. Con prezzo base e baia attiva la serializzazione porta da 356.400 € a 396.000 € solo quando arriva l’operatore. Prove con stanze, corridoi e strumenti costruiti dal gioco su un campus con risorse preparate.
5. **Una linea per due prodotti.** Nella prova con due nuovi riordini insieme, uno a zero e uno a 30 confezioni, si poteva rifornire prima il prodotto già coperto. Ora passa prima quello con meno autonomia rispetto alla domanda. A parità di autonomia l’ordine è stabile. Sono preservate prenotazioni, scadenze e commesse attive. Il controllo qualità e il piano del personale leggono lo stesso ordine per scadenza.

| Prima schermata | Confronto |
|---|---|
| [Comando a 320 px](ux8/ux87-prima.webp) | [Comando da 44 px](ux8/ux87-personale.webp) |
| [Chiara in viaggio, S5](ux8/ux87-arrivo.webp) | [Al lavoro, S6](ux8/ux87-lavoro.webp) |
| [Rapporto consegne](ux8/ux87-ricevuta.webp) | [Stessi importi in Bilancio](ux8/ux87-bilancio.webp) |
| [Riordino a vuoto, S160](ux8/ux87-priorita-prima.webp) | [Due vendite anche sul secondo prodotto](ux8/ux87-priorita-dopo.webp) |
| [Vendite ferme, S184](ux8/ux87-quota.webp) | [Vendite riprese, S186](ux8/ux87-vendite.webp) |

## Registro delle priorità

Le 50 schede di UX8.0 includono raccomandazioni e problemi collegati. U01 e R1 descrivono lo stesso blocco. Questa tabella riguarda la decisione di uscita per i P0 e P1. I P2 e P3 non provati restano nel rispettivo audit.

| Schede | Riscontro tecnico o decisione |
|---|---|
| U01 / R1 · P0 | [Recupero](UX8-R1.md) ripetuto a 390 e 1280. Alla settimana 118 si può rinviare la decisione, avanzare e ritrovarla alla 120. Provati anche spesa alternativa e secondo progetto in attesa. |
| U02, U03 | [Avvio](UX8.1.md) e [allestimento](UX8.5-avvio.md) verificati su profilo vuoto e rientro. Il secondo ordine si firma senza una nuova visita ai reparti. |
| U05, R2 | [Albero](../ROADMAP_TECH.md) e [ricerca](UX8.4-ricerca.md). Controllati nodi, percorsi, costi e salvataggio dello zoom. Manteniamo il disegno TECH.8. Misurare con persone nuove la ricerca del primo nodo utile prima di ridurre i comandi. |
| U07 | Importazione in slot vuoto, separazione dei record, ricarica e nuovo turno. Le 180 copie controllate appartengono alla replica di campagna. |
| U10 | [Glossario](UX8.4-glossario.md) e controllo dei testi dei cataloghi. Precisato che «Bilancia e pH» è una sola postazione. I dettagli tecnici restano consultabili. Test di comprensione ancora da fare. |
| C02, C04 | [Preventivo](UX8.5-avvio.md) con e senza strumento, [dimensioni](UX8.3d.2.md), nuova superficie, collegamento e capienza. Distinguere il costo iniziale dalle spese successive. |
| C05, C06 | Percorso e porta dopo modifica, ingombri, passaggi e arredi nei test di layout. Si conserva il controllo di accesso del motore. Il trascinamento reale su schermo piccolo rimane da osservare, senza cambiare la scena 3D. |
| E01, E03, E04 | [Ordini](UX8.4-ordini.md), [linee](UX8.3d.1.md) e [Sala incontri](UX8.6-scelte.md). Penale dopo la scadenza, priorità di un ordine assegnato, rinnovo e requisiti di una proposta. |
| E05 | Scorte disponibili, merce già ordinata e spazio impegnato distinti. Ripetuto acquisto e avvio della linea. Ulteriore correzione per la domanda nulla dei prodotti propri. |
| E09 | [Prestiti](UX8.4-bilancio.md). Stime e addebiti, rimborso, confronto con una carriera autofinanziata. Il debito residuo alla terza stella resta dovuto. |
| E10, E11 | [Crisi e acquisizioni](UX8.3b.md). Pausa iniziale, soccorso, chiusura e Sandbox. Il preventivo di acquisizione usa il limite di quota effettivo. Il rapporto di chiusura non attribuisce l’insolvenza a una sola spesa. |
| PE01, PE02 | [Veterani](../../scripts/ux84-veterans.test.mjs), morale e [obiettivi](UX8.4-campagna.md). Confrontati bonus attivi e sospesi, soglie, presenza effettiva, persona singola e squadra. |
| PE03, PE04 | [Posti e costi](UX8.3d.3.md). Prenotazione, sostituzione, formazione in coppia, ritiro e congedo. Ripetuto il passaggio di consegne. |
| R4, R5 | Coda e priorità, assegnazione esclusiva del banco, accesso alla fase e condizioni per lavorare, tempi di esame con e senza personale. Verificato il passaggio da previsione ad attività effettiva. |
| R6 | [Lancio](UX8.5-ricerca.md) e [mercato](UX8.7-mercato.md). Restano espliciti margine del terzista e valore delle scorte. Rinviato il riequilibrio dei premi fino al confronto con altre strategie. |

## Misure e verifiche locali

Il [confronto di 63 viste](ux8/ux87-misure.csv) usa la build statica di UX8.6 (`5fff07c`, stesso albero di `e0d1cd5`) e il ramo UX8.7. Ci sono 21 viste a 390 × 844 su campus avanzato, sei a 320 × 640 e dodici per ciascuna delle tre aperture con strumento incluso a 320 × 640, 844 × 390 e 1280 × 800. I controlli degli anticipi, dei laboratori distanti e del mercato sono prove dedicate aggiuntive.

- Nessuna delle 63 pagine deborda in orizzontale. Nelle viste misurate i comandi esposti sotto 44 px su almeno un asse scendono da due a zero. Il primo incasso richiede 12 azioni e la seconda firma 15 in tutte e tre le aperture, come prima.
- Il test rileva i controlli il cui centro è visibile e il massimo rapporto fra contenuto e altezza utile dei pannelli scorrevoli. Non misura il numero di gesti necessari. A 320 px il valore è 7,3 in Bilancio, 6,5 in Staff e 6,1 in Tecnologie. Nel Registro a 390 px sale da 2,5 a 2,7. Prima di comprimere le scritte osservare se i giocatori raggiungono il dato senza attraversare tutto il pannello.
- Eseguiti anche i sette percorsi di avvio e ripristino di UX8.1. In Chromium verificati ordini e scorte, ampliamento e percorso, interruzione e rientro del personale, storico del bilancio, chiusura, soccorso e Sandbox. Ripetuti i casi di guasto e stella di UX8.6 a 320, 390 e 1280 px, inclusi il diario con Radio disattivata, il pagamento dopo conferma e il ripristino gratuito.
- 630 test del gruppo principale e 275 aggiuntivi, nessun errore. Verificati 102 tipi di attrezzatura e 139 varianti, nessun ingombro fuori limite. TypeScript, build di sviluppo, produzione e Pages riuscite. Nessuna nuova segnalazione ESLint sui file modificati rispetto alla base. Le 21 prove UX8.7 sono comprese nel gruppo principale. La prova estesa separata verifica 18.818 combinazioni di vendite, 216 piani di pagamento e 288 coppie di partite con tre prodotti in ordine inverso.

Per replicare usare il [flusso del motore](../../.github/workflows/aurelia-engine.yml) e le istruzioni nei tre rapporti. Le prove browser richiedono la build statica in anteprima e `AURELIA_TEST_URL` con il percorso `/aurelia/`. Si usano profili isolati.

```sh
node --test scripts/ux87-*.test.mjs
out=test-results/ux87
for profile in campus piccolo desktopAvvio avvioOrizzontale avvioStretto
do
  node scripts/ux8-audit.mjs "$out/$profile" "$profile" --kit
done
node scripts/ux8-recovery.mjs "$out/brevetto"
node scripts/ux87-receipts.mjs "$out/incassi"
node scripts/ux87-lab.mjs "$out/arrivo"
node scripts/ux87-staff.mjs "$out/personale"
node scripts/ux85-paired.mjs --quick --saves "$out/saves"
node scripts/ux87-stress.mjs "$out/saves/stock.json"
node scripts/ux87-market-browser.mjs "$out/vendite" "$out/saves" 390
node scripts/ux86-browser.mjs "$out/riparazioni"
```

**Fuori dalla misura.** Le simulazioni non esauriscono tutte le scelte, tutti i salvataggi storici o tutte le combinazioni di stanze. Non abbiamo misurato i tempi di comprensione, il tocco su uno smartphone fisico o le prestazioni grafiche sul dispositivo. Usare il [protocollo di osservazione](../ROADMAP_INTERFACCIA.md) senza suggerire la risposta. Per il confronto con M5b.2 mantenere fissi seme, indirizzo, ordini e accesso al credito. Annotare interventi, manutenzioni, ordini puntuali, carenze, cassa, interessi e debito a fine periodo.

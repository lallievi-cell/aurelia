# UX8.0 · Terreni, costruzione e uso dei reparti

[Audit generale](UX8.0.md) · [Piano di lavoro](../ROADMAP_INTERFACCIA.md) · Base M6.0 del 30 dicembre 2026

**Il problema da risolvere è sapere cosa diventerà operativo dopo la spesa.** L'anteprima, la scheda della stanza e gli ordini descrivono tre momenti diversi. Prima dell'acquisto serve il risultato prevedibile. Dopo, serve la prima azione mancante. Quando il reparto lavora, servono motivi per intervenire soltanto se la sua capacità sta cambiando.

## Costruire e correggere un errore

| ID e fase | Riscontro sulla base | Intervento e prova di uscita |
|---|---|---|
| C01 · P2 · UX8.2 | Il [suggerimento](../../src/tycoon/engine/guidance.ts) calcola già una casella collegata. In [followHint e BuildSheet](../../src/components/AureliaGame.tsx) il comando «Costruisci» riapre la scelta fra anteprima, corridoio e catalogo. Con la proposta sono 3 tocchi, col catalogo 4. | Due tocchi, proposta sulla mappa e conferma con prezzo. Trascinamento, rotazione, cambio stanza e annullamento restano facoltativi. Se la casella non è più adatta, motivare il blocco e proporne una valida senza addebiti. |
| C02 · P1 · UX8.2 | Allestimento di esempio ben visibile, avviso «Arredi esclusi» lontano dal prezzo. La prova passa dal locale pieno a una stanza da 90 mila € vuota. Il preventivo dice «Cassa senza premi». | Mostrare esattamente ciò che si acquista. Rendere esplicito il costo per avere una stanza funzionante, distinguendo stipendio, strumenti e premi una tantum. L'esempio resta consultabile. Confrontare preventivo, oggetti installati e movimenti in cassa dopo ricarica. |
| C03 · P2 · UX8.2–3 | Dopo la conferma la guida dice «Apri pilota» sopra la scheda aperta, che dice «Scegli attrezzatura». Il corpo della scheda in verticale misura 4,1 volte il suo spazio visibile. | Un invito al reattore su una postazione valida, con il numero delle postazioni libere. Chiudendo e riaprendo, riprendere la stessa stanza. Provare anche bilancia, stanza piena, macchina già presente e candidato assente. |
| C04 · P1 · UX8.3 | [roomBuildQuote, roomResizeAvailable e canExpand](../../src/tycoon/model.ts) distinguono superficie, ridimensionamento per bordi e ampliamento. Sulla mappa v2 la sagoma iniziale è variabile fuori dalla Direzione, ma si ritoccano i bordi in seguito solo per Pilota e QC. Il livello è un'altra azione. | Prima della conferma spiegare cosa resta modificabile. Per ogni intervento confrontare posti, beneficio, prezzo e spesa settimanale. Provare con porta manuale, arredi posizionati e stanza vicina. Un intervento rifiutato conserva pianta, stato e saldo. |
| C05 · P1 · UX8.3 | Il [pianificatore](../../src/components/atelier/CorridorPlanner.tsx) permette più tratti. Nella scheda di un locale isolato «Costruisci prossimo tratto» ne propone uno per volta a 8.000 €. [Diagnostica](../../src/tycoon/engine/roomDiagnostics.ts), [porta](../../src/components/atelier/RoomDoorEditor.tsx) e rete di accesso non coincidono con la sola vicinanza. | Mostrare il percorso fino all'ingresso, lunghezza in caselle e costo totale. Passare al pianificatore con proposta modificabile. Verificare su tre tratti, fondi per due, ostacolo, demolizione che isola due reparti e annullamento. |
| C06 · P1 · UX8.3 | [Attrezzature](../../src/components/atelier/EquipmentLayoutEditor.tsx), [decori](../../src/components/atelier/DecorLayoutEditor.tsx), stanza e porta hanno strumenti propri. Una modifica può interferire con ingresso e accesso alla postazione anche se rimane entro i muri. | Distinguere chiaramente «Sto spostando» e «Ho acquistato». Inquadrare l'ostacolo e il passaggio da preservare. Provare rotazione dello schermo durante la bozza, cambio scheda, indietro e ricarica dopo conferma. Nessuna seconda spesa. |
| C07 · P2 · UX8.3–5 | [Terreni](../../src/components/atelier/ParcelDossier.tsx) e `roomAllowedOnLand` distinguono mappa storica 20×16 e ampliata 32×24. Su v2 una stanza ordinaria può andare su un terreno acquistato indipendentemente dal nome del terreno. Le dipendenze di acquisto e le collisioni restano. | Prima dell'espansione proiettare stanza, accesso e superficie utile. Confrontare due terreni e tornare alla stessa proposta. Su v1 mantenere i vincoli storici. Non presentare «Scienza» come unica sede possibile in v2. |
| C08 · P2 · UX8.3–4 | In [comfort](../../src/tycoon/engine/roomComfort.ts) contano zona, numero e categoria degli oggetti. I coefficienti per ripetizioni sono 1, 0,35, 0,1 e 0. I supporti hanno funzioni diverse dalle decorazioni. | Mostrare il cambiamento effettivo prima dell'acquisto o il dato che il pannello renderà visibile. Provare quarto oggetto simile, zona incompatibile, vendita, rimborso, turno con stanza inattiva e riapertura. |
| C09 · P2 · UX8.3–7 | La [mappa](../../src/components/atelier/AtelierMapTools.tsx) ha viste, camera, segnalini e selezione diretta. Nel campus popolato i comandi permanenti passano da 14 in verticale a 26 a 1440 px. La numerosità da sola non misura la facilità d'uso. | Raggiungere l'origine di una coda da un ordine e rientrare senza perdere zoom, orientamento, filtri e selezione. Distinguere dito in trascinamento, tocco e pizzico. Provare persone sovrapposte, oggetti piccoli e pannelli ridotti con movimento ridotto attivo. |

## Matrice delle 31 stanze

Lo [script di inventario](../../scripts/ux8-catalog.mjs) associa ogni voce di GEAR alla singola stanza dichiarata. La colonna indica **tipi in catalogo**, inclusi quelli non ancora disponibili. Non indica posti simultanei né pezzi obbligatori. Le prove sono richieste per UX8.3 e UX8.5. Le schermate misurate sono riportate nell'[audit](UX8.0.md). I singoli allestimenti non sono stati tutti provati a mano.

| Stanza | Tipi | Domanda da risolvere nel contesto | Prova di accettazione |
|---|---:|---|---|
| Direzione | 3 | Ho posto per un'altra assunzione? | Con organico pieno, distinguere capacità, rinnovi e incontro commerciale. |
| Locale pilota | 5 | Cosa permette di partire? | Locale vuoto, reattore, operatore presente, primo ordine. Il filtro rimane facoltativo. |
| Laboratorio QC | 7 | Perché i lotti aspettano? | Separare mancanza di analista, capacità di controllo, strumento e compatibilità della corsia rapida. |
| Spogliatoio | 2 | Quale ingresso proteggo? | Mostrare l'effetto sul reparto servito e il caso fuori percorso. |
| Impianto GMP | 6 | Cosa manca per il prossimo ordine? | Confrontare attrezzatura richiesta, energia, turno e commesse compatibili. |
| Suite sterile | 5 | Mi basta aver scelto Biologici? | Distinguere tecnologia iniziale, prerequisiti restanti e costo di apertura. |
| Confezionamento | 3 | Chi usa la linea? | Separare il requisito per il mercato dal carico operativo del reparto. |
| Stabilità | 2 | Che cosa cambia nel controllo? | Confrontare due stati con la camera attiva e spenta, esplicitando dove il vantaggio si applica. |
| Magazzino | 5 | Quanto manca davvero? | Confrontare acquisto minimo, riordino, capienza e tempo di arrivo. |
| Quarantena | 2 | Dove si è fermato questo lotto? | Da un blocco distinguere attesa di controllo e ruolo della stanza. |
| Cella frigo | 2 | Quali scorte restano protette? | Mostrare il prima e dopo quando manca corrente, compreso l'eventuale allarme. |
| Spedizioni | 2 | Quanto posso vendere? | Confrontare capacità dichiarata e vendite di due prodotti nello stesso turno, senza promettere limiti assenti. |
| Centralina | 4 | Chi resterà senza energia? | Provare picco, priorità, ripristino e accumulatore locale. |
| Centro gestione energetica | 2 | Chi ha usato la riserva? | Confrontare previsione e turno con tecnico presente e assente. |
| Acque | 2 | Quali reparti hanno il beneficio? | Verificare l'effetto distinto delle due dotazioni con e senza energia. |
| Officina manutenzione | 4 | Perché questo guasto aspetta? | Due guasti vicini, uno più vecchio distante e una sola squadra. Ricaricare il rapporto. |
| Laboratorio di ricerca | 5 | Stiamo imparando o avanzando un progetto? | Due progetti e uno scienziato. Identificare subito il progetto in attesa. |
| Laboratorio di prototipazione | 2 | Quanto risparmio davvero? | Confrontare durata e costo dei preventivi, inclusa la chiusura del progetto durante l'analisi. |
| Studio sviluppo prodotti | 3 | A cosa rinuncio scegliendo un profilo? | Eseguire la scelta, ritrovarla all'uscita sul mercato e nel primo consuntivo. |
| Lab preclinico | 3 | Sono pronto alla fase successiva? | Prima dell'avanzamento indicare punto di arresto, conoscenza e investimenti successivi. |
| Unità fase I | 3 | Come riavvio il campus? | Riprodurre [R1](UX8.0-ricerca.md), rinviare, recuperare conoscenza e riprendere una volta sola. |
| Unità fase II/III | 6 | Quale dei miei studi può usare la risorsa? | Due programmi concorrenti, un solo posto, rinvio senza doppi costi. |
| Affari regolatori | 2 | Quanto mi costerà aspettare? | Confrontare opzioni disponibili e bloccate, tempi previsti ed esito del dossier. |
| Sala relax | 4 | Perché i sedili sono vuoti? | Verificare percorso, posti e una pausa con recupero, distinguendo la visita dall'animazione. |
| Mensa | 2 | Perché i tavoli non bastano? | Confrontare bancone spento e attivo. Evidenziare il collo di bottiglia. |
| Caffetteria | 2 | Chi rientra in tempo? | Verificare percorso breve, turno e ritorno effettivo al reparto. |
| Centro benessere | 2 | Posso liberare chi sta lavorando? | Evidenziare durata, copertura e rientro da una seduta prenotata. |
| Sala giochi | 2 | Ci sono due persone disponibili? | Provare da soli, in coppia e senza gioco installato. Confrontare anche Radio campus. |
| Aula di formazione | 6 | Chi copre il turno durante il corso? | Separare allievo e tutor, costi, durata e credito per la stella. |
| Ufficio personale | 2 | Quando avrò un candidato utile? | Posto libero, ricerca mirata, scadenza, confronto e assegnazione. |
| Sala incontri | 2 | Quale condizione cambia il premio? | Confrontare la proposta e il riepilogo dopo un ritardo e uno scarto. |

**Evidenza da conservare.** Per ciascun reparto rivedere la versione vuota, operativa e bloccata. Per i servizi comuni includere almeno un caso senza domanda. Lo stato «disponibile» non dimostra l'avvenuto utilizzo. In G2 verificare che la segnalazione punti all'oggetto corretto anche con ingresso personalizzato. Un movimento del modello da solo non prova che il turno abbia registrato un effetto.

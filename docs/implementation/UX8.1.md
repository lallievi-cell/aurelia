# UX8.1 · Aprire e ritrovare il proprio campus

30 dicembre 2026 · [Piano UX8](../ROADMAP_INTERFACCIA.md) · [Osservazioni U02 e U07](UX8.0.md)

## Contratto di gioco

- Profilo vuoto. **Nuova partita → Inizia da L’officina** apre il primo scenario in pausa. Rendere espliciti il nome proposto, Sintesi, difficoltà Standard e lo spazio usato. Nessun vantaggio economico aggiunto. In Personalizza restano disponibili nome, indirizzo, difficoltà, campagna, Classica, Sandbox e scelta dello spazio.
- Ritorno. Identificare la partita anche fra omonime, mostrare il problema attuale, lasciare il tempo fermo. Ricaricando S118 deve essere possibile rinviare la ricerca con la regola di [R1](UX8-R1.md). Avviare il campus successivo dopo una stella apre direttamente la sua configurazione.
- Quattro posti pieni. Nessuna sostituzione implicita. Scegliere una partita, riconoscerla per spazio, nome, modalità e settimana e confermare la perdita. Annullare conserva le partite e i record. Una seconda scheda che modifica il salvataggio invalida la scelta precedente.
- Ripristino su posto libero. Anteprima con nome, settimana, modalità e record che aumenteranno. La conferma è l'unico momento in cui importare. Rifiutare file non validi, destinazioni non più libere e anteprime superate. La carriera mantiene i massimi. Non festeggiare di nuovo le stelle importate.
- Fallimento di scrittura. Non entrare in un campus nuovo finché la prima registrazione non riesce. In partita fermare il tempo, conservare i progressi in memoria, lasciare accessibili il nuovo tentativo e una copia di emergenza. Evitare perdite silenziose all'uscita e al cambio di campus. Una stella si festeggia solo dopo registrazione riuscita. Mantenere i formati di salvataggio già in uso.

## Comportamento e limiti

[Nuova partita](../../src/components/atelier/FoundationCampaign.tsx) propone **Nuova Pharma**, Sintesi e Standard con ingresso in pausa. Il primo spazio libero è proposto quando si entra dal menù. Entrando da uno spazio libero scelto si mantiene quel numero. Tornando da Personalizza ad Avvio rapido si ripristinano i valori della proposta. Dopo una ricompensa, la configurazione si apre sul campus appena sbloccato.

[Continua](../../src/components/atelier/MainMenu.tsx) dà precedenza alla partita attiva. In caso di chiusura, dilemma o ricerca in attesa riporta il motivo. In assenza di urgenze indica l'ordine in scadenza, lo studio rinviato o il prossimo obiettivo. Resta disponibile Carica partita. Nel [caso S118](UX8-R1.md) la scheda identifica AUR-140 prima di entrare.

[Archivio locale](../../src/tycoon/save.ts) alla versione 1, con quattro spazi e copia della partita attiva. La lettura non interpreta una voce illeggibile come spazio libero. Si conserva la copia precedente se fallisce la scrittura della seconda chiave. Una copia attiva omonima con lo stesso indirizzo e difficoltà ma di settimana precedente non fa regredire la partita. I valori usati per confrontare lo stato prima della conferma restano in memoria. Questa verifica intercetta le variazioni già registrate da un'altra scheda. Due scritture esattamente simultanee restano un limite dell'archivio locale.

[Recupero](../../src/components/atelier/SaveRecovery.tsx) sostituisce i comandi del tempo quando una scrittura fallisce. Con Riprova si tenta di salvare lo stato corrente. Copia scarica la partita in memoria, compresi i record necessari per riaprirla. La copia si può importare in uno spazio libero. Menù, nuova azienda e passaggio al prossimo campus usano lo stesso controllo di uscita. Il browser può chiedere conferma prima della chiusura della pagina. Un arresto improvviso dell'app può comunque perdere un turno non registrato.

## Verifiche ripetibili

- Eseguire `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs` e, per isolare i salvataggi, `node --test scripts/ux81-save.test.mjs scripts/aurelia-career.test.mjs`. I test mirati sono inclusi nella suite del motore.
- Avviare il [preview Pages](UX8.0.md) ed eseguire `node scripts/ux81-entry.mjs` con Chromium. Accetta `CHROMIUM_PATH` e `AURELIA_TEST_URL`. Il primo argomento è la cartella di uscita e il secondo una lista di prove separate da virgole. Il caso `return` può usare un percorso locale `AURELIA_S118` o ricreare la partita con il seme 79. Ciascuna prova usa un profilo temporaneo.
- Il test rapido a 390 × 844 conta tre comandi sulla seconda schermata contro i 14 dell'[audit iniziale](ux8/misure.csv). Il percorso richiede sempre due tocchi. La differenza è il numero di controlli da interpretare. Personalizza resta una scelta esplicita. Il numero di comandi non misura da solo la facilità d'uso.
- Verificati in Chromium il passaggio a L’officina, il fallimento della seconda scrittura a S2, copia di emergenza e rilettura dopo nuovo tentativo. Provati file invalido, anteprima dei record e annullamento, ripristino in uno spazio libero, quattro omonimi, annullamento della sostituzione, errore di scrittura, modifica in attesa di conferma e sostituzione del solo spazio scelto. A S118 il file importato nello slot 3 riapre il dossier, consente il rinvio e conserva la scelta dopo la ricarica.
- Il test della prima consegna su mappa espansa parte da L’officina. Il percorso sulla mappa precedente continua da Personalizza in Classica. I controlli per difficoltà, indirizzi, stelle e ritorno al menù restano nei test HUD e carriera.
- Ancora da osservare su telefono fisico con un giocatore nuovo e uno di ritorno. Verificare che capiscano come cambiare nome, individuino il campus giusto fra due omonimi e sappiano quale copia verrà conservata. In UX8.2 seguire i passaggi dalla prima proposta sulla mappa alla scelta fra investire e accettare un secondo ordine.

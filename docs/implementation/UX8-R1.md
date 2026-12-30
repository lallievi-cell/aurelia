# UX8 · Il campus può ripartire mentre il progetto aspetta

30 dicembre 2026 · [Caso R1](UX8.0-ricerca.md) · [Percorso UX8](../ROADMAP_INTERFACCIA.md)

## Regole e interazione

- Alla prima decisione fermare il tempo. Anche con la guida disattivata, il comando della pausa identifica il progetto e apre direttamente il dossier corretto. In caso di difficoltà finanziaria conservare l'accesso al piano di salvataggio.
- Dal dossier consentire di rinviare la singola decisione. Lo studio resta alla stessa tappa con tutti i requisiti e i costi originali. Se non ci sono altri impedimenti, riportare il giocatore al campus e riprendere il tempo. Il comando esplicito deve rendere chiaro che ripartono anche costi e scadenze. Il semplice ritorno alla mappa non vale come rinvio.
- Con due decisioni ancora da prendere, il primo rinvio lascia il tempo fermo. Nessun rinvio può superare un altro progetto, un dilemma, il fallimento o una pausa di sistema. Una spesa facoltativa che toglie i punti necessari alla tecnologia richiesta va segnalata prima della conferma. La scelta resta libera.
- Il progetto resta raggiungibile da Ricerca. Il giocatore torna nel dossier e decide normalmente. Ogni nuova tappa chiede di nuovo una decisione, anche quando si passa direttamente da un'attesa a un'altra.

## Salvataggi e verifiche previste

Campo facoltativo `Program.deferred`, valido solo per la decisione corrente. L'assenza del campo conserva la pausa dei vecchi salvataggi. Ignorare valori incoerenti. Nessuna riscrittura forzata dei quattro slot o del record della carriera. Il rinvio non aggiunge settimane, premi, punti o casualità. Il tempo avanza con il normale orologio.

Riprodurre il ramo di S118 del seme 79. Verificare rientro, Spazio, singola settimana, velocità 4×, risorse guadagnate, acquisto e deposito. Provare due progetti, nuova pausa alla tappa successiva, assenza di fondi, dilemma e insolvenza. In Chromium verificare mappa, dossier, avviso e rientro senza sovrapposizioni su telefono e desktop.

## Come verificare la correzione

1. Avviare il campus alla settimana 118 con il salvataggio ottenuto dal [percorso ripetibile](../../scripts/ux8-fixture.mjs). La tecnologia Postazioni modulari è già stata acquistata. AUR-140 è al brevetto con 12,8 punti. Nessuna risorsa viene aggiunta durante il caricamento.
2. Seguire **Dossier** dalla mappa. La differenza fra i 18 punti richiesti da Clinica I e i 12,8 disponibili è 5,2. Visitare la tecnologia e tornare. Chiudendo il pannello il tempo resta fermo. Solo **Rinvia e riprendi il campus** libera la decisione.
3. Mettere in pausa, ricaricare e avanzare. Alla settimana 120 della prova browser, dopo una consegna, il dossier segnala ancora 4,4 punti mancanti. Il progetto mantiene progressi e fase. In un passaggio lasciato scorrere in tempo reale, alla settimana 122 un dilemma ha fermato di nuovo il campus. È il comportamento previsto.
4. Nella prova del motore mantenere due commesse quando disponibili, scegliendo in ordine di margine e rispondendo ai dilemmi con la prima opzione senza costo. Alla settimana 123 acquistare Clinica I, il terreno e il reparto richiesto, collegarlo, attrezzarlo e depositare. Continuare con la stessa politica fino alla settimana 142 e cedere la licenza. Il saldo sale da 388.163 a 950.663 € una sola volta. Tempi e cifre si riferiscono a questo percorso, non sono condizioni di sblocco.

### Perché l'avviso è facoltativo

Prima dell'ultima spesa restano 18,8 punti. Postazioni modulari costa 6. La [previsione](../../src/tycoon/engine/researchReserve.ts) espone il saldo dopo l'acquisto e offre un collegamento a Clinica I. Avvisa quando l'acquisto attraversa la soglia per una decisione in sospeso. Usa i requisiti obbligatori ancora da acquisire, conta una volta i prerequisiti comuni e non assume che le tecnologie opzionali siano necessarie. Non vincola cassa, punti o scelte future.

### Riproduzione

- [Test del motore](../../scripts/ux8-research.test.mjs) e [previsione della spesa](../../scripts/ux8-reserve.test.mjs) inclusi nel comando ordinario `node --test scripts/aurelia-engine.test.mjs`.
- Dopo la [build e il preview Pages](UX8.0.md), con Chromium installato, eseguire `node scripts/ux8-recovery.mjs`. Accetta `CHROMIUM_PATH` e `AURELIA_TEST_URL`. Produce schermate in `test-results/ux8-recovery`. Contesti locali temporanei. L'orologio Playwright consente di ripetere l'avanzamento 4× senza dipendere dal tempo necessario a renderizzare la scena.
- Punti di controllo per il collaudo umano su telefono fisico, ancora da svolgere. Individuare il comando a guida nascosta, capire quali costi ripartono e ritrovare il progetto da Ricerca senza aiuto. Ripetere con cassa in rosso. Il rinvio non garantisce di coprire i costi se mancano contratti o il campus è già vicino al fallimento.

### Telefono in orizzontale

A 667 × 375 con due progetti, un avviso su una riga separata lasciava visibili solo 20 dei 44 pixel richiesti per toccare ciascun progetto. Nel campus l'avviso mantiene nome, motivo della pausa e accesso al dossier. Nei reparti il comando passa nella barra di navigazione già presente. Gli altri avvisi mantengono lo spazio dedicato.

Con lo stesso preview eseguire `node scripts/study-journey.mjs test-results/ux8-landscape 667 pair`. Verificare che entrambi i progetti siano raggiungibili, aprire il primo, passare all'albero, tornare, sbloccare la tecnologia e aprire il secondo. La soglia di 44 pixel vale per la parte visibile, anche se il pulsante si estende oltre il bordo.

# M5a · R3 Prototipi e R4 Sviluppo prodotto

## R3 · Prototipi

Dopo Ideazione (`ideazione`), **85.000 €** e **10 punti**. Sblocca il **Laboratorio di prototipazione** (`proto`, 3×2, 2 postazioni, 55.000 €, 1.100 €/sett., max 1 per campus, ruolo `scientist`), il **Banco prototipi** (22.000 €, 400 €/sett., 1 kW, limite 1), il **Comparatore di progetto** (18.000 €, 350 €/sett., 1 kW, limite 1) e il supporto a parete **Cassettiera modelli** (1.500 €, solo `proto`, unico per stanza, comfort 0).

Il laboratorio diventa operativo quando è collegato alla Direzione, non è in pausa, ha entrambe le attrezzature alimentate e ospita uno scienziato presente. Il giocatore seleziona una molecola in scoperta, lead o preclinica senza prototipo assegnato e investe **8.000 €** per un confronto di **1 settimana** tra due preventivi:
- **Economico**: costi delle fasi successive all’**82%** (**76%** con padronanza), velocità di avanzamento al **90%**.
- **Rapido**: velocità di avanzamento al **125%** (**130%** con padronanza), costi delle fasi successive al **112%**.

La scelta applicata modifica realmente `researchCost` e `labPace` della molecola e aggiorna l’etichetta in scena e nella pagina Ricerca. È possibile scartare un confronto senza rimborso. Non è consentito demolire il laboratorio durante un’analisi in corso; vendere un macchinario richiesto annulla automaticamente lo studio non ancora terminato. La padronanza si sblocca completando il primo confronto (`prototypesCompared > 0`). I salvataggi precedenti senza campi `prototypeStudy`/`prototypeChoice` restano pienamente compatibili tramite normalizzazione sicura.

## R4 · Sviluppo prodotto

Dopo Prototipi (`prototipi`) e Preclinica (`preclinica`), **135.000 €** e **15 punti**. Sblocca lo **Studio sviluppo prodotti** (`devstudio`, 3×2, 3 postazioni, 75.000 €, 1.400 €/sett., max 1 per campus, ruolo `scientist`), il **Banco prove** (26.000 €, 500 €/sett., 1 kW, limite 1), il **Simulatore di mercato** (24.000 €, 450 €/sett., 1 kW, limite 1), l’**Armadio campioni** (16.000 €, 250 €/sett., 0 kW, limite 1) e il supporto a parete **Pannello profili** (1.500 €, solo `devstudio`, unico per stanza, comfort 0).

Con la tecnologia si sblocca anche la serie estetica **Sviluppo** (5 decori non unici da **750 €**, comfort 0): **Stampa stratificata** (`all`, parete), **Pannello iridescente** (`all`, parete), **Modello astratto** (`office`, pavimento), **Orologio a dischi** (`all`, parete) e **Fascia a mosaico** (`office`, parete).

Quando lo studio è collegato, attivo, completo delle tre attrezzature e con uno scienziato presente, il giocatore investe **12.000 €** per valutare in **1 settimana** una molecola dalla fase preclinica in avanti senza profilo assegnato e scegliere fra:
- **Mercato ampio**: rischio clinico **−4 punti**, quota al lancio **+3 punti**, ricavi commercio all’**86%** (**96%** con padronanza), licenza anticipata al **92%**, tolleranza prezzo **−5**.
- **Nicchia specialistica**: rischio clinico **+5 punti** (**+3 punti** con padronanza), ricavi commercio al **134%**, licenza anticipata al **122%**, tolleranza prezzo **+15**.

Il profilo si propaga da `pipeline` (`productProfile`) a `trialRisk` (nelle fasi cliniche `phase1`/`phase2`/`phase3`), `licenseValue`, `launchProduct` (`playerShare`) e `commerce` (ricavi e tolleranza prezzo). La via della cessione in licenza resta sempre aperta. Non è consentito demolire lo studio durante una valutazione attiva. La padronanza si sblocca applicando il primo profilo (`productProfilesApplied > 0`). I salvataggi precedenti normalizzano in modo sicuro eventuali campi `devStudy`/`productProfile`/`profile` corrotti o assenti.

# ANIM.3 · Continuità dei movimenti nel campus

## Obiettivo e criteri

Chi cambia incarico deve lasciare la postazione in modo leggibile. Una pausa, una selezione o il passaggio a un'altra scheda devono conservare insieme la posa e l'oggetto che la persona sta usando. Le mani e gli accessori devono passare dagli stipiti con le varie corporature, anche quando il corridoio è condiviso con i mezzi.

Le prove riguardano il campus 3D e la sua ripresa. Restano invariati i comandi di gioco, le regole, le scorte e i dati salvati. Un nuovo incarico usa il percorso autorizzato dal simulatore. Una sedia spostata o rimossa non deve richiamare la persona verso la vecchia posizione. Controllare i cambi di schermata a parità di stato, i cambi di settimana, la pausa durante una presa e velocità 1× e 4×.

## Casi riprodotti nel gioco

![Sequenze della scrivania e del tavolo in mensa](../art/anim-continuita/gesti.webp)

Fotogrammi del campus WebGL della build Pages locale. La camera di prova è ravvicinata e le etichette delle stanze sono nascoste per leggere la presa. I test delle schede usano anche la vista ordinaria con l'interfaccia.

| Situazione | Prima | Con ANIM.3 |
| --- | --- | --- |
| Direzione, pausa mentre la persona gira la poltrona | Cambiando vista il sedile tornava da 0,668 a 0,325 lungo l'asse locale e perdeva la rotazione di 90° | Sedile, rotazione e posa rimangono identici anche dopo la ricostruzione della scena. |
| Mensa, cambio di incarico a metà della seduta | La sedia conservava il riferimento al vecchio tavolo. Al primo fotogramma il personaggio saltava di 37,69 unità verso l'origine della scena. | Nella stessa prova avanza di 0,029 unità. Rilascia la sedia in 26 fotogrammi intermedi a 30 Hz e la guida rientra da 0,96 a 0,64 a entrambe le velocità. |
| Bar e centro benessere | Un ridisegno poteva aggiungere un'altra rotazione durante la consegna o anticipare la fine della seduta di recupero. | L'orientamento di chi porge e riceve la tazza viene riapplicato prima della presa. Al centro benessere il tempo della seduta rimane a 1,32 s su due ridisegni in pausa. |
| Settimana avanzata a mano | Un percorso di andata e ritorno poteva essere riaccodato quando le celle di partenza e arrivo coincidevano. | Nel caso di prova i cinque giri di pausa conclusi non hanno più passi in coda. |
| Porta con accessorio in mano | Nella corsia laterale la cartellina poteva sporgere oltre lo stipite. Un gesto in pausa poteva far deviare il braccio. | Il braccio carico tiene vicino al fianco cartellina, valigetta e kit. Il controllo misura i vertici deformati degli accessori lungo un passaggio rettilineo e all'arresto. |
| Nuovo ordine a corridoio occupato | Ricalcolando le precedenze si potevano ignorare i mezzi e le visite in transito. | Il calcolo conserva il tempo residuo di passaggio. Quando necessario, i nuovi arrivi aspettano fuori dal varco. Un fotogramma lento usa lo stesso tempo di avanzamento per mezzi e persone. |

## Prove ripetibili

- `scripts/b13-carry.test.mjs` copre le 36 combinazioni di corporatura, girovita e passo per ciascuno dei tre accessori, le transizioni interrotte, la ripresa del gesto e l'uscita dall'inquadratura.
- `scripts/b15-dining.test.mjs` ricostruisce tutte e quattro le rotazioni del tavolo. Una sedia con percorso bloccato, un tavolo traslato o un altro oggetto nello stesso posto invalidano la presa.
- `scripts/b16-replan.test.mjs` combina sette percorsi del personale e tre degli ospiti con 80 sfasamenti del carrello. Distanza minima richiesta di 0,82 unità, controllata anche tra campioni a tre diversi intervalli. Le prove includono il mezzo in attesa, lo scambio di stanza e un ospite già in cammino.
- `scripts/b19-visit.test.mjs` ricrea il bancone durante la consegna. `scripts/g26-tabs.mjs` confronta corpo, modello, ossa, accessori e poltrona su sei uscite e rientri, poi verifica l'avanzamento con campus nascosto. `scripts/g26-continuity.mjs` aggiunge i cambi di vista, l'ordine in mensa durante il gioco e in pausa, la seduta di recupero, la vendita del tavolo e il cambio manuale di settimana.

Per ripetere sul bundle Pages servito in locale, impostare `AURELIA_TEST_URL` sul percorso del gioco e configurare Chromium come per gli altri test visuali.

```sh
node --experimental-strip-types --test scripts/b13-carry.test.mjs scripts/b15-dining.test.mjs scripts/b16-replan.test.mjs scripts/b19-visit.test.mjs
node scripts/g26-tabs.mjs test-results/anim3-mobile
node scripts/g26-tabs.mjs test-results/anim3-desktop --desktop
node --experimental-strip-types scripts/b16-campus.mjs test-results/anim3-corridoi --audit
```

## Verifica ancora aperta

Sul telefono fisico, alternare 1× e 4× mentre un addetto con kit gira dopo la porta e incrocia un carrello. Mettere l'app in secondo piano nel momento della presa, ritornare e controllare mano, schienale, traiettoria e assenza di scatti. Ripetere con il modello di emergenza. Il profilo touch di Chromium e il campionamento a tempi fissi non misurano il comportamento termico o la fluidità del dispositivo.

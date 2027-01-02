# Sala verifiche sul campus

La [Sala verifiche](../M5b.3a.md) si riconosce dalla targa **VER**, dal sigillo con la spunta, dal terrazzo verde acqua e dalle file di segni sul bordo del pavimento. La stanza usa la famiglia dei laboratori. L’analista indossa il camice quando raggiunge la sala e usa il gesto da banco. Rimane libero uno dei tre posti per le attrezzature.

| Oggetto | Cosa si vede | Ingombro massimo nel campus | Triangoli visibili |
| --- | --- | --- | ---: |
| Stazione specialistica | Il timbro scende sul fascicolo, si ferma e risale. | 1,41 × 0,99 × 1,79 | 4.240 |
| Banco esiti | Una cartella si sposta sul binario davanti ai raccoglitori. | 1,41 × 0,99 × 1,42 | 3.488 |
| Vassoio documenti | Da zero a tre fascicoli con linguette in rilievo, secondo gli ordini in attesa. | Una sede a parete da 0,44 × 0,38 | 388 per la struttura fissa |

Il timbro e la cartella si muovono solo durante il lavoro segnalato dal gioco. I cicli visivi durano 2,8 e 4,2 secondi di animazione. La simulazione determina quanti lotti vengono controllati. Le parti mobili tornano a riposo quando il macchinario si ferma. La persona usa il gesto condiviso [da banco](../G2.5-famiglie.md) e il timbro si aziona in automatico.

Il Vassoio conta gli ordini specialistici attivi in fase di rilascio. A tre o più ordini tutte le tasche sono piene. Un foglio e una linguetta compaiono insieme, così la quantità si distingue anche senza riconoscere il colore. Il Vassoio può essere spostato su un’altra parete, costa 1.500 € e non aumenta la capacità.

## Riproduzione e controlli

Le geometrie sono definite in [verification.py](../../../tools/blender/verification.py). Il gioco legge i vertici esportati e applica le animazioni in [verificationAssets.ts](../../../src/tycoon/art/verificationAssets.ts). Per rigenerare modelli, ingombri e miniature dalla radice del progetto si usano questi comandi.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/verification.py
node scripts/aurelia-equipment-footprints.mjs --write
node scripts/aurelia-decor-portraits.mjs
```

La seconda misura con `node scripts/aurelia-equipment-footprints.mjs` ha confermato 108 attrezzature e 145 varianti, tutte entro il limite. Il controllo dell’atlante con `DECOR_GALLERY=test-results/q3-decor node scripts/aurelia-decor-portraits.mjs` ha confrontato i 59 ritratti con gli arredi montati.

La prova in [aurelia-production-art.test.mjs](../../../scripts/aurelia-production-art.test.mjs) costruisce la sala 3 × 2 con il Vassoio. Prova le sei coppie di posti e le quattro rotazioni di ciascuno dei due strumenti. In tutti i 96 casi il percorso resta libero, il Vassoio rimane montato e un posto è disponibile. [g24-network.test.mjs](../../../scripts/g24-network.test.mjs) verifica anche i due fine corsa, la pausa di contatto, il ritorno in posizione, i 12 elementi di disegno per macchina dopo il raggruppamento e la leggibilità delle linguette allo zoom di gioco.

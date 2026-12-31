# TECH.6 · Cosa sblocchi e quanto costa

In Tecnologie, apri la scheda di una ricerca e scegli **Anteprima**. La ricerca rende accessibile il contenuto. L’acquisto avviene separatamente nel campus. Aprire, sfogliare o chiudere la galleria lascia intatti denaro, conoscenza e avanzamento.

## Preclinica

Il prezzo riguarda il locale vuoto. Se la superficie è variabile, la scheda lo indica. Gli arredi dell’esempio si pagano a parte. Da Ricerca si può rientrare nel progetto da cui si è partiti, anche dopo aver aperto più anteprime.

| Vuota | Esempio arredato |
| --- | --- |
| ![Locale senza arredi](../art/tech6/390-empty.webp) | ![Esempio con attrezzature](../art/tech6/390-room.webp) |

## Scale-up

La ricerca costa 160 mila €. Per passare dal livello 2 al 3 del reattore servono altri 170 mila €. Il selettore cambia il modello mostrato e conserva il prezzo del passaggio. La scheda distingue una macchina da potenziare da un livello già installato.

| Livello 2 | Livello 3 |
| --- | --- |
| ![Reattore prima del potenziamento](../art/tech6/390-previous.webp) | ![Reattore dopo il potenziamento](../art/tech6/390-upgrade.webp) |

## Copertura

- 51 tecnologie, 48 con galleria e tre con effetti diretti. Le 177 voci comprendono 25 stanze, 93 [strumenti](../art/tech6/390-equipment.webp), 54 [decorazioni](../art/tech6/390-decor.webp), due potenziamenti e tre [lotti](../art/tech6/390-parcel.webp). La pianta usa i confini del campus e le stanze presenti nella partita.
- La [scheda](../art/tech6/390-dossier.webp) usa technologyOffer per leggere costi e condizioni del catalogo. Non introduce nuovi prezzi, prerequisiti o dati nel salvataggio.
- Solo il modello ingrandito richiede il rendering a risoluzione tripla. Le tre tavole WebP aggiungono 637.080 byte e conservano immagini dei modelli anche senza WebGL. I due potenziamenti riutilizzano i ritratti delle tecnologie. Per aggiornare le tavole dopo modifiche ai modelli, eseguire `node scripts/tech-unlock-thumbs.mjs --write`, poi ripetere senza `--write`.
- Si cambia elemento con scorrimento orizzontale, pulsanti o frecce della tastiera. Esc chiude la galleria e lascia aperta la scheda.

## Ripetere le verifiche

Eseguire `node --test scripts/tech-offer.test.mjs` per confrontare gli importi in due configurazioni della mappa. Con il bundle Pages in anteprima sulla porta 8080, eseguire dalla radice del progetto i seguenti comandi.

```sh
node scripts/tech-dossier.mjs test-results/tech-dossier 390
for width in 320 390 667 1366
do
  node scripts/tech-dossier.mjs test-results/tech-dossier "$width" --light
done
```

| Prova in Chromium | Schermata | Risultato |
| --- | --- | --- |
| 320 × 680 senza WebGL | [Scheda](../art/tech6/320-light-dossier.webp) | [JSON](../art/tech6/320-light-dossier.json) |
| 390 × 844 senza WebGL | Miniature | [JSON](../art/tech6/390-light-dossier.json) |
| 390 × 844 con SwiftShader | [Reattore](../art/tech6/390-upgrade.webp) | [JSON](../art/tech6/390-dossier.json) |
| 667 × 375 senza WebGL | [Stanza](../art/tech6/667-light-room.webp) | [JSON](../art/tech6/667-light-dossier.json) |
| 1366 × 768 senza WebGL | [Confronto](../art/tech6/1366-light-upgrade.webp) | [JSON](../art/tech6/1366-light-dossier.json) |

La prova supplementare a 320 px ha aperto tutte le 177 voci e misurato 846 controlli di almeno 44 × 44 px CSS. La prova su telefono fisico resta per [TECH.8](../ROADMAP_TECH.md). La prossima tappa è TECH.7, con conferma visiva e sonora solo dopo uno sblocco riuscito.

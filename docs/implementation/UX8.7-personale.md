# UX8.7 · Scegliere una persona dal reparto

## Criteri prima della verifica

- **U11.** Aprire il Locale pilota con il reattore e il Laboratorio QC con la bilancia. Su schermo verticale la maniglia, la chiusura, la riduzione e le due alternative di personale devono avere un bersaglio reale da almeno 44 × 44 pixel CSS. Verificare che siano raggiungibili dal centro del comando, senza scorrere prima. Nessuna sovrapposizione con la telecamera, la testata o i comandi vicini.
- Ripetere a 320 × 640 e 390 × 844. In orizzontale e su desktop verificare il pannello laterale con comandi dedicati. Provare tocco, tastiera, trascinamento e ritorno alla scheda. Nessun movimento della cassa o del calendario durante l’ispezione. Confermare che solo l’assunzione cambi la squadra e verificare la destinazione dopo la ricarica.
- Il cambiamento deve restare locale alle schede. Nessuna modifica alle regole, ai prezzi, alla scena 3D o ai salvataggi.

## Confronto con UX8.6

Due partite nuove in Officina, una con tocco e rotazione e una con mouse. Rilevazioni in Chromium su build Pages. Le misure sono in pixel CSS. Lo script controlla l’elemento che riceve il tocco in tre punti del pulsante, anche vicino ai bordi superiore e inferiore.

| Schermo | Riscontro |
| --- | --- |
| 320 × 640 | Nel Locale pilota, nel Laboratorio QC e nel profilo la maniglia occupava 316 × 22, oppure 316 × 18 a scheda ridotta. L’area trasparente sconfinava nella testata. Ora il pulsante visibile occupa 66 × 44 a sinistra del titolo in entrambi gli stati. |
| 390 × 844 | La maniglia aperta era già alta 44. Ora occupa 66 × 44 anche a scheda ridotta e lascia libera la mappa sopra il titolo. |
| 844 × 390 | La scheda passa di lato. Restano raggiungibili riduzione, chiusura e le due alternative di ogni reparto. |
| 1280 × 800 | Le due schede rapide occupavano gli ultimi 6 px della barra degli strumenti. Ora iniziano 10 px sotto, come il profilo della persona. Lo spazio vuoto sotto le azioni passa da 246 px nel Locale pilota e 313 px nel laboratorio a 19 px in entrambi. |

A 320 si vedono subito **Assegna Sara Conti** (284 × 56) e **Scegli il personale** (284 × 45). In laboratorio si vedono **Assumi Marco Vitale** (199 × circa 60) e **Apri Staff** (79 × 44). Nessuna sovrapposizione con Camera. Il trascinamento verso l’alto, Invio, il cambio di orientamento, la riduzione e la riapertura mantengono lo stesso salvataggio.

## Regole e persistenza

Sara si sposta al Locale pilota a organico invariato. Annullando l’offerta per Marco il salvataggio resta identico. Confermandola si aggiungono una persona e un solo movimento per il personale. Il preventivo di 26.000 € lascia 2.222.000 € in cassa. Dopo la ricarica Marco è ancora assegnato al laboratorio e la settimana è invariata.

Tre casi con salvataggi preparati a 320 px verificano anche le decisioni successive.

- Licenziamento durante un corso in coppia o il recupero. Il riepilogo indica rispettivamente 36.000 € o 8.000 € già spesi, senza rimborso. Annullare conserva la persona e la cassa. Confermare addebita due stipendi e nel corso in coppia avvia il rientro del collega.
- Assegnazione con un cambio già previsto. Il posto libero resta occupato dopo il cambio, due ricariche e tre avanzamenti settimanali.

## Riproduzione

Con la build Pages in anteprima, impostare `AURELIA_TEST_URL` se l’indirizzo differisce da `http://127.0.0.1:8080/aurelia/`.

```sh
node scripts/ux87-staff.mjs test-results/ux87-staff
node scripts/ux83d3-staff.mjs test-results/ux87-staff/advanced 320 pair recovery relay
```

La prova automatica del percorso iniziale usa Chromium con movimento ridotto. Restano da verificare su dispositivi fisici il tocco con il pollice, i caratteri ingranditi, il lettore di schermo e la comprensione da parte di chi arriva per la prima volta.

# UX8.4 · Capire il bilancio e il costo di un prestito

## Criteri di accettazione

- Nella schermata Bilancio, chi gioca distingue il denaro disponibile dai prestiti possibili, i ricavi dagli incassi e i costi della settimana dai risultati passati.
- Prima della conferma si leggono l'importo effettivo, la cassa e il debito che resterebbero, gli interessi a fine settimana e la stima per la settimana seguente. I due costi sono visibili anche a parità di giudizio della banca. Se il rimborso richiesto supera il debito, il testo spiega il limite. Un importo impossibile mostra come correggerlo.
- Il preventivo e il riepilogo dei costi usano lo stesso tasso del gioco. Un rimborso lascia invariato il tasso già fissato per la settimana. Un nuovo prestito applica il tasso offerto a tutto il debito. Alla chiusura la banca ricalcola il tasso, quindi il costo successivo resta una stima.
- Lo storico spiega quanto si è incassato e speso. Il confronto tra ordini separa i risultati dai guadagni attesi. Nelle opzioni avanzate si capisce quanto si riceve, quale quota si cede e che cosa manca per accedere a un'offerta.
- La simulazione non modifica la partita. Restano invariati le regole del gioco, i salvataggi e i percorsi per accedere agli strumenti avanzati.

## Prove previste

Ripetere gli [otto casi E09](../ROADMAP_INTERFACCIA.md#e09--interessi-dopo-un-rimborso-confronto-prima-della-correzione) con una partita Classica, Sintesi e prestito di 200.000 €. Per ciascun rimborso di 50.000, 150.000, 200.000 o 250.000 € confrontare la previsione con due chiusure consecutive, sia nella settimana del prestito sia una settimana dopo. Verificare anche la riapertura di un salvataggio, un secondo prestito e le richieste bloccate.

## Risultati sul motore

Il test nuovo riproduceva sei errori prima della correzione, anche nella stima sul debito invariato di 200.000 €. Il primo addebito è di 206 € e la stima successiva di 454 €. La stessa distinzione vale per il simulatore, la banca e il riepilogo dei costi.

| Rimborso richiesto | Addebiti se rimborsi subito | Addebiti se aspetti una settimana |
| --- | --- | --- |
| 50.000 € | 155 € poi 340 € | 340 € poi 340 € |
| 150.000 € | 52 € poi 113 € | 113 € poi 113 € |
| 200.000 € o 250.000 € | 0 € poi 0 € | 0 € poi 0 € |

Il secondo importo è una stima a condizioni invariate. Le entrate, la cassa e la reputazione alla chiusura possono farlo cambiare. Il gioco limita il rimborso a quanto dovuto anche nella prova da 250.000 €.

Le 14 prove di `scripts/ux84-finance.test.mjs` e le 8 di `scripts/ux83b-ops-research.test.mjs` sono passate. Coprono anche il costo di un secondo prestito, le offerte nei vecchi salvataggi, i due motivi di blocco di un acquisto e il premio di crescita. I testi dei livelli non promettono più sconti o aumenti di prezzo assenti dal motore. I premi effettivi restano invariati.

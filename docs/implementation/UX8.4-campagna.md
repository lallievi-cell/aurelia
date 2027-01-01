# UX8.4 · Capire le stelle e i traguardi

## Criteri prima della modifica

Ogni condizione deve dire cosa conta, quando si aggiorna e, per un obiettivo recente, quale intervallo considera. Verificare che scelta iniziale, obiettivi e consigli descrivano la stessa regola. Controllare in particolare i partecipanti ai corsi, il morale della squadra, i lotti interni, la puntualità e i conti. Mantenere compatibili salvataggi, identificativi, record, ricompense e requisiti di accesso. Verificare i casi limite con simulazioni mirate.

## Cosa spiega il gioco

- **Avvio.** Le due specializzazioni cambiano il ritmo della ricerca iniziale. Con Biologici puoi costruire lo Spogliatoio. Ogni difficoltà chiarisce cosa accade se la cassa resta negativa per più settimane di fila. Le tappe della guida, le stelle della singola partita e il record di carriera hanno etichette distinte.
- **L’officina.** Ogni lotto consegnato a un cliente conta una volta. Per la terza stella il pannello mostra quali coppie delle ultime quattro settimane sono in utile, in perdita o in pareggio. Per entrambe i ricavi da ordini, vendite e licenze devono superare le spese. Una parità vale zero.
- **Campus in crescita.** Una visita conta se include tempo di riposo. Il completamento del corso è per allievo. In coppia contano due allievi, con il tutor ne conta uno. Il morale medio include anche le persone senza reparto e viene arrotondato per difetto.
- **Fabbrica in fermento.** Una linea conta quando consegna un lotto per un cliente. Per la seconda stella almeno due linee devono consegnare almeno due lotti ciascuna nelle stesse quattro settimane. Se due o più lotti aspettano il controllo a fine settimana, il conteggio della coda riparte da zero.
- **18 traguardi aziendali.** Descrizioni verificate contro i criteri del catalogo. Per il bioreattore basta l’installazione. Per la prima approvazione vale anche l’autorità italiana. Gli obiettivi di cassa, valore e quota di mercato includono la soglia esatta. Bastano cinque terreni, incluso quello iniziale, anche sulla mappa da otto. Gli scarti per la classe Scala vengono contati sullo stesso processo, anche attraverso ordini diversi.

## Prove

I test in `scripts/ux84-campaign.test.mjs` controllano i valori limite dei traguardi, due allievi e tutor, morale di una persona senza reparto, pause di durata nulla, settimane in pareggio, consegne effettive e chiusura del campus. Si affiancano a `scripts/aurelia-scenarios.test.mjs` e `scripts/aurelia-career.test.mjs`. Nessun cambio al formato dei salvataggi o alle soglie della campagna.

## Una linea più veloce ritardava le stelle

In Campus in crescita il Filtro e la specializzazione Ritmo di squadra riducono il lavoro necessario. Sul seme 1, con il divano, la stessa selezione di contratti e la vecchia soglia per le pause facoltative, le stelle arrivavano alle settimane 50, 69 e 79. Anche dimezzare il vantaggio della specializzazione lasciava la terza stella alla 79. Mancava una pausa effettiva.

Una persona con tempo libero valuta ora la Sala relax se l’energia prevista a fine turno è sotto 75, la stessa soglia a cui termina il recupero. Restano necessari un posto disponibile, il tempo per andata e ritorno e un vantaggio energetico sufficiente. La pausa facoltativa usa solo il tempo avanzato dopo il lavoro. Una persona già a 75 o con turno pieno non entra in sala per generare una visita.

| Prima miglioria | Prima stella | Seconda | Terza |
| --- | ---: | ---: | ---: |
| Filtro in linea | 44 | 53 | 71 |
| Calibrazione della Bilancia | 23 | 38 | 44 |

Il test mantiene il limite originale di 75 turni per entrambi i percorsi. Quel limite ferma la simulazione di prova. Il giocatore può prendersi il tempo che preferisce. Il controllo dedicato in `scripts/aurelia-engine.test.mjs` confronta energia prevista di 74, di 75 e turno pieno. In UX8.5 verificare se i giocatori capiscono il motivo di una mancata visita e se la prima stella tarda troppo per chi ha scelto il Filtro.

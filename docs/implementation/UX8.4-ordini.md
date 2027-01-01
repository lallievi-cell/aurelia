# UX8.4 · Ordini e scorte

## Criteri di accettazione

- Per un ordine si leggono il lavoro rimasto, la scadenza, i motivi di attesa e l'azione utile. Le stime non promettono un risultato certo.
- La proposta di rinnovo distingue valore, stima dei costi e guadagno previsto. La penalità è indicata come eventuale quando dipende da un ritardo o da uno scarto.
- Le scorte disponibili si distinguono da quelle già ordinate. Prima di acquistare è chiaro cosa manca, quanto costa e quando arriva. I pulsanti bloccati indicano come proseguire.
- Verificare su partite di prova prenotazioni, acquisti e blocchi. Conservare percorsi e condizioni di gioco.

## Esiti

- Quando non ci sono lavori in corso, dopo la prima consegna, le offerte restano subito accessibili senza le quattro fasi vuote e il collegamento doppio alla ricevuta. La scheda con l’incasso resta disponibile. Il test di avvio apre l’offerta, firma e ricarica la partita.
- L’ordine prenotato resta sulla sua linea. Se non può partire, la scheda ne spiega il motivo. Per il rinnovo, compenso, costo stimato e guadagno tengono conto della linea prenotata. Con scorte insufficienti e acquisto automatico spento il guadagno resta indeterminato.
- Le merci in arrivo impegnano spazio. La disponibilità per iniziare distingue quello che hai già da quello che hai ordinato. Un acquisto immediato mostra la cassa residua.
- La penale per ritardo inizia la settimana dopo la scadenza. La prova confronta la previsione con l’addebito a fine turno in Classica, Sfida e Sandbox. Il premio di rinnovo è già incluso nel prezzo e la firma non genera incassi.

Prove ripetibili con `node --test scripts/ux84-orders.test.mjs scripts/ux84-economy.test.mjs` e `node scripts/ux83d1-orders.mjs test-results/ux84/ordini 390` con il gioco in esecuzione. [Misure del percorso](ux8/misure-ux84.csv).

# UX8.6 · Le voci di Radio campus

## Regole e prove previste

[PE11](UX8.0-persone.md) riproduce un annuncio di record in una Sala giochi senza arredi. La Radio deve poter raccontare chi ha giocato, chi ha fatto una pausa e quale cliente ha ricevuto un lotto. Serve un riscontro nel turno. Una sala costruita, una macchina installata o una scorta disponibile non dimostrano che qualcuno li abbia usati.

Conservare il canale facoltativo, gli identificativi degli annunci, la cadenza, i salvataggi e il valore casuale ricevuto. Nessuna nuova risorsa o ricompensa. Usare italiano breve e battute che restino vere anche senza attrezzature. Provare le sale vuote, ferme e senza corrente, il viaggio di due colleghi con ritorno, una pausa servita in Caffetteria, il laboratorio con sola autoverifica e il controllo rapido effettivo. Separare ordini dei clienti, scorte interne e vendite. Verificare che un vecchio resoconto non diventi una nuova notizia.

## Cosa sente il giocatore

Il [catalogo](../../src/tycoon/engine/campusAnnouncements.ts) conserva tutti i 22 annunci. Tredici dipendono da ciò che succede nel campus. Gli altri nove sono battute sulle piccole cose di tutti i giorni. La scelta dà precedenza ai fatti, esclude il testo appena letto e usa il valore casuale già calcolato dal turno. Il diario conserva l’annuncio completo anche se a schermo ha precedenza un imprevisto.

- **Sala giochi.** «Partita in Sala giochi per Sara e Marco. Chi chiede la rivincita?» Nella prova di settimana 10 entrambi raggiungono la sala e tornano al loro posto. Il registro conserva i nomi e il gioco usato. Non registra punteggi o vittorie.
- **Pause e recupero.** Una pausa caffè richiede una visita con riposo effettivo e servizio attivo. Il Centro benessere aspetta il termine della seduta.
- **Lavoro.** L’Officina cita chi ha eseguito l’intervento. Il laboratorio cita chi ha usato l’analizzatore rapido quando il resoconto lo identifica. Il Magazzino annuncia la quantità ricevuta solo dopo lo scarico riuscito.
- **Clienti.** «Accordo con Lumen · 1 lotto su 3. Il traguardo si avvicina.» La consegna deve appartenere a quell’accordo e compare una sola volta fra gli annunci possibili. Un ordine a pagamento differito può risultare consegnato. La Radio non promette l’incasso. I lotti destinati a scorta interna restano esclusi.
- **Decisioni aperte.** Prototipi e analisi di mercato richiedono risultati consultabili. Le notizie commerciali distinguono unità vendute e scorte esaurite. Il consiglio sui consumi usa il bilancio energetico effettivo.

## Una correzione emersa seguendo gli ordini

Prima della prova, una sola linea pilota di livello 1 bastava per firmare tre lotti standard con Siena Labs. La linea non poteva iniziarli. Con il reattore venduto si poteva ancora pagare l’incontro.

Ora proposta, preventivo e firma usano il livello compatibile con le attrezzature presenti. Se mancano, il pulsante indica cosa installare e la cassa resta invariata. Il livello riguarda le capacità della macchina. Personale, corrente, code e guasti possono ancora rallentare la consegna. L’ampliamento rende possibili nuovi ordini standard e conserva le condizioni già firmate, anche dopo la ricarica.

## Come ripetere le prove

Eseguire `node --test scripts/ux86-radio.test.mjs scripts/ux86-partners.test.mjs`. Le [14 prove della Radio](../../scripts/ux86-radio.test.mjs) coprono anche i turni senza corrente, i resoconti scaduti e il confronto fra simulazioni con e senza annuncio. Le [5 prove degli accordi](../../scripts/ux86-partners.test.mjs) seguono Siena Labs e Lumen fino alla consegna di tutti i lotti e verificano importi, potenziamento, coda su linea occupata e blocco della firma senza macchina. Sono prove del motore. La [prova degli avvisi simultanei](UX8.6-collisione.md) riguarda lo schermo e la riapertura del diario.

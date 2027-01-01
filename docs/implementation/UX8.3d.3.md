# UX8.3d.3 · Personale e turni

1 gennaio 2027 · [Casi PE03–05](UX8.3-verifica.md) · [Roadmap interfaccia](../ROADMAP_INTERFACCIA.md)

## Criteri prima della modifica

- **Posti.** Un incarico stabile deve entrare sia nella squadra di oggi sia in quella già programmata. Se un sostituto lascia libero il posto a chi ha prenotato il turno successivo, l’altro posto resta assegnabile. Distinguere le persone presenti dalle prenotazioni che impegnano davvero un posto in più. Verificare ingresso, rinnovo, annullamento, scadenza, rientro e caricamento.
- **Assunzione.** Con l’ultimo posto prenotato, impedire l’assegnazione al reparto. Lasciare la scelta di assumere in squadra senza incarico se la Direzione e la cassa lo consentono. Nella scheda della stanza, in Staff e nella selezione dei candidati usare la disponibilità effettiva. Provare una persona disponibile, un candidato, un candidato scaduto, fondi insufficienti e Direzione piena.
- **Congedo.** Prima della conferma indicare il reparto di origine, se vi rimane qualcuno e cosa succede all’attività in corso. Separare le spese già sostenute dalla liquidazione di due stipendi e dal saldo finale. Verificare Aula, qualifica, formazione a due, recupero, rientro, annullamento, reparto rimosso e assenza di incarico.
- **Salvataggi.** Per le nuove iscrizioni ricordare la spesa effettiva anche se cambia lo sconto. Se il salvataggio non contiene il prezzo, avvisare del mancato rimborso senza inventare una cifra. Nessuna modifica alle tariffe, al calendario dei turni o al formato degli slot.

## Tre decisioni nel gioco

### Posso assegnare Marta?

| Settimana 2 · Staff | Settimana 3 · Stanza |
| --- | --- |
| [![Un posto libero mentre Sara e Aldo si danno il cambio](ux8/ux83d3-seats.webp)](ux8/ux83d3-seats.webp) | [![Aldo e Marta nel Locale pilota](ux8/ux83d3-shift.webp)](ux8/ux83d3-shift.webp) |

Il Locale pilota ha due posti. Sara finisce il turno questa settimana. Aldo ha prenotato il prossimo. Prima della correzione, Staff contava due posti impegnati e nascondeva l’assegnazione di Marta. La stanza e il motore la permettevano. Ora si può assegnarla da entrambe le viste. Alla settimana 3 lavorano Aldo e Marta. Alla 4 finisce il turno di Aldo e Marta conserva il suo incarico. Verificata anche la settimana 5 dopo il salvataggio.

La [capienza del reparto](../../src/tycoon/model.ts) si calcola sottraendo dal totale il maggiore fra gli occupati attuali e i posti impegnati al cambio. Un rinnovo trattiene un posto anche la settimana successiva. Nella [lista dei posti](../../src/tycoon/engine/staffVacancies.ts) la riserva indica solo le prenotazioni che sottraggono altri posti. Quando una sola persona subentra a una sola collega, il messaggio le nomina entrambe. Il numero di persone assegnate resta separato da quelle già arrivate.

### Posso assumere Clara anche se il reparto è prenotato?

| Assunzione senza incarico | Congedo durante il corso |
| --- | --- |
| [![Clara può entrare in squadra per 26.000 €](ux8/ux83d3-offer.webp)](ux8/ux83d3-offer.webp) | [![Sara lascia il Locale pilota e interrompe la formazione](ux8/ux83d3-course.webp)](ux8/ux83d3-course.webp) |

Dal reparto si può aprire la [selezione del personale](../../src/components/atelier/RoomRecruitment.tsx). Se resta solo un posto prenotato si può assumere in squadra. Clara costa 26.000 €, guadagna 6.510 € a settimana e resta libera. La conferma riporta il saldo di 824.000 € su 850.000 € iniziali. La prenotazione di Aldo rimane valida. L’assunzione diretta con incarico si riattiva quando il posto torna disponibile. Se oggi manca personale e il prossimo turno è già al completo, [guida](../../src/tycoon/engine/guidance.ts) e [scheda Info](../../src/tycoon/engine/roomDiagnostics.ts) indicano quando è previsto il turno.

I [posti da coprire](../../src/tycoon/engine/recruitmentOverview.ts) tengono conto delle persone in squadra che si possono assegnare. Una persona già prenotata non copre anche un’altra offerta. La candidatura resta valida fino alla fine della settimana indicata. Un posto riservato non aggira i limiti di cassa e Direzione.

### Quanto costa congedare una persona?

| Recupero · 390 × 844 | Corso in coppia · 667 × 375 |
| --- | --- |
| [![Reparto QC e recupero di Marco](ux8/ux83d3-recovery.webp)](ux8/ux83d3-recovery.webp) | [![Anche Marco interrompe la lezione](ux8/ux83d3-pair.webp)](ux8/ux83d3-pair.webp) |

Il [riepilogo](../../src/tycoon/engine/staffDismissal.ts) indica il reparto lasciato e l’eventuale sostituto. Con Sara in formazione, la stanza interessata è il Locale pilota. Dei 18.900 € pagati per il corso non è previsto il rimborso. Confermare addebita 13.020 € di liquidazione, portando la cassa da 752.490 a 739.470 €. Per Marco il recupero di due settimane è costato 8.000 € e la liquidazione costa 14.700 €. Nel corso a due si legge il costo totale condiviso e il nome della seconda persona coinvolta. Annullando, il servizio prosegue con lo stesso saldo.

Il campo facoltativo `paid` segue l’iscrizione nel corso o nel recupero, anche dopo aver ricaricato. Per un corso condiviso entrambi i partecipanti riportano la stessa spesa complessiva, addebitata una sola volta. I salvataggi precedenti continuano ad aprirsi. A corso concluso il rientro è distinto dall’interruzione. [La conferma](../../src/components/atelier/StaffDecisions.tsx) non applica una scelta se la partita è cambiata nel frattempo.

## Verifiche ripetibili

- [15 test del motore](../../scripts/ux83d3-staff.test.mjs). Fra questi, 76 combinazioni di capienza, posti stabili, sostituti, rinnovi e ingressi. Per ogni combinazione si confrontano posto mostrato, assegnazione reale, assunzione diretta e organico dopo i due cambi successivi. Provato il rientro in Caffetteria di un operatore prestato al Locale pilota.
- [Interazioni Chromium](../../scripts/ux83d3-staff.mjs) su [partite preparate](../../scripts/ux83d3-fixture.mjs). Provati i comandi da Staff e Stanza, annullamento, conferma, salvataggio, caricamento e passaggio di settimana. Le immagini mostrano il gioco compilato. Restano aperti la verifica su telefono fisico e il confronto con nuovi giocatori.
- Con la build Pages in esecuzione su `http://127.0.0.1:8080/aurelia/` oppure su `AURELIA_TEST_URL`, eseguire dalla radice del progetto i comandi seguenti.

```sh
node --test scripts/ux83d3-staff.test.mjs
node scripts/ux83d3-staff.mjs test-results/ux83d3/mobile 390 empty relay course reserved recovery
node scripts/ux83d3-staff.mjs test-results/ux83d3/compact 320 course reserved
node scripts/ux83d3-staff.mjs test-results/ux83d3/landscape 667 pair reserved
node scripts/ux83d3-staff.mjs test-results/ux83d3/desktop 1280 room empty pair
node scripts/campus-staff.mjs test-results/ux83d3/personale 390
```

Dopo l’integrazione e la verifica di Pages, passare al [primo addebito dopo un rimborso](UX8.3-verifica.md) in UX8.4.

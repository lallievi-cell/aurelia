# M5b.1 · Rete campus e interventi coordinati

**Stato al 30 dicembre 2026** · Primo lavoro indipendente sul ramo `feat/m5b1-rete-interventi`. I due pianificatori e le prove isolate preparano l'integrazione. Non cambiano la partita, il catalogo o i salvataggi. Per collegarli al gioco serve una finestra concordata sui file condivisi indicati dal [protocollo Multi-AI](../PIANO_INTEGRAZIONE_V31.md#4-protocollo-multi-ai-e-matrice-di-proprietà-file).

## I4 · Come spendere la carica

Dopo Manutenzione e Riserva, 185.000 € e 20 punti. Il giocatore sceglie se tenere la carica per un solo reparto o lasciarla distribuire secondo le priorità già impostate. La seconda scelta può salvare più reparti oggi ed esaurire prima la riserva.

- Il Centro gestione energetica richiede un operatore tecnico presente, la Console di rete alimentata dalla rete ordinaria e il Ripartitore installato. Proposta di integrazione con ripartitore passivo e console a 1 kW. Il servizio si sospende se manca uno di questi requisiti. Rimane il bersaglio locale I3 anche a politica sospesa.
- In `powerReport`, usare `planCampusPower` di `engine/campusPower.ts` dopo aver raccolto la potenza e i soli carichi collegati, attivi e senza guasti. Passare le priorità del Quadro operativo, la carica e il limite di erogazione della sola Centralina attiva. Per il Centro usare l'indice della console, la presenza del ripartitore nella stessa stanza e la presenza effettiva del tecnico. Non chiamare `gearOn` durante il calcolo, perché dipende a sua volta da `powerReport`.
- Prima la rete, poi la riserva. Ogni macchina assorbe tutto il carico oppure resta spenta. I servizi facoltativi seguono tutti i carichi ordinari. Entro ciascun gruppo valgono ordine del Quadro, potenza decrescente e ordine stabile. Un carico troppo grande lascia la carica disponibile per il successivo.
- Il risultato contiene il rapporto compatibile con I3 e i kW erogati per reparto. Per più reparti il bersaglio singolo del rapporto vale `null`. La Planimetria elettrica mostra i destinatari, i flussi e il saldo. Addebitare una volta per settimana soltanto `reserveUsed` in `updatePowerReserve`. Restano i limiti I3, inclusa la ricarica solo da eccedenza e mai durante una scarica. Le anteprime non cambiano la carica.

## I5 · Quali guasti conviene unire

Dopo Manutenzione e Movimentazione, 95.000 € e 10 punti. Con Terminale manutenzioni attivo in Officina il giocatore può preferire due guasti vicini alla prima chiamata in coda. Un guasto isolato rischia di restare in attesa. La priorità esplicita alla prevenzione resta valida.

- In `workshopPlan` mantenere i controlli I2 su banco, personale, fondi e coda ordinata. Passare a `planMaintenanceTrip` di `engine/coordinatedMaintenance.ts` la coda I2, il tecnico, il prezzo dei ricambi e il tempo per intervento. Per l'anteprima considerare il prossimo turno intero, per l'esecuzione solo il tempo residuo dopo l'arrivo.
- Il programma cerca il giro più breve Officina → prima linea → seconda linea → Officina lungo porte e corridoi accessibili. A parità prevale l'ordine della coda. Occorrono due guasti distinti con più di un turno residuo, al massimo sei passi fra le soglie interne (valore proposto per `BALANCE`), un risparmio di viaggio reale e fondi per entrambi i ricambi. Nessuna interferenza sul ripristino gratuito o sulle ispezioni.
- Una singola uscita di due tappe impiega 8 passi di lavoro con carrello, 16 senza. Pagare entrambi i ricambi. Se la coppia non conviene o non è fattibile, resta la prima chiamata realizzabile I2. Posizionare il terminale su uno dei tre posti attuali è la prima proposta da provare, per rendere significativa la scelta fra carrello e sconto sui ricambi.
- In `maintainLines` registrare il percorso una sola volta con `recordStaffRestTrip`. Solo se accettato, addebitare il costo complessivo, registrare il tempo di servizio e chiudere le chiamate pianificate. Mostrare entrambe le tappe numerate nella vista percorsi e l'uscita sul Portachiavi interventi. Il piano non modifica lo stato.

## Verifiche e passaggio di consegne

Su base `59b70b1`, `node --test scripts/aurelia-network.test.mjs` ha superato 9 prove. Per l'energia abbiamo verificato 364 combinazioni di potenza, carica e limite di erogazione e 80 confronti con il rapporto I1/I3 del motore. Con porte e corridoi reali il giro ha richiesto 16 passi di viaggio più 8 di lavoro, contro 20 passi di viaggio con uscite separate. Su tre guasti il programma ha privilegiato la coppia con il percorso più breve. Abbiamo verificato anche perdita di alimentazione dei controlli, rimozione di un corridoio, carenza di tempo o fondi, ripristino gratuito e anteprime ripetute. Per riprodurre le verifiche di codice eseguire anche `npm run typecheck`.

Per completare il pacchetto servono ancora catalogo, prezzi dei beni e gestione settimanale, padronanze, attivazione persistente in uno o due tocchi e integrazione nel turno. Le partite precedenti partiranno con politiche disattivate. Conservare bersaglio e priorità anche quando il servizio è sospeso. Salvare solo la scelta e il resoconto del turno, ricalcolare i piani da stato e mappa. Provare acquisto, rimozione, riavvio e salvataggio senza doppi addebiti. Aggiornare conteggi, ingombri, anteprime, GDD, matrice e stato di sviluppo insieme alla grafica. Prima del rilascio verificare sul gioco completo i consumi e i ricambi, il percorso animato e i pannelli in Chromium desktop e mobile, oltre ai controlli richiesti dal protocollo.

## Consegna condivisa con B19 e G2

Riallineato il lavoro indipendente a B18 (`10845bc`). I test di percorso ed energia sono richiamati anche dalla suite campus usata in Engine e Pages. Il codice non acquisisce i file esclusivi. Prima di aprire l'integrazione confrontare la versione grafica più recente con main e dichiarare sulla PR i file riservati. Integrare in sequenza modello, controlli, scena e risorse generate. Non aggiornare i conteggi del catalogo finché gli acquisti non diventano disponibili.

| Proposta di ID | Destinazione | Verifiche per grafica e simulazione |
| --- | --- | --- |
| `rete-campus`, `interventi-coordinati` | Tecnologie I4 e I5 | Anteprime degli sblocchi, prerequisiti raggiungibili, padronanze con vantaggi distinti |
| `energycenter` | Centro gestione energetica | Prima prova 3×2, tre posti inclusa la futura opzione I6. Controllare porta, seduta, servizio e percorsi in quattro rotazioni |
| `console-rete`, `ripartitore` | Centro | Verificare anteprima vuota e arredata, flussi per destinatario, stato spento, pronto, in erogazione e bloccato |
| `terminale-manutenzioni` | Officina | Evitare sovrapposizioni con banco e carrello. Mostrare le due tappe sul percorso solo a piano fattibile |
| `planimetria-elettrica`, `portachiavi-interventi` | Supporti a parete | Nessun bonus o posto di lavoro occupato. Verificare anteprima, tap, corridoi e assenza di doppio acquisto |

Stime iniziali della matrice per la prova successiva. Centro 120.000 € e 4.000 €/settimana. Console 55.000 € e 1.100 €/settimana. Ripartitore e terminale 18.000 € e 350 €/settimana ciascuno. Supporti 1.500 € l'uno. Prima di fissare costi e potenza, confrontare con l'alternativa senza acquisto su campus con due o più linee. Con questo perimetro i totali previsti sono 31 stanze, 51 tecnologie, 102 attrezzature, 22 supporti e 34 decorazioni. Rigenerare e misurare gli ingombri sul modello finale.

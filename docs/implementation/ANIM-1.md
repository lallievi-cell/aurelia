# ANIM.1 · Personaggi e arredi del campus

L'obiettivo di questa prima revisione è eliminare i movimenti che spezzano subito l'illusione di un campus abitato. Il riferimento iniziale è la [scrivania della Direzione](ANIM-HQ.md). Le verifiche si concentrano su chi muove l'oggetto, dove appoggia le mani e come entra ed esce dallo spazio occupato.

![Mensa, area relax, aula, sala recupero, sala giochi e bar durante una partita locale](../art/anim-campus/campus.webp)

*Ritagli del campus in Chromium. La pausa permette di controllare l'appoggio e la posizione delle persone nelle sei stanze.*

## 1. Sedersi e ripartire

| Ambiente | Problema osservato | Modifica e prova |
| --- | --- | --- |
| Mensa | L'omino scivolava di lato verso una sedia immobile. Una scarpa entrava nella base del tavolo. | Quattro sedie indipendenti. La mano guida lo schienale, il corpo entra dal lato aperto e si avvicina al tavolo insieme alla sedia. Accorciati in Blender la base del tavolo e il bordo anteriore del cuscino. |
| Divano, poltrona e lettura | Le ginocchia iniziavano a piegarsi mentre il personaggio era ancora in avvicinamento. | L'ultimo passo e la discesa del bacino hanno tempi distinti. Le sedute fisse restano al loro posto. |
| Aula | Nei casi di prova due allievi saltavano alla sedia in un fotogramma. Una pianta automatica chiudeva il passaggio. | Accessi separati, rotazione, seduta, uscita e ripresa del tragitto. La pianta automatica viene omessa solo in caso di conflitto. Le decorazioni del giocatore restano intatte. |
| Sala recupero | Salto fino a 2,402 unità di scena tra lettino e percorso. | L'omino raggiunge il fronte libero, si siede e rifà il percorso prima di ripartire. |
| Colloqui e riunioni | Giacca dentro lo schienale e mani che attraversavano il bordo del tavolo. | Profilo dello schienale HR corretto in Blender. Ingresso laterale con mani raccolte prima di arrivare al piano. Verificati 252 fotogrammi del modello animato su due ingressi. |
| Sala giochi | Sul primo fotogramma da seduto la mano rimaneva indietro rispetto alla pedina. | Il contatto del braccio segue direttamente il movimento della seduta. Scarto massimo sulle quattro configurazioni B10 da 0,109 a 0,00383 unità locali. |

![Presa, arretramento, seduta, pasto, alzata e rientro della sedia](../art/anim-campus/mensa.webp)

*Studio della mensa in WebGL. I quattro posti condividono la stessa chiamata di disegno. Solo la matrice della sedia utilizzata viene aggiornata. Se il passaggio è occupato, la visita visiva può restare in piedi. La simulazione mantiene la prenotazione e la durata della pausa.*

## 2. Oggetti e azioni

- **Bar** · Una tazzina per servizio. La pressa si abbassa durante l'erogazione e il vassoio si muove per il ritiro al banco. Eliminati due salti di 0,371 unità nella consegna diretta e nel sorso in piedi. La tazza poggia sul bordo smaltato della macchina nel caso frontale verificato. L'interruzione riporta i meccanismi al punto iniziale.
- **Arredi manuali** · Cinque cassetti (stabilità, ricambi, dossier, farmacia e TMF), il coperchio del freezer campioni, il fascicolo dei colloqui e la penna negoziale non seguono più l'orologio della stanza. Restano fermi. Un futuro gesto di apertura richiederà una vera presa. Le prove misurano la posa chiusa e, per i componenti su guida, l'intera corsa prevista.
- **Spogliatoio** · Armadietto, erogatore divise e varco eseguono una sequenza all'attivazione autorizzata. Non ripetono il ciclo mentre la stanza resta attiva. Resta da sincronizzare la mano allo sportello.

## 3. Prove del 1 gennaio 2027

- Superati 592 test della suite grafica, 148 prove G2/G3, 667 test della suite del motore, verifiche G2.1 e G2.5 sui contatti e controllo di 139 ingombri. Superati TypeScript e build di sviluppo, produzione e Pages. Il comando di produzione ha saltato la migrazione in assenza di DATABASE_URL.
- B4–B7 in Chromium su desktop e mobile emulato, interruzione, ripresa e selezione delle stanze. La partita di prova B4 deve avere un cliente per mostrare la vendita. Nessuna modifica alle regole economiche.
- B9 su quattro combinazioni di arredi con 8, 7, 5 e 6 partecipanti. Verificati seduta e ritorno, quattro posti in mensa, cibo, bicchiere, libro, matita, pausa e selezione dell'aula. Dopo un arresto di Chromium sotto carico, le catture sono state completate in due sessioni. Tutte le asserzioni sono state rieseguite.
- Aula e recupero a 60 Hz simulati, 1.223 campioni per ciascuno di tre personaggi. Nel percorso completo lo spostamento massimo per fotogramma è 0,124. Spostamento nullo al ripristino in pausa. B10 su quattro orientamenti con sette partecipanti per prova e selezione della sala giochi.
- B19 sul campus a 1×, 2× e 4×, con cambi di velocità, pausa, movimento ridotto, sei ripristini e quattro interruzioni. Il banco stretto è coperto dalle prove del modulo. I controlli browser usano WebGL software e touch emulato. Non misurano la fluidità su un telefono fisico.

## 4. File e prossimi controlli

Il coordinamento è in `threeCampus.ts`. Sedie, tragitti e mani sono gestiti da `diningChair.ts`, `assignedSeat.ts`, `staffLeisure.ts`, `staffRoutine.ts`, `staffRig.ts` e `seatPerformance.ts`. Il bar usa `cafeGesture.ts` e `cafeVisit.ts`. Colloqui e riunioni usano `officeGuest.ts` e `staffServiceGesture.ts`. I modelli aggiornati derivano da `tools/blender/leisure.py` e `tools/blender/conversations.py`. Le regressioni principali sono in `b3-manual.test.mjs`, `b9-assigned-seat.test.mjs`, `b15-dining.test.mjs`, `b17-gestures.test.mjs` e nel gruppo B19.

La prossima verifica proposta riguarda le riprese ravvicinate di consegne, porte e oggetti portatili. Controllare anche l'ultimo istante di uscita degli ospiti, la transizione fra valigetta e mani libere e le corporature più larghe in spazi stretti. I test su traiettorie campione non garantiscono l'assenza di ogni contatto tra tessuto e imbottitura.

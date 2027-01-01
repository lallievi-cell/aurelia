# ANIM.2 · Passaggi, consegne e fine delle visite

## Criteri di accettazione

Il giocatore deve poter seguire un collo con lo sguardo dalla porta del magazzino al banco. La presa si interrompe al deposito. In assenza di un corriere o di una persona davanti al lettore, i meccanismi manuali rimangono a riposo. Il traffico rispetta la pausa, le svolte e le soglie. A fine appuntamento chi è seduto si rialza ed esce, anche se la scena viene ricostruita. Niente secondo attore per una persona appena assunta.

Si usano gli eventi già prodotti da Aurelia. Nessun nuovo pannello, comando, dato persistente o migrazione. Incassi, scorte, tempi e autorizzazioni restano al simulatore. Se cambia la geometria, il vecchio percorso perde validità. In movimento ridotto si evita la coreografia di uscita.

Le prove coprono contatto e rilascio, due ospiti, passaggio simultaneo in corridoio, variazioni di velocità, pausa, ricaricamento e cambio di destinazione. Il collaudo nel browser usa la build statica e partite locali.

![Consegna del collo e uscita di una candidata dopo il colloquio](../art/anim-passaggi/magazzino-hr.webp)

*Primi piani in Chromium con gli stessi modelli e lo stesso sistema di animazione della build Pages locale. Inquadratura ravvicinata di prova e cartellini di stanza nascosti per leggere le mani. Le immagini mostrano in sequenza arrivo, deposito, partenza, fine del colloquio, alzata e uscita laterale.*

## Cosa cambia nella scena

| Situazione | Difetto | Comportamento verificato |
| --- | --- | --- |
| Ricevimento | Il pacco era già sul banco mentre arrivava il corriere a mani vuote. Lo stesso evento poteva avviare anche un secondo scarico. | Il collo del banco viaggia tra le due mani durante il percorso. Il corriere si sposta verso i rulli, lo abbassa, lo lascia e torna al tastierino. Il lettore esegue un solo ciclo. Il transpallet resta disponibile per scarichi senza corriere. |
| Trasporto interno | Il carrello ruotava di colpo e poteva sovrapporsi a persone o ad altre spedizioni. Proseguiva anche in pausa. | Il veicolo prenota un passaggio libero, gira gradualmente restando sul tracciato e si ferma con il campus. Se la via resta occupata si mostra l'avviso alla destinazione. Gli addetti e gli ospiti hanno la precedenza. |
| Spogliatoio | Il programma della stanza bastava ad animare meccanismi che l'operatore non aveva raggiunto. | Il varco risponde alla corsia del lettore e alle autorizzazioni. Il kit si presenta solo dal fronte. L'anta manuale segue una mano sulla maniglia. Nel tragitto standard B3 la persona passa accanto agli arredi, che restano fermi. |
| Risorse umane e sala riunioni | Con la fine dell'appuntamento spariva anche l'ospite. Durante l'uscita il selezionatore poteva attraversarlo per raggiungere il posto di attesa. | L'ospite termina il movimento dalla posa corrente, si alza e ripassa dal lato libero. Il secondo candidato aspetta il proprio turno. Chi ha condotto l'incontro aspetta in postazione prima di riprendere la routine. |

## Riscontri riproducibili

- **Staff e candidati** · In quattro interruzioni B18, la distanza minima osservata tra ospite e personale durante l'uscita è passata da 0,037 nella prima prova a 1,248 unità di scena dopo la correzione. Tra i due candidati il minimo è 1,635. Nei 90 fotogrammi successivi all'uscita, il selezionatore riparte con uno spostamento massimo per fotogramma di 0,192 a 30 campioni al secondo.
- **Carrello** · Percorso reale Magazzino → Locale pilota con quattro passi. Il controllo B16 include pausa, partenza dopo un avanzamento manuale e velocità 1×, 2×, 4×. Nelle quattro riproduzioni la distanza campionata minima dal personale supera 1,82 unità. Le prove di modulo verificano anche due spedizioni opposte e un ostacolo permanente.
- **Mani** · Quattro orientamenti del banco con lo scheletro GLB. Le dita devono restare entro 0,02 unità locali dai punti di presa durante il trasporto. Il test esige un solo pacco e una sola scansione, anche dopo aver verificato il rilascio. La prova separata copre ricostruzione della scena, pausa e movimento ridotto.
- **Browser** · Build statica locale in Chromium, B16, B17 e B18. B17 anche in verticale 390 × 844. La prova di rifornimento parte dal menu Continua, avanza una settimana, segue la rotta, ruota la camera, apre entrambe le stanze e verifica le scorte dopo la ricarica su 390 × 844 e 1366 × 768. Il test usa la scheda Info attuale.

Per ripetere le verifiche, avviare la preview della build Pages locale. Impostare `AURELIA_TEST_URL` all'indirizzo della preview, ad esempio `http://127.0.0.1:8080/aurelia/`.

```sh
node --experimental-strip-types --test scripts/b3-access.test.mjs scripts/b16-transfers.test.mjs scripts/b17-parcel.test.mjs scripts/b18-turn.test.mjs
node --experimental-strip-types scripts/b16-campus.mjs test-results/anim2-b16 --audit
node --experimental-strip-types scripts/b17-campus.mjs test-results/anim2-b17 --audit
node --experimental-strip-types scripts/b17-campus.mjs test-results/anim2-mobile --mobile --audit
node --experimental-strip-types scripts/b18-campus.mjs test-results/anim2-b18 --audit
node scripts/aurelia-supply-smoke.mjs
```

## Confini della prova e prossima revisione

La collisione viene prevenuta sui percorsi già noti alla partenza. Un nuovo ordine nel mezzo della traversata può ancora richiedere un controllo. Un nuovo appuntamento sulla stessa postazione, un cambio di mappa o un ostacolo aggiunto invalidano il rientro. Con il gioco già in pausa non si avvia una nuova uscita. Un'uscita in corso si ferma e riprende. La verifica della maniglia usa il rig logico in posizioni di prova. Il tragitto predefinito non forza una deviazione per usarla.

Per **ANIM.3** provare su telefono fisico più corporature, oggetti personali e corridoi stretti. Includere il cambio di turno a metà consegna, un nuovo incarico all'uscita e il ritorno al campus dopo un cambio di schermata. Ripetere a 1×, 4× e in pausa.

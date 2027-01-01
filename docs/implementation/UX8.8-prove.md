# UX8.8 · Prove dei dilemmi nel tempo

## Criteri definiti prima del confronto

- Distinguere il campus appena aperto, la sola stanza vuota, la linea attrezzata senza ordini, la pausa dopo il primo incasso, la pausa dopo più consegne e la produzione continuativa. Seguire anche un’azienda che investe in Ricerca e tenta di vendere un prodotto proprio.
- Usare gli stessi nomi aziendali e gli stessi comandi prima e dopo. Osservare alla fine del turno lo stato del lavoro, le consegne effettive e le decisioni proposte. Tenere separati i casi in cui manca perfino il macchinario, quelli in cui manca un lotto in corso e gli inviti esterni che non segnalano problemi di un lotto.
- Controllare che sia possibile rispondere, che l’azienda avanzi e che i conti tornino. Distinguere il rischio di chiusura di un’azienda lasciata inattiva da una decisione che impedisce di proseguire.
- Riaprire le decisioni in sospeso. Non imporre un nuovo formato dei salvataggi o alterare la sequenza di gioco. Misurare frequenza e varietà, senza attribuire ai giocatori reali i tempi della simulazione.

## Riscontro su UX8.7

L’appunto sul lotto si riproduce. Con Aurelia 42 basta costruire il Locale pilota vuoto perché alla settimana 14 compaia «Guarnizione in sciopero». Con la linea attrezzata e nessun ordine compare alla 13. Completando il primo ordine alla settimana 4 e lasciando poi ferma la linea, il guasto arriva alla 15. Dopo cinque consegne, l’ultima alla 12, alla settimana 52 si possono incassare 220.000 € e registrare un lotto per l’ospedale pur senza avere un prodotto da spedire.

Su 36 guasti, **26** non hanno un lotto ancora in corso, compresi **6** casi senza neppure un reattore. Altri **2** hanno lavoro in corso ma non la fase e la macchina pertinenti. Quindi **28** segnalazioni sono incoerenti. Le **17** proposte di consegna urgente non hanno prodotto disponibile, l’accettazione non preleva nulla. Inoltre **42 acquisti su 66** superano lo spazio disponibile, 30 per il porto e 12 per l’asta. In **6** casi arriva una decisione assieme alla chiusura del campus.

## Confronto con UX8.8

I valori a sinistra si riferiscono a UX8.7, quelli a destra a UX8.8. Una sequenza è l’elenco ordinato degli eventi, a prescindere dalla settimana di uscita. Il totale conta una sola volta le sequenze condivise tra più profili. La colonna dei guasti include anche le segnalazioni corrette.

| Profilo, sei partite ciascuno | Turni | Dilemmi | Sequenze distinte | Guasti |
|---|---:|---:|---:|---:|
| Nuovo campus | 492 → 504 | 36 → 18 | 1 → 4 | 0 → 0 |
| Solo Locale pilota vuoto | 402 → 414 | 42 → 18 | 1 → 4 | 6 → 0 |
| Linea pronta senza ordini | 252 → 264 | 30 → 21 | 1 → 5 | 6 → 0 |
| Pausa dopo il primo incasso | 282 → 281 | 30 → 25 | 1 → 6 | 6 → 0 |
| Pausa dopo cinque consegne | 373 → 351 | 42 → 38 | 3 → 6 | 6 → 1 |
| Produzione continuativa | 624 → 624 | 74 → 74 | 6 → 6 | 6 → 6 |
| Carriera con Ricerca e lancio | 1.065 → 1.070 | 113 → 123 | 6 → 6 | 6 → 6 |
| **Totale** | **3.490 → 3.508** | **367 → 317** | **19 → 32** | **36 → 13** |

Nei 3.508 turni aggiornati **tutti i 13 guasti sono pertinenti**. L’unico del profilo con cinque consegne avviene prima della pausa, alla settimana 13 di Aurelia 190. L’ultima consegna arriva alla 18. Le sei richieste ospedaliere arrivano solo nella carriera avanzata. Tutti i 42 acquisti provati rispettano la capienza. Nessuna decisione alla chiusura. Le alternative accessibili provate dopo il caricamento passano da 710 a 619, tutte risolvibili. Fra due decisioni ci sono sempre almeno sette settimane.

I tipi osservati passano da 19 a 22. Tra i nuovi compaiono 15 ringraziamenti per consegne puntuali, 3 confronti dopo uno scarto e 2 inviti dopo l’approvazione. Gli altri cinque nuovi dilemmi non sono emersi spontaneamente in questi percorsi. Alcuni richiedono situazioni specifiche come il lavoro su più linee. Il campione non misura la probabilità di incontrare ciascun evento in tutta la campagna.

## Rischi di bilanciamento

- In produzione continuativa le sei partite completano 104 avanzamenti in entrambe le versioni. Il totale resta di 260 consegne ai clienti. La cassa mediana a fine turno passa da 2.572.773 € a 2.429.317 €. Il guasto, prima alla settimana 13 in tutte le partite, ora arriva alla 13 in tre casi, alla 19 in due e alla 37 in uno.
- Dopo cinque consegne seguite da inattività l’azienda dura 58–60 turni, prima 60–63. La nuova regola toglie l’incasso ospedaliero senza scorte. Cambiano anche le altre decisioni, quindi non si può attribuire l’intero divario a quel singolo intervento.
- Le sei carriere lanciano il prodotto in entrambe le versioni. Ogni carriera aggiornata copre da 172 a 184 turni. La cassa mediana finale passa da 13.545.555 € a 13.443.587 €. Il minimo di fine turno scende da 849.638 € a 606.556 €. Prima di ritoccare i costi vale la pena provare strategie con riserve inferiori e osservare giocatori reali.
- I confronti di [UX8.5](../../scripts/ux85-paired.mjs) e [UX8.7](../../scripts/ux87-market.mjs) verificano separatamente scorte alla chiusura del turno e consegna volontaria all’ospedale. Con Aurelia 42, sul primo prodotto, 16 unità iniziali più 96 prodotte coprono 42 vendite e 32 unità inviate all’ospedale. Restano 38 unità. Verificati anche secondo lancio e confronto con e senza premi.

## Come leggere la prova

Sette profili per sei aziende di nome Aurelia 42, 79, 116, 153, 190 e 227. Il gioco ricava il seme dal nome e dalla specializzazione. Tutte partono in Sintesi, difficoltà Standard, mappa estesa. Il confronto usa le stesse regole di gioco automatico. Se un evento cambia, possono cambiare anche i successivi ordini e i tempi di chiusura.

- I primi sei profili arrivano a 104 avanzamenti o alla chiusura per insolvenza. Quando si produce si sceglie la prima offerta Pilota fattibile, una commessa alla volta. Alle decisioni si dà la risposta disponibile con il minore costo iniziale. I profili in pausa lasciano deliberatamente correre le spese senza cercare nuovi clienti né chiedere prestiti.
- La carriera avanzata riprende la strategia di [UX8.5](../../scripts/ux85-paired.mjs). Due ordini al massimo, precedenza al margine, controfferta per trattenere lo scienziato. Dopo aver ottenuto il brevetto si riapre il salvataggio e si procede per altre 52 settimane con produzione interna.
- Il rapporto di fine turno identifica il lotto tramite commessa e numero progressivo. Il guasto richiede lavoro positivo in reazione sul reattore del lotto ancora aperto. È escluso un lotto già al controllo finale. La consegna urgente richiede almeno 32 unità dello stesso prodotto proprio. Si controllano il prelievo all’accettazione e la conservazione della scorta al rifiuto.
- Il controllo ricarica ogni scelta pendente e prova tutte le risposte accessibili su copie separate. Confronta la cassa con i possibili esiti mostrati e, per le risposte prive di rischio, gli effetti previsti con la ricevuta. Ripete il comando per escludere un doppio addebito e misura gli aumenti di scorta rispetto alla capienza. Controlla la quadratura del bilancio a ogni avanzamento.

## Riproduzione

Dalla radice del progetto con le dipendenze installate. La modalità breve usa solo Aurelia 42. Il confronto storico richiede un secondo worktree in `../ux87` a `0bb7f79`, identico al contenuto di `727f200`.

```sh
node scripts/ux88-playtest.mjs --quick
node scripts/ux85-paired.mjs --quick --lines --second
node scripts/ux87-market.mjs --quick
node scripts/ux88-playtest.mjs > /tmp/ux88-dopo.jsonl
prova="$PWD/scripts/ux88-playtest.mjs"
(cd ../ux87/scripts && node --input-type=module - --before < "$prova") > /tmp/ux88-prima.jsonl
```

Ogni riga descrive una partita. `events` conserva la successione dei dilemmi, `samples` le risposte provate, `supplies` le risposte che aumentano le scorte di materiali. Con `--before` le violazioni in `flags` si contano senza interrompere il confronto storico. Alcune descrivono lo stesso evento, per esempio un guasto senza lotto e senza macchina.

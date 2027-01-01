# ECO.1b · A chi diamo tempo?

## Specifica di gioco prima dello sviluppo

Ramo `feat/eco1b-scelte-campus` da ECO.1a `78c7c88`. Finestra gameplay. Il confronto di [ECO.1a](ECO.1a.md) lascia spesso la squadra di progetti inutilizzata per tutta la campagna. Serve una scelta prima delle tecnologie avanzate.

**Decisione.** Dopo la prima stella di Crescita e Fabbrica, la bacheca Contratti permette di dedicare tempo agli ordini regolari, alle urgenze oppure al prodotto proprio. La scelta è facoltativa. Sbloccarla già alla prima stella permette di usarla anche quando la seconda e la terza arrivano nello stesso turno. La prova comparativa parte dalla seconda come pianificato.

**Conseguenza visibile.** Mostrare prima della conferma quale cliente arriva prima, quale rischia di aspettare e quanto resta in cassa. Una linea può lavorare più in fretta ma i controlli, le persone e i materiali restano necessari. Ogni cambio verso una specializzazione comporta una spesa di personale e impegna la squadra per quattro turni. Nessun rinnovo automatico a pagamento. Si può tornare alla gestione normale o cambiare obiettivo mantenendo macchine, tecnologie e preparazione già acquisita.

**Limiti.** Nessun cambiamento automatico a offerte o contratti firmati, nessuna manipolazione delle durate richieste cambiando priorità, nessun bonus su clienti inventati, tempo a campus vuoto o conoscenza accumulabile senza limite. In Crescita il Laboratorio di ricerca costa 100.000 € e zero conoscenza. Prima di averlo, la produzione per clienti può preparare l’avvio di un progetto, senza sostituire personale, attrezzatura o finanziamento. Proteggere Officina, guida, Sandbox e salvataggi privi della scelta.

**Prova.** Confrontare priorità e cambi dopo dodici turni, gestione normale e risparmio su almeno venti mercati abbinati. Controllare puntualità, risultato operativo, riserva minima, attività delle linee, stelle, costo dell’attesa, studio reale, guasti, ricarica e ripristino. Conservare le sconfitte e documentare i casi non raggiungibili. Verificare a parte quanto lavoro delle persone è rappresentato fra due cambi di settimana, prima di modificare il tempo globale del gioco.

## Come si gioca

Riallineato al merge di [#360](https://github.com/lallievi-cell/aurelia/pull/360) in `afc0141`. Da Contratti → Offerte apri **Priorità del campus**. Il calendario si ferma mentre confronti le alternative. Chiudi con la croce o Esc per lasciare tutto com’è. I 18.000 € vengono contabilizzati alla conferma, una volta sola. Una priorità scelta a S109 si può cambiare a S113. Tornare a Equilibrio è gratuito. Per mantenere la scelta basta continuare a giocare.

![Confronto in Fabbrica con ordini di Siena Labs e Nara](eco1b/priorita.webp)

| Priorità | Vantaggio | A cosa rinunci |
|---|---|---|
| Equilibrio | Consegne ai ritmi consueti e nessun esborso | Nessuna accelerazione |
| Ordini regolari | Abituali e partner +8% in Crescita, +18% in Fabbrica. In Fabbrica +8% anche sugli altri ordini ordinari | Urgenze −20% anche per un partner |
| Urgenze | Ordini urgenti +32% | Altri ordini dei clienti −14% |
| Prodotto proprio | Scoperta e Selezione +30%, produzione interna +18%. Finché entrambe le fasi sono libere, ogni lotto per un cliente prepara il 5% della prossima Scoperta fino al 25% | Produzione per i clienti −12%, laboratorio e avvio restano a pagamento |

I valori esprimono velocità di lavoro. Un guadagno parziale può lasciare invariata la settimana di arrivo. Non saltano code, trasferimenti e controlli. Il confronto mostra al massimo due casi e segnala gli ordini firmati che peggiorano oltre scadenza. Per le offerte considera una firma alla volta e avverte del rischio di fermo escluso dalla stima. Le date offerte si calcolano a ritmo normale per evitare di ottenere più tempo rallentando apposta. Il confronto lascia intatti contratti e stato della partita.

Lo stato facoltativo `campusPriority` contiene la scelta, la settimana di inizio e da zero a cinque quote di preparazione. Una scelta mancante o invalida riparte da Equilibrio. Nessun addebito al caricamento. La preparazione si conserva cambiando strada, si somma una volta al credito della Lavagna e si consuma all’avvio di una Scoperta. I lotti interni e la guida non preparano il progetto. Le stanze senza lavoro non producono vantaggi.

## Cosa è cambiato dopo le prove

[Confronto delle tre tarature](eco1b/calibra.json). La prima versione premiava in entrambi i campus gli ordini ordinari dell’8% e quelli dei clienti abituali del 18%. In Crescita otteneva il miglior netto in 68 casi su 80. Eliminando soltanto il primo vantaggio si restava a 68. Con il solo 8% sui clienti che tornano si scende a 26. Il risultato mediano passa da 141.286 € in Equilibrio a 135.080 € in Regolari. Ordini in ritardo 16 su 477 contro 4 su 459. Parte del cambiamento dipende dalle firme, perché la strategia accetta 65 urgenze su 460 ordini anziché 143 su 482.

[160 posizioni e 1.760 percorsi](eco1b/carriere.json). Venti mercati, due indirizzi, Standard e Sfida, due campus. Ogni partita parte dalla prima registrazione con almeno due stelle. In cinque Fabbriche la terza arriva insieme alla seconda. Si prosegue per 24 settimane o fino al fallimento. Le undici condotte sono le quattro scelte mantenute, i sei cambi tra specializzazioni a metà percorso e una variante di Equilibrio che rimanda i potenziamenti continuando a lavorare. Si accettano i preventivi fattibili col margine maggiore per settimana. Dopo la prima decisione le offerte possono divergere. Il netto operativo toglie le spese correnti e la riorganizzazione, esclude premi e investimenti. Cassa minima, impegni e tempi delle linee sono nel file.

| Miglior netto fra le quattro scelte fisse sopravvissute | Equilibrio | Regolari | Urgenze | Prodotto | Pari merito |
|---|---:|---:|---:|---:|---:|
| Crescita | 37 | 26 | 12 | 3 | 2 |
| Fabbrica | 24 | 23 | 30 | 3 | 0 |

- **Il mercato cambia la risposta.** A parità di mercato, variando indirizzo o difficoltà si inverte il vantaggio fra Regolari e Urgenze in 16 mercati su 20 in Crescita e 16 su 16 interamente confrontabili in Fabbrica. Sul mercato 79, Sintesi Standard, vince Equilibrio in Crescita e Urgenze in Fabbrica. Con Biologici Standard vincono i Regolari in entrambi. I massimi di vittorie simultanee per netto, velocità della terza stella e puntualità sono 3 su 20 e 4 su 17 confrontabili. Il campione non dimostra l’assenza di una strategia dominante in altri percorsi.
- **Cambiare può valere la spesa.** Il migliore dei sei cambi batte tutte le scelte fisse in 17 casi su 80 e 36 su 76 con tutte le varianti completate. È un massimo calcolato a posteriori. In Fabbrica restano 14 insolvenze su 880 percorsi. La 227 Sintesi Standard fallisce in Equilibrio e sopravvive con le tre specializzazioni. Rimandare i potenziamenti batte tutte le scelte fisse in 2 casi su 76 e nessuno in Crescita.
- **Perché puntare al prodotto?** Nessuno degli 80 campus di Crescita nella prova dispone già di un laboratorio. In una prova separata in Fabbrica si prova ad avviare lo studio dopo sei turni, con laboratorio, costo di avvio e riserva. Scoperta completata per entrambe le strategie in 49 casi. In tutti e 49 il prodotto arriva prima. Mediane di 5 e 7 settimane dall’avvio, risparmio mediano per coppia di 3. La prova misura il lavoro iniziale, senza dimostrare il rendimento di una licenza finale.

## Casi da riprovare

Su 31 posizioni senza ordini in corso si firma un solo contratto per volta, ripartendo dallo stesso salvataggio. In 13 la specializzazione corrispondente a ciascuno dei due ordini è più veloce dell’altra su entrambi. In 12 l’inversione vale per il netto a settimana. In 7 Urgenze evita un ritardo rispetto a Regolari.

- **264, Sintesi Sfida, Crescita S44.** Nara chiede un lotto entro S46. In Equilibrio e Urgenze arriva a S46. Conviene tenere i 18.000 €. Regolari porta a S47 e a una penale di 45.579 €. Con Oster & Vale, invece, servono quattro settimane in Regolari e cinque in Urgenze.
- **338, Biologici Sfida, Fabbrica S134.** Lumen paga 325.149 € e riceve i lotti a S136 sia in Equilibrio sia in Regolari. Nara offre 416.249 € per due lotti entro S139. In Equilibrio la stima indica S137 ma la linea si guasta a S136. Tre turni fermi, consegna a S140, penale di 112.388 €. Con Urgenze si chiude a S136. Il guasto può comunque avvenire e il costo del cambio resta dovuto.
- **449, Biologici Standard, Crescita S44.** Con Regolari Siena richiede cinque settimane e Quill cinque. Con Urgenze Siena ne richiede sei e Quill tre, evitando una penale di 35.215 €.

## Quanto tempo si vede lavorare la squadra?

[Animazioni](eco1b/animazioni.json). Chromium, scena ANIM.4, 17 settimane di tre partite, avanzamento controllato del ciclo delle pose a 30 campioni al secondo. A 10 secondi due scambi su tre si concludono. A S41 si vedono circa 0,27 secondi di un finale che ne richiede 1,2. A 12 secondi i tre scambi si completano, quello di S41 fra 10,1 e 11,3. A 20 secondi due sequenze ripartono e restano troncate. Sull’Impianto a S80 il tragitto occupa circa 6,2 secondi su 10 e 7,13 su 12. Restano 3,8 e 4,87 secondi di lavoro.

La durata non risolve tutti i salti. Solo 13 delle 53 voci del registro coincidono con addetto e fase ancora in corso a fine turno. Le altre possono aver lasciato tracce sugli strumenti o nel trasporto. Non corrispondono a 40 animazioni certamente assenti. Coordinare con grafica una breve sequenza per le azioni concluse fra due aggiornamenti. Verificare anche la leggibilità dal punto di vista del giocatore.

Restano **10, 5 e 2,5 secondi** a 1×, 2× e 4× sul sito. Una settimana di 12 secondi aggiungerebbe 1 minuto e 44 secondi ogni 52 turni a 1×. È il candidato da provare su telefono. Il test delle pose non misura i fotogrammi reali, la lettura delle offerte o la preferenza dei giocatori. Per il confronto partire a S40, inquadrare il Locale pilota, avviare a 1× e seguire Marco e Sara a S41 senza premere Avanza.

## Resta da bilanciare

Con tutte le scelte fisse si arriva alla terza stella di Crescita in 80 partite su 80. In Equilibrio 17 chiudono i 24 turni con un risultato operativo negativo. Una [seconda prova con la condotta storica](eco1b/stelle.json) osserva il momento della stella. In 21 su 80 il netto delle ultime quattro settimane è negativo, con cassa positiva. Richiedere risultato positivo e riserva per due settimane ritarderebbe quelle stelle da uno a quattro turni, mediana due. In Fabbrica 72 ottengono la stella entro la finestra, tutte in attivo e tre con riserva insufficiente. Sette restano aperte e una fallisce. La riserva escluderebbe un altro caso entro la finestra.

### Il risultato alla stella anticipa quello successivo?

[Altre 24 settimane in Crescita](eco1b/dopo-stella.json), con la stessa condotta storica e le stesse 80 terze stelle. Il confronto parte dal primo turno successivo al premio. Contiamo i ricavi operativi meno le spese, escludendo il premio. Le due finestre non si sovrappongono.

| Ultime quattro settimane alla stella | Posizioni | 24 settimane successive in attivo | 24 settimane successive in perdita |
|---|---:|---:|---:|
| In perdita | 21 | 18 | 3 |
| In attivo | 59 | 43 | 16 |

Un requisito di utile positivo bloccherebbe temporaneamente 18 campus che poi chiudono in attivo e lascerebbe passare 16 dei 19 che poi chiudono in perdita. Nel mercato 79, Biologici Standard, il risultato passa da −3.652 € nei quattro turni a +484.643 € nei 24 successivi. Nel 671, Sintesi Standard, passa da +18.069 € a −306.152 €. Le finestre hanno lunghezze diverse. Il confronto riguarda il segno del risultato. Il campione non è omogeneo per difficoltà, con 19 casi inizialmente negativi in Standard e due in Sfida. Questi dati non dimostrano che sia meglio perdere denaro.

**ECO.1c.** Scartare il solo saldo degli ultimi quattro turni come requisito. Confrontare invece percorsi con pagamenti distanti, guasti, recuperi e periodi senza lavoro. Conservare le stelle ottenute. Nessun aumento del prezzo delle tecnologie. Resta da misurare quanto frutta accumulare conoscenza per fare molti acquisti insieme. [Programma di verifica](../ROADMAP_GAMEPLAY_V32.md#eco1--il-costo-di-cambiare-strada).

## Riproduzione

I comandi completi sono nelle prime righe degli script [posizioni](../../scripts/eco1b-fixture.mjs), [carriere](../../scripts/eco1b-carriere.mjs), [tarature](../../scripts/eco1b-calibra.mjs), [stelle](../../scripts/eco1b-stelle.mjs), [animazioni](../../scripts/eco1b-animation.mjs) e [interfaccia](../../scripts/eco1b-browser.mjs). Per il solo caso 338, da radice del repository con dipendenze installate, usare una cartella temporanea.

```sh
dir=$(mktemp -d)
node scripts/eco1b-fixture.mjs "$dir" 35 80
node scripts/eco1b-carriere.mjs contrasts "$dir" 35
node --test scripts/eco1b-priority.test.mjs
```

Per la verifica dopo la stella, su tutte le posizioni, rieseguire con una cartella completa.

```sh
node scripts/eco1b-fixture.mjs "$dir"
node scripts/eco1b-stelle.mjs "$dir" --follow
```

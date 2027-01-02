# WORLD.4b · Primo inverno senza prestiti

## Domanda e regole prima della prova

Mi conviene comprare il materiale base adesso o lasciare in cassa il denaro necessario a far lavorare le linee? Il giocatore può vedere la cassa, lo spazio in magazzino, gli ordini già firmati e la disponibilità delle linee. Può aspettare, acquistare la scorta proposta o spendere molto di più in Materiali. L’eventuale interruzione si vede nelle code e nei ritardi. Questa è una prova delle regole esistenti con soli comandi del giocatore, senza modifiche all’interfaccia o al salvataggio. La nuova opzione stagionale resta inattiva per isolare il confronto sul magazzino.

Primo inverno, una o due linee, niente prestiti, ricapitalizzazione o salvataggi finanziari. Confrontare le scelte sulla medesima partita, annotando anche i casi di importo non accessibile e gli eventuali fallimenti. Verificare l’assenza di errori contabili, il ricaricamento al picco, le scorte, la cassa minima, il margine, le consegne e i lavori in attesa a S60 e S68. Se serve variare la cassa in modo artificiale, distinguere il test di stress dalle partite normali.

## Cosa succede al primo inverno

**La stessa scorta può salvare denaro o bloccare il campus.** Nel mercato 153 di Sintesi in Sfida, dopo l’apertura della seconda linea restano 288.786 €. Siena Labs aspetta un lotto entro S41, Lumen ne aspetta due entro S48. Riempire il magazzino con 37 unità costa 288.600 €. Con i 186 € rimasti si riescono ancora a finire alcuni lavori, poi il campus chiude a S44 con 35 unità inutilizzate. Con la scorta da sei o il solo riordino automatico si arriva a S68 con 1.832.789 €.

Nel mercato 597, sempre in Sfida, restano solo 88.111 € dopo l’espansione. Acquistare le undici unità che ci si può permettere lascia 2.311 €, ma le consegne arrivano in tempo per sostenere l’attività. A S68 in cassa ci sono 8.190 € in più rispetto all’automatico. È rischioso usare la soglia di una settimana di costi fissi per vietare gli acquisti. È un buon motivo per mostrare il denaro residuo e quanto costa tenere aperto il campus.

## Come sono ottenute le partenze

[Script riproducibile](../../../scripts/world4b-liquidita.mjs) · [Risultati completi](liquidita.json) · [Primo confronto con ordini brevi](../world4a/economia.md)

Le prove partono da una nuova partita con le azioni disponibili al giocatore. **Nessuna risorsa, disponibilità di candidati o data di consegna è stata modificata.** Si usano i 20 mercati del [campione M5b.3a](../m5b3a/economia.json), cinque per combinazione di Sintesi o Biologici e Standard o Sfida. Otto inverni sono miti e dodici rigidi. Si rinuncia volontariamente ai prestiti e alla ricapitalizzazione anche in difficoltà. La banca nel gioco resta disponibile.

- Da Classica si parte con il locale pilota e i controlli. Dopo il primo incasso si migliora la velocità. Si sviluppano servizi, laboratorio di ricerca e Classe C, migliorando sia la produzione sia i controlli. Da S8 si assume un secondo operatore alla prima occasione per preparare l’espansione.
- A S38 si conservano tutte le offerte e le promesse. Ogni campus prosegue sulla linea pilota. Chi ha almeno 1.028.000 € può anche ripartire dallo stesso salvataggio, comprare il terreno, collegare lo spogliatoio e l’impianto, attrezzarli e assegnare il secondo operatore. Il gioco restituisce 50.000 € con il traguardo. Il costo netto è quindi 978.000 €. Il premio arriva dopo l’acquisto. Sette campus non hanno il denaro per completare tutto in quel momento. L’espansione è possibile per dieci Standard e tre Sfida, con sei inverni miti e sette rigidi.
- Anche i campus che rimandano l’apertura sostengono lo stipendio dell’operatore già assunto. I costi fissi stimati sono 83.363 € a settimana con una linea, 116.163 € dopo il raddoppio. Il confronto riguarda quindi chi ha già assunto.
- Si accettano fino a due ordini simultanei, privilegiando il margine stimato e ricontrollando la fattibilità dopo ogni firma. Si accettano anche ordini a rischio di ritardo. I dilemmi seguono una regola stabile che privilegia la controfferta disponibile, altrimenti l’opzione a minor costo. In caso di insolvenza la prova finisce lì. La partita si salva e riapre a S54 se è ancora attiva.
- Qui si lavora per i clienti, senza prodotti propri. Le richieste perse per esaurimento del prodotto non sono pertanto applicabili. Non si considerano vendite perse le offerte lasciate scadere. Le decisioni dopo S38 possono far divergere ordini, eventi e premi.

## Quattro decisioni sulla stessa partita

| Decisione     | Acquisto del materiale base                                                                            | Obiettivo                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Automatico    | Nessun anticipo                                                                                        | Conservare la cassa                                                  |
| Sei a S38     | Sei unità per 46.800 € dalla scheda dell’inverno                                                       | Proteggere i prossimi lotti                                          |
| Massimo a S38 | Fino a 37 unità, limitate dalla cassa                                                                  | Evitare molti acquisti cari, rischiando di non poter pagare il resto |
| Attesa a S42  | Se il prezzo è ancora vantaggioso, acquistare il massimo lasciando almeno due settimane di costi fissi | Usare le ultime informazioni prima del rincaro                       |

Il riordino automatico rimane sempre attivo. La regola delle due settimane è una scelta di prova, non un vincolo del gioco. Sono simulati 80 percorsi con una linea e 52 con due. I confronti con l’automatico usano il medesimo mercato e lo stesso numero di linee.

## Come leggere i risultati

Tutti gli importi sono in euro, arrotondati all’intero più vicino. S60 e S68 indicano la cassa alla chiusura delle rispettive settimane. La cassa minima include il saldo subito dopo l’acquisto e prima di ogni avanzamento, oltre alle chiusure settimanali. Le variazioni sono calcolate per ogni coppia rispetto all’automatico, poi riassunte con la mediana. Le altre colonne mostrano mediane indipendenti. Il numero di sopravvissuti è un conteggio. Dove ci sono fallimenti si considerano soltanto i sopravvissuti nelle mediane e si riportano le chiusure a parte.

Nel secondo prospetto di ciascun gruppo, acquisti, margine operativo, penali e lotti si riferiscono al periodo S39–68, inclusa la scorta comprata all’avviso. Il margine somma gli incassi ordinari e sottrae le spese registrate, compreso il materiale acquistato ma ancora inutilizzato. Esclude investimenti e premi. La scorta residua di materiale base è valorizzata a 7.800 € per unità a entrambe le date. Non è denaro disponibile. I lotti in ritardo sono contati alla consegna. Le penali possono avere una data diversa.

### Una linea

| Strategia     |       S60 |       S68 | Cassa minima | Variazione S60 | Variazione S68 | Attivi a S68 |
| ------------- | --------: | --------: | -----------: | -------------: | -------------: | -----------: |
| Automatico    | 1.246.663 | 1.526.863 |    1.108.489 |              0 |              0 |        20/20 |
| Sei a S38     | 1.250.758 | 1.526.863 |    1.089.683 |          5.460 |          5.460 |        20/20 |
| Massimo a S38 | 1.157.225 | 1.516.219 |      923.099 |        −83.675 |        −14.865 |        20/20 |
| Attesa a S42  | 1.122.125 | 1.469.419 |      993.904 |       −112.515 |        −37.440 |        20/20 |

| Strategia     | Materiali |  Margine | Penali | Lotti | In ritardo | Scorta S60 | Scorta S68 |
| ------------- | --------: | -------: | -----: | ----: | ---------: | ---------: | ---------: |
| Automatico    |   339.115 |  −43.567 | 55.118 |    16 |          1 |          0 |          0 |
| Sei a S38     |   334.880 |  −42.007 | 55.118 |    16 |          1 |          0 |          0 |
| Massimo a S38 |   357.760 | −101.863 | 55.118 |    16 |          1 |    124.800 |     54.600 |
| Attesa a S42  |   392.295 | −130.545 | 55.118 |    16 |          1 |    156.000 |     78.000 |

### Due linee

| Strategia     |       S60 |       S68 | Cassa minima | Variazione S60 | Variazione S68 | Attivi a S68 |
| ------------- | --------: | --------: | -----------: | -------------: | -------------: | -----------: |
| Automatico    | 1.809.013 | 2.418.667 |      372.633 |              0 |              0 |        13/13 |
| Sei a S38     | 1.809.013 | 2.418.667 |      337.068 |              0 |              0 |        13/13 |
| Massimo a S38 | 1.907.079 | 2.503.516 |      168.209 |         61.035 |         56.480 |        10/13 |
| Attesa a S42  | 1.835.884 | 2.489.762 |      315.048 |         39.780 |         65.520 |        13/13 |

| Strategia     | Materiali |   Margine | Penali | Lotti | In ritardo | Scorta S60 | Scorta S68 |
| ------------- | --------: | --------: | -----: | ----: | ---------: | ---------: | ---------: |
| Automatico    |   640.160 | 1.497.350 | 44.974 |    30 |          1 |          0 |          0 |
| Sei a S38     |   640.160 | 1.497.350 | 44.974 |    30 |          1 |          0 |          0 |
| Massimo a S38 |   583.535 | 1.561.737 | 41.849 |    30 |          1 |          0 |          0 |
| Attesa a S42  |   578.540 | 1.550.390 | 44.974 |    30 |          1 |     15.600 |          0 |

## Che cosa cambia la scelta

- **Conta il ritmo delle linee.** Comprando sei unità a S38 con una linea si ha più denaro a S68 in tredici mercati e uguale negli altri sette. Con due linee a fine S42 la scorta da sei è già esaurita in tutte le partite. In dodici mercati su tredici il saldo finale è uguale a quello del riordino automatico. Nel 412 si risparmiano 4.290 € perché un altro rincaro è già intervenuto prima di S43.
- **Conta il momento.** Aspettando S42 su una linea si evita l’acquisto per un prezzo già alto sei volte. Negli altri quattordici casi si chiude S68 con meno denaro disponibile, ma con una parte del materiale ancora in magazzino. Su due linee si evita l’acquisto due volte per il prezzo già alto. Negli altri undici casi si arriva a S68 con più denaro e nessuno chiude per insolvenza. Nel mercato 153 cambiare il momento dell’acquisto permette di pagare tutte e 37 le unità a S42, arrivando a S68 con 75.270 € in più rispetto all’automatico.
- **Il massimo immediato espone al fallimento.** Sulla seconda linea chiudono il 79 a S42 e il 153 e il 338 a S44. Restano inutilizzate rispettivamente 37, 35 e 37 unità. Tutti e tre gli stessi campus sopravvivono con il riordino automatico, con sei unità o con l’attesa. I dieci sopravvissuti alla spesa massima arrivano tutti a S68 con più denaro che nel proprio confronto automatico. Il vantaggio mediano di 56.480 € riguarda solo questi dieci.
- **Cassa e margine danno indicazioni diverse.** Con una linea e il solo riordino automatico undici campus su venti hanno un margine negativo a S68 pur rimanendo aperti. Incidono i costi della preparazione al raddoppio e gli eventuali premi che alimentano la cassa. Il materiale inutilizzato non è una perdita definitiva. Valorizzando anche la differenza delle scorte a 7.800 € per unità, il confronto sulla sola spesa dei materiali tra massimo immediato e automatico con una linea a S68 passa da −18.915 € a +38.220 € mediani. Le differenze in cassa comprendono anche ricavi ed eventi.
- **Il raddoppio ha un ritorno variabile.** Sui tredici mercati che possono sostenerlo, con solo riordino automatico l’apertura lascia più cassa in undici a S60 e dodici a S68. A S68 la differenza mediana è +513.332 € e il mercato 412 è ancora sotto di 43.861 €. Le due linee producono contemporaneamente per quindici settimane mediane entro S68. Con una linea la mediana degli ordini in coda è uno a entrambe le date, con due è zero. La mediana dei lotti ancora da completare passa da 3 a 2,5 con una linea e resta 2 con due. Il recupero mediano di cassa fra S60 e S68 è di 231.722 € e 524.934 € rispettivamente.

La dimensione del campione e la scelta di tenere sempre fino a due ordini aperti limitano il confronto. In particolare, solo tre partenze Sfida raggiungono il capitale necessario al raddoppio. La prova suggerisce di far leggere la cassa residua e il carico delle linee prima dell’acquisto. Rimane utile poter scegliere liberamente la quantità. Il limite di credito qui esaminato è zero per scelta del giocatore.

## Verifica

Dalla radice del repository, con le dipendenze installate.

```sh
node scripts/world4b-liquidita.mjs > /tmp/liquidita.json
cmp /tmp/liquidita.json docs/implementation/world4b/liquidita.json
```

Nel JSON, `single` e `dual` identificano le capacità. `dual` è nullo quando il capitale iniziale non basta. `auto`, `six`, `max` e `wait` seguono l’ordine delle righe dei prospetti. `s60` e `s68` sono rilevati subito dopo la chiusura, prima di compiere una nuova scelta. Per le cessazioni si usa `closed` con la settimana effettiva. `red` conta le chiusure con cassa negativa. `firstRecovery` è la prima chiusura da S43 con almeno la cassa disponibile a S38 prima dell’acquisto, dopo l’eventuale espansione. Non garantisce che il saldo resti sopra quella soglia. `parallel` conta le settimane di lavorazione simultanea sulle due linee, escluso il rilascio. `queued` conta gli ordini in attesa, `remaining` i lotti ancora dovuti.

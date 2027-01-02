# Quanto margine resta sulle consegne?

[Verifica economica di Q3](economia.md) · [Risultati](pressione.json) · 2 gennaio 2027

**Terrei le scadenze attuali.** A parità di apertura, un solo analista consegna in ritardo 1 ordine su 92 nella gestione ordinaria, 3 su 84 con scorte limitate, 4 su 85 con un turno di assenza ogni sei e 3 su 77 combinando le due difficoltà. Il margine mediano sugli ordini grandi scende da sei a quattro settimane. Le scorte riducono anche il numero di ordini che si riescono a firmare. Sommare le difficoltà non somma automaticamente i ritardi.

Questa è una **verifica parziale** sui primi quattro mercati dello studio economico, uno per combinazione di difficoltà e indirizzo. Si ripetono le stesse aperture e si verificano lotti, ordini e ritardi di riferimento mercato per mercato. Il dato storico di 2 ritardi su 453 riguarda tutti e venti i mercati. Il sottogruppo non consente di concludere che Sfida sia più facile di Standard.

## Quante offerte arrivano alla firma?

Ogni riga somma gli stessi quattro mercati. Le offerte mai esaminate comprendono quelle lasciate indietro dopo avere già raggiunto il limite di tre ordini con proposte più interessanti. Fra le offerte esaminate e mai firmate, l'ultima colonna distingue quelle ancora disponibili a fine prova.

| Un analista | Viste | Mai esaminate | Firmate | Bloccate e mai firmate | Di cui ancora disponibili |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gestione ordinaria | 157 | 62 | 95 | 0 | 0 |
| Solo scorte limitate | 190 | 70 | 87 | 33 | 2 |
| Solo interruzioni | 153 | 67 | 86 | 0 | 0 |
| Entrambi i vincoli | 162 | 61 | 80 | 21 | 1 |

Con il riordino manuale, 54 controlli hanno trovato materiali insufficienti. Si tratta di verifiche ripetibili, 17 offerte bloccate almeno una volta sono state poi firmate. Nell'apertura ordinaria nessuna offerta è stata respinta per fattibilità. Il primo filtro è il tetto di tre ordini.

Ogni variante eredita sette ordini. Nel caso ordinario si chiudono 92 ordini, di cui 85 nuovi. L'unico ritardo è su un ordine già firmato all'apertura. Fra le 95 nuove firme la stima iniziale segnala un possibile ritardo e due scadenze senza margine. Il primo ordine è ancora aperto alla fine della prova. Con le sole interruzioni, su 78 nuovi ordini conclusi tre sono in ritardo. Uno dei tre aveva un avviso alla firma, gli altri due avevano margine previsto.

## Dove si accumulano i ritardi?

Le frazioni riportano ritardi su ordini conclusi. Il margine mediano è in settimane. Ogni riga usa i due mercati della difficoltà indicata. Il trattino indica che manca un caso osservato.

| Difficoltà | Un analista | Tutti | Margine | Grandi | Margine | Urgenti | Margine |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Standard | Gestione ordinaria | 1/46 | 5 | 0/33 | 6 | 1/4 | 2,5 |
| Standard | Solo scorte limitate | 2/42 | 4 | 0/19 | 4 | 1/1 | -3 |
| Standard | Solo interruzioni | 4/43 | 4 | 2/23 | 4 | 2/8 | 1 |
| Standard | Entrambi i vincoli | 3/37 | 4 | 1/23 | 4 | 1/1 | -3 |
| Sfida | Gestione ordinaria | 0/46 | 5 | 0/26 | 5,5 | — | — |
| Sfida | Solo scorte limitate | 1/42 | 4,5 | 1/19 | 4 | — | — |
| Sfida | Solo interruzioni | 0/42 | 4 | 0/23 | 4 | 0/2 | 3 |
| Sfida | Entrambi i vincoli | 0/40 | 4 | 0/19 | 4 | — | — |

Le nuove offerte **non possono essere contemporaneamente urgenti e da tre o più lotti**. In [pushOffer](../../../src/tycoon/model.ts) dopo la prima consegna, il tiro sopra 0,42 può produrre un'urgenza. Sopra 0,70 prevale il lavoro specialistico se idoneo. Un urgente ha un lotto, due soltanto con tiro sopra 0,75 quando non prevale lo specialistico. I [termini dei clienti](../../../src/tycoon/engine/clientOffers.ts) che portano a tre lotti valgono per ordini ordinari. Anche l'espansione di Nara è ordinaria. Il caso da misurare è un urgente che arriva mentre è già in lavorazione una grande fornitura.

### Se si dà la precedenza agli urgenti

La priorità assegnata agli specialistici lascia solo quattro urgenze concluse nella gestione ordinaria. Abbiamo quindi ripetuto la prova con un analista e riordino automatico, esaminando per primi gli urgenti a ogni nuova firma. Tutte le altre priorità restano uguali.

| Priorità alle urgenze | Urgenti in ritardo in Standard | Urgenti in ritardo in Sfida | Ritardi fra gli urgenti | Ritardi su tutti gli ordini |
| --- | ---: | ---: | ---: | ---: |
| Senza assenze indotte | 1/13 | 1/12 | 2/25 | 2/100 |
| Con le otto assenze | 1/19 | 4/18 | 5/37 | 9/95 |

In entrambi i percorsi il margine mediano degli urgenti è di due settimane. Con le assenze, un urgente chiude esattamente alla scadenza e dodici con una sola settimana di anticipo. Questo è il punto da approfondire su più mercati prima di accorciare i tempi. Si tratta di portafogli diversi, quindi il confronto non misura l'effetto di una singola assenza sul medesimo ordine.

## Se si verificano entrambi i problemi, a cosa serve un secondo analista?

Scorte contingentate e otto turni di assenza del primo analista. Il secondo viene assunto al momento della scelta, prima dei tempi di attivazione della sala. La colonna «Sul filo» conta chi consegna esattamente alla scadenza.

| Configurazione | Lotti | Standard | Sfida | Ritardi totali | Sul filo | Aperti a fine prova |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Un solo analista | 198 | 3/37 | 0/40 | 3/77 | 4 | 10 |
| Laboratorio ampliato | 206 | 1/41 | 2/44 | 3/85 | 1 | 11 |
| Due laboratori | 203 | 2/42 | 0/42 | 2/84 | 3 | 11 |
| Sala con Stazione | 200 | 2/41 | 2/38 | 4/79 | 1 | 11 |
| Sala con Stazione e Banco | 203 | 2/42 | 1/41 | 3/83 | 2 | 9 |

Con entrambi i vincoli le quattro alternative con un secondo analista chiudono da due a otto ordini in più del laboratorio iniziale. I ritardi oscillano fra due e quattro. Per decidere un investimento resta utile la [prova economica su 20 mercati](economia.md). Qui il numero di ritardi è troppo piccolo per classificare le alternative.

## Come si legge la prova

- Le offerte sono quelle di livello Pilota e Standard. Le difficoltà sono Standard e Sfida. Ogni azienda ha due linee e il primo laboratorio già avviati. L'arrivo del candidato analista determina la settimana comune di partenza delle alternative. La prova dura 52 settimane da quel momento. Quattro mercati e dieci strategie per 2.080 settimane complessive.
- Con tre ordini già attivi si smette di valutare nuove offerte. Salvo la prova che privilegia le urgenze, hanno precedenza gli specialistici, poi gli ordini con più lotti e quelli meglio pagati. Si ricontrolla la fattibilità dopo ogni firma. Si accetta ogni proposta fattibile anche se la stima supera il tempo concesso. Nessuna proroga. L'orologio resta a 12 secondi per settimana a 1×.
- Ogni offerta visibile a inizio turno si conta una volta. Le offerte mai esaminate per limite raggiunto sono `bypassed`. Quelle esaminate e mai firmate per mancanza di fattibilità sono `rejected`. Le rispettive quote ancora disponibili alla fine sono `stillBypassed` e `stillRejected`. Un blocco temporaneo seguito dalla firma entra in `recovered`, un sottoinsieme di `signed`. Le verifiche fallite `blocked` possono ripetersi sulla stessa offerta. `supply` comprende i casi con materiali insufficienti anche se manca altro.
- Si conta una consegna alla chiusura dell'ultimo lotto. Il margine è la scadenza firmata meno la settimana di chiusura. Zero è puntuale. Un ordine grande conta almeno tre lotti, un urgente ha la clausola di urgenza. Gli ordini ereditati dall'apertura entrano nelle consegne. Si misura l'affidabilità della stima alla firma solo sui nuovi ordini conclusi, mantenendo a parte quelli ancora aperti a fine prova.
- Nella prova sulle scorte si disattiva il riordino automatico. All'inizio e poi ogni tre turni si ricompra il necessario per tornare a 6 unità di materiali base, 3 di solvente e 3 di eccipiente. Bastano per tre lotti Standard. Nella prova sulle interruzioni, ogni sesto turno si toglie il primo analista dopo le firme, lo si riassegna allo stesso laboratorio dopo l'avanzamento e si lascia lavorare l'eventuale secondo analista. Sono otto turni di assenza programmata in un anno. Sono scelte di prova, non frequenze stimate di incidenti.
- Il confronto parte ogni volta dal medesimo campus con lo stesso candidato. Poi offerte, lavoro, eventi e personale possono divergere. I turni usano i comandi del gioco e la gestione degli eventi della [prova economica](economia.md). Ogni avanzamento verifica la cassa. Il confronto riguarda un'azienda già solida e un solo criterio di selezione delle commesse.

## Ripetizione

Dalla radice del repository, senza salvataggi esterni.

```sh
node scripts/m5b3a-pressione.mjs > docs/implementation/m5b3a/pressione.json
```

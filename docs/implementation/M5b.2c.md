# M5b.2c · Chi passa prima e quanto costa delegare?

2 gennaio 2027 · `feat/m5b2c-linee-flessibili`, base [#364](https://github.com/lallievi-cell/aurelia/pull/364) integrata in `5a377bb`.

La scelta dipende da quante scadenze si sovrappongono e da quanto si vuole seguire il reparto. Si può continuare a dare la precedenza a mano senza acquistare nulla. Per aprire una seconda linea conviene prima verificare chi potrà lavorarci e quali ordini la terranno occupata.

## Una consegna da provare

Nel mercato 42 a S77, entra in Contratti → Linee → Selettore. [Oster & Vale rischia S82](m5b2c/scadenze.webp) e ha chiesto S80. Con **Scadenze** il reparto consegna il lotto in corso di Monteluce a S78, [cambia cliente](m5b2c/impianto.webp) e dedica un quarto del primo turno al passaggio. A S80 arriva [l’incasso di 236.096 € e la fiducia sale di 8](m5b2c/incasso.webp). Per Monteluce si prevede S83 entro S88. La data dipende anche da controlli, guasti e personale. Il test segue la consegna a Oster fino all’incasso.

- **Manuale** spegne la regola. Una precedenza indicata dal giocatore vince sempre, anche se la regola è attiva. Revocando la precedenza torna a decidere la regola.
- **Scadenze** valuta gli ordini che rischiano un ritardo. Dà precedenza a chi scade prima se il cambio anticipa la consegna, permette di rispettare quella interrotta e non peggiora altri ritardi previsti. Prima lascia lavorare le altre linee libere.
- **Solo urgenze** applica le stesse condizioni ai soli ordini urgenti. La regola è salvata per impianto. Il motore verifica di nuovo la scelta alla consegna, senza prenotare un ordine in anticipo né assegnare lavoro extra nello stesso turno. Se manca corrente, il selettore cede il posto alla produzione e riparte da solo.

## Spesa visibile prima dell’acquisto

| Voce | Prezzo | Effetto |
| --- | ---: | --- |
| Impianto GMP con reattore, a prezzi base | 640.000 € + 28.000 €/sett. | Anche a linea ferma. Aggiungere operatore, spogliatoio, spazio e collegamenti |
| [Linee flessibili](m5b2c/ricerca.webp) | 175.000 € + 18 punti | Dopo Piano turni, Scale-up e Classe C. Quattro turni di progetto, due con laboratorio operativo |
| [Selettore di linea](m5b2c/strumenti.webp) | 55.000 € + 350 €/sett. | Uno per impianto. 1 kW quando la regola è attiva. Il canone rimane a impostazione manuale |
| Portaordini magnetico | 1.500 € | Facoltativo. Una spia quando la regola è pronta, due al cambio |
| Padronanza | 78.750 € + 8 punti | Dopo un primo cambio delegato. Il fermo scende da ¼ a ⅛ del turno sul cambio automatico alimentato. Quello manuale rimane a ¼ |

I 230.000 € presuppongono un impianto pronto con i prerequisiti. Nelle prove lunghe servono altri 145.000 € per Postazioni modulari, Formazione e Piano turni. Il Centro di automazione è indipendente.

## A parità di ordini

[84 percorsi di 14 settimane](m5b2c/ordini.json) da 12 posizioni acquisite con comandi di gioco in sei mercati. Tre ordini già firmati, tre scelte per posizione, con e senza aiuto del Centro già pagato. Altri 12 percorsi verificano il credito. Il campione è selezionato per mettere sotto pressione la regola.

| Sei casi urgenti, Centro scollegato | Puntuali su 18 | Settimane di ritardo degli urgenti | Penali totali |
| --- | ---: | ---: | ---: |
| Ordine invariato | 12 | 20 | 334.038 € |
| Precedenza manuale | 14 | 8 | 221.327 € |
| Scadenze | 14 | 8 | 221.327 € |

Con la supervisione, il ritardo cumulato degli urgenti scende da 16 a 7 settimane delegando. Nei sei controlli ordinari Scadenze evita tutti i cambi. Forzandoli, senza supervisione, le consegne puntuali scendono da 17 a 16. Il prestito di 230.000 € per 13 settimane costa 1.976 € di interessi in ciascuna delle 12 repliche senza modificare le date. Questi confronti isolano la gestione della coda. Non stimano la frequenza delle urgenze o il rientro sull’acquisto.

## Sei strategie fino a S260

[Prima serie](m5b2c/carriere.jsonl) e [seconda serie](m5b2c/alternative.jsonl). 20 mercati × 6 percorsi, cinque mercati per incrocio di indirizzo e difficoltà. Il punto di partenza comune per ciascun mercato include laboratorio, linea pilota e Impianto con operatore. Si raggiunge fra S40 e S65. Si accettano fino a tre ordini, il terzo solo se urgente o con consegna entro sei settimane. Le decisioni cambiano le offerte future. Dal primo ordine diverso si confrontano strategie e non più singoli interventi.

| Strategia | Cassa mediana a S260 | Ordini in ritardo, mediana | Comandi di precedenza o attivazione totali |
| --- | ---: | ---: | ---: |
| Coda invariata | 21.500.601 € | 18 | 0 |
| Manuale senza P4, date riviste ogni turno | 21.508.999 € | 13,5 | 168 |
| Manuale con lo stesso investimento della prima prova | 20.901.116 € | 14 | 160 |
| Scadenze, prima prova a 1.100 €/sett. | 20.901.116 € | 14 | 20 |
| **Scadenze a 350 €/sett.** | **21.052.616 €** | **14** | **20** |
| Scadenze e padronanza appena possibile | 21.318.099 € | 14 | 20 |

- A parità di acquisti e canone della prima prova, il giocatore che ripete la stessa scelta ogni volta ottiene gli stessi ordini, cassa, lotti e ritardi nei 20 mercati. **140 comandi risparmiati** su 160. Sono decisioni di linea, senza contare i tocchi necessari per aprire la scheda.
- La riduzione a 350 € conserva il costo dell’investimento e restituisce in mediana 33.375 € a S104 e 150.375 € a S260. A S52 solo 15 mercati hanno avviato il confronto, ancora senza selettore. Tutti e 20 sono osservabili da S104. Nessun fallimento nei 120 percorsi.
- Contro la coda invariata, a S260 Scadenze chiude con meno ritardi in 17 mercati su 20. Mediana delle differenze per mercato di 4 ritardi in meno e **907.495 € in meno**. Contro la gestione manuale senza P4 la differenza mediana è zero ritardi e **445.350 € in meno**, con più cassa in soli 2 mercati. Nel 560 il vantaggio è di 1.464.563 € e due ritardi in meno, nel 708 il costo è di 2.719.521 € e quattro ritardi in più. Dopo la divergenza delle firme cambia anche la quantità di lavoro.
- La padronanza recupera in mediana circa 0,9 turni di fermo e lascia più cassa in 13 mercati su 20 rispetto alla regola base. Cambiare coda raramente riduce il valore dell’acquisto. I dati misurano tempi e incassi simulati, senza misurare la fatica del giocatore.
- **Rischio economico aperto.** Con ordini frequenti la cassa finale supera in mediana 20 milioni in tutte le varianti. Nella [prova P3 a firme diradate](m5b2b/firme.jsonl) la seconda linea ha invece fallito in 11 mercati su 20. In WORLD.3 misurare settimane di lavoro disponibili, calo annunciato della domanda, recupero, spesa rinviata e costo del personale inattivo. Prima di alzare i costi fissi verificare che un’espansione prudente resti recuperabile anche in Sfida.

## Candidature

[Tempi, costo dell’Ufficio e casi limite](m5b2c/assunzioni.md). Nelle nuove campagne con mercato, da S50 le uscite tengono conto dei ruoli meno recenti. [Filtrando un ruolo senza candidati](m5b2c/candidati.webp) si vede la prossima uscita prevista. Conservati calendario dei salvataggi precedenti e campagne storiche ECO. I colloqui, gli eventi e la consultazione della data non consumano uscite spontanee.

## Riproduzione

- Dalla radice, eseguire i comandi nelle intestazioni di [economia](../../scripts/m5b2c-economia.mjs), [ordini](../../scripts/m5b2c-ordini.mjs) e [candidature](../../scripts/m5b2c-candidati.mjs). Poi `node scripts/m5b2c-risultati.mjs` verifica le coppie e stampa le differenze per mercato.
- `node --test scripts/m5b2c.test.mjs scripts/m5b2c-candidati.test.mjs` verifica regole, assenze, potenza, ripresa e salvataggi. [Percorso nel browser](../../scripts/m5b2c-browser.mjs) con URL Pages locale e Chromium. Da ripetere su telefono fisico con una persona che non conosce il gioco.

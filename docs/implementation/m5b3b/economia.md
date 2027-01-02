# Scenari di mercato · Quando serve lo Studio?

[Progetto M5b.3b](../M5b.3b.md) · [Partita con 25 unità](partita.md) · [Dati per mercato](simulazioni.json) · [Simulazione](../../../scripts/m5b3b-economia.mjs) · 2 gennaio 2027

**Userei lo Studio quando una consegna è incerta e il magazzino potrebbe bastare per poche settimane.** Sui 20 mercati provati lo Studio riduce del 42% l’errore medio rispetto a ripetere per sei settimane la richiesta prevista per il prossimo turno. Usando il limite alto della stima si evitano tutte le carenze nella prova controllata. Il costo della prudenza è concreto. In 2.984 casi si alza il prezzo più del necessario e in 680 si cerca un rifornimento superfluo.

## Quanto costa saperlo

Con lo Studio già attivo, la tecnologia e il Proiettore costano insieme **157.000 € e 13 punti**. Il Proiettore richiede 1 kW e 700 € a settimana. Con 52 settimane di manutenzione si arriva a 193.400 €, più 1.500 € per l’Archivio facoltativo. Ogni confronto impegna per una settimana un ricercatore che avrebbe potuto lavorare a un profilo di prodotto.

Nella [partita del mercato 42](partita.md) riaprire il laboratorio evita tre vendite perse e frutta 212.341 € di ricavi aggiuntivi. Anche il segnale settimanale poteva suggerire di intervenire. Attribuire l’intero incasso alla tecnologia sovrastimerebbe il rendimento. Con questi dati terrei il prezzo attuale e misurerei quante volte, durante una campagna, il giocatore rinuncia a un altro lavoro per chiedere il confronto.

## Quante richieste arriveranno?

I valori sono unità totali nell’arco di sei settimane. L’errore è la distanza media in valore assoluto fra stima centrale e richieste. La larghezza è la differenza fra il limite alto e il limite basso. La copertura misura quante volte le richieste rientrano nell’intervallo.

| Metodo | Errore medio | Larghezza media | Copertura |
| --- | ---: | ---: | ---: |
| Stima di base prima di occupare lo Studio | 4,373 | 22,625 | 100% |
| Prossima settimana ripetuta sei volte | 2,769 | — | — |
| Confronto dello Studio | **1,618** | **4,501** | 100% |

La fascia di base copre quasi ogni andamento possibile del ciclo. Prendere sempre il valore più alto porta spesso a sovrastimare la scorta necessaria. La previsione dello Studio è più precisa in tutti e 20 i mercati e in tutte le otto aree. Se il ciclo conosciuto dura fino alla fine del confronto l’errore medio è 1,167. Se nel frattempo cambia, è 2,004. Anche senza nuovi imprevisti in singoli casi lo scarto arriva a 14 unità.

## Quando cambia la decisione?

Si cerca **il prezzo più basso che soddisfa tutte le richieste con la merce disponibile**. Se nessuno dei tre prezzi basta, si cerca un rifornimento. A posteriori questo serve in 579 casi su 16.640. La scelta esatta coincide con quella che si sarebbe fatta conoscendo la domanda effettiva. Questo criterio privilegia l’accessibilità del prodotto e la continuità delle consegne. Il prezzo che massimizza i ricavi può essere diverso.

| Regola | Scelta esatta | Casi con merce insufficiente | Rifornimento superfluo | Prezzo troppo alto |
| --- | ---: | ---: | ---: | ---: |
| Prossima settimana × 6 | 69,80% | 2.224 | 601 | 2.200 |
| Stima centrale dello Studio | 82,21% | 1.806 | 9 | 1.146 |
| Limite alto dello Studio | 77,98% | 0 | 680 | 2.984 |
| Limite alto della fascia di base | 3,73% | 0 | 12.941 | 3.078 |

Rispetto alla proiezione settimanale, il limite alto dello Studio cambia la decisione **6.716 volte**. Corregge 3.657 scelte, ne rende troppo prudenti 2.296 e nei restanti 763 casi entrambi i metodi si discostano dal prezzo minimo o dal bisogno effettivo di rifornimento. Rispetto al limite alto della fascia di base cambia la scelta 15.230 volte. La fascia di base è visibile al prezzo corrente. Per questo confronto il calcolo è stato ripetuto su tutti e tre i prezzi.

## Evento già annunciato e brevetto in scadenza

In altri 28.080 confronti sul Respiratorio, l’emergenza era già annunciata all’ordine dello studio. Anche mentre la notizia in evidenza riguarda il mercato locale, la data di fine dell’emergenza incide sulla stima. La prova ha evidenziato 7.488 casi fuori intervallo con la prima versione. Dopo la correzione rientrano tutti nella fascia. L’errore medio scende da 5,356 a 2,048 unità, contro 4,650 ripetendo il prossimo turno. L’ampiezza media è 5,668.

Un controllo separato usa **840 turni del motore completo**. Si ripetono 60 percorsi a quota stabile e 60 con un brevetto che scade alla terza settimana e prezzi al 70%, 85% e 100%. La scorta di 160 unità consente di misurare la domanda anche a prezzo ridotto. Partendo dal 24% di quota con il listino all’85%, dopo la scadenza la quota è 21,45% ai due prezzi scontati e 21,15% a prezzo pieno. Si verificano le richieste di ogni settimana, le vendite e la quadratura di cassa.

## Metodo e limiti

- Si eseguono prove controllate di singoli prodotti sul mercato di Sintesi, difficoltà Standard e campus esteso. Le posizioni sono costruite per isolare la domanda. La partita con i costi, il personale e gli ostacoli reali è documentata a parte.
- Si usano gli stessi 20 mercati di WORLD.3a, tutte le otto aree e 52 date d’ordine dalla settimana 157 alla 208. Date adiacenti condividono parte del periodo osservato. I 49.920 confronti non sono campagne indipendenti.
- Un prodotto ha il 12% di quota e 32 unità oppure il 24% e 64 unità. La prima settimana vende al 105% e consuma parte della scorta. I tre prezzi dal secondo al settimo turno sono 90%, 105% e 120%. Il brevetto dura ancora 24 settimane. Finché la domanda viene soddisfatta la quota resta stabile. Si controlla se le scorte bastano confrontandole con le richieste a piena disponibilità. Se finiscono, il metodo individua la carenza senza stimare come cambierà la quota in seguito.
- Le due stime usano i dati disponibili all’ordine. Alla consegna del rapporto si concede al confronto settimanale anche il dato aggiornato sul turno imminente. Il motore calcola poi la domanda delle sei settimane per verificare le stime.
- La prova supplementare sul Respiratorio usa il 24% di quota e ogni scadenza da zero a otto settimane. In nessuna prova vengono introdotti nuovi eventi inattesi, concorrenti o lanci durante le sei settimane. La copertura del 100% descrive questi casi controllati. In partita possono cambiare la quota, il numero di prodotti o le condizioni del mercato.
- Dalla radice del repository si rigenerano i [dati](simulazioni.json) con `node scripts/m5b3b-economia.mjs > docs/implementation/m5b3b/simulazioni.json`. Le voci `free`, `study` e `weekly` indicano fascia di base, Studio e proiezione settimanale. In `decisions` il suffisso `Center` indica la stima centrale. I valori `vsStudy` confrontano ogni regola con il limite alto dello Studio.

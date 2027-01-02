# M5b.2c · Quando conviene cercare una persona?

Nei [20 mercati di prova](candidati.json), cercando un operatore da S46, il primo candidato gratuito arriva in mediana dopo **14 settimane**. Prima ne servivano 29. Con un Ufficio personale già operativo la selezione mirata offre due candidati in una settimana.

## Calendario e salvataggi

Nelle nuove partite V2 con mercato, in Standard e Sfida, il gioco conserva le ultime sei candidature spontanee. Fino a S45 usa le uscite di prima. Da S50, ogni cinque settimane, il mercato e la settimana scelgono tra i due ruoli che mancano da più tempo. Dopo un giro completo di assenza ha precedenza il ruolo meno recente. Il sorteggio usa un generatore separato. La candidatura rimane disponibile fino alla quinta settimana successiva inclusa.

La previsione riguarda la prossima candidatura spontanea a ruoli sbloccati invariati. L'apertura della clinica o il terzo lotto possono cambiare il gruppo. Un evento può anticipare l'arrivo. Assunzioni e colloqui lasciano intatto il calendario. Le partite senza storico, V1, senza mercato o in modalità libera conservano la regola precedente.

## Attese osservate da S46 a S260

Per ciascun gruppo abbiamo confrontato il calendario precedente, uguale in ogni mercato, con 2.048 mercati nuovi. In ciascun gruppo abbiamo osservato 2.048 sequenze distinte. La tabella indica le settimane massime di attesa prima e dopo la modifica, senza assumere nessuno e senza eventi. Se il candidato è già presente si contano zero settimane.

| Ruoli disponibili            | Operatore | Analista | Scienziato | Commerciale | Clinico | Regolatorio |
| ---------------------------- | --------- | -------- | ---------- | ----------- | ------- | ----------- |
| 3                            | 29 → 14   | 39 → 14  | 59 → 14    | —           | —       | —           |
| 4                            | 29 → 19   | 44 → 19  | 44 → 19    | 109 → 19    | —       | —           |
| 5                            | 44 → 24   | 59 → 24  | 39 → 24    | —           | 84 → 24 | 119 → 24    |
| 6                            | 49 → 29   | 39 → 29  | 44 → 29    | 119 → 29    | 79 → 29 | 84 → 29     |
| 3, poi 4 a S10, poi 6 a S100 | 49 → 29   | 39 → 29  | 54 → 29    | 119 → 29    | 79 → 29 | 84 → 29     |

I gruppi fissi isolano la rotazione, compreso il caso teorico con cinque ruoli. I massimi descrivono il campione. Restano compromessi tra i ruoli. A quattro ruoli un operatore è presente nel 29,28% delle settimane contro il 39,53% di prima. L'attesa media passa da 5,60 a 5,74 settimane e il 95° percentile scende da 22 a 17. A sei ruoli l'attesa media per un analista sale da 9,63 a 10,59 settimane mentre il 95° percentile scende da 32 a 25.

## Costo e tempi dei tre percorsi

In ciascuna partita si parte dallo stesso campus a S40. Da S46, con il calendario precedente, il primo operatore arriva a S75 in 19 mercati e a S72 nel mercato 560 grazie a un evento. Con la rotazione arriva a S55 in otto mercati, S60 in cinque e S65 in sette. Nel terzo percorso si apre l'Ufficio a S40 e si avviano i colloqui a S46. A S47 tutte le partite offrono due persone.

| Spesa per la selezione mirata                   |           Mediana |
| ----------------------------------------------- | ----------------: |
| Formazione e Selezione mirata                   |          75.000 € |
| Ufficio, Banco colloqui e Terminale candidature |          77.000 € |
| Assunzione del commerciale                      |          26.000 € |
| **Investimento iniziale**                       |     **178.000 €** |
| Costi fissi aggiuntivi, commerciale incluso     | 9.325 €/settimana |
| Una selezione                                   |           8.000 € |
| Assunzione dell'operatore più esperto           |          32.000 € |

L'esborso mediano con il primo assunto è di **218.000 €**. Includendo sette settimane di costi fissi alle tariffe di apertura, la stima sale a **283.275 €**. Lo stipendio successivo dell'operatore è di 6.944 €/settimana in mediana. Nei percorsi spontanei l'assunzione e lo stipendio mediani sono uguali. La padronanza di Selezione mirata costa 24.750 € e abbassa il costo di ogni ricerca da 8.000 a 5.000 €. A parità di altre spese recupera il costo alla nona ricerca successiva. La seconda selezione a S50 ha portato due scienziati a S51 in tutte le prove.

La prova misura accesso e costi diretti. L'utilità economica delle settimane risparmiate dipende dagli ordini e dal reparto che attende personale. Per rigenerare il confronto seguire i comandi in [m5b2c-candidati.mjs](../../../scripts/m5b2c-candidati.mjs). I [test](../../../scripts/m5b2c-candidati.test.mjs) coprono anche salvataggio, previsione e sospensione dei colloqui.

## Se assumo prima, recupero la spesa?

[Prova su sei mercati](ufficio.json) con due copie del campus a S40. In un ramo si apre l’Ufficio a S40 e si avviano i colloqui a S46. Nell’altro si aspetta da S46 il primo operatore disponibile. Stesse regole per acquistare Classe C, accettare fino a due commesse e aprire l’Impianto appena si hanno sia l’operatore sia almeno 1,25 M€ di liquidità. Dopo le prime scelte clienti ed eventi possono divergere. La soglia è una strategia di prova, il gioco lascia liberi di spendere.

Con l’Ufficio il primo lavoro sull’Impianto arriva con **10,5 settimane di anticipo** in mediana. In cinque mercati il cantiere si apre a S47. Nel 227 l’operatore è già pronto ma manca la riserva fino a S87.

| Settimana | Più cassa con Ufficio | Differenza mediana di cassa | Differenza mediana di ordini puntuali |
| --- | ---: | ---: | ---: |
| 52 | 0 su 6 | −1.146.455 € | +1 |
| 65 | 3 su 6 | −55.456 € | +3,5 |
| 78 | 3 su 6 | +6.998 € | +2 |
| 104 | 3 su 6 | −196.468 € | +3,5 |

La cassa iniziale incorpora anche l’anticipo della spesa per l’Impianto. A S104 nel 42 si chiude con 85.940 € in più e nel 79 con 1.009.756 € in meno pur consegnando sei ordini in più in tempo. Solo il mercato 190 mantiene il vantaggio nelle ultime 12 settimane, da S93. Il confronto riguarda una sola assunzione e non misura il riuso dell’Ufficio con più ricerche.

**Controprova nel mercato 227.** Pagando appena disponibili i 978.000 € di terreno, collegamenti e reparti, l’Impianto apre a S52. A S53 la liquidità tocca −72.271 €. La prova si interrompe al primo scoperto. Resta da misurare la possibilità di recupero. [Script riproducibile](../../../scripts/m5b2c-ufficio.mjs).

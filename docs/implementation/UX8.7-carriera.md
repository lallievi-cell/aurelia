# UX8.7 · Ritmo di una carriera e continuità dei salvataggi

## Criteri prima delle prove

- Completare nell’ordine Officina, Campus in crescita e Fabbrica sulla stessa carriera, poi tenere Sandbox in un quarto spazio. Usare entrambi gli indirizzi e le difficoltà Standard e Sfida.
- Confrontare due strategie dalle stesse condizioni di partenza. Misurare prima pausa valida, seconda linea, settimane delle stelle e casi bloccati. Seguire i consigli mostrati mentre cambiano le condizioni.
- Riaprire le partite a ogni traguardo e trasferire ogni campus completato in un archivio vuoto. Controllare che un premio sia assegnato una sola volta e che l’azienda possa proseguire.

## Come ripetere le prove

Dalla radice del progetto, con le dipendenze installate, eseguire i comandi separatamente. La modalità rapida copre quattro carriere Sintesi con seme 42. La prova completa scrive una riga JSON per carriera, comprese le eventuali anomalie, e termina con errore se una verifica fallisce.

```sh
node --test --test-concurrency=1 scripts/ux87-career-walk.test.mjs scripts/ux84-veterans.test.mjs
node scripts/ux87-career.mjs --quick
node scripts/ux87-career.mjs > /tmp/ux87-carriere.jsonl
```

[La simulazione](../../scripts/ux87-career.mjs) usa il [percorso di UX8.5](../../scripts/ux85-fixture.mjs) sulla mappa estesa. Solo il seme è fissato direttamente. Le risorse, la squadra, gli ordini e gli acquisti passano dai comandi del gioco. Una carriera può impiegare al massimo 220 turni per campus. Le settimane riportate sono quelle mostrate dal gioco e ripartono da 1 in ogni campus.

- **Percorso di riferimento.** Dieci semi (13, 42, 79, 112, 197, 8, 222, 35, 6, 120), due indirizzi e due difficoltà danno 40 carriere. La Sala relax viene allestita insieme all’Aula. In Fabbrica si aspetta un candidato e una cassa superiore a 1.680.000 € prima di comprare il terreno Produzione e costruire l’impianto.
- **Percorso alternativo.** Per i primi cinque semi si ripetono gli stessi 20 casi con il divano alla prima vendita, nella settimana 4. In Fabbrica si costruisce l’impianto nella zona iniziale alla casella (0, 7). La soglia di cassa scende del prezzo del terreno evitato, 280.000 €. Entrambe le soglie sono scelte della simulazione.
- Si sceglie la Bilancia nei primi due campus salvo il seme 79, per cui si sceglie il Filtro. Fabbrica usa sempre il Filtro. Le decisioni privilegiano l’opzione sostenibile meno costosa. Nel JSON, `compact` identifica la variante, `sofa` e `classe` indicano le settimane di acquisto, `lounge` le pause effettive, `firstReady` l’assegnazione alla seconda linea e `awards` le settimane delle tre stelle.

## Rilevazione iniziale

Con il motore precedente alla correzione degli spostamenti, entrambe le strategie hanno raggiunto nove stelle in tutti i casi. Le 60 esecuzioni comprendono 40 combinazioni distinte e 20 ripetizioni abbinate, per 180 campus e 11.269 avanzamenti fino all’ultima stella. La prima consegna è sempre avvenuta nella settimana 4.

La tabella riporta la mediana delle settimane e, tra parentesi, l’intervallo osservato. Crescita ha dato gli stessi tempi nelle due difficoltà per ogni coppia di indirizzo e seme. In Officina cambia solo la terza stella di Sintesi 79, dalla settimana 44 in Standard alla 45 in Sfida.

| Percorso | Officina, terza stella | Crescita, prima pausa e prima stella | Crescita, terza stella | Fabbrica, assegnazione alla seconda linea | Fabbrica, terza stella |
| --- | ---: | ---: | ---: | ---: | ---: |
| Riferimento Standard, 20 casi | 46 (44–54) | 23 (23–42) | 45 (44–68) | 40 (40–95) | 51,5 (49–103) |
| Riferimento Sfida, 20 casi | 46 (44–54) | 23 (23–42) | 45 (44–68) | 130 (97–150) | 139 (105–174) |
| Alternativo Standard, 10 casi | 48 (44–54) | 14 (14–19) | 42 (41–50) | 40 (40–41) | 50,5 (45–96) |
| Alternativo Sfida, 10 casi | 48 (44–54) | 14 (14–19) | 42 (41–50) | 130 (94–131) | 134 (105–152) |

### Cosa cambia per chi gioca

**Crescita.** Acquistare il divano alla prima vendita anticipa la prima stella in tutti i 20 confronti abbinati. Il guadagno mediano è di 9 settimane per la prima stella e 4 per l’ultima. Dal momento dell’acquisto alla prima visita passano ancora 10–15 settimane. L’energia e il tempo libero della squadra contano. In ogni carriera si è ripetuto il turno della prima visita togliendo il divano. A parità di consegne, nessuna pausa valida e nessuna stella. Conviene mantenere visibile il consiglio sullo stato della squadra anche durante l’attesa.

**Fabbrica.** Nel percorso di riferimento, da Classe C all’assegnazione dell’operatore passano in mediana 8 settimane in Standard e 94 in Sfida. Dopo l’assegnazione bastano 2–4 settimane per la prima stella, che richiede consegne da entrambe le linee nelle ultime quattro settimane. Il divario si concentra nella preparazione finanziaria. In Sfida, Biologici 112 scende fino a 48.453 € nel campionamento a inizio turno. Evitare il terreno anticipa l’ultima stella in 10 confronti su 10 in Sfida e in 7 su 10 in Standard. Per valutare una modifica ai prezzi restano da confrontare altre riserve di cassa e politiche di assunzione. Il confronto con prestito è riportato sotto.

## Difetti riprodotti e verifiche dopo la correzione

[La prova degli spostamenti](../../scripts/ux87-career-walk.test.mjs) parte da una vera Officina Sintesi, seme 42. Dopo la prima consegna si sbloccano Scoperta, Logistica e Scienza, si costruisce il laboratorio in (28, 7), si collega il corridoio e si assegna lo scienziato al Banco chimico. La distanza è di 32 passi con un massimo di 24 per turno.

| Settimana | Stato | Prima | Dopo |
| ---: | --- | --- | --- |
| 4 | 32 passi da percorrere | Conoscenza 1,40 | Conoscenza 1,40 e previsione 0 |
| 5 | 8 passi da percorrere | Conoscenza 2,55 e stanza al lavoro | Conoscenza 1,40, personale in arrivo e previsione 1,15 |
| 6 | Arrivo | Conoscenza 3,70 | Conoscenza 2,55 anche riaprendo il salvataggio della settimana 5 |

Con lo scienziato senza incarico il valore alla settimana 5 resta 1,40. Dopo la correzione il consiglio e la scheda del dipendente distinguono il viaggio dal lavoro.

Sette prove mirate mantengono lo stesso percorso e preparano lo stato di un progetto nelle fasi iniziali, preclinica, cliniche I–III e dossier. Cambiano ruolo, reparto e attrezzature in modo controllato. Queste prove sono escluse dal conteggio delle carriere. Prima dell’arrivo il progetto resta fermo e all’arrivo riparte. Prima della correzione un clinico calmo riduceva il rischio di 1,5 punti percentuali già in viaggio e un addetto agli affari regolatori portava l’esame da 12 a 10 settimane. Entrambi i vantaggi ora scattano dopo l’arrivo. Le stesse prove confrontano anche le specialità «Ricerca prudente», «Cura dei pazienti» e «Contatti diretti». La scheda e il calcolo devono concordare sia durante il viaggio sia all’arrivo. Le otto prove degli spostamenti e le 22 prove [dei veterani](../../scripts/ux84-veterans.test.mjs) passano insieme.

## Replica dopo la correzione di Scoperta e continuità dei salvataggi

Tutte le 60 carriere ripetute hanno ottenuto 9/9. In ogni confronto coincidono le settimane delle tre stelle di ciascun campus, la prima vendita, le visite alla sala relax, lo sblocco di Classe C e l’assegnazione sulla seconda linea. Il laboratorio vicino alla Direzione rientra nei 24 passi disponibili. La differenza di comportamento si osserva nella prova mirata del laboratorio distante.

I 540 premi sono stati registrati in 532 turni, con due stelle insieme in otto turni di Fabbrica. Nessun premio è stato assegnato due volte. Tutti i 180 trasferimenti da un archivio all’altro hanno superato la verifica del turno successivo. Il salvataggio Sandbox ha lasciato intatta la carriera in tutti i 60 casi.

Per ogni stella si confrontano gli obiettivi e le ultime quattro settimane con le consegne e il saldo operativo effettivi. Si controllano il premio, la riapertura dello spazio e un nuovo salvataggio senza premi duplicati. A ogni campus completato si esporta un JSON e si apre l’anteprima su un archivio vuoto. Dopo l’importazione si confrontano carriera, cassa, conoscenza, difficoltà e stato casuale. Il turno successivo deve produrre lo stesso resoconto di produzione e lo stesso saldo su entrambe le copie. Sandbox prosegue nello spazio 4 senza cambiare i record.

Le prove usano memoria locale simulata e il motore TypeScript. I tempi dipendono dalla strategia. Per misurare la comprensibilità dei consigli e la durata percepita delle attese serve una sessione con giocatori.

## Fabbrica in Sfida con un prestito

Per isolare l’effetto del prestito, [la prova sul credito](../../scripts/ux87-credit.mjs) completa Officina e Crescita e importa lo stesso salvataggio in due archivi vuoti. In entrambi i casi Fabbrica acquista il terreno Produzione. Si mantengono gli stessi criteri per tecnologie, ordini, assunzione e cassa. Il primo percorso aspetta di superare 1.680.000 €. Il secondo chiede un solo prestito, quando le tecnologie sono disponibili, c’è un candidato e la banca accetta l’intera differenza per arrivare a 1.680.001 €. Il capitale entra sia in cassa sia nel debito. Gli interessi settimanali seguono il tasso del gioco.

Dopo la terza stella il percorso con prestito continua a firmare ordini, rinvia gli altri potenziamenti e prova a rimborsare l’intero debito lasciando almeno 200.000 € in cassa. La riserva è una scelta dell’esperimento. Il limite è di altre 52 settimane. La prova verifica il rimborso nel rendiconto, l’assenza di interessi alla chiusura successiva e il debito azzerato alla riapertura del salvataggio.

```sh
node scripts/ux87-credit.mjs --quick
node scripts/ux87-credit.mjs > /tmp/ux87-credito.jsonl
```

La modalità rapida usa solo il seme 13 con entrambi gli indirizzi. Nel JSON, `base` è il percorso autofinanziato e `loan` il percorso con prestito. `cash` indica la cassa alla terza stella, `net` la stessa cassa meno il capitale residuo e `interest` gli interessi già pagati a quella data. `totalInterest` copre anche le settimane successive, `paidAt` indica la settimana del rimborso e `cashAfter` la cassa subito dopo. Se la riserva impedisce di chiudere il prestito entro il limite, il risultato riporta `unpaidAt`.

### Esito delle dieci coppie

Con i primi cinque semi e i due indirizzi si ottengono dieci confronti diretti. Le settimane delle stelle e della seconda linea dei dieci casi autofinanziati coincidono con quelle della prova estesa. L’attesa mediana da Classe C alla seconda linea è di 94 settimane su tutti i 20 casi Sfida iniziali e di 95,5 nei dieci selezionati qui. Con il prestito scende a 45 settimane, con un intervallo da 4 a 64.

Calcolando il guadagno separatamente per ogni coppia, la mediana è di 54 settimane sulla seconda linea e 55 sulla terza stella. Tutte le coppie favoriscono il prestito sui tempi. Le due colonne con la freccia indicano la settimana senza prestito e quella con prestito.

| Seme e indirizzo | Seconda linea, senza → con | Terza stella, senza → con | Prestito (€) | Cassa meno debito alla terza stella (€) | Settimana del rimborso | Interessi totali (€) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 13 Sintesi | 130 → 80 | 140 → 89 | 702.683 | −98 | 98 | 10.576 |
| 13 Biologici | 130 → 80 | 141 → 89 | 714.683 | −12.194 | 98 | 10.754 |
| 42 Sintesi | 150 → 95 | 174 → 103 | 611.244 | 149.786 | 106 | 5.585 |
| 42 Biologici | 134 → 95 | 156 → 102 | 548.562 | 82.752 | 103 | 3.618 |
| 79 Sintesi | 131 → 75 | 153 → 97 | 715.400 | 82.547 | 100 | 15.279 |
| 79 Biologici | 131 → 78 | 150 → 87 | 681.072 | −241.972 | 98 | 12.039 |
| 112 Sintesi | 130 → 75 | 140 → 95 | 679.026 | 281.173 | 95 | 11.373 |
| 112 Biologici | 97 → 40 | 110 → 53 | 706.480 | 39.227 | 60 | 13.520 |
| 197 Sintesi | 130 → 40 | 144 → 49 | 734.480 | 108.223 | 54 | 10.327 |
| 197 Biologici | 130 → 96 | 139 → 127 | 564.521 | 152.006 | 129 | 13.798 |

**Rischio di liquidità.** Alla terza stella il capitale preso in prestito supera la cassa in tre casi. Il margine peggiore è di −241.972 € con Biologici 79. In quel momento ci sono ancora 439.100 € in cassa e il capitale residuo è di 681.072 €. Il debito si può chiudere conservando la riserva dopo altre 11 settimane di ordini. La sola cassa mostrata alla vittoria non basta a giudicare il risultato.

Tutti e dieci i rimborsi sono riusciti. Occorrono da 0 a 11 settimane in più dopo la terza stella, in mediana 4. Gli interessi complessivi vanno da 3.618 a 15.279 €. Subito dopo il rimborso restano in cassa da 210.570 a 373.148 €. Anche la data del rimborso precede la terza stella del caso autofinanziato in tutte le coppie, di 10–90 settimane.

**Indicazione per la roadmap.** Per chi ha già Classe C e sta preparando la seconda linea conviene valutare un collegamento al preventivo della banca. Mostrare insieme quanto manca, quanto si può chiedere e quale spesa settimanale ne consegue. Tenere visibile il debito residuo anche alla vittoria. Il vantaggio sui tempi dipende dalla soglia di liquidità scelta e dagli ordini disponibili. Prima di ricalibrare i prezzi restano da confrontare altre soglie e strategie di assunzione.

# UX8.0 · Ordini, impianti e denaro

30 dicembre 2026 · [Audit generale](UX8.0.md) · [Piano di lavoro](../ROADMAP.md) · [Base esaminata](https://github.com/lallievi-cell/aurelia/tree/0d37f7d)

**Un prezzo deve avere lo stesso significato prima della scelta e dopo il turno.** La priorità è correggere i casi in cui il giocatore può valutare male una firma o una spesa anche se ha letto tutto. Poi si possono ridurre i passaggi.

Lettura del codice raggiungibile da partita, prove mirate sui moduli TypeScript e confronto tra previsioni e consuntivi. In questo allegato i testi dell'interfaccia sono ricavati dai componenti. Le difficoltà attribuite ai giocatori sono ipotesi da provare con persone nuove ed esperte. Le modifiche indicate sono proposte. Nessun blocco permanente P0 dimostrato in queste prove.

## 1. Firmare sapendo cosa si rischia

### E01 · P1 · UX8.4 · Contratti → Offerte → Urgente

**Scarto misurato.** [Letter](../../src/components/AureliaGame.tsx) calcola il rischio mostrato con `latePenaltyFor(offer)`. Nel [motore](../../src/tycoon/model.ts), `contractForecast` e l'addebito di `produce` passano anche la difficoltà. La dicitura «Bonus rapidità a rischio» può sottostimare la perdita in Sfida. La differenza supera l'arrotondamento.

| Difficoltà | Testo atteso dalla scheda | Base prima dell'arrotondamento | Addebito effettivo alla settimana 14 |
|---|---:|---:|---:|
| Standard | 68 mila € | 67.553 € | 67.553 € |
| Sfida | 67 mila € | 66.820 € | 90.207 € |
| Sandbox | 69 mila € | 69.265 € | 34.633 € |

**Correzione e prova.** Mostrare l'importo effettivo al momento della firma, per esempio «Se sfori la scadenza, paghi 90.207 € una sola volta». Per ciascuna difficoltà, confrontare dettaglio, stima in caso di ritardo, movimento nel registro e saldo. Ripetere dopo ricarica e con vecchi contratti. Verificare anche la consegna puntuale, senza penale. Non cambiare i moltiplicatori.

### E02 · P2 · UX8.2–3 · Dal primo cliente a una coda piena

In [ContractsBoard e Deals](../../src/components/AureliaGame.tsx) la bacheca ha quattro stazioni, strumenti Linee, Scorte e Gestione. Gestione ripropone Linee, Offerte, Clienti e Scorte. Le offerte sono apribili in entrambe le viste. Il rischio è perdere l'ordine che ha motivato il cambio di schermata. Il margine di `contractForecast` comprende costi stimati e una quota dei costi fissi. Chiamarlo «guadagno garantito» sarebbe scorretto.

- Al primo contratto evidenziare incasso, stima, scadenza e impedimento. Conservare il confronto delle offerte e la spiegazione dei costi a richiesta. Segnalare che la firma di un'altra offerta fa decadere l'ordine protetto, come previsto da `acceptOffer`.
- A regime, riaprire lo stesso cliente e la stessa commessa dopo un intervento. Controllare due ordini dello stesso cliente con scadenze diverse, incluso il caso in cui uno esca dalla coda mentre il tempo scorre. Conservare accesso da tastiera, ritorno della selezione e scorrimento delle stazioni.

### E03 · P1 · UX8.3–4 · Linee → Confronta

«Preferisci linea» suona come una precedenza flessibile. In [pinJob, orderedQueue e selectLine](../../src/tycoon/model.ts) un vincolo manuale esclude le altre linee e dà priorità in coda, dietro ai rinnovi. [ContractDispatch](../../src/components/AureliaGame.tsx) ammette una linea compatibile anche se ferma. [previewDispatch](../../src/tycoon/engine/dispatchDesk.ts) confronta le assegnazioni del prossimo turno. L'assegnazione da sola non garantisce materiali o capacità di controllo.

**Proposta.** «Usa solo questa linea» e «Lascia scegliere al campus». Prima di confermare, indicare il cliente che dovrà attendere. Conservare la possibilità di prenotare una linea ferma. Verificare con due linee compatibili, la prima guasta e la seconda libera. L'ordine vincolato deve aspettare, quello automatico deve poter partire e un rinnovo riservato deve rimanere protetto. Ripetere senza scorte e con il controllo occupato. La schermata deve distinguere linea assegnata, lavoro iniziato e consegna prevista.

### E04 · P1 · UX8.4 · Direzione, rinnovi e Sala incontri

[RenewalPanel](../../src/components/atelier/Renewals.tsx) anticipa gli ordini che potrebbero slittare e avvisa che la finestra resta impegnata. Usarlo come modello. La [scheda dell'accordo](../../src/components/atelier/PartnershipReservePanel.tsx) mostra `agreement.milestoneBonus` anche in riepilogo. Con «Zero scarti» e almeno uno scarto, [settlePartnershipDeadline](../../src/tycoon/model.ts) paga il 60% del premio se l'accordo termina in tempo. Dopo la scadenza può invece scattare la penale. «Se consegni almeno 1 scarto» confonde scarto e consegna.

**Proposta.** «Se un lotto viene scartato, conservi il 60% del premio». Separare premio possibile, realmente incassato e penale applicata. Provare accordo puntuale integro, puntuale con scarto e scaduto, poi riaprire la sala. Il riepilogo deve concordare con il registro in tutti e tre i casi. Verificare a parte una sala pronta con linea occupata. Oggi `quotePartnership` controlla sala, accordo già attivo e cassa, senza stimare la coda come un'offerta ordinaria.

## 2. Sbloccare il lavoro e delegare

### E05 · P1 · UX8.3 · Contratti → Scorte e Magazzino

[ContractMaterials](../../src/components/AureliaGame.tsx) ordina direttamente fino a otto unità, sei per i flaconi, entro lo spazio disponibile. [Stock](../../src/components/atelier/RoomOperations.tsx) accetta quantità variabili, controlla lo spazio già destinato agli arrivi e chiede conferma. Entrambi modificano lo stesso riordino automatico per tutto il campus.

**Caso misurato.** Sul campus pilota pronto, impostando riordino spento, zero materiali base e 7.800 € di cassa, per il primo lotto manca una sola unità. Con 37 posti liberi il comando da otto in Contratti richiede 62.400 € ed è disabilitato. Il motore accetta una sola unità da 7.800 € nel Magazzino. Rimangono disponibili il Magazzino e la riattivazione del riordino. La prova riguarda l'acquisto, senza garantire la solvibilità al cambio settimana.

**Proposta e verifica.** Offrire «Compra 1 per questo lotto» con saldo previsto, poi la quantità personalizzata. Conservare l'avviso di conflitto con le [consegne prenotate](../../src/components/atelier/ArrivalPlanner.tsx). Provare un arrivo tra due turni, la cella frigo senza corrente e la riattivazione automatica da una singola commessa. Esplicitare l'effetto globale, verificare spazio e singolo addebito e tornare alla linea di partenza.

### E06 · P2 · UX8.3–5 · Centro gestione energetica e Officina

- **Energia.** In [EnergyCenterPanel](../../src/components/atelier/CampusPolicies.tsx) la scelta salvata può essere «Sì» mentre la condivisione è sospesa. Il confronto appare solo se cambia il numero di utenze spente. Anche a parità di numero può cambiare il reparto servito. Mostrare prima il beneficiario, poi il dettaglio tecnico. Rimuovere il tecnico durante un picco, verificare il ripiego locale, ripristinarlo e confrontare previsione con distribuzione effettiva. Conservare il vantaggio della planimetria per raggiungere il reparto.
- **Guasti.** [LineCare](../../src/components/atelier/RoomOperations.tsx) indica il ripristino gratuito e il preventivo esterno. Mostra la tappa interna quando il giro è doppio. [WorkshopPanel](../../src/components/atelier/CampusPolicies.tsx) contiene il preventivo del giro e l'ultimo servizio. Riunire sulla linea le alternative pertinenti, incluso l'intervento interno singolo. Testare un guasto lontano e due vicini, tecnico assente, fondi insufficienti e ricarica. Far distinguere risparmio di percorso, costo dei ricambi e chi resta fermo. Confrontare il registro con le conferme sulla mappa già segnalate in [G2.0](G2.0.md).

### E07 · P2 · UX8.4–5 · Mercato → Prodotto

Il pulsante [«Terzista (62%)»](../../src/components/atelier/ProductSupplyCard.tsx) sintetizza solo una parte della regola. [calculateProductSale](../../src/tycoon/engine/productSupply.ts) usa prima le scorte al valore pieno. Su 10 unità richieste, 4 disponibili e 10.000 € lordi, la prova produce 4.000 € in modalità interna e 7.720 € col terzista, di cui 3.720 € per le sei unità esterne. Si tratta di ricavi, prima dei costi. [setProductProductionMode](../../src/tycoon/model.ts) elimina i rifornimenti in coda del prodotto scelto, lasciando concludere il lotto attivo.

**Proposta e verifica.** «Vendi prima le tue scorte. Sulle unità mancanti incassi il 62%.» Mostrare se si libera una posizione in coda e se una linea continua a lavorare. Ripetere con scorte nulle, parziali e sufficienti, due prodotti e un cliente esterno. Preservare la distinzione tra domanda stimata al nuovo prezzo e vendite già osservate. Nessun doppio ricavo alla consegna interna.

## 3. Capire il bilancio e recuperare

### E08 · P2 · UX8.4–5 · Bilancio → Redditività → Terza stella dell'Officina

[Redditività](../../src/components/atelier/FinanceRecords.tsx) offre 1, 4 o 12 settimane e un risultato senza premi. [Lo scenario](../../src/tycoon/engine/scenarios.ts) richiede due coppie positive consecutive nelle ultime quattro settimane. L'indicazione di [campagna](../../src/components/atelier/CampaignProgress.tsx) rinvia al Bilancio. Un totale positivo può lasciare incompleto l'obiettivo.

**Proposta e verifica.** Mostrare le due coppie quando si entra dall'obiettivo. Esempio aritmetico con saldi commerciali di +20, −5, −8 e +2 mila euro. Il totale vale +9 mila, ma solo una coppia è positiva. Provare anche un prestito e un premio. Nessuno dei due deve soddisfare la condizione. Mantenere separati cassa disponibile, risultato e fatture dei vecchi salvataggi.

### E09 · P1 · UX8.3–4 · Bilancio → Prestiti

I tagli 10, 50 e 200 mila in [FinanceView](../../src/components/FinanceView.tsx) eseguono subito il prestito. Il simulatore sotto richiede invece conferma. Con appena 10 mila di debito i due rimborsi parziali e «Estingui debito» producono lo stesso effetto. [debtPreview](../../src/tycoon/engine/financeCapital.ts) dichiara di usare il tasso corrente. La stima cambia appena il debito incide sul merito creditizio.

**Prova.** Partita Standard nuova, prestito di 200 mila. Simulazione e primo addebito 206 €. La nuova valutazione passa da A a B e il secondo addebito sale a 454 €. Mostrare quando entra in vigore ciascuna cifra. Usare i tagli rapidi per selezionare l'importo nel simulatore e una sola conferma. Verificare saldo, debito e interessi per due turni, estinzione parziale e totale, credito finito e annullamento senza spesa.

### E10 · P1 · UX8.3–5 · Crisi e nuova partita

[CampusDistress](../../src/components/atelier/CampusDistress.tsx) espone un conto alla rovescia e una conferma con proprietà, debito e reputazione. [canAdvance](../../src/tycoon/engine/session.ts) consente di avanzare durante la crisi. In [AureliaGame](../../src/components/AureliaGame.tsx) il comando «Bilancio» dell'avviso ferma il tempo, entrare in rosso di per sé non lo ferma.

**Prova controllata.** Con cassa iniziale portata a −500 mila, al secondo turno in rosso la ricapitalizzazione porta la cassa a 280 mila, la proprietà dal 100% al 75% e riduce la reputazione di 10 punti in questa prova. Il debito non viene estinto. Senza intervento si chiude al sesto turno in Standard, al quarto in Sfida. In Sfida restano quindi due turni dalla disponibilità dell'aiuto, circa cinque secondi teorici a 4× senza interruzioni. Anche in Sandbox l'aiuto è disponibile, pur senza insolvenza.

**Proposta e verifica.** Pausa singola al primo rischio concreto di chiusura, con costo del soccorso e alternative. Evitare allarmi di fallimento in Sandbox, anche nella [guida](../../src/tycoon/engine/guidance.ts). Provare aiuto già usato, debito in corso, rientro spontaneo e ricaduta. Alla chiusura, aggiungere al riepilogo la maggiore voce di spesa osservata senza attribuirle da sola la causa. Verificare che «Nuova azienda» e ritorno al menu preservino slot e record prima della conferma.

### E11 · P1 · UX8.3–4 · Mercato → Acquisizioni

[La schermata](../../src/components/FinanceView.tsx) promette impianti e quote. [acquireRival](../../src/tycoon/model.ts) trasferisce una quota limitata dal tetto del campus, aggiunge reputazione e modifica il rivale. Non crea impianti. Il messaggio usa la quota teorica.

**Prova di confine con valori preparati.** Partita Standard senza tecnologia Lancio, cassa 100 milioni e quota al tetto del 34%. Acquisizione di Helix Nord. Escono 20.925.000 €, il registro annuncia +23%, il giocatore rimane al 34% e le stanze restano una. Questo caso isola il limite del motore e non misura la frequenza in una partita normale.

**Proposta e verifica.** Prima di impegnare capitale mostrare costo, saldo, aumento effettivo della quota, reputazione e limite. Conferma esplicita per acquisizione e cessione di proprietà, conservando l'anteprima già presente per gli investitori. Verificare con quota libera, quasi al tetto e al tetto. Messaggio e risultato devono coincidere in tutti i casi. Quotazione e investitori restano facoltativi.

## Riproduzione

Dalla radice del repository con dipendenze installate. Il caso E01 usa i comandi del motore e un'offerta generata dalla partita. Prezzo e penale sono quelli della simulazione. Le altre prove mirate usano la stessa azienda e, dove indicato, parametri preparati per isolare il caso limite.

```bash
node --input-type=module <<'JS'
import { load } from './scripts/aurelia-test-loader.mjs'
const m = load('src/tycoon/model.ts')
const { setupPilot } = load('src/tycoon/engine/simulator.ts')
const { canAdvance } = load('src/tycoon/engine/session.ts')
for (const mode of ['standard', 'sfida', 'sandbox']) {
  let { game: g, errors } = setupPilot(m.newGame('UX8', 'sintesi', 2, mode))
  if (errors.length) throw Error(errors.join(', '))
  function step() {
    if (g.pendingDecision) {
      const free = g.pendingDecision.choices.find(c => !c.cost)
      g = m.resolveDecision(g, free.id)
    }
    if (!canAdvance(g)) throw Error('Avanzamento sospeso')
    g = m.tick(g)
  }
  g = m.acceptOffer(g, g.offers.find(o => o.intro).id)
  while (g.week < 8) step()
  const order = g.offers.find(o => o.contractKind === 'rush' && m.contractForecast(g, o).feasible)
  g = m.acceptOffer(g, order.id)
  g = m.assign(g, g.staff.find(s => s.role === 'qa').id, null)
  while (g.week < 14) step()
  console.log(mode, order.client, m.euro(m.latePenaltyFor(order)),
    m.latePenaltyFor(order, g), g.lastWeekSummary.expenses.penalties)
}
JS
```

### Altri casi ripetibili

Dal blocco precedente riutilizzare gli import di `m` e `setupPilot` e creare una partita nuova per ogni prova. In tutti i casi ridurre la partita a un solo intervento prima di osservare la differenza.

| Caso | Preparazione e operazione | Confronto |
|---|---|---|
| E05 | `setupPilot(m.newGame('UX8','sintesi',2)).game`. Impostare `api=0`, `autoBuy=false`, `cash=m.matPrice(g,'api')`. Sullo stesso stato provare `m.orderMat(g,'api',1)` e `m.orderMat(g,'api',8)`. | Materiale disponibile dopo il comando, rispettivamente 1 e 0. |
| E07 | In [productSupply](../../src/tycoon/engine/productSupply.ts), chiamare `calculateProductSale` con `stock=4`, `weeklyDemand=10`, `grossRevenue=10000`, `outsourceMarginMul=0.62` e le due modalità. | `soldFromStock`, `soldOutsourced`, `revenue`. |
| E09 | Su `m.newGame('UX8','sintesi',2)` confrontare `debtPreview(g,'borrow',200000)` e `m.borrowMoney(g,200000)`. Proseguire con due chiamate consecutive a `m.tick`. | `lastWeekSummary.expenses.interest` di ogni turno. |
| E10 | Su partita nuova per difficoltà impostare `cash=-500000`. Avanzare fino a sei turni. Al secondo provare anche `m.restructureCompany(g)` su una copia. | `distress`, disponibilità del soccorso, variazioni di proprietà e reputazione. |
| E11 | Su `m.newGame('UX8','sintesi',2)` impostare `cash=100000000` e `playerShare=34`. Eseguire `m.acquireRival(g,'helix')`. | `playerShare`, `rooms.length`, `cash` e primo messaggio di registro. |

Per le regressioni servono anche [prove motore](../../scripts/aurelia-engine.test.mjs), [rete](../../scripts/aurelia-network.test.mjs), [percorso contratti](../../scripts/contract-journey.mjs), [politiche](../../scripts/aurelia-policies-smoke.mjs) e [bilancio](../../scripts/finance-records.mjs). I criteri di usabilità proposti richiedono una prova umana.

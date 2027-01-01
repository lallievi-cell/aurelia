# Lore e tono di Pharma Campus Tycoon

## WORLD · Le promesse dei dieci clienti

[Roadmap v3.2](ROADMAP_GAMEPLAY_V32.md) · [Dieci comportamenti implementati e limiti](implementation/WORLD.1c.md). Le frasi sotto sono indicazioni di tono. L’offerta e la ricevuta usano i [testi legati alle regole](../src/tycoon/engine/clientOffers.ts). Mantenere visibili cifra, data e rischio. Le iniziali restano provvisorie fino all’allineamento con grafica.

| Cliente | Frase proposta | Scelta per chi dirige | Reazione da provare |
|---|---|---|---|
| Lumen | «Cominciamo con poco. Se funziona, ci risentiamo.» | Dare respiro alla linea con due settimane in più | Dopo uno scarto o un ritardo può ripartire da un lotto ordinario |
| Oster & Vale | «Per noi conta la data.» | Difendere la scadenza invece di inseguire un’urgenza | Il ritardo pesa, la data rinegoziata è rispettata se mantenuta |
| Marrow | «Niente scarti, per favore.» | Dare più spazio ai controlli | Uno scarto pesa più che per Lumen. Un recupero pulito ricostruisce il rapporto |
| Siena Labs | «Possiamo tenere quel posto anche il mese prossimo?» | Riservare una linea oppure restare liberi | Rinnovo prevedibile se c’è capacità. Un rifiuto onesto non equivale a un mancato impegno |
| Quill | «Abbiamo pochi soldi e un quaderno pieno di idee.» | Scegliere tra commessa e apprendimento | Se la proposta include conoscenza, il risultato mostra quanto è arrivato una sola volta |
| Nordlicht | «Prima di fissare la data, ci fate vedere la Suite?» | Investire nella linea idonea | Nessun accordo pilota sostitutivo. Primo contatto possibile anche a fiducia bassa |
| Petra Bio | «Come ci proteggete da una partenza da rifare?» | Investire in affidabilità o rinviare la proposta | Il requisito sterile è distinto dal vantaggio dell’isolatore. La frase riflette la regola effettiva |
| Ilex | «Il trimestre chiude venerdì. Anche questa volta.» | Tenere una linea libera per urgenze ben pagate | Premio e rischio sono espliciti. Niente richieste immediate a linea impossibile |
| Monteluce | «Abbiamo bisogno di contarci anche la prossima settimana.» | Accettare margine minore per continuità | Distinguere fornitura, reputazione pubblica e consegna solidale su scorte vere |
| Nara | «Prima vediamo come va con due. Poi ne parliamo.» | Tenere spazio per Sofia o lavorare con altri | Dopo la prima consegna puntuale può chiedere tre lotti. [Per il progetto di Sofia](implementation/WORLD.2c.md) l’invito da quattro dipende dall’effettivo finanziamento |

### Referenti e marchi in WORLD.1b

Le [schede visibili](../src/tycoon/engine/clientDirectory.ts) usano questi nomi di fantasia e monogrammi. La tabella sopra descrive situazioni da provare. Sofia lavora al tavolo della cucina. Quando attende la risposta chiede se ci sarà posto per quattro lotti. Soltanto se ha ottenuto i fondi scherza che la cucina può tornare a essere una cucina. In caso di rinvio indica quando tornerà e riparte con un lotto. Un altro cliente può anticipare il proprio lavoro per una promessa già mantenuta.

| ID | Azienda | Referente | Marchio provvisorio |
|---|---|---|---|
| lumen | Lumen | Iris Valli | L |
| oster | Oster & Vale | Vera Keller | OV |
| marrow | Marrow | Nadia Serra | M |
| siena | Siena Labs | Bruno Bardi | SL |
| quill | Quill | Enzo Pini | Q |
| nord | Nordlicht | Liv Bauer | NL |
| petra | Petra Bio | Fatima Conti | PB |
| ilex | Ilex | Dario Fabbri | I |
| monte | Monteluce | Agnese Mori | ML |
| nara | Nara | Sofia Bellini | N |

Coordinare i ritratti originali, i loghi e le espressioni con grafica. Mantenere il medesimo ID nel profilo e sulla mappa. La battuta riguarda le abitudini d’ufficio. Niente ironia sui malati. Ripetere una notizia con altre parole non la rende un evento diverso.

Le descrizioni storiche sotto restano materiale narrativo. In particolare, per Petra distinguere requisito e riduzione del rischio. Il testo in gioco deve derivare dall’effetto verificato.

Micro-bibbia narrativa e redazionale di **Pharma Campus Tycoon**, ispirata ai pilastri del [GDD](GDD.md): un mondo italiano/mediterraneo sobrio ma vivo, leggero e umano nei toni (umorismo gentile alla *Two Point*, mai infantile né burocratese).

## Identità del campus

La tua azienda nasce come piccola officina farmaceutica conto terzi (CDMO) affacciata sulla costa della Riviera, con un solo reattore da banco, una bilancia appena calibrata e la voglia di dimostrare che la qualità non è un lusso da multinazionale. Da lì il campus può crescere in tre direzioni — produzione industriale, controllo qualità e ricerca proprietaria — fino a diventare una piattaforma biofarmaceutica internazionale.

## Marchi, clienti, rivali e investitori ricorrenti

- **Fornitori d’arredo e pausa**
  - *Alba Design* — arredi ergonomici e relax (*Poltrona Alba*, *Angolo lettura*, lampade e ceramiche calde).
  - *Officine Riviera* — macchine da bar, arredi conviviali e svago retrò (*Jukebox Riviera*, *Caffetteria*, *Sala giochi*).
- **Clienti storici (`BOOK` in `src/tycoon/model.ts`)**
  - *Lumen* (pilota) — piccolo committente della prima ora, specifiche morbide.
  - *Oster & Vale* (standard) — puntualità svizzera: contano le date, non le scuse.
  - *Marrow* (scala) — lotti clinici ad alta tensione, basta uno scarto per perdere fiducia.
  - *Siena Labs* (standard) — partner affezionato: chiudi pulito e torna con un nuovo ordine.
  - *Quill* (pilota) — cede volentieri processi in cambio di tariffe modeste.
  - *Nordlicht* (sterile) — flaconi freddi, zero compromessi fuori dalla suite.
  - *Petra Bio* (sterile) — biologici esigenti: isolatore obbligatorio.
  - *Ilex* (scala) — urgenze di fine trimestre, buon compenso e finestre strette.
  - *Monteluce* (standard) — ospedale di riferimento, molto attento alla reputazione.
  - *Nara* (pilota) — giovane startup che cresce al ritmo del tuo campus.
- **Rivali di mercato (`rivals` in `src/tycoon/model.ts`)**
  - *Helix Nord* — veterano del conto terzi, listini regolari e tempi prevedibili.
  - *Vanta Bio* — aggressivo sui biologici e sulle commesse sterili.
  - *Kite & Morrow* — colosso dei brevetti: si muove lento, ma pesa sul mercato.
- **Investitori (`src/tycoon/finance.ts`)**
  - *Milano Bio-Angels*, *Lombardia Innovazione Fund*, *Pan-European Life Sciences*, *Geneva Biotech Capital*, *Sovereign Wealth Pharma Fund*, *Piazza Affari & Euronext*.

## Convenzioni redazionali (mobile-first)

1. **Formula chiara per ogni scheda**: ogni tecnologia (`blurb` / `deep`), stanza (`blurb` / `roomLevelNote`), attrezzatura (`gearNote` / `gearUpgradeNote`) e arredo (`DECOR_CATALOG.blurb`) deve chiarire **cosa fa, con quali numeri reali e quali prerequisiti o compromessi ha**, restando leggibile su schermo mobile.
2. **Terminologia unificata**:
   - **Padronanza tecnica**: l'approfondimento a pagamento di una tecnologia già sbloccata (`hasMastery`, pulsante *Approfondisci*, badge *Approfondita*, diciture `"con padronanza"`).
   - **Specializzazione**: la tecnologia *Specializzazione* e la relativa qualifica di reparto del personale.
   - **Specializzazione veterana**: il bonus acquisito per esperienza ai livelli 5 o 6 dello staff.
3. **Nessun gergo interno**: vietate formulazioni da sviluppo o migrazione (es. *"campus esteso"*, *"vecchi contratti"*, *"sarà un servizio dedicato"*).
4. **Lore discreta**: nei testi funzionali la lore entra con mezza battuta o con i nomi dei marchi/clienti, senza mai nascondere numeri o prerequisiti.

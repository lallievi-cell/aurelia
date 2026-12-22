# Lore e tono di Pharma Campus Tycoon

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

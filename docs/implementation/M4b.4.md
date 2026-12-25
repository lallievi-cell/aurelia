# M4b.4 · C2 Partnership e I3 Riserva

## C2 · Partnership

Dopo Clienti ricorrenti (`rinnovi`), **80.000 €** e **9 punti**. Sblocca la **Sala incontri** (`meeting`, 3×2, 2 postazioni, 55.000 €, 1.000 €/sett., max 1 per campus, ruolo `commercial`), il **Tavolo negoziale** (20.000 €, 300 €/sett., 0 kW, limite 1), il **Terminale accordi** (16.000 €, 300 €/sett., 1 kW, limite 1) e il supporto a parete **Portafascicoli clienti** (1.500 €, solo `meeting`, unico per stanza, comfort 0).

La stanza diventa operativa quando è collegata alla Direzione, non è in pausa, dispone di entrambe le dotazioni alimentate e ospita un commerciale presente. Il giocatore sceglie un cliente partner e investe **6.000 €** per avviare un accordo a obiettivi senza intaccare le offerte spot:
- **Base**: 3 lotti, scadenza 12 sett. (aggiustata per fascia), premio obiettivi **+18%** sul compenso base (**+28%** con padronanza), fiducia **+6** (**+9** con padronanza), penale ritardo **12.000 €**.
- **Clausole opzionali selezionabili**: *Zero scarti* (**+8%** premio; se compare anche 1 scarto il premio scende al 60%), *Corsia veloce* (**−3 sett.** scadenza, **+10%** premio, penale ritardo **20.000 €**), *Volume esteso* (**+1 lotto**, **+12%** premio).

Finché l’accordo è attivo, un interlocutore sede al Tavolo negoziale in 3D, i lotti collegati mostrano il badge **Partnership** nella bacheca Contratti e non è possibile demolire la Sala incontri. Al completamento entro scadenza (`week <= dueWeek`) viene pagato il premio obiettivi; alla scadenza superata scatta una sola penale e −6 fiducia. La padronanza si sblocca completando il primo accordo. I salvataggi precedenti senza campo `partnership` restano compatibili (normalizzazione sicura di eventuali valori corrotti).

## I3 · Riserva

Dopo Monitoraggio consumi (`monitoraggio`), **100.000 €** e **11 punti**. Apre il **terzo posto** in **Centralina** (`power`, sia sulle stanze esistenti sia sulle nuove costruzioni), l’**Accumulatore** (28.000 €, 450 €/sett., 0 kW, limite 1) e il supporto a parete **Indicatore di riserva** (1.500 €, solo `power`, unico per stanza, comfort 0).

L’Accumulatore immagazzina soltanto il **surplus elettrico** reale fino a **12 kW·sett.** (+**3 kW/sett.** max) e protegge **un solo reparto scelto** durante i picchi di consumo fino a `min(carica, 6 kW)`. Con padronanza i limiti salgono a **18 kW·sett.**, **+4 kW/sett.** di ricarica e **9 kW** di erogazione massima. Durante un picco la riserva si scarica progressivamente, sblocca il requisito di padronanza (`reserveSustained`) e segnala l’eventuale esaurimento. Rimuovere il reparto protetto o vendere l’Accumulatore pulisce automaticamente `reserveTarget`/`reserveCharge`. I salvataggi precedenti normalizzano `reserveCharge` negativo a `0` e azzerano target inesistenti.

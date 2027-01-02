# Prova di carico su due linee

Venti mercati, 52 settimane per scelta. Stesso punto di partenza di [M5b.3a](https://github.com/lallievi-cell/aurelia/blob/b3ad4b153b41e1cb29a408f3bcef6619087e156f/docs/implementation/m5b3a/economia.md). Il limite indica quanti ordini la strategia prova a tenere aperti. Si accettano Pilota e Standard fattibili, dando precedenza agli specialistici, poi ai lotti e al compenso. Si firmano anche ordini a rischio. Il margine è la differenza in settimane fra scadenza e ultima consegna. Gli ordini incompleti a fine prova restano esclusi dal calcolo dei ritardi.

| Ordini aperti | Verifiche | Lotti consegnati | Ritardi su ordini conclusi | Mercati con ritardi | Margine mediano |
| ---: | --- | ---: | ---: | ---: | ---: |
| 3 | Un laboratorio | 1.189 | 2 su 453 (0,4%) | 2 su 20 | 5 |
| 4 | Un laboratorio | 1.184 | 18 su 454 (4,0%) | 14 su 20 | 4 |
| 5 | Un laboratorio | 1.181 | 51 su 457 (11,2%) | 18 su 20 | 2 |
| 5 | Due laboratori | 1.243 | 45 su 494 (9,1%) | 17 su 20 | 3 |
| 5 | Laboratorio e Sala completa | 1.240 | 44 su 494 (8,9%) | 17 su 20 | 3 |

Margine in settimane, mediana superiore. Ogni riga copre 1.040 settimane. I due percorsi con una persona in più iniziano dalla stessa partita prima di investire. La composizione degli ordini può poi divergere. Un singolo ritardo di differenza fra le due soluzioni a cinque ordini non è sufficiente per preferire una delle due. Aumentare l’impegno commerciale con un solo analista fa crescere i ritardi senza far crescere il numero di lotti. Prima di restringere i tempi, verificare come si capisce il rischio alla firma, includendo le attese con urgenze e ordini più grandi.

[Scorte, assenze e ordini selezionati](../m5b3a/pressione.md) · [Ripeti la prova a tre, quattro e cinque ordini](../../../scripts/m5b3b-carico.mjs) · [Registro della PR di Q3](https://github.com/lallievi-cell/aurelia/pull/368)

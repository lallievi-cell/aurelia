# ANIM.4 · Appoggi, svolte e presa alla scrivania

## Cosa guardare

Segui una scarpa lungo una fuga del pavimento. Quando il personaggio cambia direzione, lo sguardo deve anticipare il bacino, mentre il piede che sostiene il peso resta vicino allo stesso punto. All'arresto il busto si inclina appena in avanti, poi si assesta. In Direzione guarda la mano che lascia lo schienale, poi i polpastrelli sulla tastiera.

![Stessi istanti in ANIM.3 a sinistra e ANIM.4 a destra, svolta in stanza, corridoio con valigetta e digitazione](../art/anim-movimenti/confronto.webp)

Fotogrammi di prova con i modelli 3D e le animazioni di gioco. Il fondale di studio rende più facile seguire le scarpe. Il confronto usa come riferimento [ANIM.3](https://github.com/lallievi-cell/aurelia/pull/351).

## Intervento e limiti

- **Piedi** · La gamba accompagna la velocità del terreno al distacco e al ritorno del tallone. La lunghezza del passo e la durata dell'appoggio dipendono dalla distanza effettiva. Durante la rotazione si conserva il punto di contatto di ciascuna scarpa, con una correzione limitata per evitare gambe incrociate o allungate.
- **Svolte** · La routine in stanza e il percorso in corridoio leggono la prossima curva. Lo sguardo ha fino a 205 ms di anticipo a velocità normale, il bacino fino a 129 ms. Sono esclusi soste, inversioni nette e tratti oltre la destinazione. Il busto accompagna la frenata senza interferire con le prese o le pose di lavoro.
- **Mani** · Il polso segue la poltrona mentre gira e si stacca gradualmente. Per la tastiera la misura usa la superficie della mano deformata dall'animazione. Le ossa delle dita da sole lasciavano passare un difetto visibile.
- **Compatibilità** · Nessuna modifica a percorso, precedenze, orari, ordini, interfaccia o salvataggi. Nessuna migrazione. La pausa mantiene la posa, il movimento ridotto disattiva l'anticipo e l'assestamento. Le prove sul modello GLB non attestano la stessa qualità del modello di emergenza.

## Misure ripetibili

La prova su rettilineo di `g20-cast.mjs` segue lo stesso vertice della suola sinistra in 12 corporature per due secondi a 60 Hz. Per ciascuna persona somma lo scorrimento orizzontale negli intervalli in cui entrambe le letture di altezza sono ≤ 0,006 e lo divide per la distanza percorsa dal corpo negli stessi intervalli. Qui è riportato il valore peggiore fra le 12 persone.

| Percorso | ANIM.3 | ANIM.4 | Intervalli di contatto per persona con ANIM.4 |
| --- | ---: | ---: | ---: |
| In stanza a 0,8 unità/s | 2,04% | 0,08% | 53–62 |
| Corridoio a 1× | 4,89% | 0,10% | 11–17 |
| Corridoio a 2× | 4,86% | 0,25% | 7–12 |
| Corridoio a 4× | 52,33% | 46,29% | 7–8 |

**A 4× lo scorrimento resta visibile.** Il corpo avanza di 0,384 unità per fotogramma a 60 Hz. La falcata è limitata per conservare le proporzioni e la leggibilità del passo. I pochi intervalli a contatto rendono la misura più sensibile alla fase iniziale. Ripetere a 30 Hz e su telefono prima di cambiare cadenza o durata dell'appoggio.

- **Curva in stanza** · Nel filmato di studio, fra i fotogrammi 21 e 36 a 30 Hz, lo spostamento cumulativo dei centri di appoggio passa da 0,271 a 0,047 unità sui medesimi 15 intervalli validi (−83% circa). Si sommano le distanze sul piano di entrambe le scarpe con peso del contatto superiore a 0,9999 nei due campioni consecutivi. È una misura separata dal test su rettilineo. Il test automatico ripete la curva nei due sensi e controlla anche la distanza laterale fra i piedi.
- **Direzione** · Su 12 corporature distribuite fra le quattro rotazioni della scrivania, la distanza minima dai tasti passa da −0,0336 a +0,00134 nelle coordinate della scrivania. Il contatto più distante al fondo del gesto è +0,00633. Durante la rotazione della poltrona il massimo spostamento della base delle dita sinistre tra campioni a 19,4 ms scende da 0,1011 a 0,0614 (−39%). Il test verifica anche che le mani si alternino e che la presa iniziale resti sullo schienale.

## Come ripetere il collaudo

Dalla radice del progetto con Chromium di Playwright o `CHROMIUM_PATH` configurato.

```sh
node --experimental-strip-types --test scripts/g22-*.test.mjs scripts/b13-grip.test.mjs scripts/b13-desk.test.mjs
node --experimental-strip-types scripts/g20-cast.mjs --rows
node scripts/g22-turn-studio.mjs test-results/anim4-locale
node scripts/g22-turn-studio.mjs test-results/anim4-corridoio --corridor
```

Per ripetere il confronto, impostare `ANIM3_ROOT` sulla radice di una copia di `978641e` ed eseguire gli ultimi due comandi con cartelle di destinazione diverse. L'opzione `--preview` salva solo i fotogrammi chiave. Il file `frames.json` conserva la sequenza completa delle misure.

Nel campus vero, provare una pausa nel mezzo della presa e rientrare da un'altra scheda. Verificare che un cambio d'incarico faccia lasciare la sedia prima della partenza. Controllare il personale con valigetta e kit agli incroci con carrelli, anche cambiando da 1× a 4× e poi a 2×. In Chromium sono state provate le interazioni alla scrivania, il rientro e le precedenze. Restano da provare su dispositivo fisico le curve affollate con abiti protettivi, la sospensione dell'app e la resa a frequenza ridotta.

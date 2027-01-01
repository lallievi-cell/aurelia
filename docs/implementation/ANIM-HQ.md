# Direzione · Sedersi alla scrivania

## Obiettivo

Entrare dal lato aperto della poltrona, sedersi e avvicinarsi alla tastiera. Percorrere la traiettoria inversa quando termina la visita. Lo schienale, i braccioli e il segnale devono seguire la seduta. Il cassetto rimane chiuso durante la digitazione e quando la postazione è vuota.

## Criteri di accettazione

- Verificare ingresso, lavoro, alzata, uscita e interruzione a metà movimento, con scrivania ruotata e pose a movimento ridotto.
- Mantenere il punto di accesso del percorso, le dita sulla tastiera e la posizione delle altre postazioni. Se manca lo spazio per la manovra, il personaggio resta all'esterno.
- Nessun comando, costo, modifica al salvataggio o nuovo requisito per la Direzione.

## Cosa cambia nel campus

Nella versione [UX8.8](https://github.com/lallievi-cell/aurelia/commit/a4553bf154516115f24f9f2fe597d01878d4bd2e) la poltrona faceva parte della stessa geometria del tavolo. Il personaggio percorreva un segmento dritto fino al punto di lavoro. In più, il semplice stato di attività del mobile faceva scorrere il cassetto a intervalli di circa tre secondi.

Ora il personaggio si sposta di lato, porta la mano al bordo dello schienale, arretra e gira la poltrona. Piega le ginocchia davanti al cuscino, ruota insieme alla seduta e si avvicina alla tastiera. Quando deve ripartire, anche con una nuova assegnazione, ripercorre la sequenza dal punto raggiunto. Il cassetto resta chiuso. Nel gioco manca un gesto che richieda di aprirlo.

![Ingresso laterale, rotazione, tastiera e uscita con il modello di gioco in studio](../art/anim-hq/movimento.webp)

*Due viste ravvicinate dello stesso modello 3D con le animazioni di gioco.*

![Tre istanti della visita spontanea in Direzione nella versione mobile](../art/anim-hq/campus.webp)

*Partita di prova in Chromium, finestra da 390 × 844. La simulazione viene fermata per ogni cattura.*

## Implementazione

- In `tools/blender/front_desks.py` la poltrona ha una geometria separata, un cuscino più basso e un bordo anteriore più corto. Rigenerato `frontDesks.generated.ts`. I segnali anteriori seguono lo schienale, quelli posteriori restano sulla scrivania.
- `deskSeating.ts`, `frontDesks.ts` e `productionAssets.ts` separano il gesto dallo stato della stanza. La poltrona segue il personaggio anche durante una visita spontanea. Senza contatto rimane al suo posto. Il cassetto ha perso il movimento periodico.
- `staffWorkContact.ts`, `staffRoutine.ts` e `threeCampus.ts` coordinano il passo, la mano, il bacino e la rotazione. La manovra dura 1,94 secondi in ciascun senso a velocità normale. Durante una visita spontanea la permanenza alla tastiera è di 2,55 secondi. Se un muro o un altro arredo occupa lo spazio laterale, il personaggio può osservare la postazione in piedi. L'ingombro di costruzione rimane invariato.

## Verifiche locali del 1 gennaio 2027

- `scripts/b13-desk.test.mjs` controlla la continuità del percorso nelle quattro direzioni, il ritorno da tre interruzioni parziali e dalla posa completa, la posa ridotta, i segnali e lo spazio laterale. Campiona il corpo deformato del modello GLB di p2 su 117 fotogrammi, nei volumi di schienale, cuscino e piano di lavoro. La mano può toccare il bordo superiore.
- `scripts/b12-assets.test.mjs` verifica il cassetto e la poltrona vuota in 720 campioni, con la scrivania attiva, in attesa, fuori servizio e nuovamente attiva. Le altre otto postazioni conservano le prove di movimento. In `scripts/b4-activity.test.mjs` la prova di vendita distingue zero clienti e quota positiva secondo le regole già presenti. Nessun cambiamento alle vendite.
- `scripts/b13-campus.mjs --audit` sulla build Pages locale con WebGL ha verificato il cambio di assegnazione dalla scrivania a Ricerca. Nessuno spostamento istantaneo di p2 al cambio. Una seconda prova da nuova partita ha seguito ingresso, lavoro e uscita di p2 con il cassetto fermo in tutti gli 82 campioni. Controllati anche i bersagli delle dita con `scripts/g21-contacts.mjs`.
- Superati 583 test grafici, 667 test del motore, verifica dei 139 ingombri, TypeScript e build di sviluppo, produzione e Pages. ESLint sui file modificati ha segnalato solo quattro avvisi su nomi già inutilizzati in `threeCampus.ts`. La build di produzione ha saltato la migrazione in assenza di DATABASE_URL.

## Limiti e prossima prova

La verifica mobile usa Chromium con touch emulato e rendering software. Restano da valutare la fluidità su telefono fisico e la resa da vicino con altre corporature. Questa correzione riguarda la scrivania della Direzione. Le sedute di mensa, area relax e colloqui usano altre geometrie e vanno osservate separatamente prima di estendere il movimento.

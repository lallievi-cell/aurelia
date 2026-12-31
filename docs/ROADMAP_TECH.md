# Pharma Campus Tycoon · Albero tecnologico

Luca ha dato priorità al ciclo TECH prima di G3. [G2.12](implementation/G2.12.md) è [pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/52849843690). [TECH.1 e TECH.2 sono online](https://github.com/lallievi-cell/aurelia/actions/runs/52859132500). TECH.3, TECH.4 e TECH.5 sono integrate in main ([pubblicazione cumulativa](https://github.com/lallievi-cell/aurelia/actions/runs/52866353426)). [TECH.6 #327](https://github.com/lallievi-cell/aurelia/pull/327) è integrata in `c1c806e` e [pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/52869779904). Il collaudo di G2 su telefono fisico resta aperto. La [roadmap gestionale](ROADMAP.md) conserva il suo ordine. Prima di intervenire sui file condivisi verificare [integrazioni e responsabilità](PIANO_INTEGRAZIONE_V31.md).

## Cosa deve riuscire a fare chi gioca

Trovare cosa serve al campus, seguire i passaggi mancanti, capire cosa si ottiene e tornare al progetto senza perdere l’orientamento. La ricerca confermata resta l’unica azione di questa vista che spende risorse. I costi degli oggetti si pagano in fase di acquisto.

| Tappa | Cambiamento | Quando è verificabile |
| --- | --- | --- |
| [TECH.1](implementation/TECH.1-2.md) | Controllo della mappa e miniature | Trascina da un nodo, aggiungi un dito, pizzica e prosegui col dito rimasto. Il punto sotto le dita rimane stabile finché lo consentono i bordi. Il rilascio frena, un nuovo gesto interrompe l’inerzia. Ogni nodo ha il suo modello anche al 50% e in panoramica. |
| [TECH.2](implementation/TECH.1-2.md) | Geometria e distribuzione dei sette rami | Pannelli affiancati e centrati, corsie per i collegamenti e prime due colonne di ciascun ramo entro 320 px. Tutti i nodi e le dipendenze devono restare raggiungibili, senza sovrapposizioni fra schede. Controllare anche rotazione, ricerca dal catalogo e rientro. |
| [TECH.3](implementation/TECH.3.md) | Zoom a tre livelli | Da lontano leggere nomi dei sette rami, progressi, miniature e obiettivo. A media distanza distinguere tecnologie, disponibilità e collegamenti principali. Da vicino vedere modello, nome, costo, requisiti e ricompensa. Passando fra i livelli conservare punto osservato e selezione. |
| [TECH.4](implementation/TECH.4.md) | Direzione artistica dei nodi | Cornici originali in rilievo, materiale e luce coerenti col campus, gerarchia di icone e tipografia. Distinguere pronta, bloccata, acquisita e approfondita anche senza colore. Provare nomi lunghi, livelli e contrasto su piccolo schermo. |
| [TECH.5](implementation/TECH.5.md) | Percorsi e minimappa | Evidenziare il percorso completo fino all’obiettivo, differenziare dipendenze dirette e trasversali e rendere leggibili i bivi. Raggiungere un requisito dalla minimappa e tornare all’obiettivo con un gesto. Verificare percorsi condivisi e tappe già acquisite. |
| [TECH.6](implementation/TECH.6.md) | Schede e anteprime degli sblocchi | Anticipare cosa cambia nel campus, mostrare stanze, strumenti, decori e potenziamenti reali con gli stessi modelli del negozio. Separare spesa di ricerca e acquisto successivo. Tornare da una scheda e da Ricerca senza perdere il progetto. |
| [TECH.7](implementation/TECH.7.md) | Animazioni, suoni e conferme | Alla conferma valida animare nodo e nuovi percorsi disponibili una sola volta. Rispettare audio spento e movimento ridotto. Nessuna celebrazione se l’acquisto è respinto o si riapre una scheda. |
| TECH.8 | Prestazioni e collaudo mobile | Misurare ingresso, scorrimento, memoria e tempi dei fotogrammi a freddo e a caldo. Ripetere su browser desktop, telefono stretto, orizzontale e dispositivo fisico, incluso Pixel 10 Pro se disponibile. Verificare anche la crescita verso 75 tecnologie, ripresa dopo interruzione e assenza di regressioni sui salvataggi. |

## Regole comuni e consegna

- Base di confronto per TECH.1 e TECH.2 in `da0ec99`. Il [catalogo](CONTENT_INVENTORY.md) contiene 51 tecnologie e il grafo 60 dipendenze. I numeri descrivono questa base. Derivare sempre le verifiche di completezza dal catalogo corrente.
- Nessuna migrazione per TECH.1–6. Posizione della vista, zoom e selezione sono locali. Lasciare intatti identificativi, costi, progressi, prerequisiti e contenuti. La disposizione dipende dall’area visiva, distinta dai vecchi rami dei salvataggi.
- Per ogni passo registrare nella [consegna](DEVELOPMENT_STATUS.md) le prove ripetibili, gli eventuali limiti e il passo seguente. Distinguere prove in locale, controlli della PR, deploy Pages e collaudo su dispositivo fisico.

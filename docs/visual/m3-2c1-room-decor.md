# M3.2c.1 — Lived-in Atelier 3D Room Decor (GMP-compliant)

2026-12-19. Fix GMP/laboratorio sul branch `aurelia-ux/m3-2c2-decor-comfort-casework` off `main` `a1ffdf5` (Pages `50546738091` in corso).

## Regole reali di idoneità per zona (GMP / laboratorio)
Corretto il difetto segnalato in revisione: niente piante con terra, bacheche di sughero, zerbini in tessuto o erogatori d'acqua aperti dentro laboratori, impianti GMP, suite sterili o spogliatoi.

- **Aree uffici e comuni non classificate (`hq`, `lounge`, `canteen`, `regulatory`)**: piante d'olivo/ficus in terracotta (distanza minima `1,35m`), erogatori d'acqua con bicchieri, cestini avorio, zerbini tessuti, orologi con cornice in ottone e bacheche in sughero.
- **Aree GMP, laboratori e camere bianche (`pilot`, `plant`, `sterile`, `qc`, `discovery`, `stability`, `preclinical`, `gown`)**: solo **cestini in acciaio inox lavabili**, **tappetino adesivo blu (tacky-mat)** a soglia porta, **orologio inox a filo parete** e **poster laminato/SOP**. Zero piante, zero bevande/boccioni, zero sughero o tessuti.
- **Logistica & impianti (`warehouse`, `pack`, `shipping`, `cold`, `quarantine`, `power`, `water`)**: cestini e segnaletica/poster (bacheca solo in `warehouse`/`shipping`); nessun erogatore o pianta.
- **Clinica (`phase1`, `phase23`)**: erogatore d'acqua, cestini, orologio e poster (nessuna pianta in vaso).
- **Mobili secondari non-starter (`threeCampus.ts`)**: sostituito il vecchio bancone cromato lucido + schermo neon blu `0x0284c7` (visibile anche dietro il divano in `Sala relax`) con mobile Atelier coerente alla famiglia stanza (legno in aree comuni, smalto/acciaio satinato nei lab) e spia di stato sobria.

## Vincoli tecnici invariati
- Oggetti a terra registrati individualmente con `rememberStaffObstacle(room, [prop])`; tappetini/zerbini senza ostacolo.
- Oggetti a parete nel gruppo cutaway `upper`, con controllo diretto su `roomSignPlan`, porte e finestre.
- Zero modifiche a salvataggi e zero bonus fittizi.
- Nota: questo stesso vincolo di zona (`office/hospitality` vs `cleanroom/lab/utility`) sarà imposto anche al futuro catalogo decori acquistabili `M3.2c.2`.

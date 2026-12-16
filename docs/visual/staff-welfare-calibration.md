# M2.3 welfare — calibration evidence, 2026-12-16

Source: GitHub Actions Aurelia Engine run 49870663142, calibration job 153679684341, candidate 79cfbc6cf5d6eb9b7af0328b7f59b3e7b0f10af5. Job completed successfully. 140 starter baseline trials plus 60 welfare trials; 20 paired seeds per welfare mode, base production policy. All welfare trials: zero bankruptcies, zero reconciliation errors at the sampled horizons.

| Option | week 52 paired median extra lots / core net | week 104 | week 260 | week 260 median visits |
|---|---|---|---|---|
| Sofa | +1 / €36,647 | +2 / €281,864 | +7 / €708,168 | 25 |
| Sofa + coffee | +1 / €28,647 | +3 / €273,864 | +8 / €1,095,635 | 24 |
| Canteen | +1 / −€72,053 | +2 / €94,743 | +5 / €178,860 | 20 |

Core net here is the calibration script's cumulative metric, not a separately measured ROI. Paired medians are not the difference between group medians. Canteen is not the preferred small-campus investment; it offers potential capacity at higher fixed cost. Keep current candidate prices pending scale evidence. The test only purchases one table and counter and uses the starter operator/QA population, so it cannot establish whether the second table or higher-density campus makes canteen competitive. Next economic gate: compare equal seed/site/power/workload configurations with 2, 4 and 8 eligible employees, no welfare vs sofa/coffee vs one- and two-table canteen, measure seat saturation, missed rest, actual work fraction, morale, capex, recurring costs, cash and delivered batches; preserve first-lot safety and no double booking. Do not equate automatic simulation with visual or human playtest. No balance change in this evidence commit.

# Results tables

Most numbers in the top-level [README](../README.md) trace to a CSV here; the rest are listed with the script that computes them in [CLAIMS.md](../CLAIMS.md). The CSVs were generated from the results database by `python scripts/export_results.py` (plus
`simulate_routing.py` and `analyze_calibration.py`, which write their own).

| File | Contents |
|---|---|
| `accuracy_by_variant_tier.csv` | accuracy, silent-failure rate, exact-match rate per variant × tier |
| `primary_analysis.csv` | **RQ1**: V2 vs V1 per tier. McNemar p, bootstrap CI, BH-adjusted p |
| `model_effect.csv` | exploratory model effect (V3 vs V1, V4 vs V2) |
| `interaction.csv` | 2×2 interaction contrast (difference-in-differences) |
| `silent_failures.csv` | silent-failure counts and rates |
| `error_taxonomy.csv` | single-bucket failure classification per variant × tier |
| `query_efficiency.csv` | median execution time of correct queries (weak proxy, see Limitations) |
| `routing_comparison.csv` | **RQ2**: six routing policies + oracle bound |
| `routing_threshold_sweep.csv` | 51-point routing accuracy cost curve |
| `calibration.csv` | **RQ3**: reliability-curve bins (mean confidence vs observed accuracy) |

## Rerunning

Seeded steps (the bootstrap and the random routing draw) pick rows by position, so since
November 2026 those scripts sort by question id first. On the database that
`scripts/rebuild_db.py` restores, 7 of these 11 tables come out identical, including
`primary_analysis.csv` and `model_effect.csv`. The other four differ for known reasons, and
the published files were left as they were.

| Table | What differs on a rerun | Why |
|---|---|---|
| `interaction.csv` | one bound: the simple tier's low end is -8 instead of -10. Both intervals include zero | it depended on the original database's row order, which is lost |
| `routing_comparison.csv` | the `random` row: 71.7% instead of 78.3% | the same reason; it is a single random draw. Over 100,000 draws random routing averages 75.5% (`analyze_supplementary.py`, section 5) |
| `routing_comparison.csv`, `routing_threshold_sweep.csv` | costs, by at most $0.000004 | the saved runs keep each cost to six decimals |
| `query_efficiency.csv` | the median times | queries are timed again when the database is restored |

## Provenance

- Restricted to `replicate = 1` (the analysed matrix) and to runs whose API call succeeded
  (`error_message IS NULL`), so free-tier rate-limit failures are treated as *pending*
  rather than as wrong answers.
- **Complete: all 600/600 matrix cells** (4 variants × 3 tiers × 50 questions) generated,
  executed, and scored. 0 extraction failures, 0 timeouts. These tables are final.

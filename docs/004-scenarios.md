# ADR 004 — Real cash flows and inflation scenarios

Accepted. [Model](../web/finance.js) · [Numerical tests](../web/finance.test.js)

For the deterministic projection, divide the nominal growth factor by the inflation factor and take its twelfth root. Apply that monthly real return to end-of-month deposits and withdrawals. Use log1p and expm1 near zero and the exact month count at zero. The required contribution floors at zero when initial capital funds the goal.

For sensitivity analysis, sample overlapping 12-month IPCA blocks with replacement. A fixed seed makes 1,000 paths reproducible. Preserve monthly ordering within blocks because deposits made after a price shock experience a different return. Report empirical percentiles of balances at each year, not a single path selected at the terminal date.

The simulation varies inflation alone. It does not model asset volatility, correlation with interest rates, taxes or fees. Resampling a short record cannot represent unseen regimes. The percentiles describe these scenarios only.

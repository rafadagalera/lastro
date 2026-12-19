# ADR 002 — Compute purchasing power from monthly factors

Accepted. See [calculation](../web/inflation.js) and [examples](../web/inflation.test.js).

## Context

Someone switching between monthly and annual views expects the same corrected amount for the same dates. Adding percentages produces a misleading result. A 10% increase followed by a 10% decrease turns R$ 100 into R$ 99.

## Decision

Compute rolling twelve-month factors before slicing the visible series. For the calculator multiply the starting amount by the product of all selected monthly factors, including both endpoints. Round at presentation. The chart selector affects only the plotted series.

## Consequences

Switching periods requires no server round trip. Eleven preceding months are needed for the earliest annual value, so the dashboard hides unsupported durations. Published monthly rates are rounded and the browser uses floating-point arithmetic. The calculator provides an estimate for exploration. Settlement calculations would require agreed index levels, precision and rounding rules.

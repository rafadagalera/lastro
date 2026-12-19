# ADR 001 — Replace the complete observation window

Accepted. This record documents the existing ingestion path in [Lastro.java](../src/main/java/dev/lastro/Lastro.java).

## Context

SGS 433 publishes one rate per month. An append-only import would miss revisions to older months. The chart needs eleven observations before its first annual point.

## Decision

Every six hours, request the series from January five calendar years back. Sort by month, reject duplicates and gaps, and check the first and last dates. Reject a last month older than the stored one. Write one JSON document and its timestamp with a single H2 MERGE.

## Consequences

Readers see a complete version even when the next download fails. Before the first successful import, the API returns 503. A later correction replaces the earlier value. We cannot reconstruct what a visitor saw before that correction.

If revision history becomes a requirement, retain immutable batches keyed by collection time and move the current pointer in the same transaction.

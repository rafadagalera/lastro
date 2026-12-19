# ADR 003 — Share one React dashboard between two delivery modes

Accepted. See [the dashboard entry point](../web/main.jsx).

## Context

The portfolio runs on GitHub Pages. Running a Java process continuously solely to demonstrate a monthly series would introduce an additional availability dependency.

## Decision

Use the same JSON shape for both modes. The Spring Boot build reads /api/ipca. A build with VITE_DEMO=true reads a sibling snapshot.json exported from that endpoint. Bundle fonts with the application and resolve assets relative to the page.

## Consequences

The preview works under /lastro/ without a cross-origin API. It remains frozen until a new export is deployed. The footer distinguishes a static copy from the running service and shows collection time in São Paulo. A successful Java refresh does not update Pages.

For each release compare the newest month, a twelve-month value and a CSV export across modes. Revisit the hosting decision if automatic updates become part of the public promise.

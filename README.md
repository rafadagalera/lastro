# Lastro

Brazilian inflation monitor with a Java 21 ingestion service, Spring Boot, H2 and React.

[Explore the dashboard](https://rafadagalera.github.io/lastro/) · [Source series — IPCA, SGS 433](https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json)

## Run locally

Use JDK 21, Maven 3.8+ and Node 22.21+.

```sh
(cd web && npm ci && npm test && npm run build)
mvn test
mvn spring-boot:run
```

Open http://localhost:8080 after the first fetch. GET /api/ipca returns the collection timestamp and sorted monthly rates in percentage points. The first request may return 503 until the first valid batch arrives.

## Why replace the whole window?

Every six hours the service downloads monthly IBGE observations from January five calendar years back. The small window makes a full read inexpensive and picks up revisions. Dates, continuity, uniqueness and freshness are checked before a single MERGE replaces the snapshot. H2 persists it under data/ across restarts. A failed fetch leaves the previous snapshot readable. This design targets a single instance and retains no revision history.

React compounds monthly factors (1 + rate / 100) before rounding. Every rolling point includes that month and the preceding eleven. The calculator uses every selected month, including both endpoints. Estimates use published rounded monthly rates and can differ from official index-level calculations.

## Static preview

GitHub Pages serves a dated export. To refresh it, build with VITE_DEMO=true npm run build in web, copy the static directory contents to the host and save the running API response as snapshot.json alongside index.html. Build again without VITE_DEMO for the connected version.

## Design and architecture

- [Dashboard design system](DESIGN.md)
- [ADR 001 — Snapshot replacement](docs/001-snapshot.md)
- [ADR 002 — Inflation compounding](docs/002-compounding.md)
- [ADR 003 — Static preview and live API](docs/003-static-preview.md)
- [ADR 004 — Real cash flows and inflation scenarios](docs/004-scenarios.md)

# ShopLedger workshop submission

This fork completes **ticket #1: invoice totals and GST breakdown differ from
what the customer was billed**. The work is on branch `fix/shop`; its pull request
targets this fork's `main` and should remain unmerged for workshop review.

## Architecture (CP2)

![ShopLedger architecture and order flow](docs/architecture.png)

The editable source is [docs/architecture.svg](docs/architecture.svg).

## Run locally

Use Node.js 22 or newer:

```sh
npm install --package-lock=false
npm start
```

Open http://localhost:3000. Placing orders and recording payments changes the
tracked database. Use a temporary project copy for manual reproduction.

## Tests (CP3 and CP4)

```sh
node --test
```

Tests use Node's built-in runner and independent in-memory fixtures. They never
read or write `data/db.json`. The original `npm test` placeholder is unchanged.

The commit history preserves passing characterization tests, followed by failing
regression tests, followed by the production fix. Only `lib/invoice.js` changes
application behaviour; it reuses checkout's existing pricing calculation.

See [ticket-1-validation.md](docs/ticket-1-validation.md) for the cause, before/after
results, updated characterization tests and manual review.

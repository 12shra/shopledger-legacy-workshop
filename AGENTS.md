# ShopLedger project instructions

## Stack and modules
- Node.js 22+; CommonJS; Express 4; body-parser; plain HTML/CSS/JavaScript.
- `server.js` serves `public/` and mounts the four routers in `routes/`.
- `lib/pricing.js`, `coupons.js`, `tax.js`: checkout, discounts and GST.
- `lib/invoice.js`: invoice figures and printable HTML.
- `lib/inventory.js`, `orders.js`: stock and order lifecycle.
- `lib/ledger.js`, `dates.js`: customer credit, settlements and dates.
- `lib/reports.js`: dashboard and invoice reconciliation.
- `lib/store.js`: synchronous reads/writes to `data/db.json`.
- `config.js`: port, shop, coupon, inventory and tax settings.

## Commands
- Install existing dependencies: `npm install --package-lock=false`.
- Start app: `npm start` (default port 3000).
- Run tests: `node --test`. The original `npm test` script is a placeholder.
- Review changes: `git diff --check` and `git diff`.

## Workshop rules
- Write passing characterization tests before changing behaviour. Label incorrect
  existing behaviour `CURRENT BEHAVIOUR` until replaced by a regression test.
- Change application code only in the module(s) required by the selected ticket.
  Current ticket: #1, invoice totals/GST; application changes belong in `lib/invoice.js`.
- Tests must use in-memory fixtures; never read or write `data/db.json` in tests.
- Reproduce app behaviour in a temporary project copy, preserving the original database.
- Add no dependencies. Do not commit node_modules or package-lock.json.
- Keep fixes small, run tests, review the diff, and leave the pull request unmerged.

# Ticket #1: invoice and checkout totals

## Cause and fix

`lib/invoice.js` had a separate calculation which defaulted HSN-only items to 18%
GST, calculated tax before coupon discounts, and discounted tax-inclusive totals
without checking the coupon cap, minimum or active state.

The invoice now uses `pricing.computeTotals`, the same function as checkout. Its
existing row shape and HTML rendering are preserved. GST rates, proportional
discounts, caps and per-line rounding therefore agree with checkout. No change
was made to the checkout engine, database, routes or dependency manifest.

## Tests first

1. Commit `2dbaa6e`: eight passing characterization tests against the original
   implementation, including four named `CURRENT BEHAVIOUR` for known bugs.
2. Commit `88faa96`: correct expectations and independent regression cases, run
   before the production fix: **29 tests, 8 passed, 21 failed**.
3. After the fix: **29 tests passed, 0 failed** with `node --test`.

Four old-behaviour tests were updated to require: HSN 5% instead of 18%; order
#1002's post-discount GST; order #1004's 150 rupee discount cap; and no discount
for an expired coupon. Stable empty-invoice, 18% non-coupon, HTML escaping and
reconciliation-warning tests remain in place.

Regression coverage includes all eight workshop order examples, mixed tax slabs,
flat and percentage coupons, coupon minimums and caps, inactive/unknown coupons,
case/whitespace normalization, explicit zero/decimal/percentage GST rates,
unknown HSN fallback, line rounding, odd-cent CGST/SGST splits, missing items,
input immutability, and the reconciliation report.

## Running-app reproduction

The server ran in a temporary project copy on port 3107 with its own database.
HTTP requests exercised `/api/reports/gst-reconciliation` and the printable
`/orders/:id/invoice` endpoint.

| Check | Before | After |
| --- | --- | --- |
| Orders checked | 8 | 8 |
| Invoice/GST mismatches | 7 | 0 |
| Sum of absolute total differences | 612.01 rupees | 0 rupees |
| Order #1002 invoice total | 1,083.24 rupees | 963.90 rupees |
| Order #1002 invoice GST | 183.60 rupees | 45.90 rupees |
| Order #1002 invoice discount | 120.36 rupees | 102.00 rupees |

All eight fixed invoice HTTP pages returned 200 without a reconciliation notice.
The original and temporary database SHA-256 hashes stayed identical:
`378042acaef84300a04a1b6ea043a3e279ed0969d76dc1f9deffd91d095ceb49`.

## Manual review

- `git diff --check` passes.
- The only production module changed is `lib/invoice.js`; its public return
  fields and HTML escaping remain intact.
- No new dependencies, package lock, database edits or unrelated bug fixes.
- Tests verify line taxes sum to the displayed GST and CGST plus SGST matches GST.
- Input orders are not mutated; the reconciliation warning still detects a
  deliberately inconsistent recorded total.
- Other workshop tickets remain out of scope. Historical invoices still resolve
  coupon/tax rules from current configuration, as checkout does; versioning those
  rules is outside this ticket.

The review was performed directly by inspecting the diff and exercising tests
and HTTP endpoints; no separate automated Codex review is claimed.

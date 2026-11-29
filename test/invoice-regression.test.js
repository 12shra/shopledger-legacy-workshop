const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

// Independent in-memory examples from the ticket; never load data/db.json.
const item = (price, qty, hsn) => ({ name: 'Example item', price, qty, hsn });
const cases = [
  [1001, [item(140, 2, '0902'), item(165, 2, '0713')], '', 610, 0, 66.9, 676.9],
  [1002, [item(640, 1, '1006'), item(190, 2, '1512')], 'SAVE10', 1020, 102, 45.9, 963.9],
  [1003, [item(260, 1, '0405'), item(140, 1, '0902')], 'FLAT50', 400, 50, 49.35, 399.35],
  [1004, [item(1120, 2, '1508')], 'SAVE10', 2240, 150, 104.5, 2194.5],
  [1005, [item(640, 1, '1006'), item(180, 2, '2106')], 'FLAT50', 1000, 50, 91.96, 1041.96],
  [1006, [item(450, 2, '0405'), item(310, 1, '0901')], 'WELCOME', 1210, 60.5, 155.61, 1305.11],
  [1007, [item(450, 2, '0405'), item(190, 2, '1512')], '', 1280, 0, 127, 1407],
  [1008, [item(140, 1, '0902'), item(180, 2, '2106')], '', 500, 0, 90, 590]
];
const examples = cases.map(([id, items, coupon, subtotal, discount, tax, total]) =>
  ({ id, items, coupon, subtotal, discount, tax, total }));

for (const sample of examples) {
  test('invoice matches billed subtotal, discount, GST and total for order ' + sample.id, () => {
    const snapshot = JSON.stringify(sample);
    const result = invoice.computeInvoiceFigures(sample);
    for (const key of ['subtotal', 'discount', 'tax', 'total']) {
      assert.equal(result[key], sample[key], key);
    }
    assert.equal(Math.round((result.cgst + result.sgst) * 100), Math.round(result.tax * 100));
    assert.equal(Math.round(result.rows.reduce((sum, row) => sum + row.lineTax, 0) * 100), Math.round(result.tax * 100));
    assert.equal(JSON.stringify(sample), snapshot, 'calculation must not mutate the order');
    assert.ok(!invoice.render(sample).includes('Accountant Reconciliation Notice:'));
  });
}

test('GST reconciliation matches all eight in-memory orders', () => {
  const result = reports.getGstReconciliation({ orders: examples });
  assert.equal(result.totalChecked, 8);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
});

for (const [name, line, coupon, expected] of [
  ['explicit zero GST', { ...item(100, 1, '0902'), gstRate: 0 }, '', [0, 0, 100, 0]],
  ['decimal GST rate', { ...item(100, 1, '1006'), gstRate: 0.12 }, '', [0, 12, 112, 12]],
  ['percentage GST rate', { ...item(100, 1, '1006'), gstRate: 12 }, '', [0, 12, 112, 12]],
  ['unknown HSN fallback', item(100, 1, 'unknown'), '', [0, 18, 118, 18]],
  ['coupon minimum', item(100, 1, '1006'), 'SAVE10', [0, 5, 105, 5]],
  ['normalized coupon', item(640, 1, '1006'), ' save10 ', [64, 28.8, 604.8, 5]],
  ['unknown coupon', item(640, 1, '1006'), 'UNKNOWN', [0, 32, 672, 5]],
  ['flat coupon minimum', item(100, 1, '1006'), 'FLAT50', [0, 5, 105, 5]],
  ['welcome coupon cap', item(3000, 1, '0405'), 'WELCOME', [100, 348, 3248, 12]],
  ['wholesale coupon cap', item(4000, 1, '1006'), 'WHOLESALE15', [400, 180, 3780, 5]]
]) {
  test(name, () => {
    const result = invoice.computeInvoiceFigures({ items: [line], coupon });
    assert.deepEqual([result.discount, result.tax, result.total, result.rows[0].gstPercent], expected);
  });
}

test('line rounding and odd-cent GST split match the charged amount', () => {
  const result = invoice.computeInvoiceFigures({ items: [item(0.1, 1, '1006')] });
  assert.equal(result.tax, 0.01);
  assert.equal(result.cgst, 0.01);
  assert.equal(result.sgst, 0);
  assert.equal(result.total, 0.11);
});

test('missing items produce a zero invoice', () => {
  assert.equal(invoice.computeInvoiceFigures({}).total, 0);
});

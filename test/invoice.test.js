const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');

function order(items, coupon = '', total = 0) {
  return { id: 42, date: '05/01/2022', customer: 'Workshop customer', items, coupon, total };
}

test('empty invoice has zero figures and no rows', () => {
  assert.deepEqual(invoice.computeInvoiceFigures(order([])), {
    subtotal: 0, discount: 0, tax: 0, cgst: 0, sgst: 0, total: 0, rows: []
  });
});

test('18% items without coupons retain their billed total', () => {
  const figures = invoice.computeInvoiceFigures(order([{ name: 'Tea', hsn: '0902', price: 140, qty: 1 },
    { name: 'Sherbet', hsn: '2106', price: 180, qty: 2 }]));
  assert.equal(figures.subtotal, 500);
  assert.equal(figures.tax, 90);
  assert.equal(figures.total, 590);
  assert.equal(figures.cgst + figures.sgst, figures.tax);
});

test('CURRENT BEHAVIOUR: HSN 5% items fall back to 18% on invoices', () => {
  const figures = invoice.computeInvoiceFigures(order([{ name: 'Rice', hsn: '1006', price: 100, qty: 1 }]));
  assert.equal(figures.tax, 18);
  assert.equal(figures.rows[0].gstPercent, 18);
  assert.equal(figures.total, 118);
});

test('CURRENT BEHAVIOUR: SAVE10 taxes before discount and discounts the tax', () => {
  const figures = invoice.computeInvoiceFigures(order([
    { name: 'Rice', hsn: '1006', price: 640, qty: 1 },
    { name: 'Oil', hsn: '1512', price: 190, qty: 2 }
  ], 'SAVE10'));
  assert.equal(figures.discount, 120.36);
  assert.equal(figures.tax, 183.6);
  assert.equal(figures.total, 1083.24);
});

test('CURRENT BEHAVIOUR: SAVE10 ignores the 150 rupee discount cap', () => {
  const figures = invoice.computeInvoiceFigures(order([{ name: 'Oil', hsn: '1508', price: 1120, qty: 2 }], 'SAVE10'));
  assert.equal(figures.discount, 264.32);
  assert.equal(figures.total, 2378.88);
});

test('CURRENT BEHAVIOUR: expired coupon is still applied to invoices', () => {
  const figures = invoice.computeInvoiceFigures(order([{ name: 'Tea', hsn: '0902', price: 1000, qty: 1 }], 'DIWALI20'));
  assert.equal(figures.discount, 236);
  assert.equal(figures.total, 944);
});

test('invoice rendering escapes names and customer text', () => {
  const sample = order([{ name: '<script>alert(1)</script>', price: 100, qty: 1 }], '', 118);
  sample.customer = '<b>Customer & Co</b>';
  const html = invoice.render(sample);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&lt;b&gt;Customer &amp; Co&lt;/b&gt;'));
  assert.ok(!html.includes('<script>'));
});

test('reconciliation notice appears only when recorded total differs', () => {
  const sample = order([{ name: 'Tea', hsn: '0902', price: 100, qty: 1 }], '', 118);
  assert.ok(!invoice.render(sample).includes('Accountant Reconciliation Notice:'));
  sample.total = 117;
  assert.ok(invoice.render(sample).includes('Accountant Reconciliation Notice:'));
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tempDbPath = path.join(os.tmpdir(), `laxmi-test-${Date.now()}.db`);
process.env.LAXMI_DB_PATH = tempDbPath;

const { server, initDatabase } = require('./server');
const { encodeTursoArg, decodeTursoResult } = require('./db');

let baseUrl = '';
let ownerToken = '';
let staffToken = '';

test.before(async () => {
  await initDatabase();
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  for (const suffix of ['', '-wal', '-shm']) {
    try { fs.unlinkSync(`${tempDbPath}${suffix}`); } catch {}
  }
});

async function req(path, options = {}, token = '') {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const data = await res.json();
  return { status: res.status, data };
}

test('auth: unauthenticated requests rejected and owner/staff login works', async () => {
  const unauth = await req('/api/dashboard');
  assert.equal(unauth.status, 401);

  const ownerLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'owner', password: 'laxmi123' }),
  });
  assert.equal(ownerLogin.status, 200);
  assert.equal(ownerLogin.data.user.role, 'owner');
  ownerToken = ownerLogin.data.token;

  const staffLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'staff', password: 'staff123' }),
  });
  assert.equal(staffLogin.status, 200);
  assert.equal(staffLogin.data.user.role, 'staff');
  staffToken = staffLogin.data.token;
});

test('role guards: staff cannot access reports, settings, or purchase_price', async () => {
  const repStaff = await req('/api/reports', {}, staffToken);
  assert.equal(repStaff.status, 403);

  const prodStaff = await req('/api/products', {}, staffToken);
  assert.equal(prodStaff.status, 200);
  assert.ok(prodStaff.data.products.length > 0);
  assert.equal(prodStaff.data.products[0].purchase_price, null);

  const prodOwner = await req('/api/products', {}, ownerToken);
  assert.equal(prodOwner.status, 200);
  assert.equal(typeof prodOwner.data.products[0].purchase_price, 'number');
});

test('inventory, purchase stock-in, and sales billing stock math', async () => {
  const sku = `TEST-${Date.now()}`;
  const created = await req(
    '/api/products',
    {
      method: 'POST',
      body: JSON.stringify({
        sku,
        name: 'Test Copper Cable 4 sq mm',
        name_mr: 'टेस्ट कॉपर केबल',
        category: 'Wires & Cables',
        brand: 'Polycab',
        unit: 'coil',
        hsn_code: '8544',
        gst_rate: 18,
        purchase_price: 2000,
        selling_price: 2500,
        mrp: 2800,
        stock_qty: 10,
        min_stock_alert: 3,
        rack_location: 'Test Rack',
      }),
    },
    ownerToken
  );
  assert.equal(created.status, 201);
  const pid = created.data.product.id;

  // Purchase +5 coils
  const pur = await req(
    '/api/purchases',
    {
      method: 'POST',
      body: JSON.stringify({
        supplier_id: 1,
        bill_number: `PUR-TEST-${Date.now()}`,
        payment_mode: 'Cash',
        items: [{ product_id: pid, qty: 5, unit_cost: 2000, gst_rate: 18 }],
      }),
    },
    staffToken
  );
  assert.equal(pur.status, 201);

  // Oversell 20 coils should fail (only 15 available)
  const oversell = await req(
    '/api/sales',
    {
      method: 'POST',
      body: JSON.stringify({
        customer_name: 'Test Customer',
        is_gst_bill: true,
        items: [{ product_id: pid, qty: 20, unit_price: 2500, gst_rate: 18 }],
      }),
    },
    staffToken
  );
  assert.equal(oversell.status, 400);

  // Sell 3 coils
  const sale = await req(
    '/api/sales',
    {
      method: 'POST',
      body: JSON.stringify({
        customer_name: 'Test Customer',
        is_gst_bill: true,
        payment_mode: 'Credit',
        paid_amount: 0,
        items: [{ product_id: pid, qty: 3, unit_price: 2500, gst_rate: 18 }],
      }),
    },
    staffToken
  );
  assert.equal(sale.status, 201);
  assert.equal(sale.data.sale.total_amount, 8850); // 7500 + 18% GST
  assert.equal(sale.data.sale.payment_status, 'credit');

  // Verify remaining stock is 12 (10 + 5 - 3)
  const listAfter = await req(`/api/products?q=${encodeURIComponent(sku)}`, {}, ownerToken);
  assert.equal(listAfter.data.products[0].stock_qty, 12);

  // Clean up soft delete
  const del = await req(`/api/products/${pid}`, { method: 'DELETE' }, ownerToken);
  assert.equal(del.status, 200);
});

test('backup: owner downloads valid SQLite snapshot and staff is forbidden', async () => {
  const staffRes = await fetch(`${baseUrl}/api/backup`, {
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  assert.equal(staffRes.status, 403);

  const ownerRes = await fetch(`${baseUrl}/api/backup`, {
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(ownerRes.status, 200);
  const buf = Buffer.from(await ownerRes.arrayBuffer());
  assert.equal(buf.subarray(0, 15).toString('utf8'), 'SQLite format 3');
});

test('config & turso Hrana arg/result encoding', async () => {
  const cfg = await req('/api/config');
  assert.equal(cfg.status, 200);
  assert.equal(typeof cfg.data.hideDemoLogin, 'boolean');
  assert.equal(cfg.data.cloudMode, false);

  assert.deepEqual(encodeTursoArg(null), { type: 'null' });
  assert.deepEqual(encodeTursoArg(42), { type: 'integer', value: '42' });
  assert.deepEqual(encodeTursoArg(12.5), { type: 'float', value: 12.5 });
  assert.deepEqual(encodeTursoArg('Polycab'), { type: 'text', value: 'Polycab' });

  const decoded = decodeTursoResult({
    cols: [{ name: 'id' }, { name: 'price' }, { name: 'name' }],
    rows: [[{ type: 'integer', value: '7' }, { type: 'float', value: 2480.5 }, { type: 'text', value: 'Wire' }]],
    affected_row_count: 1,
    last_insert_rowid: '7',
  });
  assert.deepEqual(decoded.rows, [{ id: 7, price: 2480.5, name: 'Wire' }]);
  assert.equal(decoded.lastInsertRowid, 7);
});

test('bulk csv import: inserts multiple products and handles skip/update', async () => {
  const staffRes = await req(
    '/api/products/bulk',
    { method: 'POST', body: JSON.stringify({ products: [{ name: 'Denied' }] }) },
    staffToken
  );
  assert.equal(staffRes.status, 403);

  const skuA = `CSV-A-${Date.now()}`;
  const skuB = `CSV-B-${Date.now()}`;
  const imp1 = await req(
    '/api/products/bulk',
    {
      method: 'POST',
      body: JSON.stringify({
        onDuplicate: 'skip',
        products: [
          { sku: skuA, name: 'Bulk Wire 4mm', category: 'Wires & Cables', unit: 'coil', purchase_price: 3000, selling_price: 3500, stock_qty: 10 },
          { sku: skuB, name: 'Bulk Bulb 12W', category: 'LED Lighting', unit: 'pcs', purchase_price: 100, selling_price: 140, stock_qty: 25 },
          { sku: 'BAD', name: '' },
        ],
      }),
    },
    ownerToken
  );
  assert.equal(imp1.status, 200);
  assert.equal(imp1.data.inserted, 2);
  assert.equal(imp1.data.errors.length, 1);

  // Re-import skuA with skip -> skipped: 1
  const impSkip = await req(
    '/api/products/bulk',
    {
      method: 'POST',
      body: JSON.stringify({
        onDuplicate: 'skip',
        products: [{ sku: skuA, name: 'Bulk Wire 4mm Updated', selling_price: 3900 }],
      }),
    },
    ownerToken
  );
  assert.equal(impSkip.status, 200);
  assert.equal(impSkip.data.skipped, 1);

  // Re-import skuA with update -> updated: 1
  const impUpd = await req(
    '/api/products/bulk',
    {
      method: 'POST',
      body: JSON.stringify({
        onDuplicate: 'update',
        products: [{ sku: skuA, name: 'Bulk Wire 4mm Updated', selling_price: 3900, stock_qty: 15 }],
      }),
    },
    ownerToken
  );
  assert.equal(impUpd.status, 200);
  assert.equal(impUpd.data.updated, 1);

  const check = await req(`/api/products?q=${encodeURIComponent(skuA)}`, {}, ownerToken);
  assert.equal(check.data.products[0].name, 'Bulk Wire 4mm Updated');
  assert.equal(check.data.products[0].selling_price, 3900);
  assert.equal(check.data.products[0].stock_qty, 15);
});

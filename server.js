const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');
const {
  IS_TURSO,
  initDatabase,
  queryOne,
  queryAll,
  execute,
  withTransaction,
  hashPassword,
  verifyPassword,
  exportBackup,
} = require('./db');

const PORT = Number(process.env.PORT || 3456);
const PUBLIC_DIR = path.join(__dirname, 'public');
const HIDE_DEMO_LOGIN =
  process.env.HIDE_DEMO_LOGIN === 'true' ||
  Boolean(process.env.RENDER) ||
  IS_TURSO;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function getAuthUser(req) {
  const cookies = parseCookies(req);
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || cookies.le_token;
  if (!token) return null;

  const row = await queryOne(
    `SELECT u.id, u.username, u.full_name, u.role, u.active, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    token
  );

  if (!row || !row.active) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await execute('DELETE FROM sessions WHERE token = ?', token);
    return null;
  }
  return { id: row.id, username: row.username, full_name: row.full_name, role: row.role, token };
}

async function getSettings() {
  const rows = await queryAll('SELECT key, value FROM shop_settings');
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;
  return settings;
}

function requireOwner(user, res) {
  if (user.role !== 'owner') {
    sendJson(res, 403, { error: 'Owner permission required (फक्त मालकांसाठी परवानगी आहे)' });
    return false;
  }
  return true;
}

function sanitizeProductForRole(p, role) {
  if (role === 'owner') return p;
  return { ...p, purchase_price: null };
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, mode: IS_TURSO ? 'turso' : 'local', time: new Date().toISOString() });
  }

  await initDatabase();

  if (pathname === '/api/config' && method === 'GET') {
    return sendJson(res, 200, {
      hideDemoLogin: HIDE_DEMO_LOGIN,
      cloudMode: IS_TURSO,
    });
  }

  // Login
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (!username || !password) {
      return sendJson(res, 400, { error: 'Username and password are required' });
    }
    const user = await queryOne('SELECT * FROM users WHERE username = ?', username);
    if (!user || !user.active || !verifyPassword(password, user.salt, user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid username or password' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await execute('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', token, user.id, expiresAt);

    return sendJson(
      res,
      200,
      {
        user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
        settings: await getSettings(),
        token,
      },
      {
        'Set-Cookie': `le_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}`,
      }
    );
  }

  // Logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const user = await getAuthUser(req);
    if (user?.token) {
      await execute('DELETE FROM sessions WHERE token = ?', user.token);
    }
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': 'le_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0' }
    );
  }

  const user = await getAuthUser(req);
  if (!user) {
    return sendJson(res, 401, { error: 'Authentication required' });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    return sendJson(res, 200, {
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
      settings: await getSettings(),
    });
  }

  // Dashboard
  if (pathname === '/api/dashboard' && method === 'GET') {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthPrefix = todayStr.slice(0, 7);

    const [productStats, todaySales, monthSales, monthPurchases, monthProfitRow, supplierDueRow, lowStockItems, categories, recentSales, recentMovements] =
      await Promise.all([
        queryOne(`
          SELECT
            COUNT(*) AS total_products,
            COALESCE(SUM(CASE WHEN stock_qty <= min_stock_alert AND stock_qty > 0 THEN 1 ELSE 0 END), 0) AS low_stock_count,
            COALESCE(SUM(CASE WHEN stock_qty <= 0 THEN 1 ELSE 0 END), 0) AS out_of_stock_count,
            COALESCE(SUM(stock_qty * purchase_price), 0) AS stock_cost_value,
            COALESCE(SUM(stock_qty * selling_price), 0) AS stock_retail_value
          FROM products WHERE active = 1
        `),
        queryOne(`SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total FROM sales WHERE sale_date = ?`, todayStr),
        queryOne(
          `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total, COALESCE(SUM(total_amount - paid_amount), 0) AS credit_due
           FROM sales WHERE sale_date LIKE ?`,
          `${monthPrefix}%`
        ),
        queryOne(`SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total FROM purchases WHERE purchase_date LIKE ?`, `${monthPrefix}%`),
        queryOne(
          `SELECT COALESCE(SUM((si.unit_price - si.cost_price) * si.qty), 0) AS gross_profit
           FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE s.sale_date LIKE ?`,
          `${monthPrefix}%`
        ),
        queryOne('SELECT COALESCE(SUM(balance_due), 0) AS total FROM suppliers'),
        queryAll(`
          SELECT id, sku, name, name_mr, category, brand, unit, stock_qty, min_stock_alert, rack_location
          FROM products WHERE active = 1 AND stock_qty <= min_stock_alert
          ORDER BY stock_qty ASC, name ASC LIMIT 12
        `),
        queryAll(`
          SELECT category, COUNT(*) AS item_count, COALESCE(SUM(stock_qty), 0) AS total_units,
                 COALESCE(SUM(stock_qty * selling_price), 0) AS retail_value
          FROM products WHERE active = 1 GROUP BY category ORDER BY retail_value DESC
        `),
        queryAll(`
          SELECT id, invoice_number, customer_name, sale_date, total_amount, paid_amount, payment_mode, payment_status
          FROM sales ORDER BY id DESC LIMIT 6
        `),
        queryAll(`
          SELECT sm.id, sm.type, sm.qty_change, sm.balance_after, sm.reference_type, sm.note, sm.created_at,
                 p.name AS product_name, p.unit
          FROM stock_movements sm JOIN products p ON p.id = sm.product_id
          ORDER BY sm.id DESC LIMIT 8
        `),
      ]);

    const chartDays = [];
    const dayPromises = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      dayPromises.push(
        Promise.all([
          queryOne('SELECT COALESCE(SUM(total_amount), 0) AS total FROM sales WHERE sale_date = ?', iso),
          queryOne('SELECT COALESCE(SUM(total_amount), 0) AS total FROM purchases WHERE purchase_date = ?', iso),
        ]).then(([sRow, pRow]) => ({
          date: iso,
          label,
          sales: +Number(sRow.total).toFixed(2),
          purchases: +Number(pRow.total).toFixed(2),
        }))
      );
    }
    chartDays.push(...(await Promise.all(dayPromises)));

    return sendJson(res, 200, {
      kpis: {
        total_products: Number(productStats.total_products),
        low_stock_count: Number(productStats.low_stock_count),
        out_of_stock_count: Number(productStats.out_of_stock_count),
        today_sales_total: +Number(todaySales.total).toFixed(2),
        today_sales_count: Number(todaySales.count),
        month_sales_total: +Number(monthSales.total).toFixed(2),
        month_credit_due: +Number(monthSales.credit_due).toFixed(2),
        month_purchases_total: +Number(monthPurchases.total).toFixed(2),
        supplier_due: +Number(supplierDueRow.total).toFixed(2),
        stock_cost_value: user.role === 'owner' ? +Number(productStats.stock_cost_value).toFixed(2) : null,
        stock_retail_value: +Number(productStats.stock_retail_value).toFixed(2),
        month_gross_profit: user.role === 'owner' ? +Number(monthProfitRow.gross_profit).toFixed(2) : null,
      },
      low_stock_items: lowStockItems,
      chart_days: chartDays,
      categories,
      recent_sales: recentSales,
      recent_movements: recentMovements,
    });
  }

  // Products
  if (pathname === '/api/products' && method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
    const category = (urlObj.searchParams.get('category') || '').trim();
    const stockFilter = (urlObj.searchParams.get('stock') || '').trim();

    let sql = 'SELECT * FROM products WHERE active = 1';
    const params = [];
    if (q) {
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(name_mr) LIKE ? OR LOWER(sku) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(rack_location) LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like, like);
    }
    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (stockFilter === 'low') {
      sql += ' AND stock_qty <= min_stock_alert AND stock_qty > 0';
    } else if (stockFilter === 'out') {
      sql += ' AND stock_qty <= 0';
    } else if (stockFilter === 'alert') {
      sql += ' AND stock_qty <= min_stock_alert';
    }
    sql += ' ORDER BY name ASC';
    const rows = (await queryAll(sql, ...params)).map((p) => sanitizeProductForRole(p, user.role));
    return sendJson(res, 200, { products: rows });
  }

  if (pathname === '/api/products' && method === 'POST') {
    if (!requireOwner(user, res)) return;
    const b = await readBody(req);
    const name = String(b.name || '').trim();
    const sku = String(b.sku || '').trim() || `LE-${Date.now().toString().slice(-6)}`;
    if (!name) return sendJson(res, 400, { error: 'Product name is required' });

    try {
      const created = await withTransaction(async (tx) => {
        const resInsert = await tx.execute(
          `INSERT INTO products (sku, name, name_mr, category, brand, unit, hsn_code, gst_rate, purchase_price, selling_price, mrp, stock_qty, min_stock_alert, rack_location)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          sku,
          name,
          String(b.name_mr || '').trim(),
          String(b.category || 'Conduits & Accessories').trim(),
          String(b.brand || '').trim(),
          String(b.unit || 'pcs').trim(),
          String(b.hsn_code || '8536').trim(),
          Number(b.gst_rate ?? 18),
          Number(b.purchase_price || 0),
          Number(b.selling_price || 0),
          Number(b.mrp || 0),
          Number(b.stock_qty || 0),
          Number(b.min_stock_alert ?? 5),
          String(b.rack_location || '').trim()
        );
        const qty = Number(b.stock_qty || 0);
        if (qty > 0) {
          await tx.execute(
            `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, note, created_by)
             VALUES (?, 'IN', ?, ?, 'opening', 'Initial product stock', ?)`,
            resInsert.lastInsertRowid, qty, qty, user.id
          );
        }
        return tx.queryOne('SELECT * FROM products WHERE id = ?', resInsert.lastInsertRowid);
      });
      return sendJson(res, 201, { product: created });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return sendJson(res, 409, { error: 'SKU already exists. Please use a unique SKU.' });
      }
      throw err;
    }
  }

  if (pathname === '/api/products/bulk' && method === 'POST') {
    if (!requireOwner(user, res)) return;
    const b = await readBody(req);
    const rows = Array.isArray(b.products) ? b.products : [];
    const onDuplicate = b.onDuplicate === 'update' ? 'update' : 'skip';
    if (rows.length === 0) return sendJson(res, 400, { error: 'No product rows provided' });
    if (rows.length > 1000) return sendJson(res, 400, { error: 'Maximum 1000 rows per import' });

    const result = await withTransaction(async (tx) => {
      let inserted = 0;
      let updated = 0;
      let skipped = 0;
      const errors = [];
      const batchStamp = Date.now().toString().slice(-5);

      for (let idx = 0; idx < rows.length; idx++) {
        const r = rows[idx] || {};
        const name = String(r.name || '').trim();
        if (!name) {
          errors.push({ row: idx + 1, error: 'Missing product name' });
          continue;
        }
        const sku = String(r.sku || '').trim() || `LE-CSV-${batchStamp}-${idx + 1}`;
        const nameMr = String(r.name_mr || '').trim();
        const category = String(r.category || 'Conduits & Accessories').trim() || 'Conduits & Accessories';
        const brand = String(r.brand || '').trim();
        const unit = String(r.unit || 'pcs').trim() || 'pcs';
        const hsnCode = String(r.hsn_code || '8536').trim() || '8536';
        const gstRate = Number.isFinite(Number(r.gst_rate)) ? Number(r.gst_rate) : 18;
        const purchasePrice = Math.max(0, Number(r.purchase_price || 0) || 0);
        const sellingPrice = Math.max(0, Number(r.selling_price || 0) || 0);
        const mrp = Math.max(0, Number(r.mrp || 0) || 0);
        const stockQty = Math.max(0, Number(r.stock_qty || 0) || 0);
        const minAlert = Math.max(0, Number.isFinite(Number(r.min_stock_alert)) && r.min_stock_alert !== '' ? Number(r.min_stock_alert) : 5);
        const rackLocation = String(r.rack_location || '').trim();

        const existing = await tx.queryOne('SELECT * FROM products WHERE sku = ?', sku);
        if (existing) {
          if (onDuplicate === 'skip' && existing.active) {
            skipped++;
            continue;
          }
          const nextStock = r.stock_qty !== undefined && r.stock_qty !== '' ? stockQty : Number(existing.stock_qty);
          await tx.execute(
            `UPDATE products SET
              active = 1, name = ?, name_mr = ?, category = ?, brand = ?, unit = ?,
              hsn_code = ?, gst_rate = ?, purchase_price = ?, selling_price = ?, mrp = ?,
              stock_qty = ?, min_stock_alert = ?, rack_location = ?, updated_at = datetime('now', 'localtime')
             WHERE id = ?`,
            name, nameMr, category, brand, unit, hsnCode, gstRate,
            purchasePrice, sellingPrice, mrp, nextStock, minAlert, rackLocation, existing.id
          );
          const diff = +(nextStock - Number(existing.stock_qty)).toFixed(3);
          if (diff !== 0) {
            await tx.execute(
              `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, note, created_by)
               VALUES (?, 'ADJUST', ?, ?, 'csv_import', 'CSV bulk import update', ?)`,
              existing.id, diff, nextStock, user.id
            );
          }
          updated++;
          continue;
        }

        const resInsert = await tx.execute(
          `INSERT INTO products (sku, name, name_mr, category, brand, unit, hsn_code, gst_rate, purchase_price, selling_price, mrp, stock_qty, min_stock_alert, rack_location)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          sku, name, nameMr, category, brand, unit, hsnCode, gstRate,
          purchasePrice, sellingPrice, mrp, stockQty, minAlert, rackLocation
        );
        if (stockQty > 0) {
          await tx.execute(
            `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, note, created_by)
             VALUES (?, 'IN', ?, ?, 'opening', 'CSV bulk import', ?)`,
            resInsert.lastInsertRowid, stockQty, stockQty, user.id
          );
        }
        inserted++;
      }

      return { inserted, updated, skipped, errors, total: rows.length };
    });

    return sendJson(res, 200, result);
  }

  const prodMatch = pathname.match(/^\/api\/products\/(\d+)(?:\/(adjust))?$/);
  if (prodMatch) {
    const id = Number(prodMatch[1]);
    const action = prodMatch[2];
    const existing = await queryOne('SELECT * FROM products WHERE id = ? AND active = 1', id);
    if (!existing) return sendJson(res, 404, { error: 'Product not found' });

    if (action === 'adjust' && method === 'POST') {
      if (!requireOwner(user, res)) return;
      const b = await readBody(req);
      const delta = Number(b.qty_change);
      const note = String(b.note || 'Manual stock adjustment').trim();
      if (!Number.isFinite(delta) || delta === 0) {
        return sendJson(res, 400, { error: 'Non-zero quantity adjustment required' });
      }
      const nextQty = +(Number(existing.stock_qty) + delta).toFixed(3);
      if (nextQty < 0) {
        return sendJson(res, 400, { error: 'Resulting stock cannot be negative' });
      }
      const updated = await withTransaction(async (tx) => {
        await tx.execute(`UPDATE products SET stock_qty = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`, nextQty, id);
        await tx.execute(
          `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, note, created_by)
           VALUES (?, 'ADJUST', ?, ?, 'manual', ?, ?)`,
          id, delta, nextQty, note, user.id
        );
        return tx.queryOne('SELECT * FROM products WHERE id = ?', id);
      });
      return sendJson(res, 200, { product: updated });
    }

    if (method === 'PUT') {
      if (!requireOwner(user, res)) return;
      const b = await readBody(req);
      try {
        await execute(
          `UPDATE products SET
            sku = ?, name = ?, name_mr = ?, category = ?, brand = ?, unit = ?,
            hsn_code = ?, gst_rate = ?, purchase_price = ?, selling_price = ?, mrp = ?,
            min_stock_alert = ?, rack_location = ?, updated_at = datetime('now', 'localtime')
           WHERE id = ?`,
          String(b.sku ?? existing.sku).trim(),
          String(b.name ?? existing.name).trim(),
          String(b.name_mr ?? existing.name_mr).trim(),
          String(b.category ?? existing.category).trim(),
          String(b.brand ?? existing.brand).trim(),
          String(b.unit ?? existing.unit).trim(),
          String(b.hsn_code ?? existing.hsn_code).trim(),
          Number(b.gst_rate ?? existing.gst_rate),
          Number(b.purchase_price ?? existing.purchase_price),
          Number(b.selling_price ?? existing.selling_price),
          Number(b.mrp ?? existing.mrp),
          Number(b.min_stock_alert ?? existing.min_stock_alert),
          String(b.rack_location ?? existing.rack_location).trim(),
          id
        );
        return sendJson(res, 200, { product: await queryOne('SELECT * FROM products WHERE id = ?', id) });
      } catch (err) {
        if (String(err.message).includes('UNIQUE')) {
          return sendJson(res, 409, { error: 'SKU already exists' });
        }
        throw err;
      }
    }

    if (method === 'DELETE') {
      if (!requireOwner(user, res)) return;
      await execute(`UPDATE products SET active = 0, updated_at = datetime('now', 'localtime') WHERE id = ?`, id);
      return sendJson(res, 200, { ok: true });
    }
  }

  // Suppliers
  if (pathname === '/api/suppliers' && method === 'GET') {
    return sendJson(res, 200, { suppliers: await queryAll('SELECT * FROM suppliers ORDER BY name ASC') });
  }

  if (pathname === '/api/suppliers' && method === 'POST') {
    const b = await readBody(req);
    const name = String(b.name || '').trim();
    if (!name) return sendJson(res, 400, { error: 'Supplier name is required' });
    const resIns = await execute(
      `INSERT INTO suppliers (name, contact_person, phone, gstin, address, balance_due, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      name,
      String(b.contact_person || '').trim(),
      String(b.phone || '').trim(),
      String(b.gstin || '').trim().toUpperCase(),
      String(b.address || '').trim(),
      Number(b.balance_due || 0),
      String(b.notes || '').trim()
    );
    return sendJson(res, 201, { supplier: await queryOne('SELECT * FROM suppliers WHERE id = ?', resIns.lastInsertRowid) });
  }

  const supMatch = pathname.match(/^\/api\/suppliers\/(\d+)(?:\/(payment))?$/);
  if (supMatch) {
    const id = Number(supMatch[1]);
    const action = supMatch[2];
    const sup = await queryOne('SELECT * FROM suppliers WHERE id = ?', id);
    if (!sup) return sendJson(res, 404, { error: 'Supplier not found' });

    if (action === 'payment' && method === 'POST') {
      const b = await readBody(req);
      const amount = Number(b.amount || 0);
      if (amount <= 0) return sendJson(res, 400, { error: 'Payment amount must be positive' });
      const nextDue = Math.max(0, +(Number(sup.balance_due) - amount).toFixed(2));
      await execute('UPDATE suppliers SET balance_due = ? WHERE id = ?', nextDue, id);
      return sendJson(res, 200, { supplier: await queryOne('SELECT * FROM suppliers WHERE id = ?', id) });
    }

    if (method === 'PUT') {
      const b = await readBody(req);
      await execute(
        `UPDATE suppliers SET name = ?, contact_person = ?, phone = ?, gstin = ?, address = ?, notes = ? WHERE id = ?`,
        String(b.name ?? sup.name).trim(),
        String(b.contact_person ?? sup.contact_person).trim(),
        String(b.phone ?? sup.phone).trim(),
        String(b.gstin ?? sup.gstin).trim().toUpperCase(),
        String(b.address ?? sup.address).trim(),
        String(b.notes ?? sup.notes).trim(),
        id
      );
      return sendJson(res, 200, { supplier: await queryOne('SELECT * FROM suppliers WHERE id = ?', id) });
    }
  }

  // Purchases
  if (pathname === '/api/purchases' && method === 'GET') {
    const purchases = await queryAll('SELECT * FROM purchases ORDER BY id DESC LIMIT 100');
    for (const p of purchases) {
      p.items = await queryAll('SELECT * FROM purchase_items WHERE purchase_id = ?', p.id);
    }
    return sendJson(res, 200, { purchases });
  }

  if (pathname === '/api/purchases' && method === 'POST') {
    const b = await readBody(req);
    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length === 0) return sendJson(res, 400, { error: 'Add at least one item to purchase entry' });

    const supplierId = b.supplier_id ? Number(b.supplier_id) : null;
    let supplierName = String(b.supplier_name || '').trim();
    if (supplierId) {
      const sup = await queryOne('SELECT * FROM suppliers WHERE id = ?', supplierId);
      if (!sup) return sendJson(res, 404, { error: 'Supplier not found' });
      supplierName = sup.name;
    }
    if (!supplierName) return sendJson(res, 400, { error: 'Supplier is required' });

    const billNumber = String(b.bill_number || '').trim() || `PUR-${Date.now().toString().slice(-6)}`;
    const purchaseDate = String(b.purchase_date || new Date().toISOString().slice(0, 10));
    const paymentMode = String(b.payment_mode || 'Cash');

    const created = await withTransaction(async (tx) => {
      let subtotal = 0;
      let gstAmount = 0;
      const lineData = [];

      for (const item of items) {
        const prod = await tx.queryOne('SELECT * FROM products WHERE id = ? AND active = 1', Number(item.product_id));
        if (!prod) throw new Error(`Product ID ${item.product_id} not found`);
        const qty = Number(item.qty);
        const unitCost = Number(item.unit_cost);
        const gstRate = Number(item.gst_rate ?? prod.gst_rate);
        if (!Number.isFinite(qty) || qty <= 0) throw new Error(`Invalid quantity for ${prod.name}`);
        if (!Number.isFinite(unitCost) || unitCost < 0) throw new Error(`Invalid cost for ${prod.name}`);

        const base = +(qty * unitCost).toFixed(2);
        const lineGst = +(base * (gstRate / 100)).toFixed(2);
        const lineTotal = +(base + lineGst).toFixed(2);
        subtotal += base;
        gstAmount += lineGst;
        lineData.push({ prod, qty, unitCost, gstRate, lineTotal });
      }

      const totalAmount = +(subtotal + gstAmount).toFixed(2);
      const paidAmount = Math.min(totalAmount, Math.max(0, Number(b.paid_amount ?? totalAmount)));
      const paymentStatus = paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';

      const purRes = await tx.execute(
        `INSERT INTO purchases (bill_number, supplier_id, supplier_name, purchase_date, subtotal, gst_amount, total_amount, paid_amount, payment_mode, payment_status, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        billNumber,
        supplierId,
        supplierName,
        purchaseDate,
        +subtotal.toFixed(2),
        +gstAmount.toFixed(2),
        totalAmount,
        +paidAmount.toFixed(2),
        paymentMode,
        paymentStatus,
        String(b.notes || '').trim(),
        user.id
      );

      for (const l of lineData) {
        await tx.execute(
          `INSERT INTO purchase_items (purchase_id, product_id, product_name, qty, unit, unit_cost, gst_rate, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          purRes.lastInsertRowid, l.prod.id, l.prod.name, l.qty, l.prod.unit, l.unitCost, l.gstRate, l.lineTotal
        );
        const nextStock = +(Number(l.prod.stock_qty) + l.qty).toFixed(3);
        await tx.execute(
          `UPDATE products SET stock_qty = ?, purchase_price = CASE WHEN ? > 0 THEN ? ELSE purchase_price END,
           updated_at = datetime('now', 'localtime') WHERE id = ?`,
          nextStock, l.unitCost, l.unitCost, l.prod.id
        );
        await tx.execute(
          `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, reference_id, note, created_by)
           VALUES (?, 'IN', ?, ?, 'purchase', ?, ?, ?)`,
          l.prod.id, l.qty, nextStock, purRes.lastInsertRowid, `Purchase ${billNumber} (${supplierName})`, user.id
        );
      }

      const unpaid = +(totalAmount - paidAmount).toFixed(2);
      if (supplierId && unpaid > 0) {
        await tx.execute('UPDATE suppliers SET balance_due = ROUND(balance_due + ?, 2) WHERE id = ?', unpaid, supplierId);
      }

      const purchase = await tx.queryOne('SELECT * FROM purchases WHERE id = ?', purRes.lastInsertRowid);
      purchase.items = await tx.queryAll('SELECT * FROM purchase_items WHERE purchase_id = ?', purRes.lastInsertRowid);
      return purchase;
    });

    return sendJson(res, 201, { purchase: created });
  }

  // Sales
  if (pathname === '/api/sales' && method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
    const status = (urlObj.searchParams.get('status') || '').trim();
    let sql = 'SELECT * FROM sales WHERE 1=1';
    const params = [];
    if (q) {
      sql += ' AND (LOWER(invoice_number) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    if (status && status !== 'all') {
      sql += ' AND payment_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY id DESC LIMIT 100';
    const sales = await queryAll(sql, ...params);
    for (const s of sales) {
      const items = await queryAll('SELECT * FROM sale_items WHERE sale_id = ?', s.id);
      s.items = items.map((it) => ({
        ...it,
        cost_price: user.role === 'owner' ? it.cost_price : null,
      }));
    }
    return sendJson(res, 200, { sales });
  }

  if (pathname === '/api/sales' && method === 'POST') {
    const b = await readBody(req);
    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length === 0) return sendJson(res, 400, { error: 'Add at least one item to generate bill' });

    const isGstBill = b.is_gst_bill !== false ? 1 : 0;
    const discount = Math.max(0, Number(b.discount || 0));
    const saleDate = String(b.sale_date || new Date().toISOString().slice(0, 10));
    const settings = await getSettings();
    const prefix = settings.invoice_prefix || 'LE-2026-';

    try {
      const created = await withTransaction(async (tx) => {
        let subtotal = 0;
        let gstAmount = 0;
        const lineData = [];

        for (const item of items) {
          const prod = await tx.queryOne('SELECT * FROM products WHERE id = ? AND active = 1', Number(item.product_id));
          if (!prod) throw new Error(`Product ID ${item.product_id} not found`);
          const qty = Number(item.qty);
          const unitPrice = Number(item.unit_price ?? prod.selling_price);
          if (!Number.isFinite(qty) || qty <= 0) throw new Error(`Invalid quantity for ${prod.name}`);
          if (qty > Number(prod.stock_qty)) {
            throw new Error(`Insufficient stock for "${prod.name}". Available: ${prod.stock_qty} ${prod.unit}`);
          }
          if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new Error(`Invalid price for ${prod.name}`);

          const base = +(qty * unitPrice).toFixed(2);
          const gstRate = isGstBill ? Number(item.gst_rate ?? prod.gst_rate) : 0;
          const lineGst = +(base * (gstRate / 100)).toFixed(2);
          const lineTotal = +(base + lineGst).toFixed(2);
          subtotal += base;
          gstAmount += lineGst;
          lineData.push({ prod, qty, unitPrice, gstRate, lineGst, lineTotal });
        }

        const totalAmount = Math.max(0, +(subtotal + gstAmount - discount).toFixed(2));
        const paidAmount = Math.min(totalAmount, Math.max(0, Number(b.paid_amount ?? totalAmount)));
        const paymentStatus = paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'credit';

        const lastSale = await tx.queryOne('SELECT id FROM sales ORDER BY id DESC LIMIT 1');
        const nextNum = ((lastSale ? Number(lastSale.id) : 0) + 1).toString().padStart(4, '0');
        const invoiceNumber = `${prefix}${nextNum}`;

        const saleRes = await tx.execute(
          `INSERT INTO sales (invoice_number, customer_name, customer_phone, customer_gstin, sale_date, is_gst_bill, subtotal, discount, gst_amount, total_amount, paid_amount, payment_mode, payment_status, notes, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          invoiceNumber,
          String(b.customer_name || 'Walk-in Customer').trim() || 'Walk-in Customer',
          String(b.customer_phone || '').trim(),
          String(b.customer_gstin || '').trim().toUpperCase(),
          saleDate,
          isGstBill,
          +subtotal.toFixed(2),
          +discount.toFixed(2),
          +gstAmount.toFixed(2),
          totalAmount,
          +paidAmount.toFixed(2),
          String(b.payment_mode || 'Cash'),
          paymentStatus,
          String(b.notes || '').trim(),
          user.id
        );

        for (const l of lineData) {
          await tx.execute(
            `INSERT INTO sale_items (sale_id, product_id, product_name, hsn_code, qty, unit, unit_price, cost_price, gst_rate, gst_amount, line_total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            saleRes.lastInsertRowid,
            l.prod.id,
            l.prod.name,
            l.prod.hsn_code,
            l.qty,
            l.prod.unit,
            l.unitPrice,
            l.prod.purchase_price,
            l.gstRate,
            l.lineGst,
            l.lineTotal
          );
          const nextStock = +(Number(l.prod.stock_qty) - l.qty).toFixed(3);
          await tx.execute(`UPDATE products SET stock_qty = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`, nextStock, l.prod.id);
          await tx.execute(
            `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, reference_id, note, created_by)
             VALUES (?, 'OUT', ?, ?, 'sale', ?, ?, ?)`,
            l.prod.id, -l.qty, nextStock, saleRes.lastInsertRowid, `Sale ${invoiceNumber}`, user.id
          );
        }

        const sale = await tx.queryOne('SELECT * FROM sales WHERE id = ?', saleRes.lastInsertRowid);
        sale.items = await tx.queryAll('SELECT * FROM sale_items WHERE sale_id = ?', saleRes.lastInsertRowid);
        return sale;
      });
      return sendJson(res, 201, { sale: created });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  const saleMatch = pathname.match(/^\/api\/sales\/(\d+)(?:\/(payment))?$/);
  if (saleMatch) {
    const id = Number(saleMatch[1]);
    const action = saleMatch[2];
    const sale = await queryOne('SELECT * FROM sales WHERE id = ?', id);
    if (!sale) return sendJson(res, 404, { error: 'Invoice not found' });

    if (action === 'payment' && method === 'POST') {
      const b = await readBody(req);
      const amount = Number(b.amount || 0);
      if (amount <= 0) return sendJson(res, 400, { error: 'Payment amount must be positive' });
      const nextPaid = Math.min(Number(sale.total_amount), +(Number(sale.paid_amount) + amount).toFixed(2));
      const nextStatus = nextPaid >= Number(sale.total_amount) ? 'paid' : 'partial';
      await execute('UPDATE sales SET paid_amount = ?, payment_status = ? WHERE id = ?', nextPaid, nextStatus, id);
      const updated = await queryOne('SELECT * FROM sales WHERE id = ?', id);
      updated.items = await queryAll('SELECT * FROM sale_items WHERE sale_id = ?', id);
      return sendJson(res, 200, { sale: updated });
    }

    if (method === 'GET') {
      sale.items = await queryAll('SELECT * FROM sale_items WHERE sale_id = ?', id);
      return sendJson(res, 200, { sale, settings: await getSettings() });
    }
  }

  // Reports
  if (pathname === '/api/reports' && method === 'GET') {
    if (!requireOwner(user, res)) return;
    const from = urlObj.searchParams.get('from') || '2000-01-01';
    const to = urlObj.searchParams.get('to') || '2099-12-31';

    const [summary, cogsRow, purchaseSummary, topProducts, stockValuation, movements] = await Promise.all([
      queryOne(
        `SELECT
          COUNT(*) AS bill_count,
          COALESCE(SUM(subtotal), 0) AS total_subtotal,
          COALESCE(SUM(discount), 0) AS total_discount,
          COALESCE(SUM(gst_amount), 0) AS total_gst_collected,
          COALESCE(SUM(total_amount), 0) AS total_sales,
          COALESCE(SUM(paid_amount), 0) AS total_collected,
          COALESCE(SUM(total_amount - paid_amount), 0) AS customer_credit_due
         FROM sales WHERE sale_date BETWEEN ? AND ?`,
        from, to
      ),
      queryOne(
        `SELECT COALESCE(SUM(si.cost_price * si.qty), 0) AS total_cogs,
                COALESCE(SUM((si.unit_price - si.cost_price) * si.qty), 0) AS gross_profit
         FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE s.sale_date BETWEEN ? AND ?`,
        from, to
      ),
      queryOne(
        `SELECT COUNT(*) AS purchase_count,
                COALESCE(SUM(total_amount), 0) AS total_purchases,
                COALESCE(SUM(gst_amount), 0) AS input_gst
         FROM purchases WHERE purchase_date BETWEEN ? AND ?`,
        from, to
      ),
      queryAll(
        `SELECT si.product_id, si.product_name, si.unit,
                SUM(si.qty) AS total_qty,
                ROUND(SUM(si.line_total), 2) AS revenue,
                ROUND(SUM((si.unit_price - si.cost_price) * si.qty), 2) AS profit
         FROM sale_items si JOIN sales s ON s.id = si.sale_id
         WHERE s.sale_date BETWEEN ? AND ?
         GROUP BY si.product_id, si.product_name, si.unit
         ORDER BY revenue DESC LIMIT 10`,
        from, to
      ),
      queryAll(`
        SELECT category, COUNT(*) AS skus, SUM(stock_qty) AS units,
               ROUND(SUM(stock_qty * purchase_price), 2) AS cost_value,
               ROUND(SUM(stock_qty * selling_price), 2) AS retail_value
        FROM products WHERE active = 1 GROUP BY category ORDER BY cost_value DESC
      `),
      queryAll(`
        SELECT sm.*, p.name AS product_name, p.sku, p.unit, u.full_name AS actor_name
        FROM stock_movements sm
        JOIN products p ON p.id = sm.product_id
        LEFT JOIN users u ON u.id = sm.created_by
        ORDER BY sm.id DESC LIMIT 60
      `),
    ]);

    return sendJson(res, 200, {
      summary: {
        ...summary,
        total_cogs: +Number(cogsRow.total_cogs).toFixed(2),
        gross_profit: +Number(cogsRow.gross_profit).toFixed(2),
        ...purchaseSummary,
      },
      top_products: topProducts,
      stock_valuation: stockValuation,
      movements,
    });
  }

  // Users & Settings
  if (pathname === '/api/users' && method === 'GET') {
    if (!requireOwner(user, res)) return;
    return sendJson(res, 200, {
      users: await queryAll('SELECT id, username, full_name, role, active, created_at FROM users ORDER BY id ASC'),
    });
  }

  if (pathname === '/api/users' && method === 'POST') {
    if (!requireOwner(user, res)) return;
    const b = await readBody(req);
    const username = String(b.username || '').trim().toLowerCase();
    const password = String(b.password || '');
    const fullName = String(b.full_name || '').trim();
    const role = b.role === 'owner' ? 'owner' : 'staff';
    if (!username || !password || !fullName) {
      return sendJson(res, 400, { error: 'Username, full name, and password are required' });
    }
    const { salt, hash } = hashPassword(password);
    try {
      const r = await execute(
        'INSERT INTO users (username, password_hash, salt, full_name, role) VALUES (?, ?, ?, ?, ?)',
        username, hash, salt, fullName, role
      );
      return sendJson(res, 201, {
        user: await queryOne('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?', r.lastInsertRowid),
      });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return sendJson(res, 409, { error: 'Username already exists' });
      }
      throw err;
    }
  }

  const userMatch = pathname.match(/^\/api\/users\/(\d+)$/);
  if (userMatch && method === 'PUT') {
    if (!requireOwner(user, res)) return;
    const id = Number(userMatch[1]);
    const target = await queryOne('SELECT * FROM users WHERE id = ?', id);
    if (!target) return sendJson(res, 404, { error: 'User not found' });
    const b = await readBody(req);
    if (b.password) {
      const { salt, hash } = hashPassword(String(b.password));
      await execute('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?', hash, salt, id);
    }
    if (typeof b.active === 'boolean' || typeof b.active === 'number') {
      if (id === user.id && !b.active) {
        return sendJson(res, 400, { error: 'Cannot deactivate your own active owner account' });
      }
      await execute('UPDATE users SET active = ? WHERE id = ?', b.active ? 1 : 0, id);
    }
    if (b.full_name) {
      await execute('UPDATE users SET full_name = ? WHERE id = ?', String(b.full_name).trim(), id);
    }
    return sendJson(res, 200, {
      user: await queryOne('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?', id),
    });
  }

  if (pathname === '/api/settings' && method === 'GET') {
    return sendJson(res, 200, { settings: await getSettings() });
  }

  if (pathname === '/api/settings' && method === 'PUT') {
    if (!requireOwner(user, res)) return;
    const b = await readBody(req);
    const allowed = ['shop_name', 'shop_name_mr', 'tagline', 'phone', 'gstin', 'address', 'invoice_prefix', 'instagram_handle'];
    for (const k of allowed) {
      if (b[k] !== undefined) {
        await execute(
          'INSERT INTO shop_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          k,
          String(b[k]).trim()
        );
      }
    }
    return sendJson(res, 200, { settings: await getSettings() });
  }

  if (pathname === '/api/backup' && method === 'GET') {
    if (!requireOwner(user, res)) return;
    const { filename, contentType, buffer } = await exportBackup();
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
      'Cache-Control': 'no-store',
    });
    res.end(buffer);
    return;
  }

  return sendJson(res, 404, { error: 'API endpoint not found' });
}

function serveStatic(req, res, urlObj) {
  let reqPath = urlObj.pathname === '/' ? '/index.html' : urlObj.pathname;
  reqPath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, reqPath);
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
    } else {
      serveStatic(req, res, urlObj);
    }
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  }
});

if (require.main === module) {
  const os = require('node:os');
  initDatabase()
    .then(() => {
      server.listen(PORT, '0.0.0.0', () => {
        console.log(`Laxmi Electricals Inventory Portal running (${IS_TURSO ? 'Turso Cloud DB' : 'Local SQLite'}):`);
        console.log(`  Local:   http://localhost:${PORT}`);
        const nets = os.networkInterfaces();
        for (const addrs of Object.values(nets)) {
          for (const addr of addrs || []) {
            if (addr.family === 'IPv4' && !addr.internal) {
              console.log(`  Network: http://${addr.address}:${PORT}`);
            }
          }
        }
      });
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}

module.exports = { server, initDatabase };

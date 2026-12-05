const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const TURSO_URL_RAW = (process.env.TURSO_DATABASE_URL || '').trim();
const TURSO_TOKEN = (process.env.TURSO_AUTH_TOKEN || '').trim();
const IS_TURSO = Boolean(TURSO_URL_RAW && TURSO_TOKEN);

function normalizeTursoBaseUrl(rawUrl) {
  let u = rawUrl.replace(/^libsql:\/\//i, 'https://').replace(/^wss?:\/\//i, 'https://');
  return u.replace(/\/+$/, '');
}

const TURSO_BASE_URL = IS_TURSO ? normalizeTursoBaseUrl(TURSO_URL_RAW) : '';

let localDb = null;
if (!IS_TURSO) {
  const { DatabaseSync } = require('node:sqlite');
  const DATA_DIR = path.join(__dirname, 'data');
  const DB_PATH = process.env.LAXMI_DB_PATH || path.join(DATA_DIR, 'laxmi_inventory.db');
  if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  }
  localDb = new DatabaseSync(DB_PATH);
  localDb.exec('PRAGMA journal_mode = WAL;');
  localDb.exec('PRAGMA foreign_keys = ON;');
}

function encodeTursoArg(val) {
  if (val === null || val === undefined) return { type: 'null' };
  if (typeof val === 'boolean') return { type: 'integer', value: val ? '1' : '0' };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { type: 'null' };
    if (Number.isInteger(val)) return { type: 'integer', value: String(val) };
    return { type: 'float', value: val };
  }
  if (Buffer.isBuffer(val)) return { type: 'blob', base64: val.toString('base64') };
  return { type: 'text', value: String(val) };
}

function decodeTursoCell(cell) {
  if (!cell || cell.type === 'null') return null;
  if (cell.type === 'integer' || cell.type === 'float') return Number(cell.value);
  if (cell.type === 'blob') return Buffer.from(cell.base64 || '', 'base64');
  return cell.value ?? '';
}

function decodeTursoResult(result) {
  const cols = (result.cols || []).map((c) => c.name);
  const rows = (result.rows || []).map((row) => {
    const obj = {};
    for (let i = 0; i < cols.length; i++) {
      obj[cols[i]] = decodeTursoCell(row[i]);
    }
    return obj;
  });
  return {
    rows,
    changes: Number(result.affected_row_count || 0),
    lastInsertRowid: result.last_insert_rowid !== null && result.last_insert_rowid !== undefined
      ? Number(result.last_insert_rowid)
      : 0,
  };
}

async function tursoPipeline(requests, baton = null, baseUrlOverride = null) {
  const base = (baseUrlOverride || TURSO_BASE_URL).replace(/\/+$/, '');
  const body = baton ? { baton, requests } : { requests };
  const res = await fetch(`${base}/v2/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TURSO_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error(`Turso HTTP error ${res.status}: ${data?.error || res.statusText}`);
  }
  for (const r of data.results || []) {
    if (r.type === 'error') {
      throw new Error(r.error?.message || 'Turso SQL execution error');
    }
  }
  return data;
}

function createTursoExecutor(getStreamState, setStreamState) {
  async function runStmt(sql, params = [], closeAfter = false) {
    const requests = [
      {
        type: 'execute',
        stmt: { sql, args: params.map(encodeTursoArg) },
      },
    ];
    if (closeAfter) requests.push({ type: 'close' });
    const { baton, baseUrl } = getStreamState();
    const data = await tursoPipeline(requests, baton, baseUrl);
    if (setStreamState) {
      setStreamState(data.baton || null, data.base_url || baseUrl);
    }
    return decodeTursoResult(data.results[0].response.result);
  }

  return {
    async queryOne(sql, ...params) {
      const r = await runStmt(sql, params, !setStreamState);
      return r.rows[0];
    },
    async queryAll(sql, ...params) {
      const r = await runStmt(sql, params, !setStreamState);
      return r.rows;
    },
    async execute(sql, ...params) {
      const r = await runStmt(sql, params, !setStreamState);
      return { lastInsertRowid: r.lastInsertRowid, changes: r.changes };
    },
  };
}

const statelessTurso = createTursoExecutor(() => ({ baton: null, baseUrl: null }), null);

// Serialize local SQLite transactions safely across async calls
let localTxChain = Promise.resolve();

function createLocalExecutor(dbInstance) {
  return {
    async queryOne(sql, ...params) {
      return dbInstance.prepare(sql).get(...params);
    },
    async queryAll(sql, ...params) {
      return dbInstance.prepare(sql).all(...params);
    },
    async execute(sql, ...params) {
      const r = dbInstance.prepare(sql).run(...params);
      return {
        lastInsertRowid: Number(r.lastInsertRowid || 0),
        changes: Number(r.changes || 0),
      };
    },
  };
}

const localExec = localDb ? createLocalExecutor(localDb) : null;

async function queryOne(sql, ...params) {
  return IS_TURSO ? statelessTurso.queryOne(sql, ...params) : localExec.queryOne(sql, ...params);
}

async function queryAll(sql, ...params) {
  return IS_TURSO ? statelessTurso.queryAll(sql, ...params) : localExec.queryAll(sql, ...params);
}

async function execute(sql, ...params) {
  return IS_TURSO ? statelessTurso.execute(sql, ...params) : localExec.execute(sql, ...params);
}

async function withTransaction(fn) {
  if (!IS_TURSO) {
    const run = localTxChain.then(async () => {
      localDb.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(localExec);
        localDb.exec('COMMIT');
        return result;
      } catch (err) {
        try { localDb.exec('ROLLBACK'); } catch {}
        throw err;
      }
    });
    localTxChain = run.catch(() => {});
    return run;
  }

  let baton = null;
  let baseUrl = null;
  const openData = await tursoPipeline([
    { type: 'execute', stmt: { sql: 'BEGIN IMMEDIATE', args: [] } },
  ]);
  baton = openData.baton;
  baseUrl = openData.base_url || null;

  const txExec = createTursoExecutor(
    () => ({ baton, baseUrl }),
    (nextBaton, nextBase) => {
      baton = nextBaton;
      if (nextBase) baseUrl = nextBase;
    }
  );

  try {
    const result = await fn(txExec);
    if (baton) {
      await tursoPipeline(
        [{ type: 'execute', stmt: { sql: 'COMMIT', args: [] } }, { type: 'close' }],
        baton,
        baseUrl
      );
    }
    return result;
  } catch (err) {
    if (baton) {
      try {
        await tursoPipeline(
          [{ type: 'execute', stmt: { sql: 'ROLLBACK', args: [] } }, { type: 'close' }],
          baton,
          baseUrl
        );
      } catch {}
    }
    throw err;
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('owner', 'staff')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS shop_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    name_mr TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'pcs',
    hsn_code TEXT NOT NULL DEFAULT '8536',
    gst_rate REAL NOT NULL DEFAULT 18,
    purchase_price REAL NOT NULL DEFAULT 0,
    selling_price REAL NOT NULL DEFAULT 0,
    mrp REAL NOT NULL DEFAULT 0,
    stock_qty REAL NOT NULL DEFAULT 0,
    min_stock_alert REAL NOT NULL DEFAULT 5,
    rack_location TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_person TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    gstin TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    balance_due REAL NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_number TEXT NOT NULL,
    supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    supplier_name TEXT NOT NULL,
    purchase_date TEXT NOT NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    gst_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,
    paid_amount REAL NOT NULL DEFAULT 0,
    payment_mode TEXT NOT NULL DEFAULT 'Cash',
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK(payment_status IN ('paid', 'partial', 'unpaid')),
    notes TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    qty REAL NOT NULL,
    unit TEXT NOT NULL,
    unit_cost REAL NOT NULL,
    gst_rate REAL NOT NULL DEFAULT 0,
    line_total REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL DEFAULT 'Walk-in Customer',
    customer_phone TEXT NOT NULL DEFAULT '',
    customer_gstin TEXT NOT NULL DEFAULT '',
    sale_date TEXT NOT NULL,
    is_gst_bill INTEGER NOT NULL DEFAULT 1,
    subtotal REAL NOT NULL DEFAULT 0,
    discount REAL NOT NULL DEFAULT 0,
    gst_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,
    paid_amount REAL NOT NULL DEFAULT 0,
    payment_mode TEXT NOT NULL DEFAULT 'Cash',
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK(payment_status IN ('paid', 'partial', 'credit')),
    notes TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
  `CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    hsn_code TEXT NOT NULL DEFAULT '',
    qty REAL NOT NULL,
    unit TEXT NOT NULL,
    unit_price REAL NOT NULL,
    cost_price REAL NOT NULL DEFAULT 0,
    gst_rate REAL NOT NULL DEFAULT 0,
    gst_amount REAL NOT NULL DEFAULT 0,
    line_total REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('IN', 'OUT', 'ADJUST')),
    qty_change REAL NOT NULL,
    balance_after REAL NOT NULL,
    reference_type TEXT NOT NULL DEFAULT 'manual',
    reference_id INTEGER,
    note TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )`,
];

async function seedInitialData() {
  const userRow = await queryOne('SELECT COUNT(*) AS count FROM users');
  if (Number(userRow.count) === 0) {
    const ownerPass = process.env.DEFAULT_OWNER_PASSWORD || 'laxmi123';
    const staffPass = process.env.DEFAULT_STAFF_PASSWORD || 'staff123';
    const ownerCreds = hashPassword(ownerPass);
    const staffCreds = hashPassword(staffPass);
    await execute(
      'INSERT INTO users (username, password_hash, salt, full_name, role) VALUES (?, ?, ?, ?, ?)',
      'owner', ownerCreds.hash, ownerCreds.salt, 'Shop Owner (मालक)', 'owner'
    );
    await execute(
      'INSERT INTO users (username, password_hash, salt, full_name, role) VALUES (?, ?, ?, ?, ?)',
      'staff', staffCreds.hash, staffCreds.salt, 'Counter Staff (कर्मचारी)', 'staff'
    );
  }

  const defaultSettings = {
    shop_name: 'Laxmi Electricals',
    shop_name_mr: 'लक्ष्मी इलेक्ट्रिकल्स',
    tagline: 'Wires, Switchgear, LED Lighting, Fans & Industrial Electricals',
    phone: '+91 98204 51120',
    gstin: '27AABCL1234F1Z5',
    address: 'Shop No. 4, Main Market Road, Maharashtra',
    invoice_prefix: 'LE-2026-',
    instagram_handle: '@laxmi_electricals09',
  };
  for (const [k, v] of Object.entries(defaultSettings)) {
    await execute('INSERT OR IGNORE INTO shop_settings (key, value) VALUES (?, ?)', k, v);
  }

  const seedFlag = await queryOne("SELECT value FROM shop_settings WHERE key = 'initial_seed_done'");
  if (seedFlag?.value === '1') {
    return;
  }

  const productRow = await queryOne('SELECT COUNT(*) AS count FROM products');
  const isFreshDatabase = Number(productRow.count) === 0;
  if (isFreshDatabase) {
    const sampleProducts = [
      ['LE-WIR-001', 'Polycab FR-LSH Copper Wire 2.5 sq mm (90m)', 'पॉलीकॅब कॉपर वायर २.५ चौ.मिमी', 'Wires & Cables', 'Polycab', 'coil', '8544', 18, 2120, 2480, 2750, 24, 8, 'Rack A-1'],
      ['LE-WIR-002', 'Polycab FR-LSH Copper Wire 1.5 sq mm (90m)', 'पॉलीकॅब कॉपर वायर १.५ चौ.मिमी', 'Wires & Cables', 'Polycab', 'coil', '8544', 18, 1340, 1580, 1790, 32, 10, 'Rack A-1'],
      ['LE-WIR-003', 'Finolex 4-Core Armoured Cable 16 sq mm', 'फिनोलेक्स आर्मर्ड केबल १६ चौ.मिमी', 'Wires & Cables', 'Finolex', 'meter', '8544', 18, 345, 410, 460, 140, 50, 'Rack A-3'],
      ['LE-SWG-001', 'Anchor Roma Plus 6M Switch & Socket Set', 'अँकर रोमा ६-मॉड्यूल स्विच सेट', 'Switches & MCBs', 'Anchor', 'set', '8536', 18, 760, 920, 1080, 18, 6, 'Rack B-2'],
      ['LE-SWG-002', 'Havells DP MCB 32A + 30mA RCCB Kit', 'हॅवेल्स ३२ए एमसीबी + आरसीसीबी किट', 'Switches & MCBs', 'Havells', 'set', '8536', 18, 1820, 2150, 2490, 4, 6, 'Rack B-1'],
      ['LE-SWG-003', 'Legrand Mylinc 16A Power Socket', 'लेग्रँड १६ए पॉवर सॉकेट', 'Switches & MCBs', 'Legrand', 'pcs', '8536', 18, 165, 210, 250, 45, 15, 'Rack B-2'],
      ['LE-SWG-004', 'Schneider Acti9 8-Way TPN Double-Door DB', 'श्नायडर ८-वे टीपीएन डिस्ट्रिब्युशन बॉक्स', 'Switches & MCBs', 'Schneider', 'pcs', '8537', 18, 3950, 4650, 5200, 3, 4, 'Rack B-4'],
      ['LE-SWG-005', 'L&T MNX 25A 3-Phase DOL Motor Starter', 'एल अँड टी २५ए मोटर स्टार्टर', 'Switches & MCBs', 'L&T', 'pcs', '8536', 18, 2450, 2890, 3250, 6, 3, 'Rack B-5'],
      ['LE-LED-001', 'Philips Stellar Bright 18W LED Panel Light', 'फिलिप्स १८ वॅट एलईडी पॅनल लाईट', 'LED Lighting', 'Philips', 'pcs', '9405', 12, 390, 490, 580, 28, 10, 'Rack C-1'],
      ['LE-LED-002', 'Philips Ace Saver 20W LED Batten Tube', 'फिलिप्स २० वॅट एलईडी ट्यूब', 'LED Lighting', 'Philips', 'pcs', '9405', 12, 210, 275, 340, 5, 12, 'Rack C-1'],
      ['LE-LED-003', 'Havells 50W IP65 LED Flood Light', 'हॅवेल्स ५० वॅट फ्लड लाईट', 'LED Lighting', 'Havells', 'pcs', '9405', 12, 1180, 1450, 1750, 9, 4, 'Rack C-2'],
      ['LE-FAN-001', 'Crompton Aura Prime 1200mm Ceiling Fan', 'क्रॉम्प्टन ऑरा सिलिंग फॅन', 'Fans & Motors', 'Crompton', 'pcs', '8414', 18, 1980, 2390, 2790, 11, 5, 'Rack D-1'],
      ['LE-FAN-002', 'Orient Electric 250mm Exhaust Fan', 'ओरिएंट एक्झॉस्ट फॅन', 'Fans & Motors', 'Orient', 'pcs', '8414', 18, 1120, 1380, 1620, 2, 5, 'Rack D-2'],
      ['LE-PWR-001', 'Luminous Zelio+ 1100 Pure Sine Inverter', 'ल्युमिनस झेलिओ ११०० इन्व्हर्टर', 'Power Backup', 'Luminous', 'pcs', '8504', 18, 5600, 6500, 7400, 4, 2, 'Rack E-1'],
      ['LE-CON-001', 'Precision 25mm Heavy PVC Conduit Pipe (3m)', 'पीव्हीसी कंड्यूट पाईप २५ मिमी', 'Conduits & Accessories', 'Precision', 'pcs', '3917', 18, 68, 95, 115, 120, 30, 'Yard F-1'],
      ['LE-CON-002', 'Steel Grip PVC Insulation Tape (Pack of 10)', 'स्टील ग्रिप इन्सुलेशन टेप (१० नग)', 'Conduits & Accessories', 'Steelgrip', 'box', '3919', 18, 145, 190, 220, 26, 10, 'Counter C-1'],
    ];

    for (const p of sampleProducts) {
      const res = await execute(
        `INSERT INTO products (sku, name, name_mr, category, brand, unit, hsn_code, gst_rate, purchase_price, selling_price, mrp, stock_qty, min_stock_alert, rack_location)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ...p
      );
      await execute(
        `INSERT INTO stock_movements (product_id, type, qty_change, balance_after, reference_type, note, created_by)
         VALUES (?, 'IN', ?, ?, 'opening', 'Opening Stock', 1)`,
        res.lastInsertRowid, p[11], p[11]
      );
    }
  }

  const supplierRow = await queryOne('SELECT COUNT(*) AS count FROM suppliers');
  if (Number(supplierRow.count) === 0) {
    await execute(
      `INSERT INTO suppliers (name, contact_person, phone, gstin, address, balance_due, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      'Mahalaxmi Electrical Distributors', 'Rajesh Patil', '9822011223', '27AABCM9876K1Z2', 'Budhwar Peth, Pune', 18500, 'Polycab & Finolex authorized distributor'
    );
    await execute(
      `INSERT INTO suppliers (name, contact_person, phone, gstin, address, balance_due, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      'Shree Ganesh Switchgear Agency', 'Suresh Kulkarni', '9850044556', '27AADCS4321L1Z9', 'Lamington Road, Mumbai', 0, 'Havells, Schneider & L&T dealer'
    );
    await execute(
      `INSERT INTO suppliers (name, contact_person, phone, gstin, address, balance_due, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      'BrightLite Wholesale Traders', 'Amit Shah', '9765432109', '27AAFCB7788M1Z1', 'MIDC Industrial Area', 6400, 'Philips LED & Crompton fans'
    );
  }

  const salesRow = await queryOne('SELECT COUNT(*) AS count FROM sales');
  if (isFreshDatabase && Number(salesRow.count) === 0) {
    const today = new Date();
    const fmtDate = (daysAgo) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().slice(0, 10);
    };

    const p1 = await execute(
      `INSERT INTO purchases (bill_number, supplier_id, supplier_name, purchase_date, subtotal, gst_amount, total_amount, paid_amount, payment_mode, payment_status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      'PUR-8841', 1, 'Mahalaxmi Electrical Distributors', fmtDate(3), 38500, 6930, 45430, 26930, 'Bank Transfer', 'partial', 'Monthly Polycab wire restock'
    );
    await execute(
      `INSERT INTO purchase_items (purchase_id, product_id, product_name, qty, unit, unit_cost, gst_rate, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      p1.lastInsertRowid, 1, 'Polycab FR-LSH Copper Wire 2.5 sq mm (90m)', 10, 'coil', 2120, 18, 25016
    );
    await execute(
      `INSERT INTO purchase_items (purchase_id, product_id, product_name, qty, unit, unit_cost, gst_rate, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      p1.lastInsertRowid, 2, 'Polycab FR-LSH Copper Wire 1.5 sq mm (90m)', 10, 'coil', 1340, 18, 15812
    );

    const p2 = await execute(
      `INSERT INTO purchases (bill_number, supplier_id, supplier_name, purchase_date, subtotal, gst_amount, total_amount, paid_amount, payment_mode, payment_status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      'PUR-8859', 3, 'BrightLite Wholesale Traders', fmtDate(1), 15840, 2560, 18400, 12000, 'UPI', 'partial', 'Fans and LED battens'
    );
    await execute(
      `INSERT INTO purchase_items (purchase_id, product_id, product_name, qty, unit, unit_cost, gst_rate, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      p2.lastInsertRowid, 12, 'Crompton Aura Prime 1200mm Ceiling Fan', 6, 'pcs', 1980, 18, 14018.4
    );

    const sampleSales = [
      { inv: 'LE-2026-0001', cust: 'Omkar Construction', phone: '9890123456', days: 4, gst: 1, mode: 'UPI', status: 'paid', items: [[1, 'Polycab FR-LSH Copper Wire 2.5 sq mm (90m)', '8544', 4, 'coil', 2480, 2120, 18], [4, 'Anchor Roma Plus 6M Switch & Socket Set', '8536', 5, 'set', 920, 760, 18]] },
      { inv: 'LE-2026-0002', cust: 'Santosh Pawar (Electrician)', phone: '9766112233', days: 2, gst: 1, mode: 'Cash', status: 'paid', items: [[9, 'Philips Stellar Bright 18W LED Panel Light', '9405', 10, 'pcs', 490, 390, 12], [15, 'Precision 25mm Heavy PVC Conduit Pipe (3m)', '3917', 20, 'pcs', 95, 68, 18]] },
      { inv: 'LE-2026-0003', cust: 'Patil Residency Society', phone: '9823456789', days: 1, gst: 1, mode: 'Credit', status: 'partial', items: [[12, 'Crompton Aura Prime 1200mm Ceiling Fan', '8414', 3, 'pcs', 2390, 1980, 18], [5, 'Havells DP MCB 32A + 30mA RCCB Kit', '8536', 2, 'set', 2150, 1820, 18]] },
      { inv: 'LE-2026-0004', cust: 'Walk-in Customer', phone: '9922334455', days: 0, gst: 1, mode: 'UPI', status: 'paid', items: [[14, 'Luminous Zelio+ 1100 Pure Sine Inverter', '8504', 1, 'pcs', 6500, 5600, 18], [16, 'Steel Grip PVC Insulation Tape (Pack of 10)', '3919', 2, 'box', 190, 145, 18]] },
    ];

    for (const s of sampleSales) {
      let sub = 0;
      let gstAmt = 0;
      const computedItems = s.items.map(([pid, pname, hsn, qty, unit, price, cost, rate]) => {
        const base = +(qty * price).toFixed(2);
        const itemGst = s.gst ? +(base * (rate / 100)).toFixed(2) : 0;
        const total = +(base + itemGst).toFixed(2);
        sub += base;
        gstAmt += itemGst;
        return { pid, pname, hsn, qty, unit, price, cost, rate, itemGst, total };
      });
      const grand = +(sub + gstAmt).toFixed(2);
      const paid = s.status === 'paid' ? grand : +(grand * 0.5).toFixed(2);
      const saleRes = await execute(
        `INSERT INTO sales (invoice_number, customer_name, customer_phone, customer_gstin, sale_date, is_gst_bill, subtotal, discount, gst_amount, total_amount, paid_amount, payment_mode, payment_status, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        s.inv, s.cust, s.phone, '', fmtDate(s.days), s.gst, +sub.toFixed(2), 0, +gstAmt.toFixed(2), grand, paid, s.mode, s.status, 'Seeded sample invoice', 1
      );
      for (const it of computedItems) {
        await execute(
          `INSERT INTO sale_items (sale_id, product_id, product_name, hsn_code, qty, unit, unit_price, cost_price, gst_rate, gst_amount, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          saleRes.lastInsertRowid, it.pid, it.pname, it.hsn, it.qty, it.unit, it.price, it.cost, it.rate, it.itemGst, it.total
        );
      }
    }
  }

  await execute("INSERT OR IGNORE INTO shop_settings (key, value) VALUES ('initial_seed_done', '1')");
}

let initPromise = null;
async function initDatabase() {
  if (!initPromise) {
    initPromise = (async () => {
      if (IS_TURSO) {
        const requests = [
          { type: 'execute', stmt: { sql: 'PRAGMA foreign_keys = ON', args: [] } },
          ...SCHEMA_STATEMENTS.map((sql) => ({ type: 'execute', stmt: { sql, args: [] } })),
          { type: 'close' },
        ];
        await tursoPipeline(requests);
      } else {
        for (const sql of SCHEMA_STATEMENTS) {
          localDb.exec(sql);
        }
      }
      await seedInitialData();
    })();
  }
  return initPromise;
}

async function exportBackup() {
  const dateTag = new Date().toISOString().slice(0, 10);
  if (!IS_TURSO) {
    const tmpFile = path.join(os.tmpdir(), `laxmi-backup-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.db`);
    const escaped = tmpFile.replace(/'/g, "''");
    try {
      localDb.exec(`VACUUM INTO '${escaped}'`);
      const buffer = fs.readFileSync(tmpFile);
      return {
        filename: `laxmi-inventory-backup-${dateTag}.db`,
        contentType: 'application/octet-stream',
        buffer,
      };
    } finally {
      try { fs.unlinkSync(tmpFile); } catch {}
    }
  }

  const snapshot = {
    exported_at: new Date().toISOString(),
    source: 'turso',
    shop_settings: await queryAll('SELECT * FROM shop_settings'),
    products: await queryAll('SELECT * FROM products'),
    suppliers: await queryAll('SELECT * FROM suppliers'),
    purchases: await queryAll('SELECT * FROM purchases'),
    purchase_items: await queryAll('SELECT * FROM purchase_items'),
    sales: await queryAll('SELECT * FROM sales'),
    sale_items: await queryAll('SELECT * FROM sale_items'),
    stock_movements: await queryAll('SELECT * FROM stock_movements'),
  };
  return {
    filename: `laxmi-inventory-backup-${dateTag}.json`,
    contentType: 'application/json; charset=utf-8',
    buffer: Buffer.from(JSON.stringify(snapshot, null, 2), 'utf8'),
  };
}

module.exports = {
  IS_TURSO,
  initDatabase,
  queryOne,
  queryAll,
  execute,
  withTransaction,
  hashPassword,
  verifyPassword,
  exportBackup,
  encodeTursoArg,
  decodeTursoResult,
};

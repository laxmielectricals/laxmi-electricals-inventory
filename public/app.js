const state = {
  user: null,
  settings: {},
  route: 'dashboard',
  products: [],
  suppliers: [],
  cart: [],
  inventoryFilter: { q: '', category: 'all', stock: 'all' },
  posFilter: { q: '', category: 'all' },
};

const CATEGORIES = [
  'Wires & Cables',
  'Switches & MCBs',
  'LED Lighting',
  'Fans & Motors',
  'Power Backup',
  'Conduits & Accessories',
];

const UNITS = ['pcs', 'meter', 'coil', 'box', 'set', 'kg', 'roll'];

function fmtCurrency(val) {
  if (val === null || val === undefined) return '—';
  return '₹' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.user) {
      state.user = null;
      showLogin();
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function openModal(title, htmlContent) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = htmlContent;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
  document.getElementById('modal-body').innerHTML = '';
}

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function applyStaticI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('.lang-btn, .lang-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === window.I18N.lang);
  });
}

function getNavItems() {
  const items = [
    { id: 'dashboard', icon: '📊', labelKey: 'navDashboard' },
    { id: 'pos', icon: '🧾', labelKey: 'navPos' },
    { id: 'inventory', icon: '📦', labelKey: 'navInventory' },
    { id: 'sales', icon: '📑', labelKey: 'navSales' },
    { id: 'purchases', icon: '🚚', labelKey: 'navPurchases' },
    { id: 'suppliers', icon: '🏭', labelKey: 'navSuppliers' },
  ];
  if (state.user?.role === 'owner') {
    items.push(
      { id: 'reports', icon: '📈', labelKey: 'navReports' },
      { id: 'settings', icon: '⚙️', labelKey: 'navSettings' }
    );
  }
  return items;
}

function renderSidebar() {
  const nav = document.getElementById('sidebar-nav');
  const items = getNavItems();
  nav.innerHTML = items
    .map(
      (item) => `
      <button type="button" class="nav-item ${state.route === item.id ? 'active' : ''}" data-route="${item.id}">
        <span class="nav-icon">${item.icon}</span>
        <span>${escapeHtml(t(item.labelKey))}</span>
      </button>`
    )
    .join('');

  nav.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.route);
      document.getElementById('sidebar').classList.remove('open');
    });
  });

  if (state.settings.shop_name) {
    document.getElementById('sidebar-shop-name').textContent = state.settings.shop_name;
    document.getElementById('sidebar-shop-sub').textContent = state.settings.shop_name_mr || 'लक्ष्मी इलेक्ट्रिकल्स';
  }
  if (state.user) {
    document.getElementById('user-fullname').textContent = state.user.full_name;
    document.getElementById('user-avatar').textContent = state.user.full_name.charAt(0).toUpperCase();
    document.getElementById('user-role-badge').textContent =
      state.user.role === 'owner' ? t('ownerRole') : t('staffRole');
  }
}

async function navigate(route) {
  const allowed = getNavItems().map((x) => x.id);
  state.route = allowed.includes(route) ? route : 'dashboard';
  renderSidebar();

  const currentNav = getNavItems().find((x) => x.id === state.route);
  document.getElementById('page-title').textContent = currentNav ? t(currentNav.labelKey) : '';

  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="card"><div class="card-body">Loading...</div></div>`;

  try {
    if (state.route === 'dashboard') await renderDashboard();
    else if (state.route === 'inventory') await renderInventory();
    else if (state.route === 'pos') await window.Modules.renderPos();
    else if (state.route === 'sales') await window.Modules.renderSales();
    else if (state.route === 'purchases') await window.Modules.renderPurchases();
    else if (state.route === 'suppliers') await window.Modules.renderSuppliers();
    else if (state.route === 'reports') await window.Modules.renderReports();
    else if (state.route === 'settings') await window.Modules.renderSettings();
  } catch (err) {
    main.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

async function renderDashboard() {
  const data = await api('/api/dashboard');
  const k = data.kpis;
  const maxDayVal = Math.max(100, ...data.chart_days.flatMap((d) => [d.sales, d.purchases]));
  const maxCatVal = Math.max(100, ...data.categories.map((c) => c.retail_value));
  const isOwner = state.user.role === 'owner';

  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card success">
        <div class="kpi-label">${escapeHtml(t('todaySales'))}</div>
        <div class="kpi-value">${fmtCurrency(k.today_sales_total)}</div>
        <div class="kpi-sub">${k.today_sales_count} bills today</div>
      </div>
      <div class="kpi-card info">
        <div class="kpi-label">${escapeHtml(t('monthSales'))}</div>
        <div class="kpi-value">${fmtCurrency(k.month_sales_total)}</div>
        <div class="kpi-sub">${escapeHtml(t('customerDue'))}: ${fmtCurrency(k.month_credit_due)}</div>
      </div>
      ${
        isOwner
          ? `<div class="kpi-card success">
              <div class="kpi-label">${escapeHtml(t('monthProfit'))}</div>
              <div class="kpi-value">${fmtCurrency(k.month_gross_profit)}</div>
              <div class="kpi-sub">Stock Cost: ${fmtCurrency(k.stock_cost_value)}</div>
            </div>`
          : `<div class="kpi-card info">
              <div class="kpi-label">${escapeHtml(t('stockValue'))}</div>
              <div class="kpi-value">${fmtCurrency(k.stock_retail_value)}</div>
              <div class="kpi-sub">${k.total_products} active items</div>
            </div>`
      }
      <div class="kpi-card ${k.low_stock_count + k.out_of_stock_count > 0 ? 'warn' : ''}">
        <div class="kpi-label">${escapeHtml(t('lowStock'))}</div>
        <div class="kpi-value">${k.low_stock_count + k.out_of_stock_count}</div>
        <div class="kpi-sub">${k.low_stock_count} low • ${k.out_of_stock_count} out of stock</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('totalProducts'))}</div>
        <div class="kpi-value">${k.total_products}</div>
        <div class="kpi-sub">Retail Value: ${fmtCurrency(k.stock_retail_value)}</div>
      </div>
      <div class="kpi-card ${k.supplier_due > 0 ? 'danger' : ''}">
        <div class="kpi-label">${escapeHtml(t('supplierDue'))}</div>
        <div class="kpi-value">${fmtCurrency(k.supplier_due)}</div>
        <div class="kpi-sub">Month Purchases: ${fmtCurrency(k.month_purchases_total)}</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${escapeHtml(t('salesVsPurchase'))}</h3>
          <div class="chart-legend">
            <span><span class="legend-dot" style="background:#be185d"></span>Sales</span>
            <span><span class="legend-dot" style="background:#334155"></span>Purchases</span>
          </div>
        </div>
        <div class="card-body">
          <div class="chart-bars">
            ${data.chart_days
              .map((d) => {
                const sh = Math.round((d.sales / maxDayVal) * 130);
                const ph = Math.round((d.purchases / maxDayVal) * 130);
                return `
                  <div class="chart-col" title="${d.label}: Sales ${fmtCurrency(d.sales)} | Purchases ${fmtCurrency(d.purchases)}">
                    <div class="chart-pair">
                      <div class="bar bar-sales" style="height:${Math.max(3, sh)}px"></div>
                      <div class="bar bar-purchase" style="height:${Math.max(3, ph)}px"></div>
                    </div>
                    <div class="chart-label">${escapeHtml(d.label)}</div>
                  </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${escapeHtml(t('categoryBreakdown'))}</h3>
        </div>
        <div class="card-body">
          ${data.categories
            .map((c) => {
              const pct = Math.round((c.retail_value / maxCatVal) * 100);
              return `
                <div class="progress-row">
                  <div class="progress-label">
                    <span>${escapeHtml(tCat(c.category))} (${c.item_count})</span>
                    <span>${fmtCurrency(c.retail_value)}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%"></div>
                  </div>
                </div>`;
            })
            .join('')}
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">⚠️ ${escapeHtml(t('lowStockList'))}</h3>
          <button class="btn btn-outline btn-xs" id="dash-go-lowstock">View All</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('productName'))}</th>
                <th>${escapeHtml(t('rackLocation'))}</th>
                <th class="text-right">${escapeHtml(t('stockQty'))}</th>
              </tr>
            </thead>
            <tbody>
              ${
                data.low_stock_items.length === 0
                  ? `<tr><td colspan="3">All items sufficiently stocked!</td></tr>`
                  : data.low_stock_items
                      .map(
                        (it) => `
                        <tr>
                          <td>
                            <strong>${escapeHtml(it.name)}</strong>
                            ${it.name_mr ? `<span class="sub-mr">${escapeHtml(it.name_mr)}</span>` : ''}
                          </td>
                          <td>${escapeHtml(it.rack_location || '—')}</td>
                          <td class="text-right">
                            <span class="badge ${it.stock_qty <= 0 ? 'badge-danger' : 'badge-warning'}">
                              ${it.stock_qty} ${escapeHtml(it.unit)} (min ${it.min_stock_alert})
                            </span>
                          </td>
                        </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${escapeHtml(t('recentBills'))}</h3>
          <button class="btn btn-outline btn-xs" id="dash-go-sales">View All</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>${escapeHtml(t('customerName'))}</th>
                <th class="text-right">${escapeHtml(t('grandTotal'))}</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${data.recent_sales
                .map(
                  (s) => `
                  <tr>
                    <td><strong>${escapeHtml(s.invoice_number)}</strong><span class="sub-mr">${escapeHtml(s.sale_date)}</span></td>
                    <td>${escapeHtml(s.customer_name)}</td>
                    <td class="text-right"><strong>${fmtCurrency(s.total_amount)}</strong></td>
                    <td><span class="badge ${s.payment_status === 'paid' ? 'badge-success' : 'badge-warning'}">${escapeHtml(t(s.payment_status))}</span></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('dash-go-lowstock')?.addEventListener('click', () => {
    state.inventoryFilter.stock = 'alert';
    navigate('inventory');
  });
  document.getElementById('dash-go-sales')?.addEventListener('click', () => navigate('sales'));
}

async function loadProducts() {
  const { q, category, stock } = state.inventoryFilter;
  const params = new URLSearchParams({ q, category, stock });
  const res = await api(`/api/products?${params.toString()}`);
  state.products = res.products;
  return res.products;
}

async function renderInventory() {
  await loadProducts();
  const isOwner = state.user.role === 'owner';
  const main = document.getElementById('main-content');

  main.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="toolbar-group">
          <input id="inv-search" class="input search-input" type="search" value="${escapeHtml(state.inventoryFilter.q)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
          <select id="inv-category" class="input" style="max-width:210px">
            <option value="all">${escapeHtml(t('allCategories'))}</option>
            ${CATEGORIES.map(
              (c) => `<option value="${escapeHtml(c)}" ${state.inventoryFilter.category === c ? 'selected' : ''}>${escapeHtml(tCat(c))}</option>`
            ).join('')}
          </select>
          <select id="inv-stock" class="input" style="max-width:170px">
            <option value="all" ${state.inventoryFilter.stock === 'all' ? 'selected' : ''}>${escapeHtml(t('allStock'))}</option>
            <option value="alert" ${state.inventoryFilter.stock === 'alert' ? 'selected' : ''}>⚠️ ${escapeHtml(t('lowStockOnly'))}</option>
            <option value="out" ${state.inventoryFilter.stock === 'out' ? 'selected' : ''}>${escapeHtml(t('outOfStock'))}</option>
          </select>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="inv-export-btn" class="btn btn-outline btn-sm">⬇ ${escapeHtml(t('exportCsv'))}</button>
          ${isOwner ? `<button id="inv-add-btn" class="btn btn-primary btn-sm">+ ${escapeHtml(t('addProduct'))}</button>` : ''}
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${escapeHtml(t('sku'))}</th>
              <th>${escapeHtml(t('productName'))}</th>
              <th>${escapeHtml(t('category'))}</th>
              <th class="text-right">${escapeHtml(t('quantity'))}</th>
              ${isOwner ? `<th class="text-right">${escapeHtml(t('costPrice'))}</th>` : ''}
              <th class="text-right">${escapeHtml(t('sellingPrice'))}</th>
              ${isOwner ? `<th>${escapeHtml(t('actions'))}</th>` : ''}
            </tr>
          </thead>
          <tbody id="inv-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  renderInventoryRows();

  document.getElementById('inv-search').addEventListener('input', async (e) => {
    state.inventoryFilter.q = e.target.value;
    await loadProducts();
    renderInventoryRows();
  });
  document.getElementById('inv-category').addEventListener('change', async (e) => {
    state.inventoryFilter.category = e.target.value;
    await loadProducts();
    renderInventoryRows();
  });
  document.getElementById('inv-stock').addEventListener('change', async (e) => {
    state.inventoryFilter.stock = e.target.value;
    await loadProducts();
    renderInventoryRows();
  });
  document.getElementById('inv-export-btn').addEventListener('click', () => {
    const headers = ['SKU', 'Name', 'Marathi Name', 'Category', 'Brand', 'Unit', 'HSN', 'GST%', 'Selling Price', 'MRP', 'Stock', 'Min Alert', 'Rack'];
    if (isOwner) headers.splice(8, 0, 'Purchase Price');
    const rows = state.products.map((p) => {
      const r = [p.sku, p.name, p.name_mr, p.category, p.brand, p.unit, p.hsn_code, p.gst_rate, p.selling_price, p.mrp, p.stock_qty, p.min_stock_alert, p.rack_location];
      if (isOwner) r.splice(8, 0, p.purchase_price);
      return r;
    });
    downloadCsv('laxmi-electricals-inventory.csv', headers, rows);
  });
  document.getElementById('inv-add-btn')?.addEventListener('click', () => openProductModal(null));
}

function renderInventoryRows() {
  const isOwner = state.user.role === 'owner';
  const tbody = document.getElementById('inv-tbody');
  if (!tbody) return;

  if (state.products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${isOwner ? 7 : 5}">No matching products found.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.products
    .map((p) => {
      const stockClass = p.stock_qty <= 0 ? 'badge-danger' : p.stock_qty <= p.min_stock_alert ? 'badge-warning' : 'badge-success';
      return `
        <tr>
          <td><code>${escapeHtml(p.sku)}</code><span class="sub-mr">HSN ${escapeHtml(p.hsn_code)} • ${p.gst_rate}%</span></td>
          <td>
            <strong>${escapeHtml(p.name)}</strong>
            ${p.name_mr ? `<span class="sub-mr">${escapeHtml(p.name_mr)}</span>` : ''}
            ${p.brand || p.rack_location ? `<span class="sub-mr">${escapeHtml([p.brand, p.rack_location].filter(Boolean).join(' • '))}</span>` : ''}
          </td>
          <td>${escapeHtml(tCat(p.category))}</td>
          <td class="text-right">
            <span class="badge ${stockClass}">${p.stock_qty} ${escapeHtml(p.unit)}</span>
            <span class="sub-mr">Min: ${p.min_stock_alert}</span>
          </td>
          ${isOwner ? `<td class="text-right">${fmtCurrency(p.purchase_price)}</td>` : ''}
          <td class="text-right"><strong>${fmtCurrency(p.selling_price)}</strong><span class="sub-mr">MRP ${fmtCurrency(p.mrp)}</span></td>
          ${
            isOwner
              ? `<td>
                  <div style="display:flex;gap:5px;flex-wrap:wrap">
                    <button class="btn btn-outline btn-xs" data-act="adjust" data-id="${p.id}">± Stock</button>
                    <button class="btn btn-outline btn-xs" data-act="edit" data-id="${p.id}">Edit</button>
                    <button class="btn btn-danger btn-xs" data-act="del" data-id="${p.id}">✕</button>
                  </div>
                </td>`
              : ''
          }
        </tr>`;
    })
    .join('');

  tbody.querySelectorAll('button[data-act]').forEach((btn) => {
    const id = Number(btn.dataset.id);
    const prod = state.products.find((x) => x.id === id);
    if (!prod) return;
    if (btn.dataset.act === 'edit') btn.addEventListener('click', () => openProductModal(prod));
    if (btn.dataset.act === 'adjust') btn.addEventListener('click', () => openAdjustModal(prod));
    if (btn.dataset.act === 'del') {
      btn.addEventListener('click', async () => {
        if (!confirm(`Delete "${prod.name}" from active inventory?`)) return;
        try {
          await api(`/api/products/${id}`, { method: 'DELETE' });
          toast('Product removed', 'success');
          await renderInventory();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }
  });
}

function openProductModal(prod) {
  const isEdit = Boolean(prod);
  const p = prod || {
    sku: '',
    name: '',
    name_mr: '',
    category: 'Wires & Cables',
    brand: '',
    unit: 'pcs',
    hsn_code: '8536',
    gst_rate: 18,
    purchase_price: 0,
    selling_price: 0,
    mrp: 0,
    stock_qty: 0,
    min_stock_alert: 5,
    rack_location: '',
  };

  openModal(
    isEdit ? t('editProduct') : t('addProduct'),
    `
    <form id="product-form" class="form-grid">
      <div class="field span-2">
        <label>${escapeHtml(t('productName'))} *</label>
        <input name="name" value="${escapeHtml(p.name)}" required />
      </div>
      <div class="field">
        <label>${escapeHtml(t('productNameMr'))}</label>
        <input name="name_mr" value="${escapeHtml(p.name_mr)}" placeholder="उदा. पॉलीकॅब वायर" />
      </div>
      <div class="field">
        <label>${escapeHtml(t('sku'))}</label>
        <input name="sku" value="${escapeHtml(p.sku)}" placeholder="Auto if empty" />
      </div>
      <div class="field">
        <label>${escapeHtml(t('category'))}</label>
        <select name="category">
          ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${p.category === c ? 'selected' : ''}>${escapeHtml(tCat(c))}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>${escapeHtml(t('brand'))}</label>
        <input name="brand" value="${escapeHtml(p.brand)}" placeholder="Polycab, Havells, Philips..." />
      </div>
      <div class="field">
        <label>${escapeHtml(t('unit'))}</label>
        <select name="unit">
          ${UNITS.map((u) => `<option value="${u}" ${p.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>${escapeHtml(t('rackLocation'))}</label>
        <input name="rack_location" value="${escapeHtml(p.rack_location)}" placeholder="Rack A-2" />
      </div>
      <div class="field">
        <label>${escapeHtml(t('hsnCode'))}</label>
        <input name="hsn_code" value="${escapeHtml(p.hsn_code)}" />
      </div>
      <div class="field">
        <label>${escapeHtml(t('gstRate'))}</label>
        <select name="gst_rate">
          ${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${Number(p.gst_rate) === r ? 'selected' : ''}>${r}%</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>${escapeHtml(t('costPrice'))} (₹)</label>
        <input name="purchase_price" type="number" step="0.01" min="0" value="${p.purchase_price}" required />
      </div>
      <div class="field">
        <label>${escapeHtml(t('sellingPrice'))} (₹)</label>
        <input name="selling_price" type="number" step="0.01" min="0" value="${p.selling_price}" required />
      </div>
      <div class="field">
        <label>${escapeHtml(t('mrp'))} (₹)</label>
        <input name="mrp" type="number" step="0.01" min="0" value="${p.mrp}" />
      </div>
      ${
        !isEdit
          ? `<div class="field">
              <label>${escapeHtml(t('stockQty'))}</label>
              <input name="stock_qty" type="number" step="0.01" min="0" value="${p.stock_qty}" />
            </div>`
          : ''
      }
      <div class="field">
        <label>${escapeHtml(t('minAlert'))}</label>
        <input name="min_stock_alert" type="number" step="0.01" min="0" value="${p.min_stock_alert}" />
      </div>
      <div class="span-2" style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
        <button type="button" class="btn btn-outline" id="modal-cancel">${escapeHtml(t('cancel'))}</button>
        <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
      </div>
    </form>
  `
  );

  document.getElementById('modal-cancel').addEventListener('click', closeModal);
  document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    try {
      if (isEdit) {
        await api(`/api/products/${p.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast('Product updated', 'success');
      } else {
        await api('/api/products', { method: 'POST', body: JSON.stringify(payload) });
        toast('Product added', 'success');
      }
      closeModal();
      await renderInventory();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

function openAdjustModal(prod) {
  openModal(
    `${t('adjustStock')} — ${prod.name}`,
    `
    <form id="adjust-form" class="form-stack">
      <div>Current Stock: <strong>${prod.stock_qty} ${escapeHtml(prod.unit)}</strong></div>
      <div class="field">
        <label>Quantity Change (+ to add, - to deduct)</label>
        <input name="qty_change" type="number" step="0.01" placeholder="e.g. 10 or -2" required />
      </div>
      <div class="field">
        <label>Reason / Note</label>
        <input name="note" placeholder="Damaged, physical recount, sample..." required />
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="btn btn-outline" id="adj-cancel">${escapeHtml(t('cancel'))}</button>
        <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
      </div>
    </form>
  `
  );
  document.getElementById('adj-cancel').addEventListener('click', closeModal);
  document.getElementById('adjust-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api(`/api/products/${prod.id}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ qty_change: Number(fd.get('qty_change')), note: fd.get('note') }),
      });
      toast('Stock adjusted', 'success');
      closeModal();
      await renderInventory();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

function showLogin() {
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');
  applyStaticI18n();
}

function showApp() {
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  applyStaticI18n();
  navigate(state.route || 'dashboard');
}

async function initApp() {
  applyStaticI18n();

  document.querySelectorAll('.lang-btn, .lang-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLanguage(btn.dataset.lang);
      applyStaticI18n();
      if (state.user) navigate(state.route);
    });
  });

  document.getElementById('fill-owner-btn').addEventListener('click', () => {
    document.getElementById('login-username').value = 'owner';
    document.getElementById('login-password').value = 'laxmi123';
  });
  document.getElementById('fill-staff-btn').addEventListener('click', () => {
    document.getElementById('login-username').value = 'staff';
    document.getElementById('login-password').value = 'staff123';
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.classList.add('hidden');
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      state.user = data.user;
      state.settings = data.settings || {};
      state.route = 'dashboard';
      showApp();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    state.user = null;
    state.cart = [];
    showLogin();
  });

  document.getElementById('quick-bill-btn').addEventListener('click', () => navigate('pos'));
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  document.getElementById('open-sidebar-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
  });
  document.getElementById('close-sidebar-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
  });

  try {
    const cfg = await api('/api/config');
    if (cfg.hideDemoLogin) {
      document.getElementById('demo-login-box')?.classList.add('hidden');
    }
  } catch {}

  try {
    const me = await api('/api/auth/me');
    state.user = me.user;
    state.settings = me.settings || {};
    showApp();
  } catch {
    showLogin();
  }
}

document.addEventListener('DOMContentLoaded', initApp);

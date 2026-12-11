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

const SVG_ICONS = {
  dashboard: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  pos: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14a2 2 0 0 1 2 2v16l-3-2-3 2-3-2-3 2-3-2-3 2V5a2 2 0 0 1 2-2Z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/></svg>',
  inventory: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
  sales: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
  purchases: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
  suppliers: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7a2 2 0 0 1 1.1-1.79l5-2.5a2 2 0 0 1 1.8 0l2 .99A2 2 0 0 1 16 5.5V21"/><path d="M16 10h2a2 2 0 0 1 2 2v9"/><path d="M9 9h2"/><path d="M9 13h2"/><path d="M9 17h2"/></svg>',
  reports: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/><path d="M16 7h3v3"/></svg>',
  settings: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
  alert: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.29 3.86-7.6 13.15A2 2 0 0 0 4.42 20h15.16a2 2 0 0 0 1.73-2.99L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  rupee: '<svg class="nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h11"/><path d="M6 8h11"/><path d="M6 12h4.5a4 4 0 0 0 0-8"/><path d="m6 12 8.5 8"/></svg>',
  download: '<svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
  upload: '<svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>',
};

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

// Respects strict EN / MR / Bilingual product naming
function renderProductTitle(nameEn, nameMr, extraSub = '') {
  const lang = window.I18N.lang;
  if (lang === 'en') {
    return `<strong>${escapeHtml(nameEn)}</strong>${extraSub ? `<span class="sub-mr">${escapeHtml(extraSub)}</span>` : ''}`;
  }
  if (lang === 'mr') {
    const primary = nameMr || nameEn;
    return `<strong>${escapeHtml(primary)}</strong>${extraSub ? `<span class="sub-mr">${escapeHtml(extraSub)}</span>` : ''}`;
  }
  return `<strong>${escapeHtml(nameEn)}</strong>${nameMr ? `<span class="sub-mr">${escapeHtml(nameMr)}</span>` : ''}${extraSub ? `<span class="sub-mr">${escapeHtml(extraSub)}</span>` : ''}`;
}

function getShopBrandPair() {
  const lang = window.I18N.lang;
  const enName = state.settings.shop_name || 'Laxmi Electricals';
  const mrName = state.settings.shop_name_mr || 'लक्ष्मी इलेक्ट्रिकल्स';
  if (lang === 'en') {
    return { primary: enName, secondary: t('portalSubtitle', 'en'), tag: enName.toUpperCase() };
  }
  if (lang === 'mr') {
    return { primary: mrName, secondary: t('portalSubtitle', 'mr'), tag: mrName };
  }
  return { primary: enName, secondary: mrName, tag: `${enName.toUpperCase()} • ${mrName}` };
}

function formatUserDisplayName(user) {
  if (!user) return '';
  if (user.username === 'owner' || String(user.full_name || '').startsWith('Shop Owner')) {
    return t('ownerDisplayName');
  }
  if (user.username === 'staff' || String(user.full_name || '').startsWith('Counter Staff')) {
    return t('staffDisplayName');
  }
  return user.full_name;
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
  const unameInput = document.getElementById('login-username');
  if (unameInput) unameInput.placeholder = t('usernamePlaceholder');

  const loginSub = document.getElementById('login-subtitle');
  if (loginSub) {
    const lang = window.I18N.lang;
    loginSub.textContent =
      lang === 'en'
        ? 'Inventory & Billing Portal'
        : lang === 'mr'
          ? 'लक्ष्मी इलेक्ट्रिकल्स • इन्व्हेंटरी आणि बिलिंग पोर्टल'
          : 'लक्ष्मी इलेक्ट्रिकल्स • Inventory & Billing Portal';
  }

  document.querySelectorAll('.lang-btn, .lang-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === window.I18N.lang);
  });
}

function getNavItems() {
  const items = [
    { id: 'dashboard', icon: SVG_ICONS.dashboard, labelKey: 'navDashboard', shortKey: 'tabHome' },
    { id: 'pos', icon: SVG_ICONS.pos, labelKey: 'navPos', shortKey: 'tabBill' },
    { id: 'inventory', icon: SVG_ICONS.inventory, labelKey: 'navInventory', shortKey: 'tabStock' },
    { id: 'sales', icon: SVG_ICONS.sales, labelKey: 'navSales', shortKey: 'tabSales' },
    { id: 'purchases', icon: SVG_ICONS.purchases, labelKey: 'navPurchases', shortKey: 'navPurchases' },
    { id: 'suppliers', icon: SVG_ICONS.suppliers, labelKey: 'navSuppliers', shortKey: 'navSuppliers' },
  ];
  if (state.user?.role === 'owner') {
    items.push(
      { id: 'reports', icon: SVG_ICONS.reports, labelKey: 'navReports', shortKey: 'navReports' },
      { id: 'settings', icon: SVG_ICONS.settings, labelKey: 'navSettings', shortKey: 'navSettings' }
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
        ${item.icon}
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

  // Render iOS mobile bottom tab bar with strict EN / MR / BI labels
  const tabbar = document.getElementById('mobile-tabbar');
  if (tabbar) {
    const mobileTabs = items.slice(0, 4);
    tabbar.innerHTML = mobileTabs
      .map(
        (item) => `
        <button type="button" class="tab-btn ${state.route === item.id ? 'active' : ''}" data-tab-route="${item.id}">
          ${item.icon}
          <span>${escapeHtml(t(item.shortKey))}</span>
        </button>`
      )
      .join('');
    tabbar.querySelectorAll('[data-tab-route]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.tabRoute));
    });
  }

  const brand = getShopBrandPair();
  document.getElementById('sidebar-shop-name').textContent = brand.primary;
  document.getElementById('sidebar-shop-sub').textContent = brand.secondary;
  const tagEl = document.getElementById('topbar-brand-tag');
  if (tagEl) tagEl.textContent = brand.tag;

  if (state.user) {
    const displayName = formatUserDisplayName(state.user);
    document.getElementById('user-fullname').textContent = displayName;
    document.getElementById('user-avatar').textContent = displayName.charAt(0).toUpperCase();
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
  main.innerHTML = `<div class="card"><div class="card-body" style="color:var(--text-muted)">${escapeHtml(t('loading'))}</div></div>`;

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

function kpiCard({ label, value, sub, icon, tone = 'indigo', variant = '' }) {
  return `
    <div class="kpi-card ${variant}">
      <div class="kpi-top">
        <div class="kpi-label">${escapeHtml(label)}</div>
        <div class="kpi-squircle ${tone}">${icon}</div>
      </div>
      <div class="kpi-value">${value}</div>
      <div class="kpi-sub">${escapeHtml(sub)}</div>
    </div>
  `;
}

async function renderDashboard() {
  const data = await api('/api/dashboard');
  const k = data.kpis;
  const maxDayVal = Math.max(100, ...data.chart_days.flatMap((d) => [d.sales, d.purchases]));
  const maxCatVal = Math.max(100, ...data.categories.map((c) => c.retail_value));
  const isOwner = state.user.role === 'owner';

  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div class="mobile-hero-card">
      <div class="mobile-hero-label">${escapeHtml(t('todaySales'))}</div>
      <div class="mobile-hero-value">${fmtCurrency(k.today_sales_total)}</div>
      <div class="mobile-hero-sub">${escapeHtml(t('monthSales'))}: ${fmtCurrency(k.month_sales_total)} • ${k.today_sales_count} ${escapeHtml(t('billsTodaySuffix'))}</div>
    </div>

    <div class="kpi-grid">
      ${kpiCard({
        label: t('todaySales'),
        value: fmtCurrency(k.today_sales_total),
        sub: `${k.today_sales_count} ${t('billsTodaySuffix')}`,
        icon: SVG_ICONS.rupee,
        tone: 'glass',
        variant: 'tone-dark',
      })}
      ${kpiCard({
        label: t('monthSales'),
        value: fmtCurrency(k.month_sales_total),
        sub: `${t('customerDue')}: ${fmtCurrency(k.month_credit_due)}`,
        icon: SVG_ICONS.pos,
        tone: 'glass',
        variant: 'tone-sky',
      })}
      ${
        isOwner
          ? kpiCard({
              label: t('monthProfit'),
              value: fmtCurrency(k.month_gross_profit),
              sub: `${t('stockCostPrefix')}: ${fmtCurrency(k.stock_cost_value)}`,
              icon: SVG_ICONS.reports,
              tone: 'glass',
              variant: 'tone-indigo',
            })
          : kpiCard({
              label: t('stockValue'),
              value: fmtCurrency(k.stock_retail_value),
              sub: `${k.total_products} ${t('activeItemsSuffix')}`,
              icon: SVG_ICONS.inventory,
              tone: 'glass',
              variant: 'tone-indigo',
            })
      }
      ${kpiCard({
        label: t('lowStock'),
        value: String(k.low_stock_count + k.out_of_stock_count),
        sub: `${k.low_stock_count} ${t('lowLabel')} • ${k.out_of_stock_count} ${t('outLabel')}`,
        icon: SVG_ICONS.alert,
        tone: 'amber',
      })}
      ${kpiCard({
        label: t('totalProducts'),
        value: String(k.total_products),
        sub: `${t('retailValuePrefix')}: ${fmtCurrency(k.stock_retail_value)}`,
        icon: SVG_ICONS.inventory,
        tone: 'indigo',
      })}
      ${kpiCard({
        label: t('supplierDue'),
        value: fmtCurrency(k.supplier_due),
        sub: `${t('monthPurchasesPrefix')}: ${fmtCurrency(k.month_purchases_total)}`,
        icon: SVG_ICONS.purchases,
        tone: k.supplier_due > 0 ? 'red' : 'green',
      })}
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${escapeHtml(t('salesVsPurchase'))}</h3>
          <div class="chart-legend">
            <span><span class="legend-dot" style="background:#5654e8"></span>${escapeHtml(t('salesLegend'))}</span>
            <span><span class="legend-dot" style="background:#11131c"></span>${escapeHtml(t('purchasesLegend'))}</span>
          </div>
        </div>
        <div class="card-body">
          <div class="chart-bars">
            ${data.chart_days
              .map((d) => {
                const sh = Math.round((d.sales / maxDayVal) * 130);
                const ph = Math.round((d.purchases / maxDayVal) * 130);
                return `
                  <div class="chart-col" title="${d.label}: ${fmtCurrency(d.sales)} | ${fmtCurrency(d.purchases)}">
                    <div class="chart-pair">
                      <div class="bar bar-sales" style="height:${Math.max(5, sh)}px"></div>
                      <div class="bar bar-purchase" style="height:${Math.max(5, ph)}px"></div>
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
                    <span class="num">${fmtCurrency(c.retail_value)}</span>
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
          <h3 class="card-title">${escapeHtml(t('lowStockList'))}</h3>
          <button class="btn btn-subtle btn-xs" id="dash-go-lowstock">${escapeHtml(t('viewAll'))}</button>
        </div>
        <div class="table-wrap desktop-table-only">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('productName'))}</th>
                <th>${escapeHtml(t('rackLocation'))}</th>
                <th class="text-right">${escapeHtml(t('quantity'))}</th>
              </tr>
            </thead>
            <tbody>
              ${
                data.low_stock_items.length === 0
                  ? `<tr><td colspan="3">${escapeHtml(t('allItemsStocked'))}</td></tr>`
                  : data.low_stock_items
                      .map(
                        (it) => `
                        <tr>
                          <td>${renderProductTitle(it.name, it.name_mr)}</td>
                          <td>${escapeHtml(it.rack_location || '—')}</td>
                          <td class="text-right">
                            <span class="badge num ${it.stock_qty <= 0 ? 'badge-danger' : 'badge-warning'}">
                              ${it.stock_qty} ${escapeHtml(it.unit)} (${escapeHtml(t('minPrefix'))} ${it.min_stock_alert})
                            </span>
                          </td>
                        </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
        <div class="mobile-cards-only">
          ${
            data.low_stock_items.length === 0
              ? `<div class="mobile-item-row" style="color:var(--text-muted)">${escapeHtml(t('allItemsStocked'))}</div>`
              : data.low_stock_items
                  .map(
                    (it) => `
                    <div class="mobile-item-row">
                      <div>
                        <div>${renderProductTitle(it.name, it.name_mr)}</div>
                        <div class="sub-mr">${escapeHtml(it.rack_location || '—')}</div>
                      </div>
                      <span class="badge num ${it.stock_qty <= 0 ? 'badge-danger' : 'badge-warning'}">
                        ${it.stock_qty} / ${it.min_stock_alert}
                      </span>
                    </div>`
                  )
                  .join('')
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${escapeHtml(t('recentBills'))}</h3>
          <button class="btn btn-subtle btn-xs" id="dash-go-sales">${escapeHtml(t('viewAll'))}</button>
        </div>
        <div class="table-wrap desktop-table-only">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('invoiceCol'))}</th>
                <th>${escapeHtml(t('customerName'))}</th>
                <th class="text-right">${escapeHtml(t('grandTotal'))}</th>
                <th>${escapeHtml(t('statusCol'))}</th>
              </tr>
            </thead>
            <tbody>
              ${
                data.recent_sales.length === 0
                  ? `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:26px">${escapeHtml(t('noBillsFound'))}</td></tr>`
                  : data.recent_sales
                      .map(
                        (s) => `
                        <tr>
                          <td><strong>${escapeHtml(s.invoice_number)}</strong><span class="sub-mr">${escapeHtml(s.sale_date)}</span></td>
                          <td>${escapeHtml(s.customer_name)}</td>
                          <td class="text-right"><strong>${fmtCurrency(s.total_amount)}</strong></td>
                          <td><span class="badge ${s.payment_status === 'paid' ? 'badge-success' : 'badge-warning'}">${escapeHtml(t(s.payment_status))}</span></td>
                        </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
        <div class="mobile-cards-only">
          ${
            data.recent_sales.length === 0
              ? `<div class="mobile-item-row" style="justify-content:center;color:var(--text-muted)">${escapeHtml(t('noBillsFound'))}</div>`
              : data.recent_sales
                  .map(
                    (s) => `
                    <div class="mobile-item-row">
                      <div>
                        <div><strong>${escapeHtml(s.invoice_number)}</strong></div>
                        <div class="sub-mr">${escapeHtml(s.customer_name)} • ${escapeHtml(s.sale_date)}</div>
                      </div>
                      <div style="text-align:right">
                        <div class="num"><strong>${fmtCurrency(s.total_amount)}</strong></div>
                        <span class="badge ${s.payment_status === 'paid' ? 'badge-success' : 'badge-warning'}">${escapeHtml(t(s.payment_status))}</span>
                      </div>
                    </div>`
                  )
                  .join('')
          }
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
          <input id="inv-search" class="input search-input search-pill" type="search" value="${escapeHtml(state.inventoryFilter.q)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
          <select id="inv-category" class="input" style="max-width:210px">
            <option value="all">${escapeHtml(t('allCategories'))}</option>
            ${CATEGORIES.map(
              (c) => `<option value="${escapeHtml(c)}" ${state.inventoryFilter.category === c ? 'selected' : ''}>${escapeHtml(tCat(c))}</option>`
            ).join('')}
          </select>
          <select id="inv-stock" class="input" style="max-width:170px">
            <option value="all" ${state.inventoryFilter.stock === 'all' ? 'selected' : ''}>${escapeHtml(t('allStock'))}</option>
            <option value="alert" ${state.inventoryFilter.stock === 'alert' ? 'selected' : ''}>${escapeHtml(t('lowStockOnly'))}</option>
            <option value="out" ${state.inventoryFilter.stock === 'out' ? 'selected' : ''}>${escapeHtml(t('outOfStock'))}</option>
          </select>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="inv-export-btn" class="btn btn-subtle btn-sm">${SVG_ICONS.download} <span>${escapeHtml(t('exportCsv'))}</span></button>
          ${isOwner ? `<button id="inv-import-btn" class="btn btn-subtle btn-sm">${SVG_ICONS.upload} <span>${escapeHtml(t('importCsv'))}</span></button>` : ''}
          ${isOwner ? `<button id="inv-add-btn" class="btn btn-primary btn-pill btn-sm">+ ${escapeHtml(t('addProduct'))}</button>` : ''}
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
  document.getElementById('inv-import-btn')?.addEventListener('click', () => openCsvImportModal());
  document.getElementById('inv-add-btn')?.addEventListener('click', () => openProductModal(null));
}

function renderInventoryRows() {
  const isOwner = state.user.role === 'owner';
  const tbody = document.getElementById('inv-tbody');
  if (!tbody) return;

  if (state.products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${isOwner ? 7 : 5}">${escapeHtml(t('noProductsFound'))}</td></tr>`;
    return;
  }

  tbody.innerHTML = state.products
    .map((p) => {
      const stockClass = p.stock_qty <= 0 ? 'badge-danger' : p.stock_qty <= p.min_stock_alert ? 'badge-warning' : 'badge-success';
      const extraMeta = [p.brand, p.rack_location].filter(Boolean).join(' • ');
      return `
        <tr>
          <td><code>${escapeHtml(p.sku)}</code><span class="sub-mr">HSN ${escapeHtml(p.hsn_code)} • ${p.gst_rate}%</span></td>
          <td>${renderProductTitle(p.name, p.name_mr, extraMeta)}</td>
          <td>${escapeHtml(tCat(p.category))}</td>
          <td class="text-right">
            <span class="badge ${stockClass}">${p.stock_qty} ${escapeHtml(p.unit)}</span>
            <span class="sub-mr">${escapeHtml(t('minPrefix'))}: ${p.min_stock_alert}</span>
          </td>
          ${isOwner ? `<td class="text-right">${fmtCurrency(p.purchase_price)}</td>` : ''}
          <td class="text-right"><strong>${fmtCurrency(p.selling_price)}</strong><span class="sub-mr">MRP ${fmtCurrency(p.mrp)}</span></td>
          ${
            isOwner
              ? `<td>
                  <div style="display:flex;gap:5px;flex-wrap:wrap">
                    <button class="btn btn-subtle btn-xs" data-act="adjust" data-id="${p.id}">${escapeHtml(t('stockAdjustBtn'))}</button>
                    <button class="btn btn-subtle btn-xs" data-act="edit" data-id="${p.id}">${escapeHtml(t('editBtn'))}</button>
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
        if (!confirm(`Delete "${prod.name}"?`)) return;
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
        <input name="sku" value="${escapeHtml(p.sku)}" placeholder="${escapeHtml(t('autoIfEmpty'))}" />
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
        <button type="button" class="btn btn-subtle" id="modal-cancel">${escapeHtml(t('cancel'))}</button>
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
      <div>${escapeHtml(t('currentStock'))}: <strong>${prod.stock_qty} ${escapeHtml(prod.unit)}</strong></div>
      <div class="field">
        <label>${escapeHtml(t('qtyChangeLabel'))}</label>
        <input name="qty_change" type="number" step="0.01" placeholder="10 / -2" required />
      </div>
      <div class="field">
        <label>${escapeHtml(t('reasonNoteLabel'))}</label>
        <input name="note" required />
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="btn btn-subtle" id="adj-cancel">${escapeHtml(t('cancel'))}</button>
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

function parseCsvText(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) return [];
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  const nonEmpty = rows.filter((r) => r.some((v) => v !== ''));
  if (nonEmpty.length < 2) return [];

  const headerMap = {
    sku: 'sku',
    code: 'sku',
    name: 'name',
    productname: 'name',
    product: 'name',
    item: 'name',
    marathiname: 'name_mr',
    namemr: 'name_mr',
    category: 'category',
    brand: 'brand',
    unit: 'unit',
    hsn: 'hsn_code',
    hsncode: 'hsn_code',
    gst: 'gst_rate',
    gstrate: 'gst_rate',
    purchaseprice: 'purchase_price',
    cost: 'purchase_price',
    costprice: 'purchase_price',
    sellingprice: 'selling_price',
    price: 'selling_price',
    rate: 'selling_price',
    mrp: 'mrp',
    stock: 'stock_qty',
    stockqty: 'stock_qty',
    quantity: 'stock_qty',
    qty: 'stock_qty',
    minalert: 'min_stock_alert',
    minstockalert: 'min_stock_alert',
    minqty: 'min_stock_alert',
    rack: 'rack_location',
    racklocation: 'rack_location',
  };

  const headers = nonEmpty[0].map((h) => headerMap[h.toLowerCase().replace(/[^a-z0-9]/g, '')] || null);
  return nonEmpty.slice(1).map((vals) => {
    const obj = {};
    headers.forEach((key, idx) => {
      if (key) obj[key] = vals[idx] ?? '';
    });
    return obj;
  });
}

function openCsvImportModal() {
  let parsedRows = [];

  openModal(
    t('importCsvTitle'),
    `
    <div class="form-stack">
      <div style="font-size:0.86rem;color:var(--text-muted)">${escapeHtml(t('csvHelpHint'))}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="csv-sample-btn" class="btn btn-subtle btn-sm">${SVG_ICONS.download} <span>${escapeHtml(t('downloadSampleCsv'))}</span></button>
      </div>
      <div class="field">
        <label>${escapeHtml(t('chooseCsvFile'))}</label>
        <input id="csv-file-input" type="file" accept=".csv,text/csv" />
      </div>
      <div class="field">
        <label>${escapeHtml(t('orPasteCsv'))}</label>
        <textarea id="csv-paste-input" rows="4" placeholder="SKU,Name,Marathi Name,Category,Brand,Unit,HSN,GST%,Purchase Price,Selling Price,MRP,Stock,Min Alert,Rack"></textarea>
      </div>
      <div class="field">
        <label>${escapeHtml(t('duplicateSkuAction'))}</label>
        <select id="csv-dup-mode">
          <option value="skip">${escapeHtml(t('skipDuplicates'))}</option>
          <option value="update">${escapeHtml(t('updateDuplicates'))}</option>
        </select>
      </div>
      <div id="csv-preview-box" class="hidden"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="btn btn-subtle" id="csv-cancel-btn">${escapeHtml(t('cancel'))}</button>
        <button type="button" class="btn btn-primary btn-pill" id="csv-submit-btn" disabled>${escapeHtml(t('importNowBtn'))}</button>
      </div>
    </div>
  `
  );

  const updatePreview = (text) => {
    parsedRows = parseCsvText(text);
    const box = document.getElementById('csv-preview-box');
    const submitBtn = document.getElementById('csv-submit-btn');
    if (parsedRows.length === 0) {
      box.classList.add('hidden');
      box.innerHTML = '';
      submitBtn.disabled = true;
      return;
    }
    submitBtn.disabled = false;
    box.classList.remove('hidden');
    const sample = parsedRows.slice(0, 5);
    box.innerHTML = `
      <div style="font-size:0.82rem;font-weight:600;margin-bottom:6px">${escapeHtml(t('csvPreviewLabel'))}: ${parsedRows.length}</div>
      <div class="table-wrap" style="border:1px solid var(--border);border-radius:12px">
        <table>
          <thead>
            <tr>
              <th>${escapeHtml(t('sku'))}</th>
              <th>${escapeHtml(t('productName'))}</th>
              <th class="text-right">${escapeHtml(t('quantity'))}</th>
              <th class="text-right">${escapeHtml(t('sellingPrice'))}</th>
            </tr>
          </thead>
          <tbody>
            ${sample
              .map(
                (r) => `
              <tr>
                <td><code>${escapeHtml(r.sku || 'AUTO')}</code></td>
                <td>${escapeHtml(r.name || '—')}</td>
                <td class="text-right">${escapeHtml(r.stock_qty ?? '0')} ${escapeHtml(r.unit || 'pcs')}</td>
                <td class="text-right">${fmtCurrency(r.selling_price || 0)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  document.getElementById('csv-sample-btn').addEventListener('click', () => {
    downloadCsv(
      'laxmi-products-sample.csv',
      ['SKU', 'Name', 'Marathi Name', 'Category', 'Brand', 'Unit', 'HSN', 'GST%', 'Purchase Price', 'Selling Price', 'MRP', 'Stock', 'Min Alert', 'Rack'],
      [
        ['LE-WIR-101', 'Polycab FR-LSH Wire 4.0 sq mm (90m)', 'पॉलीकॅब कॉपर वायर ४.० चौ.मिमी', 'Wires & Cables', 'Polycab', 'coil', '8544', '18', '3250', '3790', '4200', '15', '5', 'Rack A-2'],
        ['LE-LED-102', 'Syska 12W LED Bulb (Warm White)', 'सिस्का १२ वॅट एलईडी बल्ब', 'LED Lighting', 'Syska', 'pcs', '9405', '12', '110', '150', '190', '40', '10', 'Rack C-3'],
      ]
    );
  });

  document.getElementById('csv-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    document.getElementById('csv-paste-input').value = content;
    updatePreview(content);
  });

  document.getElementById('csv-paste-input').addEventListener('input', (e) => {
    updatePreview(e.target.value);
  });

  document.getElementById('csv-cancel-btn').addEventListener('click', closeModal);

  document.getElementById('csv-submit-btn').addEventListener('click', async () => {
    if (parsedRows.length === 0) return;
    const submitBtn = document.getElementById('csv-submit-btn');
    submitBtn.disabled = true;
    try {
      const res = await api('/api/products/bulk', {
        method: 'POST',
        body: JSON.stringify({
          products: parsedRows,
          onDuplicate: document.getElementById('csv-dup-mode').value,
        }),
      });
      toast(`Added: ${res.inserted} | Updated: ${res.updated} | Skipped: ${res.skipped}`, 'success');
      closeModal();
      await renderInventory();
    } catch (err) {
      toast(err.message, 'error');
      submitBtn.disabled = false;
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
    const statusPill = document.getElementById('cloud-status-pill');
    const statusText = document.getElementById('cloud-status-text');
    if (statusPill && statusText) {
      statusText.textContent = cfg.cloudMode ? 'Cloud Live' : 'Local Mode';
      statusPill.classList.remove('hidden');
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

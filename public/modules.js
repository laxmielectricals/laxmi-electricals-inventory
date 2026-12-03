window.Modules = {
  async renderPos() {
    const res = await api('/api/products');
    state.products = res.products;

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="pos-layout">
        <div class="card">
          <div class="card-header">
            <input id="pos-search" class="input" style="flex:1;min-width:180px" type="search" value="${escapeHtml(state.posFilter.q)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
            <select id="pos-category" class="input" style="max-width:200px">
              <option value="all">${escapeHtml(t('allCategories'))}</option>
              ${CATEGORIES.map(
                (c) => `<option value="${escapeHtml(c)}" ${state.posFilter.category === c ? 'selected' : ''}>${escapeHtml(tCat(c))}</option>`
              ).join('')}
            </select>
          </div>
          <div class="card-body">
            <div id="pos-catalog" class="pos-catalog-grid"></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🧾 ${escapeHtml(t('navPos'))}</h3>
            <button id="pos-clear-btn" class="btn btn-outline btn-xs">${escapeHtml(t('clearCart'))}</button>
          </div>
          <div class="card-body form-stack">
            <div class="form-grid">
              <div class="field">
                <label>${escapeHtml(t('customerName'))}</label>
                <input id="pos-cust-name" value="Walk-in Customer" />
              </div>
              <div class="field">
                <label>${escapeHtml(t('customerPhone'))}</label>
                <input id="pos-cust-phone" placeholder="98XXXXXXXX" />
              </div>
              <div class="field">
                <label>${escapeHtml(t('customerGstin'))}</label>
                <input id="pos-cust-gstin" placeholder="Optional" />
              </div>
              <div class="field">
                <label>Bill Type</label>
                <select id="pos-gst-toggle">
                  <option value="1">${escapeHtml(t('gstBill'))}</option>
                  <option value="0">${escapeHtml(t('nonGstBill'))}</option>
                </select>
              </div>
            </div>

            <div class="table-wrap" style="max-height:240px;overflow-y:auto">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th class="text-right">Rate</th>
                    <th class="text-right">Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="pos-cart-body"></tbody>
              </table>
            </div>

            <div class="form-grid">
              <div class="field">
                <label>${escapeHtml(t('discount'))}</label>
                <input id="pos-discount" type="number" min="0" step="1" value="0" />
              </div>
              <div class="field">
                <label>${escapeHtml(t('paymentMode'))}</label>
                <select id="pos-pay-mode">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI / GPay / PhonePe</option>
                  <option value="Card">Card</option>
                  <option value="Credit">Credit (उधारी)</option>
                </select>
              </div>
              <div class="field span-2">
                <label>${escapeHtml(t('paidAmount'))} (₹) <span class="sub-mr" style="display:inline">(leave full or enter partial/0 for credit)</span></label>
                <input id="pos-paid-amount" type="number" min="0" step="0.01" placeholder="Auto full amount" />
              </div>
            </div>

            <div class="totals-box" id="pos-totals"></div>

            <button id="pos-submit-btn" class="btn btn-primary btn-block">${escapeHtml(t('generateBill'))}</button>
          </div>
        </div>
      </div>
    `;

    const drawCatalog = () => {
      const q = state.posFilter.q.trim().toLowerCase();
      const cat = state.posFilter.category;
      const filtered = state.products.filter((p) => {
        if (cat !== 'all' && p.category !== cat) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.name_mr || '').toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q)
        );
      });

      const el = document.getElementById('pos-catalog');
      el.innerHTML =
        filtered.length === 0
          ? `<div style="grid-column:1/-1;color:#64748b">No items found.</div>`
          : filtered
              .map(
                (p) => `
              <button type="button" class="pos-item-card ${p.stock_qty <= 0 ? 'disabled' : ''}" data-pid="${p.id}" ${p.stock_qty <= 0 ? 'disabled' : ''}>
                <div>
                  <div class="pos-item-name">${escapeHtml(p.name)}</div>
                  ${p.name_mr ? `<span class="sub-mr">${escapeHtml(p.name_mr)}</span>` : ''}
                </div>
                <div class="pos-item-meta">
                  <span>${escapeHtml(p.brand || p.category)}</span>
                  <span class="badge ${p.stock_qty <= 0 ? 'badge-danger' : p.stock_qty <= p.min_stock_alert ? 'badge-warning' : 'badge-success'}">
                    ${p.stock_qty} ${escapeHtml(p.unit)}
                  </span>
                </div>
                <div class="pos-item-meta">
                  <span class="pos-item-price">${fmtCurrency(p.selling_price)}</span>
                  <span>GST ${p.gst_rate}%</span>
                </div>
              </button>`
              )
              .join('');

      el.querySelectorAll('.pos-item-card[data-pid]').forEach((card) => {
        card.addEventListener('click', () => {
          const prod = state.products.find((x) => x.id === Number(card.dataset.pid));
          if (!prod || prod.stock_qty <= 0) return;
          const existing = state.cart.find((c) => c.product_id === prod.id);
          if (existing) {
            if (existing.qty + 1 > prod.stock_qty) {
              return toast(`Max stock available: ${prod.stock_qty} ${prod.unit}`, 'error');
            }
            existing.qty += 1;
          } else {
            state.cart.push({
              product_id: prod.id,
              name: prod.name,
              unit: prod.unit,
              max_qty: prod.stock_qty,
              qty: 1,
              unit_price: prod.selling_price,
              gst_rate: prod.gst_rate,
            });
          }
          drawCart();
        });
      });
    };

    const drawCart = () => {
      const isGst = document.getElementById('pos-gst-toggle').value === '1';
      const discount = Math.max(0, Number(document.getElementById('pos-discount').value || 0));
      const tbody = document.getElementById('pos-cart-body');

      if (state.cart.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="color:#64748b;text-align:center">Select products from the catalog to add</td></tr>`;
      } else {
        tbody.innerHTML = state.cart
          .map((item, idx) => {
            const base = item.qty * item.unit_price;
            const gst = isGst ? base * (item.gst_rate / 100) : 0;
            const lineTotal = base + gst;
            return `
              <tr>
                <td>
                  <strong>${escapeHtml(item.name)}</strong>
                  <span class="sub-mr">${isGst ? `GST ${item.gst_rate}%` : 'Non-GST'} • Max ${item.max_qty} ${escapeHtml(item.unit)}</span>
                </td>
                <td>
                  <div class="qty-control">
                    <input type="number" min="0.1" max="${item.max_qty}" step="1" value="${item.qty}" data-cart-qty="${idx}" />
                  </div>
                </td>
                <td class="text-right">
                  <input type="number" min="0" step="0.01" value="${item.unit_price}" style="width:76px;text-align:right;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px" data-cart-price="${idx}" />
                </td>
                <td class="text-right"><strong>${fmtCurrency(lineTotal)}</strong></td>
                <td><button type="button" class="btn btn-danger btn-xs" data-cart-rm="${idx}">✕</button></td>
              </tr>`;
          })
          .join('');
      }

      let subtotal = 0;
      let gstTotal = 0;
      for (const it of state.cart) {
        const base = it.qty * it.unit_price;
        subtotal += base;
        if (isGst) gstTotal += base * (it.gst_rate / 100);
      }
      const grand = Math.max(0, subtotal + gstTotal - discount);

      document.getElementById('pos-totals').innerHTML = `
        <div class="totals-row"><span>${escapeHtml(t('subtotal'))}</span><span>${fmtCurrency(subtotal)}</span></div>
        <div class="totals-row"><span>${escapeHtml(t('gstTotal'))}</span><span>${fmtCurrency(gstTotal)}</span></div>
        <div class="totals-row"><span>${escapeHtml(t('discount'))}</span><span>- ${fmtCurrency(discount)}</span></div>
        <div class="totals-row grand"><span>${escapeHtml(t('grandTotal'))}</span><span>${fmtCurrency(grand)}</span></div>
      `;

      const payMode = document.getElementById('pos-pay-mode').value;
      const paidInput = document.getElementById('pos-paid-amount');
      if (payMode === 'Credit' && paidInput.value === '') {
        paidInput.placeholder = '0 (Full Credit)';
      } else {
        paidInput.placeholder = `Full: ${grand.toFixed(2)}`;
      }

      tbody.querySelectorAll('[data-cart-qty]').forEach((inp) => {
        inp.addEventListener('change', (e) => {
          const i = Number(inp.dataset.cartQty);
          const v = Number(e.target.value);
          if (v <= 0) state.cart.splice(i, 1);
          else if (v > state.cart[i].max_qty) {
            toast(`Only ${state.cart[i].max_qty} available`, 'error');
            state.cart[i].qty = state.cart[i].max_qty;
          } else {
            state.cart[i].qty = v;
          }
          drawCart();
        });
      });

      tbody.querySelectorAll('[data-cart-price]').forEach((inp) => {
        inp.addEventListener('change', (e) => {
          const i = Number(inp.dataset.cartPrice);
          state.cart[i].unit_price = Math.max(0, Number(e.target.value || 0));
          drawCart();
        });
      });

      tbody.querySelectorAll('[data-cart-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.cart.splice(Number(btn.dataset.cartRm), 1);
          drawCart();
        });
      });
    };

    document.getElementById('pos-search').addEventListener('input', (e) => {
      state.posFilter.q = e.target.value;
      drawCatalog();
    });
    document.getElementById('pos-category').addEventListener('change', (e) => {
      state.posFilter.category = e.target.value;
      drawCatalog();
    });
    document.getElementById('pos-gst-toggle').addEventListener('change', drawCart);
    document.getElementById('pos-discount').addEventListener('input', drawCart);
    document.getElementById('pos-pay-mode').addEventListener('change', (e) => {
      if (e.target.value === 'Credit') {
        document.getElementById('pos-paid-amount').value = '0';
      } else {
        document.getElementById('pos-paid-amount').value = '';
      }
      drawCart();
    });

    document.getElementById('pos-clear-btn').addEventListener('click', () => {
      state.cart = [];
      drawCart();
    });

    document.getElementById('pos-submit-btn').addEventListener('click', async () => {
      if (state.cart.length === 0) return toast('Please add items to bill first', 'error');
      const isGstBill = document.getElementById('pos-gst-toggle').value === '1';
      const discount = Math.max(0, Number(document.getElementById('pos-discount').value || 0));
      const paymentMode = document.getElementById('pos-pay-mode').value;
      const rawPaid = document.getElementById('pos-paid-amount').value;

      let subtotal = 0;
      let gstTotal = 0;
      for (const it of state.cart) {
        const base = it.qty * it.unit_price;
        subtotal += base;
        if (isGstBill) gstTotal += base * (it.gst_rate / 100);
      }
      const grand = Math.max(0, +(subtotal + gstTotal - discount).toFixed(2));
      const paidAmount = rawPaid === '' ? (paymentMode === 'Credit' ? 0 : grand) : Number(rawPaid);

      try {
        const resSale = await api('/api/sales', {
          method: 'POST',
          body: JSON.stringify({
            customer_name: document.getElementById('pos-cust-name').value.trim(),
            customer_phone: document.getElementById('pos-cust-phone').value.trim(),
            customer_gstin: document.getElementById('pos-cust-gstin').value.trim(),
            is_gst_bill: isGstBill,
            discount,
            payment_mode: paymentMode,
            paid_amount: paidAmount,
            items: state.cart.map((c) => ({
              product_id: c.product_id,
              qty: c.qty,
              unit_price: c.unit_price,
              gst_rate: c.gst_rate,
            })),
          }),
        });
        state.cart = [];
        toast(`Invoice ${resSale.sale.invoice_number} generated!`, 'success');
        await this.renderPos();
        await this.openInvoiceModal(resSale.sale.id);
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    drawCatalog();
    drawCart();
  },

  async renderSales() {
    const res = await api('/api/sales');
    const sales = res.sales;
    const main = document.getElementById('main-content');

    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="toolbar-group">
            <input id="sales-search" class="input search-input" type="search" placeholder="Search invoice #, customer, mobile..." />
            <select id="sales-status" class="input" style="max-width:170px">
              <option value="all">All Status</option>
              <option value="paid">${escapeHtml(t('paid'))}</option>
              <option value="partial">${escapeHtml(t('partial'))}</option>
              <option value="credit">${escapeHtml(t('credit'))}</option>
            </select>
          </div>
          <div style="display:flex;gap:8px">
            <button id="sales-csv-btn" class="btn btn-outline btn-sm">⬇ ${escapeHtml(t('exportCsv'))}</button>
            <button id="sales-new-btn" class="btn btn-primary btn-sm">+ ${escapeHtml(t('navPos'))}</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>${escapeHtml(t('customerName'))}</th>
                <th>Mode</th>
                <th class="text-right">${escapeHtml(t('grandTotal'))}</th>
                <th class="text-right">${escapeHtml(t('paidAmount'))}</th>
                <th>Status</th>
                <th>${escapeHtml(t('actions'))}</th>
              </tr>
            </thead>
            <tbody id="sales-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const drawRows = (list) => {
      const tbody = document.getElementById('sales-tbody');
      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8">No sales bills found.</td></tr>`;
        return;
      }
      tbody.innerHTML = list
        .map((s) => {
          const due = Math.max(0, +(s.total_amount - s.paid_amount).toFixed(2));
          const badgeCls =
            s.payment_status === 'paid' ? 'badge-success' : s.payment_status === 'partial' ? 'badge-warning' : 'badge-danger';
          return `
            <tr>
              <td><strong>${escapeHtml(s.invoice_number)}</strong><span class="sub-mr">${s.is_gst_bill ? 'GST Bill' : 'Estimate'}</span></td>
              <td>${escapeHtml(s.sale_date)}</td>
              <td>${escapeHtml(s.customer_name)}<span class="sub-mr">${escapeHtml(s.customer_phone || '')}</span></td>
              <td>${escapeHtml(s.payment_mode)}</td>
              <td class="text-right"><strong>${fmtCurrency(s.total_amount)}</strong></td>
              <td class="text-right">${fmtCurrency(s.paid_amount)}${due > 0 ? `<span class="sub-mr" style="color:#dc2626">Due ${fmtCurrency(due)}</span>` : ''}</td>
              <td><span class="badge ${badgeCls}">${escapeHtml(t(s.payment_status))}</span></td>
              <td>
                <div style="display:flex;gap:5px">
                  <button class="btn btn-outline btn-xs" data-view-inv="${s.id}">🖨 Invoice</button>
                  ${due > 0 ? `<button class="btn btn-primary btn-xs" data-collect="${s.id}">₹ Collect</button>` : ''}
                </div>
              </td>
            </tr>`;
        })
        .join('');

      tbody.querySelectorAll('[data-view-inv]').forEach((b) => {
        b.addEventListener('click', () => this.openInvoiceModal(Number(b.dataset.viewInv)));
      });
      tbody.querySelectorAll('[data-collect]').forEach((b) => {
        b.addEventListener('click', () => {
          const sale = sales.find((x) => x.id === Number(b.dataset.collect));
          if (!sale) return;
          const due = +(sale.total_amount - sale.paid_amount).toFixed(2);
          openModal(
            `Collect Payment — ${sale.invoice_number}`,
            `
            <form id="collect-form" class="form-stack">
              <div>Customer: <strong>${escapeHtml(sale.customer_name)}</strong> • Pending: <strong>${fmtCurrency(due)}</strong></div>
              <div class="field">
                <label>Amount Received (₹)</label>
                <input name="amount" type="number" step="0.01" max="${due}" min="1" value="${due}" required />
              </div>
              <div style="display:flex;justify-content:flex-end;gap:8px">
                <button type="button" class="btn btn-outline" id="col-cancel">${escapeHtml(t('cancel'))}</button>
                <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
              </div>
            </form>`
          );
          document.getElementById('col-cancel').addEventListener('click', closeModal);
          document.getElementById('collect-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = Number(new FormData(e.target).get('amount'));
            try {
              await api(`/api/sales/${sale.id}/payment`, { method: 'POST', body: JSON.stringify({ amount }) });
              toast('Payment recorded', 'success');
              closeModal();
              await this.renderSales();
            } catch (err) {
              toast(err.message, 'error');
            }
          });
        });
      });
    };

    const filterAndDraw = () => {
      const q = document.getElementById('sales-search').value.trim().toLowerCase();
      const st = document.getElementById('sales-status').value;
      const filtered = sales.filter((s) => {
        if (st !== 'all' && s.payment_status !== st) return false;
        if (!q) return true;
        return (
          s.invoice_number.toLowerCase().includes(q) ||
          s.customer_name.toLowerCase().includes(q) ||
          (s.customer_phone || '').toLowerCase().includes(q)
        );
      });
      drawRows(filtered);
    };

    document.getElementById('sales-search').addEventListener('input', filterAndDraw);
    document.getElementById('sales-status').addEventListener('change', filterAndDraw);
    document.getElementById('sales-new-btn').addEventListener('click', () => navigate('pos'));
    document.getElementById('sales-csv-btn').addEventListener('click', () => {
      downloadCsv(
        'laxmi-electricals-sales.csv',
        ['Invoice', 'Date', 'Customer', 'Phone', 'Mode', 'Subtotal', 'GST', 'Discount', 'Total', 'Paid', 'Status'],
        sales.map((s) => [s.invoice_number, s.sale_date, s.customer_name, s.customer_phone, s.payment_mode, s.subtotal, s.gst_amount, s.discount, s.total_amount, s.paid_amount, s.payment_status])
      );
    });

    drawRows(sales);
  },

  async openInvoiceModal(saleId) {
    const { sale, settings } = await api(`/api/sales/${saleId}`);
    const sheetHtml = `
      <div class="invoice-sheet">
        <div class="invoice-top">
          <div style="display:flex;align-items:center;gap:12px">
            <img src="/logo-icon.jpg" alt="Laxmi Electricals" style="width:52px;height:52px;object-fit:contain;border-radius:8px;border:1px solid #e2e8f0;padding:3px;background:#fff" />
            <div>
              <h2 style="margin:0">${escapeHtml(settings.shop_name || 'Laxmi Electricals')}</h2>
              <div style="font-size:0.85rem;color:#475569">${escapeHtml(settings.shop_name_mr || 'लक्ष्मी इलेक्ट्रिकल्स')}</div>
              <div style="font-size:0.82rem;margin-top:4px">${escapeHtml(settings.address || '')}</div>
              <div style="font-size:0.82rem">Phone: ${escapeHtml(settings.phone || '')} ${sale.is_gst_bill && settings.gstin ? `• GSTIN: ${escapeHtml(settings.gstin)}` : ''}</div>
            </div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800;font-size:1.05rem">${sale.is_gst_bill ? 'TAX INVOICE' : 'ESTIMATE / BILL'}</div>
            <div><strong>#${escapeHtml(sale.invoice_number)}</strong></div>
            <div style="font-size:0.82rem">Date: ${escapeHtml(sale.sale_date)}</div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:0.86rem">
          <div>
            <strong>Bill To:</strong> ${escapeHtml(sale.customer_name)}
            ${sale.customer_phone ? `(${escapeHtml(sale.customer_phone)})` : ''}
            ${sale.customer_gstin ? `<div>GSTIN: ${escapeHtml(sale.customer_gstin)}</div>` : ''}
          </div>
          <div>Payment: <strong>${escapeHtml(sale.payment_mode)}</strong> (${escapeHtml(sale.payment_status.toUpperCase())})</div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>HSN</th>
              <th class="text-right">Qty</th>
              <th class="text-right">Rate</th>
              ${sale.is_gst_bill ? '<th class="text-right">GST</th>' : ''}
              <th class="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${sale.items
              .map(
                (it, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${escapeHtml(it.product_name)}</td>
                <td>${escapeHtml(it.hsn_code)}</td>
                <td class="text-right">${it.qty} ${escapeHtml(it.unit)}</td>
                <td class="text-right">${fmtCurrency(it.unit_price)}</td>
                ${sale.is_gst_bill ? `<td class="text-right">${it.gst_rate}% (${fmtCurrency(it.gst_amount)})</td>` : ''}
                <td class="text-right"><strong>${fmtCurrency(it.line_total)}</strong></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>

        <div style="display:flex;justify-content:flex-end;margin-top:14px">
          <div style="width:260px;font-size:0.88rem">
            <div class="totals-row"><span>Subtotal:</span><span>${fmtCurrency(sale.subtotal)}</span></div>
            ${sale.is_gst_bill ? `<div class="totals-row"><span>GST Total:</span><span>${fmtCurrency(sale.gst_amount)}</span></div>` : ''}
            ${sale.discount > 0 ? `<div class="totals-row"><span>Discount:</span><span>- ${fmtCurrency(sale.discount)}</span></div>` : ''}
            <div class="totals-row grand"><span>Grand Total:</span><span>${fmtCurrency(sale.total_amount)}</span></div>
            <div class="totals-row"><span>Paid:</span><span>${fmtCurrency(sale.paid_amount)}</span></div>
            ${sale.total_amount - sale.paid_amount > 0 ? `<div class="totals-row" style="color:#dc2626"><span>Balance Due:</span><span>${fmtCurrency(sale.total_amount - sale.paid_amount)}</span></div>` : ''}
          </div>
        </div>
      </div>
    `;

    openModal(
      `Invoice ${sale.invoice_number}`,
      `
      ${sheetHtml}
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
        <button id="inv-modal-close" class="btn btn-outline">${escapeHtml(t('cancel'))}</button>
        <button id="inv-modal-print" class="btn btn-primary">🖨 ${escapeHtml(t('print'))}</button>
      </div>
    `
    );

    document.getElementById('inv-modal-close').addEventListener('click', closeModal);
    document.getElementById('inv-modal-print').addEventListener('click', () => {
      document.getElementById('print-area').innerHTML = sheetHtml;
      window.print();
    });
  },

  async renderPurchases() {
    const [purRes, supRes, prodRes] = await Promise.all([
      api('/api/purchases'),
      api('/api/suppliers'),
      api('/api/products'),
    ]);
    const purchases = purRes.purchases;
    state.suppliers = supRes.suppliers;
    state.products = prodRes.products;

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🚚 ${escapeHtml(t('navPurchases'))}</h3>
          <button id="new-purchase-btn" class="btn btn-primary btn-sm">+ ${escapeHtml(t('recordPurchase'))}</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bill #</th>
                <th>Date</th>
                <th>${escapeHtml(t('supplier'))}</th>
                <th>Items</th>
                <th class="text-right">${escapeHtml(t('grandTotal'))}</th>
                <th class="text-right">${escapeHtml(t('paidAmount'))}</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                purchases.length === 0
                  ? `<tr><td colspan="7">No purchases recorded yet.</td></tr>`
                  : purchases
                      .map(
                        (p) => `
                        <tr>
                          <td><strong>${escapeHtml(p.bill_number)}</strong></td>
                          <td>${escapeHtml(p.purchase_date)}</td>
                          <td>${escapeHtml(p.supplier_name)}</td>
                          <td>${p.items.map((it) => `${escapeHtml(it.product_name)} (${it.qty} ${escapeHtml(it.unit)})`).join(', ')}</td>
                          <td class="text-right"><strong>${fmtCurrency(p.total_amount)}</strong></td>
                          <td class="text-right">${fmtCurrency(p.paid_amount)}</td>
                          <td><span class="badge ${p.payment_status === 'paid' ? 'badge-success' : p.payment_status === 'partial' ? 'badge-warning' : 'badge-danger'}">${escapeHtml(t(p.payment_status))}</span></td>
                        </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('new-purchase-btn').addEventListener('click', () => this.openPurchaseModal());
  },

  openPurchaseModal() {
    const purItems = [
      { product_id: state.products[0]?.id || '', qty: 5, unit_cost: state.products[0]?.purchase_price || 0, gst_rate: state.products[0]?.gst_rate ?? 18 },
    ];

    openModal(
      t('recordPurchase'),
      `
      <form id="purchase-form" class="form-stack">
        <div class="form-grid">
          <div class="field">
            <label>${escapeHtml(t('supplier'))} *</label>
            <select name="supplier_id" required>
              ${state.suppliers.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>${escapeHtml(t('billNumber'))}</label>
            <input name="bill_number" placeholder="Dealer bill no." />
          </div>
          <div class="field">
            <label>Purchase Date</label>
            <input name="purchase_date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
          </div>
          <div class="field">
            <label>${escapeHtml(t('paymentMode'))}</label>
            <select name="payment_mode">
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer / NEFT</option>
              <option value="UPI">UPI</option>
              <option value="Credit">Credit (बाकी)</option>
            </select>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong>Items Received</strong>
          <button type="button" id="add-pur-line" class="btn btn-outline btn-xs">+ Add Row</button>
        </div>
        <div id="pur-lines" class="form-stack"></div>

        <div class="form-grid">
          <div class="field">
            <label>${escapeHtml(t('paidAmount'))} (₹)</label>
            <input id="pur-paid" name="paid_amount" type="number" step="0.01" min="0" placeholder="Leave blank for full paid" />
          </div>
          <div class="field">
            <label>Notes</label>
            <input name="notes" placeholder="Transport / remarks" />
          </div>
        </div>

        <div class="totals-box" id="pur-total-box"></div>

        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" id="pur-cancel">${escapeHtml(t('cancel'))}</button>
          <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
        </div>
      </form>
    `
    );

    const drawLines = () => {
      const container = document.getElementById('pur-lines');
      container.innerHTML = purItems
        .map(
          (row, idx) => `
          <div style="display:grid;grid-template-columns:2fr 0.8fr 1fr 0.7fr auto;gap:6px;align-items:center">
            <select class="input" data-pur-prod="${idx}">
              ${state.products.map((p) => `<option value="${p.id}" ${Number(row.product_id) === p.id ? 'selected' : ''}>${escapeHtml(p.name)} (${p.stock_qty} ${p.unit})</option>`).join('')}
            </select>
            <input class="input" type="number" step="0.01" min="0.1" value="${row.qty}" data-pur-qty="${idx}" placeholder="Qty" />
            <input class="input" type="number" step="0.01" min="0" value="${row.unit_cost}" data-pur-cost="${idx}" placeholder="Cost ₹" />
            <input class="input" type="number" step="1" min="0" value="${row.gst_rate}" data-pur-gst="${idx}" placeholder="GST%" />
            <button type="button" class="btn btn-danger btn-xs" data-pur-rm="${idx}">✕</button>
          </div>`
        )
        .join('');

      let sub = 0;
      let gst = 0;
      for (const r of purItems) {
        const b = Number(r.qty || 0) * Number(r.unit_cost || 0);
        sub += b;
        gst += b * (Number(r.gst_rate || 0) / 100);
      }
      const grand = +(sub + gst).toFixed(2);
      document.getElementById('pur-total-box').innerHTML = `
        <div class="totals-row"><span>Subtotal:</span><span>${fmtCurrency(sub)}</span></div>
        <div class="totals-row"><span>GST:</span><span>${fmtCurrency(gst)}</span></div>
        <div class="totals-row grand"><span>Total Bill:</span><span>${fmtCurrency(grand)}</span></div>
      `;

      container.querySelectorAll('[data-pur-prod]').forEach((el) => {
        el.addEventListener('change', (e) => {
          const i = Number(el.dataset.purProd);
          const pid = Number(e.target.value);
          const prod = state.products.find((p) => p.id === pid);
          purItems[i].product_id = pid;
          if (prod) {
            purItems[i].unit_cost = prod.purchase_price ?? 0;
            purItems[i].gst_rate = prod.gst_rate;
          }
          drawLines();
        });
      });
      container.querySelectorAll('[data-pur-qty]').forEach((el) => {
        el.addEventListener('change', (e) => {
          purItems[Number(el.dataset.purQty)].qty = Number(e.target.value || 0);
          drawLines();
        });
      });
      container.querySelectorAll('[data-pur-cost]').forEach((el) => {
        el.addEventListener('change', (e) => {
          purItems[Number(el.dataset.purCost)].unit_cost = Number(e.target.value || 0);
          drawLines();
        });
      });
      container.querySelectorAll('[data-pur-gst]').forEach((el) => {
        el.addEventListener('change', (e) => {
          purItems[Number(el.dataset.purGst)].gst_rate = Number(e.target.value || 0);
          drawLines();
        });
      });
      container.querySelectorAll('[data-pur-rm]').forEach((el) => {
        el.addEventListener('click', () => {
          if (purItems.length > 1) {
            purItems.splice(Number(el.dataset.purRm), 1);
            drawLines();
          }
        });
      });
    };

    document.getElementById('add-pur-line').addEventListener('click', () => {
      const first = state.products[0];
      purItems.push({ product_id: first?.id || '', qty: 1, unit_cost: first?.purchase_price || 0, gst_rate: first?.gst_rate ?? 18 });
      drawLines();
    });
    document.getElementById('pur-cancel').addEventListener('click', closeModal);

    document.getElementById('purchase-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const rawPaid = fd.get('paid_amount');
      let sub = 0;
      let gst = 0;
      for (const r of purItems) {
        const b = Number(r.qty) * Number(r.unit_cost);
        sub += b;
        gst += b * (Number(r.gst_rate) / 100);
      }
      const grand = +(sub + gst).toFixed(2);
      const paidAmount = rawPaid === '' ? (fd.get('payment_mode') === 'Credit' ? 0 : grand) : Number(rawPaid);

      try {
        await api('/api/purchases', {
          method: 'POST',
          body: JSON.stringify({
            supplier_id: Number(fd.get('supplier_id')),
            bill_number: fd.get('bill_number'),
            purchase_date: fd.get('purchase_date'),
            payment_mode: fd.get('payment_mode'),
            paid_amount: paidAmount,
            notes: fd.get('notes'),
            items: purItems,
          }),
        });
        toast('Purchase & stock updated!', 'success');
        closeModal();
        await this.renderPurchases();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    drawLines();
  },

  async renderSuppliers() {
    const res = await api('/api/suppliers');
    state.suppliers = res.suppliers;
    const main = document.getElementById('main-content');

    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🏭 ${escapeHtml(t('navSuppliers'))}</h3>
          <button id="add-sup-btn" class="btn btn-primary btn-sm">+ ${escapeHtml(t('addSupplier'))}</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('supplier'))}</th>
                <th>Contact</th>
                <th>GSTIN</th>
                <th>Address</th>
                <th class="text-right">${escapeHtml(t('balanceDue'))}</th>
                <th>${escapeHtml(t('actions'))}</th>
              </tr>
            </thead>
            <tbody>
              ${state.suppliers
                .map(
                  (s) => `
                  <tr>
                    <td><strong>${escapeHtml(s.name)}</strong><span class="sub-mr">${escapeHtml(s.notes || '')}</span></td>
                    <td>${escapeHtml(s.contact_person)}<span class="sub-mr">${escapeHtml(s.phone)}</span></td>
                    <td><code>${escapeHtml(s.gstin || '—')}</code></td>
                    <td>${escapeHtml(s.address || '—')}</td>
                    <td class="text-right"><strong style="color:${s.balance_due > 0 ? '#dc2626' : '#059669'}">${fmtCurrency(s.balance_due)}</strong></td>
                    <td>
                      <div style="display:flex;gap:5px">
                        ${s.balance_due > 0 ? `<button class="btn btn-primary btn-xs" data-sup-pay="${s.id}">₹ Pay</button>` : ''}
                        <button class="btn btn-outline btn-xs" data-sup-edit="${s.id}">Edit</button>
                      </div>
                    </td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const openSupplierForm = (sup) => {
      const s = sup || { name: '', contact_person: '', phone: '', gstin: '', address: '', balance_due: 0, notes: '' };
      openModal(
        sup ? 'Edit Supplier' : t('addSupplier'),
        `
        <form id="sup-form" class="form-grid">
          <div class="field span-2">
            <label>Dealer / Company Name *</label>
            <input name="name" value="${escapeHtml(s.name)}" required />
          </div>
          <div class="field">
            <label>Contact Person</label>
            <input name="contact_person" value="${escapeHtml(s.contact_person)}" />
          </div>
          <div class="field">
            <label>Phone</label>
            <input name="phone" value="${escapeHtml(s.phone)}" />
          </div>
          <div class="field">
            <label>GSTIN</label>
            <input name="gstin" value="${escapeHtml(s.gstin)}" />
          </div>
          ${
            !sup
              ? `<div class="field"><label>Opening Balance Due (₹)</label><input name="balance_due" type="number" step="0.01" value="0" /></div>`
              : ''
          }
          <div class="field span-2">
            <label>Address</label>
            <input name="address" value="${escapeHtml(s.address)}" />
          </div>
          <div class="field span-2">
            <label>Notes / Brands Supplied</label>
            <input name="notes" value="${escapeHtml(s.notes)}" />
          </div>
          <div class="span-2" style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-outline" id="sup-cancel">${escapeHtml(t('cancel'))}</button>
            <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
          </div>
        </form>
      `
      );
      document.getElementById('sup-cancel').addEventListener('click', closeModal);
      document.getElementById('sup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        try {
          if (sup) await api(`/api/suppliers/${sup.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          else await api('/api/suppliers', { method: 'POST', body: JSON.stringify(payload) });
          toast('Supplier saved', 'success');
          closeModal();
          await this.renderSuppliers();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    };

    document.getElementById('add-sup-btn').addEventListener('click', () => openSupplierForm(null));
    main.querySelectorAll('[data-sup-edit]').forEach((b) => {
      b.addEventListener('click', () => openSupplierForm(state.suppliers.find((x) => x.id === Number(b.dataset.supEdit))));
    });
    main.querySelectorAll('[data-sup-pay]').forEach((b) => {
      b.addEventListener('click', () => {
        const sup = state.suppliers.find((x) => x.id === Number(b.dataset.supPay));
        openModal(
          `${t('recordPayment')} — ${sup.name}`,
          `
          <form id="sup-pay-form" class="form-stack">
            <div>Current Balance Due: <strong>${fmtCurrency(sup.balance_due)}</strong></div>
            <div class="field">
              <label>Payment Amount (₹)</label>
              <input name="amount" type="number" step="0.01" min="1" max="${sup.balance_due}" value="${sup.balance_due}" required />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px">
              <button type="button" class="btn btn-outline" id="sp-cancel">${escapeHtml(t('cancel'))}</button>
              <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
            </div>
          </form>`
        );
        document.getElementById('sp-cancel').addEventListener('click', closeModal);
        document.getElementById('sup-pay-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const amount = Number(new FormData(e.target).get('amount'));
          try {
            await api(`/api/suppliers/${sup.id}/payment`, { method: 'POST', body: JSON.stringify({ amount }) });
            toast('Supplier payment updated', 'success');
            closeModal();
            await this.renderSuppliers();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    });
  },

  async renderReports() {
    const data = await api('/api/reports');
    const s = data.summary;
    const main = document.getElementById('main-content');

    main.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card info">
          <div class="kpi-label">Total Sales Revenue (${s.bill_count} bills)</div>
          <div class="kpi-value">${fmtCurrency(s.total_sales)}</div>
          <div class="kpi-sub">GST Collected: ${fmtCurrency(s.total_gst_collected)}</div>
        </div>
        <div class="kpi-card success">
          <div class="kpi-label">Gross Profit (Est.)</div>
          <div class="kpi-value">${fmtCurrency(s.gross_profit)}</div>
          <div class="kpi-sub">COGS: ${fmtCurrency(s.total_cogs)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Purchases (${s.purchase_count} bills)</div>
          <div class="kpi-value">${fmtCurrency(s.total_purchases)}</div>
          <div class="kpi-sub">Input GST: ${fmtCurrency(s.input_gst)}</div>
        </div>
        <div class="kpi-card warn">
          <div class="kpi-label">${escapeHtml(t('customerDue'))}</div>
          <div class="kpi-value">${fmtCurrency(s.customer_credit_due)}</div>
          <div class="kpi-sub">Collected: ${fmtCurrency(s.total_collected)}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Top Selling Products</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Product</th><th class="text-right">Qty Sold</th><th class="text-right">Revenue</th><th class="text-right">Profit</th></tr>
              </thead>
              <tbody>
                ${data.top_products
                  .map(
                    (p) => `
                    <tr>
                      <td><strong>${escapeHtml(p.product_name)}</strong></td>
                      <td class="text-right">${p.total_qty} ${escapeHtml(p.unit)}</td>
                      <td class="text-right">${fmtCurrency(p.revenue)}</td>
                      <td class="text-right" style="color:#059669"><strong>${fmtCurrency(p.profit)}</strong></td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Stock Valuation by Category</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Category</th><th class="text-right">SKUs</th><th class="text-right">Cost Value</th><th class="text-right">Retail Value</th></tr>
              </thead>
              <tbody>
                ${data.stock_valuation
                  .map(
                    (v) => `
                    <tr>
                      <td><strong>${escapeHtml(tCat(v.category))}</strong></td>
                      <td class="text-right">${v.skus}</td>
                      <td class="text-right">${fmtCurrency(v.cost_value)}</td>
                      <td class="text-right"><strong>${fmtCurrency(v.retail_value)}</strong></td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">${escapeHtml(t('recentMoves'))}</h3>
          <button id="rep-csv-btn" class="btn btn-outline btn-sm">⬇ ${escapeHtml(t('exportCsv'))}</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Date/Time</th><th>Product</th><th>Type</th><th class="text-right">Change</th><th class="text-right">Balance</th><th>Note</th></tr>
            </thead>
            <tbody>
              ${data.movements
                .map(
                  (m) => `
                  <tr>
                    <td>${escapeHtml(m.created_at)}</td>
                    <td><strong>${escapeHtml(m.product_name)}</strong><span class="sub-mr">${escapeHtml(m.sku)}</span></td>
                    <td><span class="badge ${m.type === 'IN' ? 'badge-success' : m.type === 'OUT' ? 'badge-info' : 'badge-warning'}">${m.type}</span></td>
                    <td class="text-right">${m.qty_change > 0 ? `+${m.qty_change}` : m.qty_change} ${escapeHtml(m.unit)}</td>
                    <td class="text-right"><strong>${m.balance_after}</strong></td>
                    <td>${escapeHtml(m.note)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('rep-csv-btn').addEventListener('click', () => {
      downloadCsv(
        'laxmi-stock-movements.csv',
        ['Date', 'SKU', 'Product', 'Type', 'Change', 'Balance', 'Note'],
        data.movements.map((m) => [m.created_at, m.sku, m.product_name, m.type, m.qty_change, m.balance_after, m.note])
      );
    });
  },

  async renderSettings() {
    const [setRes, usersRes] = await Promise.all([api('/api/settings'), api('/api/users')]);
    const st = setRes.settings;
    const users = usersRes.users;
    const main = document.getElementById('main-content');

    main.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">🏪 Shop Profile &amp; GST Settings</h3></div>
          <div class="card-body">
            <form id="settings-form" class="form-stack">
              <div class="field"><label>Shop Name (English)</label><input name="shop_name" value="${escapeHtml(st.shop_name || '')}" required /></div>
              <div class="field"><label>Shop Name (मराठी)</label><input name="shop_name_mr" value="${escapeHtml(st.shop_name_mr || '')}" /></div>
              <div class="field"><label>Phone / WhatsApp</label><input name="phone" value="${escapeHtml(st.phone || '')}" /></div>
              <div class="field"><label>GSTIN</label><input name="gstin" value="${escapeHtml(st.gstin || '')}" /></div>
              <div class="field"><label>Address</label><input name="address" value="${escapeHtml(st.address || '')}" /></div>
              <div class="field"><label>Invoice Prefix</label><input name="invoice_prefix" value="${escapeHtml(st.invoice_prefix || 'LE-2026-')}" /></div>
              <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">👥 Staff &amp; Owner Accounts</h3>
            <button id="add-user-btn" class="btn btn-primary btn-xs">+ Add Staff</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${users
                  .map(
                    (u) => `
                    <tr>
                      <td><strong>${escapeHtml(u.full_name)}</strong></td>
                      <td><code>${escapeHtml(u.username)}</code></td>
                      <td><span class="badge ${u.role === 'owner' ? 'badge-warning' : 'badge-info'}">${escapeHtml(u.role)}</span></td>
                      <td><span class="badge ${u.active ? 'badge-success' : 'badge-danger'}">${u.active ? 'Active' : 'Disabled'}</span></td>
                      <td>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                          <button class="btn btn-outline btn-xs" data-reset-pw="${u.id}" data-uname="${escapeHtml(u.username)}">🔑 Password</button>
                          ${
                            u.id !== state.user.id
                              ? `<button class="btn btn-outline btn-xs" data-toggle-user="${u.id}" data-next="${u.active ? 0 : 1}">${u.active ? 'Disable' : 'Enable'}</button>`
                              : '<span class="sub-mr">You</span>'
                          }
                        </div>
                      </td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">💾 Database Backup (Google Drive / Pendrive)</h3>
          <button id="download-backup-btn" class="btn btn-primary btn-sm">⬇ Download Backup</button>
        </div>
        <div class="card-body">
          <p style="margin:0;color:#475569;font-size:0.9rem">
            Download a safe backup of your complete shop database (<code>.db</code> locally or <code>.json</code> on Turso cloud) and save it to your Google Drive folder or pendrive.
          </p>
        </div>
      </div>
    `;

    document.getElementById('settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      try {
        const updated = await api('/api/settings', { method: 'PUT', body: JSON.stringify(payload) });
        state.settings = updated.settings;
        renderSidebar();
        toast('Shop settings saved', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    main.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/users/${btn.dataset.toggleUser}`, {
            method: 'PUT',
            body: JSON.stringify({ active: Number(btn.dataset.next) === 1 }),
          });
          toast('User updated', 'success');
          await this.renderSettings();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    main.querySelectorAll('[data-reset-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.resetPw;
        const uname = btn.dataset.uname;
        openModal(
          `Change Password — ${uname}`,
          `
          <form id="pw-reset-form" class="form-stack">
            <div class="field">
              <label>New Password *</label>
              <input name="password" type="password" minlength="4" required placeholder="Enter new password" />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px">
              <button type="button" class="btn btn-outline" id="pw-cancel">${escapeHtml(t('cancel'))}</button>
              <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
            </div>
          </form>`
        );
        document.getElementById('pw-cancel').addEventListener('click', closeModal);
        document.getElementById('pw-reset-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const password = new FormData(e.target).get('password');
          try {
            await api(`/api/users/${uid}`, { method: 'PUT', body: JSON.stringify({ password }) });
            toast('Password updated', 'success');
            closeModal();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    });

    document.getElementById('download-backup-btn').addEventListener('click', () => {
      window.location.href = '/api/backup';
      toast('Downloading database backup...', 'success');
    });

    document.getElementById('add-user-btn').addEventListener('click', () => {
      openModal(
        'Add Staff / Owner Account',
        `
        <form id="new-user-form" class="form-stack">
          <div class="field"><label>Full Name *</label><input name="full_name" required placeholder="e.g. Mahesh Shinde" /></div>
          <div class="field"><label>Username *</label><input name="username" required placeholder="e.g. mahesh" /></div>
          <div class="field"><label>Password *</label><input name="password" type="password" required /></div>
          <div class="field">
            <label>Role</label>
            <select name="role">
              <option value="staff">Counter Staff (Billing, Stock Check, Purchases)</option>
              <option value="owner">Owner (Full Access + Profit &amp; Settings)</option>
            </select>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-outline" id="nu-cancel">${escapeHtml(t('cancel'))}</button>
            <button type="submit" class="btn btn-primary">${escapeHtml(t('save'))}</button>
          </div>
        </form>
      `
      );
      document.getElementById('nu-cancel').addEventListener('click', closeModal);
      document.getElementById('new-user-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        try {
          await api('/api/users', { method: 'POST', body: JSON.stringify(payload) });
          toast('Account created', 'success');
          closeModal();
          await this.renderSettings();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  },
};

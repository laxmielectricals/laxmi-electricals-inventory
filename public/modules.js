window.Modules = {
  async renderPos() {
    const res = await api('/api/products');
    state.products = res.products;

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="pos-layout">
        <div class="card">
          <div class="card-header">
            <input id="pos-search" class="input search-pill" style="flex:1;min-width:180px" type="search" value="${escapeHtml(state.posFilter.q)}" placeholder="${escapeHtml(t('searchPlaceholder'))}" />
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
            <h3 class="card-title">${escapeHtml(t('navPos'))}</h3>
            <button id="pos-clear-btn" class="btn btn-subtle btn-xs">${escapeHtml(t('clearCart'))}</button>
          </div>
          <div class="card-body form-stack">
            <div class="form-grid">
              <div class="field">
                <label>${escapeHtml(t('customerName'))}</label>
                <input id="pos-cust-name" value="${escapeHtml(t('walkInCustomer'))}" />
              </div>
              <div class="field">
                <label>${escapeHtml(t('customerPhone'))}</label>
                <input id="pos-cust-phone" placeholder="98XXXXXXXX" />
              </div>
              <div class="field">
                <label>${escapeHtml(t('customerGstin'))}</label>
                <input id="pos-cust-gstin" placeholder="27..." />
              </div>
              <div class="field">
                <label>${escapeHtml(t('billType'))}</label>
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
                    <th>${escapeHtml(t('itemCol'))}</th>
                    <th>${escapeHtml(t('qtyCol'))}</th>
                    <th class="text-right">${escapeHtml(t('rateCol'))}</th>
                    <th class="text-right">${escapeHtml(t('totalCol'))}</th>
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
                  <option value="Cash">${escapeHtml(t('cashMode'))}</option>
                  <option value="UPI">${escapeHtml(t('upiMode'))}</option>
                  <option value="Card">${escapeHtml(t('cardMode'))}</option>
                  <option value="Credit">${escapeHtml(t('creditMode'))}</option>
                </select>
              </div>
              <div class="field span-2">
                <label>${escapeHtml(t('paidAmount'))} (₹) <span class="sub-mr" style="display:inline">${escapeHtml(t('paidHint'))}</span></label>
                <input id="pos-paid-amount" type="number" min="0" step="0.01" placeholder="${escapeHtml(t('autoFullAmount'))}" />
              </div>
            </div>

            <div class="totals-box" id="pos-totals"></div>

            <button id="pos-submit-btn" class="btn btn-primary btn-pill btn-block">${escapeHtml(t('generateBill'))}</button>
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
          ? `<div style="grid-column:1/-1;color:var(--text-muted)">${escapeHtml(t('noProductsFound'))}</div>`
          : filtered
              .map(
                (p) => `
              <button type="button" class="pos-item-card ${p.stock_qty <= 0 ? 'disabled' : ''}" data-pid="${p.id}" ${p.stock_qty <= 0 ? 'disabled' : ''}>
                <div class="pos-item-name">${renderProductTitle(p.name, p.name_mr)}</div>
                <div class="pos-item-meta">
                  <span>${escapeHtml(p.brand || tCat(p.category))}</span>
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
              return toast(`${prod.stock_qty} ${prod.unit}`, 'error');
            }
            existing.qty += 1;
          } else {
            state.cart.push({
              product_id: prod.id,
              name: prod.name,
              name_mr: prod.name_mr,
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
        tbody.innerHTML = `<tr><td colspan="5" style="color:var(--text-muted);text-align:center">${escapeHtml(t('selectCatalogHint'))}</td></tr>`;
      } else {
        tbody.innerHTML = state.cart
          .map((item, idx) => {
            const base = item.qty * item.unit_price;
            const gst = isGst ? base * (item.gst_rate / 100) : 0;
            const lineTotal = base + gst;
            const gstMeta = `${isGst ? `GST ${item.gst_rate}%` : 'Non-GST'} • ${t('maxCol')} ${item.max_qty} ${item.unit}`;
            return `
              <tr>
                <td>${renderProductTitle(item.name, item.name_mr, gstMeta)}</td>
                <td>
                  <div class="qty-control">
                    <input type="number" min="0.1" max="${item.max_qty}" step="1" value="${item.qty}" data-cart-qty="${idx}" />
                  </div>
                </td>
                <td class="text-right">
                  <input type="number" min="0" step="0.01" value="${item.unit_price}" style="width:76px;text-align:right;padding:4px 6px;border:1px solid var(--border-strong);border-radius:8px" data-cart-price="${idx}" />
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
      paidInput.placeholder = payMode === 'Credit' ? '0' : `${grand.toFixed(2)}`;

      tbody.querySelectorAll('[data-cart-qty]').forEach((inp) => {
        inp.addEventListener('change', (e) => {
          const i = Number(inp.dataset.cartQty);
          const v = Number(e.target.value);
          if (v <= 0) state.cart.splice(i, 1);
          else if (v > state.cart[i].max_qty) {
            toast(`${state.cart[i].max_qty} ${state.cart[i].unit}`, 'error');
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
      document.getElementById('pos-paid-amount').value = e.target.value === 'Credit' ? '0' : '';
      drawCart();
    });

    document.getElementById('pos-clear-btn').addEventListener('click', () => {
      state.cart = [];
      drawCart();
    });

    document.getElementById('pos-submit-btn').addEventListener('click', async () => {
      if (state.cart.length === 0) return toast(t('selectCatalogHint'), 'error');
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
        toast(resSale.sale.invoice_number, 'success');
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
            <input id="sales-search" class="input search-input search-pill" type="search" placeholder="${escapeHtml(t('searchSalesPlaceholder'))}" />
            <select id="sales-status" class="input" style="max-width:170px">
              <option value="all">${escapeHtml(t('allStatus'))}</option>
              <option value="paid">${escapeHtml(t('paid'))}</option>
              <option value="partial">${escapeHtml(t('partial'))}</option>
              <option value="credit">${escapeHtml(t('credit'))}</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button id="sales-csv-btn" class="btn btn-subtle btn-sm"><svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg> <span>${escapeHtml(t('exportCsv'))}</span></button>
            <button id="sales-new-btn" class="btn btn-primary btn-pill btn-sm">+ ${escapeHtml(t('navPos'))}</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('invoiceCol'))}</th>
                <th>${escapeHtml(t('dateCol'))}</th>
                <th>${escapeHtml(t('customerName'))}</th>
                <th>${escapeHtml(t('modeCol'))}</th>
                <th class="text-right">${escapeHtml(t('grandTotal'))}</th>
                <th class="text-right">${escapeHtml(t('paidAmount'))}</th>
                <th>${escapeHtml(t('statusCol'))}</th>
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
        tbody.innerHTML = `<tr><td colspan="8">${escapeHtml(t('noSalesFound'))}</td></tr>`;
        return;
      }
      tbody.innerHTML = list
        .map((s) => {
          const due = Math.max(0, +(s.total_amount - s.paid_amount).toFixed(2));
          const badgeCls =
            s.payment_status === 'paid' ? 'badge-success' : s.payment_status === 'partial' ? 'badge-warning' : 'badge-danger';
          return `
            <tr>
              <td><strong>${escapeHtml(s.invoice_number)}</strong><span class="sub-mr">${escapeHtml(s.is_gst_bill ? t('gstBill') : t('nonGstBill'))}</span></td>
              <td>${escapeHtml(s.sale_date)}</td>
              <td>${escapeHtml(s.customer_name)}<span class="sub-mr">${escapeHtml(s.customer_phone || '')}</span></td>
              <td>${escapeHtml(tPayMode(s.payment_mode))}</td>
              <td class="text-right"><strong>${fmtCurrency(s.total_amount)}</strong></td>
              <td class="text-right">${fmtCurrency(s.paid_amount)}${due > 0 ? `<span class="sub-mr" style="color:var(--danger)">${escapeHtml(t('duePrefix'))} ${fmtCurrency(due)}</span>` : ''}</td>
              <td><span class="badge ${badgeCls}">${escapeHtml(t(s.payment_status))}</span></td>
              <td>
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  <button class="btn btn-subtle btn-xs" data-view-inv="${s.id}">${escapeHtml(t('invoiceBtn'))}</button>
                  ${due > 0 ? `<button class="btn btn-primary btn-xs" data-collect="${s.id}">₹ ${escapeHtml(t('collectBtn'))}</button>` : ''}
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
            `${t('collectPaymentTitle')} — ${sale.invoice_number}`,
            `
            <form id="collect-form" class="form-stack">
              <div>${escapeHtml(t('customerName'))}: <strong>${escapeHtml(sale.customer_name)}</strong> • ${escapeHtml(t('pendingLabel'))}: <strong>${fmtCurrency(due)}</strong></div>
              <div class="field">
                <label>${escapeHtml(t('amountReceivedLabel'))}</label>
                <input name="amount" type="number" step="0.01" max="${due}" min="1" value="${due}" required />
              </div>
              <div style="display:flex;justify-content:flex-end;gap:8px">
                <button type="button" class="btn btn-subtle" id="col-cancel">${escapeHtml(t('cancel'))}</button>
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
    const brand = getShopBrandPair();
    const sheetHtml = `
      <div class="invoice-sheet">
        <div class="invoice-top">
          <div style="display:flex;align-items:center;gap:12px">
            <img src="/logo-icon.jpg" alt="Laxmi Electricals" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;padding:3px;background:#fff" />
            <div>
              <h2 style="margin:0">${escapeHtml(brand.primary)}</h2>
              <div style="font-size:0.85rem;color:#475569">${escapeHtml(brand.secondary)}</div>
              <div style="font-size:0.82rem;margin-top:4px">${escapeHtml(settings.address || '')}</div>
              <div style="font-size:0.82rem">${escapeHtml(t('phoneLabel'))}: ${escapeHtml(settings.phone || '')} ${sale.is_gst_bill && settings.gstin ? `• GSTIN: ${escapeHtml(settings.gstin)}` : ''}</div>
            </div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800;font-size:1.05rem">${escapeHtml(sale.is_gst_bill ? t('gstBill') : t('nonGstBill'))}</div>
            <div><strong>#${escapeHtml(sale.invoice_number)}</strong></div>
            <div style="font-size:0.82rem">${escapeHtml(t('dateCol'))}: ${escapeHtml(sale.sale_date)}</div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:0.86rem">
          <div>
            <strong>${escapeHtml(t('customerName'))}:</strong> ${escapeHtml(sale.customer_name)}
            ${sale.customer_phone ? `(${escapeHtml(sale.customer_phone)})` : ''}
            ${sale.customer_gstin ? `<div>GSTIN: ${escapeHtml(sale.customer_gstin)}</div>` : ''}
          </div>
          <div>${escapeHtml(t('paymentMode'))}: <strong>${escapeHtml(tPayMode(sale.payment_mode))}</strong> (${escapeHtml(t(sale.payment_status))})</div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>${escapeHtml(t('itemCol'))}</th>
              <th>HSN</th>
              <th class="text-right">${escapeHtml(t('qtyCol'))}</th>
              <th class="text-right">${escapeHtml(t('rateCol'))}</th>
              ${sale.is_gst_bill ? '<th class="text-right">GST</th>' : ''}
              <th class="text-right">${escapeHtml(t('totalCol'))}</th>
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
            <div class="totals-row"><span>${escapeHtml(t('subtotal'))}:</span><span>${fmtCurrency(sale.subtotal)}</span></div>
            ${sale.is_gst_bill ? `<div class="totals-row"><span>${escapeHtml(t('gstTotal'))}:</span><span>${fmtCurrency(sale.gst_amount)}</span></div>` : ''}
            ${sale.discount > 0 ? `<div class="totals-row"><span>${escapeHtml(t('discount'))}:</span><span>- ${fmtCurrency(sale.discount)}</span></div>` : ''}
            <div class="totals-row grand"><span>${escapeHtml(t('grandTotal'))}:</span><span>${fmtCurrency(sale.total_amount)}</span></div>
            <div class="totals-row"><span>${escapeHtml(t('paidAmount'))}:</span><span>${fmtCurrency(sale.paid_amount)}</span></div>
            ${sale.total_amount - sale.paid_amount > 0 ? `<div class="totals-row" style="color:var(--danger)"><span>${escapeHtml(t('balanceDue'))}:</span><span>${fmtCurrency(sale.total_amount - sale.paid_amount)}</span></div>` : ''}
          </div>
        </div>
      </div>
    `;

    openModal(
      `${t('invoiceBtn')} ${sale.invoice_number}`,
      `
      ${sheetHtml}
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
        <button id="inv-modal-close" class="btn btn-subtle">${escapeHtml(t('cancel'))}</button>
        <button id="inv-modal-print" class="btn btn-primary btn-pill">🖨 ${escapeHtml(t('print'))}</button>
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
          <h3 class="card-title">${escapeHtml(t('navPurchases'))}</h3>
          <button id="new-purchase-btn" class="btn btn-primary btn-pill btn-sm">+ ${escapeHtml(t('recordPurchase'))}</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('billNumber'))}</th>
                <th>${escapeHtml(t('dateCol'))}</th>
                <th>${escapeHtml(t('supplier'))}</th>
                <th>${escapeHtml(t('itemsCol'))}</th>
                <th class="text-right">${escapeHtml(t('grandTotal'))}</th>
                <th class="text-right">${escapeHtml(t('paidAmount'))}</th>
                <th>${escapeHtml(t('statusCol'))}</th>
              </tr>
            </thead>
            <tbody>
              ${
                purchases.length === 0
                  ? `<tr><td colspan="7">${escapeHtml(t('noPurchasesFound'))}</td></tr>`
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
            <input name="bill_number" />
          </div>
          <div class="field">
            <label>${escapeHtml(t('purchaseDate'))}</label>
            <input name="purchase_date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
          </div>
          <div class="field">
            <label>${escapeHtml(t('paymentMode'))}</label>
            <select name="payment_mode">
              <option value="Cash">${escapeHtml(t('cashMode'))}</option>
              <option value="Bank Transfer">${escapeHtml(t('bankTransferMode'))}</option>
              <option value="UPI">${escapeHtml(t('upiMode'))}</option>
              <option value="Credit">${escapeHtml(t('creditMode'))}</option>
            </select>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong>${escapeHtml(t('itemsReceived'))}</strong>
          <button type="button" id="add-pur-line" class="btn btn-subtle btn-xs">+ ${escapeHtml(t('addRow'))}</button>
        </div>
        <div id="pur-lines" class="form-stack"></div>

        <div class="form-grid">
          <div class="field">
            <label>${escapeHtml(t('paidAmount'))} (₹)</label>
            <input id="pur-paid" name="paid_amount" type="number" step="0.01" min="0" placeholder="${escapeHtml(t('autoFullAmount'))}" />
          </div>
          <div class="field">
            <label>${escapeHtml(t('notesLabel'))}</label>
            <input name="notes" />
          </div>
        </div>

        <div class="totals-box" id="pur-total-box"></div>

        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-subtle" id="pur-cancel">${escapeHtml(t('cancel'))}</button>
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
              ${state.products.map((p) => `<option value="${p.id}" ${Number(row.product_id) === p.id ? 'selected' : ''}>${escapeHtml(window.I18N.lang === 'mr' ? (p.name_mr || p.name) : p.name)} (${p.stock_qty} ${p.unit})</option>`).join('')}
            </select>
            <input class="input" type="number" step="0.01" min="0.1" value="${row.qty}" data-pur-qty="${idx}" placeholder="${escapeHtml(t('qtyCol'))}" />
            <input class="input" type="number" step="0.01" min="0" value="${row.unit_cost}" data-pur-cost="${idx}" placeholder="${escapeHtml(t('rateCol'))}" />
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
        <div class="totals-row"><span>${escapeHtml(t('subtotal'))}:</span><span>${fmtCurrency(sub)}</span></div>
        <div class="totals-row"><span>${escapeHtml(t('gstTotal'))}:</span><span>${fmtCurrency(gst)}</span></div>
        <div class="totals-row grand"><span>${escapeHtml(t('totalBill'))}:</span><span>${fmtCurrency(grand)}</span></div>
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
          <h3 class="card-title">${escapeHtml(t('navSuppliers'))}</h3>
          <button id="add-sup-btn" class="btn btn-primary btn-pill btn-sm">+ ${escapeHtml(t('addSupplier'))}</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('supplier'))}</th>
                <th>${escapeHtml(t('contactCol'))}</th>
                <th>${escapeHtml(t('gstinCol'))}</th>
                <th>${escapeHtml(t('addressCol'))}</th>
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
                    <td class="text-right"><strong style="color:${s.balance_due > 0 ? 'var(--danger)' : 'var(--success)'}">${fmtCurrency(s.balance_due)}</strong></td>
                    <td>
                      <div style="display:flex;gap:5px">
                        ${s.balance_due > 0 ? `<button class="btn btn-primary btn-xs" data-sup-pay="${s.id}">₹ ${escapeHtml(t('payBtn'))}</button>` : ''}
                        <button class="btn btn-subtle btn-xs" data-sup-edit="${s.id}">${escapeHtml(t('editBtn'))}</button>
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
        sup ? t('editSupplier') : t('addSupplier'),
        `
        <form id="sup-form" class="form-grid">
          <div class="field span-2">
            <label>${escapeHtml(t('dealerNameLabel'))}</label>
            <input name="name" value="${escapeHtml(s.name)}" required />
          </div>
          <div class="field">
            <label>${escapeHtml(t('contactPersonLabel'))}</label>
            <input name="contact_person" value="${escapeHtml(s.contact_person)}" />
          </div>
          <div class="field">
            <label>${escapeHtml(t('phoneLabel'))}</label>
            <input name="phone" value="${escapeHtml(s.phone)}" />
          </div>
          <div class="field">
            <label>${escapeHtml(t('gstinCol'))}</label>
            <input name="gstin" value="${escapeHtml(s.gstin)}" />
          </div>
          ${
            !sup
              ? `<div class="field"><label>${escapeHtml(t('openingBalanceLabel'))}</label><input name="balance_due" type="number" step="0.01" value="0" /></div>`
              : ''
          }
          <div class="field span-2">
            <label>${escapeHtml(t('addressCol'))}</label>
            <input name="address" value="${escapeHtml(s.address)}" />
          </div>
          <div class="field span-2">
            <label>${escapeHtml(t('notesBrandsLabel'))}</label>
            <input name="notes" value="${escapeHtml(s.notes)}" />
          </div>
          <div class="span-2" style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-subtle" id="sup-cancel">${escapeHtml(t('cancel'))}</button>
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
            <div>${escapeHtml(t('currentBalanceDue'))}: <strong>${fmtCurrency(sup.balance_due)}</strong></div>
            <div class="field">
              <label>${escapeHtml(t('paymentAmountLabel'))}</label>
              <input name="amount" type="number" step="0.01" min="1" max="${sup.balance_due}" value="${sup.balance_due}" required />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px">
              <button type="button" class="btn btn-subtle" id="sp-cancel">${escapeHtml(t('cancel'))}</button>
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
        ${kpiCard({
          label: `${t('totalSalesRevenue')} (${s.bill_count})`,
          value: fmtCurrency(s.total_sales),
          sub: `${t('gstCollected')}: ${fmtCurrency(s.total_gst_collected)}`,
          icon: SVG_ICONS.sales,
          tone: 'blue',
        })}
        ${kpiCard({
          label: t('grossProfitEst'),
          value: fmtCurrency(s.gross_profit),
          sub: `${t('cogsLabel')}: ${fmtCurrency(s.total_cogs)}`,
          icon: SVG_ICONS.reports,
          tone: 'green',
        })}
        ${kpiCard({
          label: `${t('totalPurchasesLabel')} (${s.purchase_count})`,
          value: fmtCurrency(s.total_purchases),
          sub: `${t('inputGst')}: ${fmtCurrency(s.input_gst)}`,
          icon: SVG_ICONS.purchases,
          tone: 'pink',
        })}
        ${kpiCard({
          label: t('customerDue'),
          value: fmtCurrency(s.customer_credit_due),
          sub: `${t('collectedLabel')}: ${fmtCurrency(s.total_collected)}`,
          icon: SVG_ICONS.rupee,
          tone: 'red',
        })}
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${escapeHtml(t('topSellingProducts'))}</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>${escapeHtml(t('productName'))}</th>
                  <th class="text-right">${escapeHtml(t('qtySoldCol'))}</th>
                  <th class="text-right">${escapeHtml(t('revenueCol'))}</th>
                  <th class="text-right">${escapeHtml(t('profitCol'))}</th>
                </tr>
              </thead>
              <tbody>
                ${data.top_products
                  .map(
                    (p) => `
                    <tr>
                      <td><strong>${escapeHtml(p.product_name)}</strong></td>
                      <td class="text-right">${p.total_qty} ${escapeHtml(p.unit)}</td>
                      <td class="text-right">${fmtCurrency(p.revenue)}</td>
                      <td class="text-right" style="color:var(--success)"><strong>${fmtCurrency(p.profit)}</strong></td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${escapeHtml(t('stockValuationCat'))}</h3>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>${escapeHtml(t('category'))}</th>
                  <th class="text-right">${escapeHtml(t('skusCol'))}</th>
                  <th class="text-right">${escapeHtml(t('costValueCol'))}</th>
                  <th class="text-right">${escapeHtml(t('retailValueCol'))}</th>
                </tr>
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
          <button id="rep-csv-btn" class="btn btn-subtle btn-sm"><svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg> <span>${escapeHtml(t('exportCsv'))}</span></button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(t('dateTimeCol'))}</th>
                <th>${escapeHtml(t('productName'))}</th>
                <th>${escapeHtml(t('typeCol'))}</th>
                <th class="text-right">${escapeHtml(t('changeCol'))}</th>
                <th class="text-right">${escapeHtml(t('balanceCol'))}</th>
                <th>${escapeHtml(t('noteCol'))}</th>
              </tr>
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
          <div class="card-header"><h3 class="card-title">${escapeHtml(t('shopProfileTitle'))}</h3></div>
          <div class="card-body">
            <form id="settings-form" class="form-stack">
              <div class="field"><label>${escapeHtml(t('shopNameEnLabel'))}</label><input name="shop_name" value="${escapeHtml(st.shop_name || '')}" required /></div>
              <div class="field"><label>${escapeHtml(t('shopNameMrLabel'))}</label><input name="shop_name_mr" value="${escapeHtml(st.shop_name_mr || '')}" /></div>
              <div class="field"><label>${escapeHtml(t('phoneWhatsappLabel'))}</label><input name="phone" value="${escapeHtml(st.phone || '')}" /></div>
              <div class="field"><label>${escapeHtml(t('gstinCol'))}</label><input name="gstin" value="${escapeHtml(st.gstin || '')}" /></div>
              <div class="field"><label>${escapeHtml(t('addressCol'))}</label><input name="address" value="${escapeHtml(st.address || '')}" /></div>
              <div class="field"><label>${escapeHtml(t('invoicePrefixLabel'))}</label><input name="invoice_prefix" value="${escapeHtml(st.invoice_prefix || 'LE-2026-')}" /></div>
              <button type="submit" class="btn btn-primary btn-pill">${escapeHtml(t('save'))}</button>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${escapeHtml(t('staffAccountsTitle'))}</h3>
            <button id="add-user-btn" class="btn btn-primary btn-pill btn-xs">+ ${escapeHtml(t('addStaffBtn'))}</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>${escapeHtml(t('nameCol'))}</th>
                  <th>${escapeHtml(t('usernameCol'))}</th>
                  <th>${escapeHtml(t('roleCol'))}</th>
                  <th>${escapeHtml(t('statusCol'))}</th>
                  <th>${escapeHtml(t('actionCol'))}</th>
                </tr>
              </thead>
              <tbody>
                ${users
                  .map(
                    (u) => `
                    <tr>
                      <td><strong>${escapeHtml(formatUserDisplayName(u))}</strong></td>
                      <td><code>${escapeHtml(u.username)}</code></td>
                      <td><span class="badge ${u.role === 'owner' ? 'badge-warning' : 'badge-info'}">${escapeHtml(u.role === 'owner' ? t('ownerRole') : t('staffRole'))}</span></td>
                      <td><span class="badge ${u.active ? 'badge-success' : 'badge-danger'}">${escapeHtml(u.active ? t('activeStatus') : t('disabledStatus'))}</span></td>
                      <td>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                          <button class="btn btn-subtle btn-xs" data-reset-pw="${u.id}" data-uname="${escapeHtml(u.username)}">${escapeHtml(t('passwordBtn'))}</button>
                          ${
                            u.id !== state.user.id
                              ? `<button class="btn btn-subtle btn-xs" data-toggle-user="${u.id}" data-next="${u.active ? 0 : 1}">${escapeHtml(u.active ? t('disableBtn') : t('enableBtn'))}</button>`
                              : `<span class="sub-mr">${escapeHtml(t('youLabel'))}</span>`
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
          <h3 class="card-title">${escapeHtml(t('backupTitle'))}</h3>
          <button id="download-backup-btn" class="btn btn-primary btn-pill btn-sm"><svg class="btn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg> <span>${escapeHtml(t('downloadBackupBtn'))}</span></button>
        </div>
        <div class="card-body">
          <p style="margin:0;color:var(--text-muted);font-size:0.9rem">${escapeHtml(t('backupDesc'))}</p>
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
          `${t('changePasswordTitle')} — ${uname}`,
          `
          <form id="pw-reset-form" class="form-stack">
            <div class="field">
              <label>${escapeHtml(t('newPasswordLabel'))}</label>
              <input name="password" type="password" minlength="4" required />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px">
              <button type="button" class="btn btn-subtle" id="pw-cancel">${escapeHtml(t('cancel'))}</button>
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
      toast('Downloading backup...', 'success');
    });

    document.getElementById('add-user-btn').addEventListener('click', () => {
      openModal(
        t('addAccountTitle'),
        `
        <form id="new-user-form" class="form-stack">
          <div class="field"><label>${escapeHtml(t('fullNameLabel'))}</label><input name="full_name" required /></div>
          <div class="field"><label>${escapeHtml(t('usernameCol'))} *</label><input name="username" required /></div>
          <div class="field"><label>${escapeHtml(t('password'))} *</label><input name="password" type="password" required /></div>
          <div class="field">
            <label>${escapeHtml(t('roleCol'))}</label>
            <select name="role">
              <option value="staff">${escapeHtml(t('staffRole'))}</option>
              <option value="owner">${escapeHtml(t('ownerRole'))}</option>
            </select>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-subtle" id="nu-cancel">${escapeHtml(t('cancel'))}</button>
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

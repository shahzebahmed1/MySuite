(() => {
  const rootEl = document.querySelector('#pay-root');
  if (!rootEl) return;

  const esc = v => String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
  const account = typeof getCurrentResident === 'function' ? getCurrentResident() : null;
  const residentName = account?.name || 'Maria Santos';
  const suite = account?.suite || '101';
  const building = (typeof MOCK_DATA !== 'undefined' && MOCK_DATA.building?.name) || 'The Point on the Bow';

  const STORAGE_KEY = 'mysuite-resident-payments-state-v1';
  const rawPayments = (typeof MOCK_DATA !== 'undefined' && Array.isArray(MOCK_DATA.payments))
    ? MOCK_DATA.payments
    : [];

  const defaultCharges = rawPayments
    .filter(p => p.status !== 'paid')
    .map(p => ({
      id: p.id || `chg-${Math.random().toString(36).slice(2, 7)}`,
      label: p.label || 'Monthly Condo Assessment',
      note: `Suite ${suite} · Regular assessment`,
      dueDate: p.dueDate || '2026-12-01',
      amountCents: Number(p.amountCents || 61200),
      selected: true,
      payCents: Number(p.amountCents || 61200)
    }));

  if (!defaultCharges.length) {
    defaultCharges.push({
      id: 'chg-dec-2026',
      label: 'December Condo Assessment',
      note: `Suite ${suite} · Regular monthly fee`,
      dueDate: '2026-12-01',
      amountCents: 61200,
      selected: true,
      payCents: 61200
    });
  }

  const defaultHistory = rawPayments
    .filter(p => p.status === 'paid')
    .map(p => ({
      id: p.id || `hist-${Math.random().toString(36).slice(2, 7)}`,
      label: p.label || 'Monthly Condo Assessment',
      paidOn: p.paidOn || '2026-11-01',
      method: 'TD Checking •••• 4821',
      amountCents: Number(p.amountCents || 61200)
    }));

  const defaultState = {
    charges: defaultCharges,
    history: defaultHistory,
    methods: [
      { id: 'm-pad', label: 'TD Checking •••• 4821', detail: 'Pre-Authorized Debit (PAD) · $0.00 fee', feeRate: 0 },
      { id: 'm-visa', label: 'Visa •••• 9014', detail: 'Credit Card · 2.9% + $0.30 fee', feeRate: 0.029 }
    ],
    selectedMethodId: 'm-pad',
    autoPay: true
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch (_) {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();
  let activeTab = 'pay';

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function showToast(msg) {
    const toast = document.querySelector('#toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  function calcTotals() {
    const selected = state.charges.filter(c => c.selected);
    const subtotalCents = selected.reduce((sum, c) => sum + Math.max(0, Math.min(c.amountCents, Number(c.payCents || 0))), 0);
    const totalDueCents = state.charges.reduce((sum, c) => sum + c.amountCents, 0);
    const method = state.methods.find(m => m.id === state.selectedMethodId) || state.methods[0];
    const feeCents = method && method.feeRate > 0 && subtotalCents > 0
      ? Math.round(subtotalCents * method.feeRate + 30)
      : 0;
    return {
      selectedCount: selected.length,
      subtotalCents,
      feeCents,
      totalCents: subtotalCents + feeCents,
      totalDueCents,
      method
    };
  }

  function syncHeaderButton() {
    const copyEl = document.querySelector('.home-topbar.is-page-header .topbar-page-copy');
    if (!copyEl) return;
    let btn = document.querySelector('#pay-view-switch');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'pay-view-switch';
      btn.className = 'pay-btn is-ghost';
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.payTab;
        render();
      });
      copyEl.appendChild(btn);
    }
    if (activeTab === 'history') {
      copyEl.hidden = true;
      btn.hidden = true;
    } else {
      copyEl.hidden = false;
      btn.hidden = false;
      btn.dataset.payTab = 'history';
      btn.innerHTML = `Payment History (${state.history.length}) &rarr;`;
    }
  }

  function renderPayTab() {
    const { selectedCount, subtotalCents, feeCents, totalCents } = calcTotals();
    const allSelected = state.charges.length > 0 && state.charges.every(c => c.selected);

    return `
      <div class="pay-grid">
        <section class="page-panel" aria-label="Open charges">
          <div class="pay-card-head">
            <h2>Open Charges</h2>
            ${state.charges.length ? `<label class="pay-select-all"><input type="checkbox" id="pay-select-all" ${allSelected ? 'checked' : ''}/><span>Select all</span></label>` : ''}
          </div>
          <div class="pay-charges">
            ${state.charges.length ? state.charges.map(c => `
              <div class="pay-charge-row">
                <label class="pay-charge-check">
                  <input type="checkbox" data-charge-toggle="${esc(c.id)}" ${c.selected ? 'checked' : ''} aria-label="Select ${esc(c.label)}"/>
                </label>
                <div class="pay-charge-info">
                  <strong>${esc(c.label)}</strong>
                  <span>${esc(c.note)} · Due ${esc(c.dueDate)}</span>
                </div>
                <div class="pay-charge-amount">
                  <div class="pay-amount-input-wrap">
                    <span>$</span>
                    <input class="pay-amount-input" type="number" step="0.01" min="0" max="${(c.amountCents / 100).toFixed(2)}" data-charge-amount="${esc(c.id)}" value="${(c.payCents / 100).toFixed(2)}" ${c.selected ? '' : 'disabled'} aria-label="Payment amount for ${esc(c.label)}"/>
                  </div>
                  <small>of ${money.format(c.amountCents / 100)}</small>
                </div>
              </div>
            `).join('') : '<p class="page-empty">All charges are paid in full.</p>'}
          </div>
        </section>

        <div class="pay-rail">
          <section class="page-panel" aria-label="Checkout">
            <div class="pay-card-head"><h2>Checkout</h2></div>
            <div class="pay-summary-lines">
              <div class="pay-summary-line"><span>Selected Charges (${selectedCount})</span><strong>${money.format(subtotalCents / 100)}</strong></div>
              <div class="pay-summary-line"><span>Processing Fee</span><strong>${money.format(feeCents / 100)}</strong></div>
            </div>
            <div class="pay-total-row">
              <span>Total</span>
              <strong id="pay-total-amount">${money.format(totalCents / 100)}</strong>
            </div>
            <button type="button" class="pay-btn is-full" id="pay-submit-btn" ${totalCents <= 0 ? 'disabled' : ''}>
              Pay ${money.format(totalCents / 100)}
            </button>
          </section>

          <section class="page-panel" aria-label="Payment methods">
            <div class="pay-card-head">
              <h2>Payment Method</h2>
              <button type="button" class="pay-btn is-ghost" id="pay-add-method">+ Add Method</button>
            </div>
            <div class="pay-methods">
              ${state.methods.map(m => `
                <label class="pay-method-item${m.id === state.selectedMethodId ? ' is-selected' : ''}">
                  <span class="pay-method-left">
                    <input type="radio" name="pay-method" value="${esc(m.id)}" ${m.id === state.selectedMethodId ? 'checked' : ''}/>
                    <div>
                      <strong>${esc(m.label)}</strong>
                      <small>${esc(m.detail)}</small>
                    </div>
                  </span>
                </label>
              `).join('')}
            </div>
          </section>

          <section class="page-panel" aria-label="Auto-Pay">
            <div class="pay-autopay-row">
              <div class="pay-autopay-copy">
                <strong>Auto-Pay <span class="pay-pill${state.autoPay ? '' : ' is-off'}">${state.autoPay ? 'Enabled' : 'Disabled'}</span></strong>
                <span>${state.autoPay ? 'Automatically drafts on the 1st of each month.' : 'Enable to pay monthly condo fees automatically.'}</span>
              </div>
              <button type="button" class="pay-btn ${state.autoPay ? 'is-ghost' : ''}" id="pay-toggle-autopay">
                ${state.autoPay ? 'Disable' : 'Enable Auto-Pay'}
              </button>
            </div>
          </section>
        </div>
      </div>`;
  }

  function renderHistoryTab() {
    return `
      <section class="page-panel" aria-label="Payment history">
        <button class="pay-back-link" type="button" data-pay-tab="pay">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
          Back to payments
        </button>
        <div class="pay-card-head"><h2>Payment History</h2></div>
        <table class="pay-history-table">
          <thead><tr><th>Date</th><th>Description</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            ${state.history.length ? state.history.map(h => `
              <tr>
                <td>${esc(h.paidOn)}</td>
                <td><strong>${esc(h.label)}</strong></td>
                <td>${esc(h.method || 'TD Checking •••• 4821')}</td>
                <td><strong>${money.format(h.amountCents / 100)}</strong></td>
                <td><span class="pay-pill">Paid</span></td>
              </tr>
            `).join('') : '<tr><td colspan="5">No payment history yet.</td></tr>'}
          </tbody>
        </table>
      </section>`;
  }

  function render() {
    syncHeaderButton();
    rootEl.innerHTML = activeTab === 'history' ? renderHistoryTab() : renderPayTab();
  }

  rootEl.addEventListener('change', event => {
    const allBox = event.target.closest('#pay-select-all');
    if (allBox) {
      state.charges.forEach(c => { c.selected = allBox.checked; });
      saveState();
      render();
      return;
    }
    const rowBox = event.target.closest('[data-charge-toggle]');
    if (rowBox) {
      const chg = state.charges.find(c => c.id === rowBox.dataset.chargeToggle);
      if (chg) chg.selected = rowBox.checked;
      saveState();
      render();
      return;
    }
    const methodRadio = event.target.closest('input[name="pay-method"]');
    if (methodRadio) {
      state.selectedMethodId = methodRadio.value;
      saveState();
      render();
    }
  });

  rootEl.addEventListener('input', event => {
    const amtInput = event.target.closest('[data-charge-amount]');
    if (!amtInput) return;
    const chg = state.charges.find(c => c.id === amtInput.dataset.chargeAmount);
    if (!chg) return;
    const val = Math.round(Math.max(0, Math.min(chg.amountCents / 100, Number(amtInput.value) || 0)) * 100);
    chg.payCents = val;
    saveState();
    const { totalCents } = calcTotals();
    const totalEl = document.querySelector('#pay-total-amount');
    const btnEl = document.querySelector('#pay-submit-btn');
    if (totalEl) totalEl.textContent = money.format(totalCents / 100);
    if (btnEl) {
      btnEl.textContent = `Pay ${money.format(totalCents / 100)}`;
      btnEl.disabled = totalCents <= 0;
    }
  });

  rootEl.addEventListener('click', event => {
    const tabBtn = event.target.closest('[data-pay-tab]');
    if (tabBtn) {
      activeTab = tabBtn.dataset.payTab;
      render();
      return;
    }
    if (event.target.closest('#pay-toggle-autopay')) {
      state.autoPay = !state.autoPay;
      saveState();
      render();
      showToast(state.autoPay ? 'Auto-Pay enabled.' : 'Auto-Pay disabled.');
      return;
    }
    if (event.target.closest('#pay-add-method')) {
      if (typeof openModal === 'function') {
        openModal('Add Payment Method', `
          <form id="pay-new-method-form" style="display:grid;gap:12px;">
            <label style="display:grid;gap:4px;font-size:13px;font-weight:600;">Account or Card Label
              <input name="label" type="text" placeholder="RBC Checking •••• 7710" required style="padding:8px 10px;border:1px solid var(--home-line);border-radius:8px;"/>
            </label>
            <label style="display:grid;gap:4px;font-size:13px;font-weight:600;">Type
              <select name="type" style="padding:8px 10px;border:1px solid var(--home-line);border-radius:8px;">
                <option value="pad">Bank Account (PAD · $0.00 fee)</option>
                <option value="card">Credit Card (2.9% + $0.30 fee)</option>
              </select>
            </label>
            <button type="submit" class="pay-btn">Save Payment Method</button>
          </form>
        `);
        document.querySelector('#pay-new-method-form')?.addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const isCard = fd.get('type') === 'card';
          const id = `m-${Date.now()}`;
          state.methods.push({
            id,
            label: String(fd.get('label')),
            detail: isCard ? 'Credit Card · 2.9% + $0.30 fee' : 'Pre-Authorized Debit (PAD) · $0.00 fee',
            feeRate: isCard ? 0.029 : 0
          });
          state.selectedMethodId = id;
          saveState();
          document.querySelector('#modal')?.close();
          render();
          showToast('Payment method added.');
        });
      }
      return;
    }
    if (event.target.closest('#pay-submit-btn')) {
      const { totalCents, method } = calcTotals();
      if (totalCents <= 0) return;
      const today = new Date().toISOString().slice(0, 10);
      const remaining = [];
      for (const c of state.charges) {
        if (!c.selected || c.payCents <= 0) {
          remaining.push(c);
        } else {
          state.history.unshift({
            id: `hist-${Date.now()}-${c.id}`,
            label: c.label,
            paidOn: today,
            method: method?.label || 'TD Checking •••• 4821',
            amountCents: c.payCents
          });
          if (c.payCents < c.amountCents) {
            remaining.push({ ...c, amountCents: c.amountCents - c.payCents, payCents: c.amountCents - c.payCents });
          }
        }
      }
      state.charges = remaining;
      saveState();
      render();
      showToast(`Payment of ${money.format(totalCents / 100)} submitted.`);
    }
  });

  render();
})();

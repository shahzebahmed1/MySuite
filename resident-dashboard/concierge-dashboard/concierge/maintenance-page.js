/* Resident maintenance page using maintenance-data.js (same store as Home). */
(function initMaintenancePage() {
  let tab = 'create';
  const suite = String(getCurrentResident()?.suite || '').trim();
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));

  function mine() {
    return sortMaintenanceNewestFirst(getMaintenance()).filter(item => !suite || String(item.suite || '').trim() === suite);
  }

  function render() {
    const all = mine();
    const open = all.filter(item => item.status !== 'completed');
    const past = all.filter(item => item.status === 'completed');
    document.querySelectorAll('[data-maint-tab]').forEach(button => {
      const selected = button.dataset.maintTab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      const count = button.querySelector('[data-tab-count]');
      if (count) count.textContent = button.dataset.maintTab === 'open' ? open.length : past.length;
    });
    document.querySelector('#maintenance-create').hidden = tab !== 'create';
    document.querySelector('#maintenance-list').hidden = tab === 'create';
    if (tab === 'create') return;

    const rows = tab === 'open' ? open : past;
    document.querySelector('#maintenance-list-title').textContent = tab === 'open' ? 'Open requests' : 'Past requests';
    const list = document.querySelector('#maintenance-rows');
    const empty = document.querySelector('#maintenance-empty');
    if (!rows.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = tab === 'open' ? 'You have no open requests.' : 'Your completed requests will appear here.';
      return;
    }
    empty.hidden = true;
    list.innerHTML = rows.map(item => {
      const meta = [item.note && item.note !== item.title ? item.note : '', formatMaintenanceWhen(item.reportedAt), item.reportedBy]
        .filter(Boolean).join(' · ');
      return `<article class="page-row">
        <div>
          <strong>${escape(maintenanceSummary(item))}</strong>
          <span>${escape(meta)}</span>
        </div>
        <span class="page-pill ${item.status === 'completed' ? 'is-done' : 'is-pending'}">${item.status === 'completed' ? 'Completed' : 'Pending'}</span>
      </article>`;
    }).join('');
  }

  document.querySelector('#maintenance-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const error = document.querySelector('#maintenance-error');
    error.hidden = true;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const title = String(data.title || '').trim();
    const note = String(data.note || '').trim();
    if (title.length < 3 || note.length < 10) {
      error.hidden = false;
      error.textContent = 'Enter a clear title and a short description of the issue.';
      return;
    }
    addMaintenance({
      suite,
      title,
      note: `${data.category} · ${data.location}. ${note}`,
      reportedBy: getCurrentResident()?.name || 'Resident'
    });
    form.reset();
    tab = 'open';
    render();
    toast('Maintenance request submitted.');
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-maint-tab]');
    if (!button) return;
    tab = button.dataset.maintTab;
    render();
  });

  render();
})();

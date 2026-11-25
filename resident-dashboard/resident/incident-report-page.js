/* Resident incident report page. */
(function initIncidentReportPage() {
  let tab = 'create';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));

  function formatWhen(iso) {
    try {
      return new Date(iso).toLocaleString('en-CA', {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
      });
    } catch {
      return iso || '';
    }
  }

  function render() {
    const rows = getMyResidentIncidents();
    document.querySelectorAll('[data-incident-tab]').forEach(button => {
      const selected = button.dataset.incidentTab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      const count = button.querySelector('[data-tab-count]');
      if (count) count.textContent = rows.length;
    });
    document.querySelector('#incident-create').hidden = tab !== 'create';
    document.querySelector('#incident-list-panel').hidden = tab === 'create';
    if (tab === 'create') return;

    const list = document.querySelector('#incident-list');
    const empty = document.querySelector('#incident-empty');
    if (!rows.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.innerHTML = rows.map(item => `<article class="page-row">
      <div>
        <strong>${escape(item.type)} · ${escape(item.location)}</strong>
        <span>${escape(formatWhen(item.occurredAt))}</span>
        <small>${escape(item.description)}</small>
      </div>
      <span class="page-pill is-pending">${escape(item.status || 'open')}</span>
    </article>`).join('');
  }

  document.querySelector('#incident-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const error = document.querySelector('#incident-error');
    error.hidden = true;
    const form = event.currentTarget;
    try {
      createResidentIncident(Object.fromEntries(new FormData(form)));
      form.reset();
      tab = 'mine';
      render();
      toast('Incident report submitted.');
    } catch (err) {
      error.hidden = false;
      error.textContent = err.message || 'Could not submit the report.';
    }
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-incident-tab]');
    if (!button) return;
    tab = button.dataset.incidentTab;
    render();
  });

  const when = document.querySelector('#incident-form [name="occurredAt"]');
  if (when && !when.value) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    when.value = now.toISOString().slice(0, 16);
  }

  render();
})();

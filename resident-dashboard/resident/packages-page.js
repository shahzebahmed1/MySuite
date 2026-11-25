/* Resident packages page — view pending and history for the signed-in suite. */
(function initPackagesPage() {
  const suite = String(getCurrentResident()?.suite || '').trim();
  let tab = 'pending';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));

  function mine() {
    return forSuite(sortPackagesNewestFirst(getPackages()));
  }

  function forSuite(list) {
    if (!suite) return list;
    return list.filter(item => String(item.suite || '').trim() === suite);
  }

  function render() {
    const all = mine();
    const pending = all.filter(pkg => pkg.status === 'pending');
    const history = all.filter(pkg => pkg.status !== 'pending');
    const rows = tab === 'pending' ? pending : history;
    document.querySelectorAll('[data-pkg-tab]').forEach(button => {
      const selected = button.dataset.pkgTab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      const count = button.querySelector('[data-tab-count]');
      if (count) count.textContent = button.dataset.pkgTab === 'pending' ? pending.length : history.length;
    });
    const list = document.querySelector('#package-list');
    const empty = document.querySelector('#package-empty');
    if (!list) return;
    if (!rows.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = tab === 'pending'
        ? 'No packages waiting for your suite right now.'
        : 'No package history for your suite yet.';
      return;
    }
    empty.hidden = true;
    list.innerHTML = rows.map(pkg => {
      const status = packageStatusLabel(pkg.status);
      const when = formatPackageAge(pkg.receivedAt);
      const tracking = pkg.trackingLast6 ? ` · Tracking # ${escape(pkg.trackingLast6)}` : '';
      return `<article class="package-row page-row">
        <span class="package-logo-wrap"><img class="carrier-logo package-logo" src="${carrierLogoSrc(pkg.carrier)}" alt="" width="48" height="48"></span>
        <span class="package-info">
          <strong>${escape(pkg.carrier || 'Other')} · ${escape(pkg.parcelType || 'Package')}</strong>
          <small>Suite ${escape(pkg.suite)}${tracking}</small>
          <small>${tab === 'pending' ? `Received ${escape(when)}` : `${escape(status)} · Received ${escape(when)}`}</small>
        </span>
        <span class="page-pill ${pkg.status === 'pending' ? 'is-pending' : 'is-done'}">${escape(status)}</span>
      </article>`;
    }).join('');
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-pkg-tab]');
    if (!button) return;
    tab = button.dataset.pkgTab;
    render();
  });

  render();
})();

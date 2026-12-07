/* All packages for the signed-in suite, newest first. */
(function initPackagesPage() {
  const list = document.querySelector('#package-list');
  const search = document.querySelector('#package-search');
  const empty = document.querySelector('#package-empty');
  const statusFilter = document.querySelector('#package-status');
  const sort = document.querySelector('#package-sort');
  const pageSize = 10;
  let currentPage = 1;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));
  const dateFormat = new Intl.DateTimeFormat('en-CA', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Edmonton'
  });
  const timeFormat = new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric', minute: '2-digit', timeZone: 'America/Edmonton'
  });

  function receivedDate(value) {
    const date = new Date(value);
    return !value || Number.isNaN(date.getTime()) ? '<span>Not recorded</span>'
      : `<time datetime="${escape(value)}">${escape(dateFormat.format(date))}<small>${escape(timeFormat.format(date))}</small></time>`;
  }

  function statusDescription(pkg) {
    if (pkg.status === 'pending') return pkg.storageLocation || 'Held by your building';
    const completedAt = pkg.status === 'picked-up' ? pkg.pickedUpAt : pkg.deliveredAt;
    const date = new Date(completedAt);
    return completedAt && !Number.isNaN(date.getTime()) ? dateFormat.format(date) : '';
  }

  function render() {
    const suite = String(getCurrentResident()?.suite || '').trim();
    const all = suite ? sortPackagesNewestFirst(getPackages()).filter(pkg => String(pkg.suite || '').trim() === suite) : [];
    const references = new Map(all.map((pkg, index) => [pkg.id, index + 1]));
    const query = search.value.trim().toLowerCase();
    const rows = all.filter(pkg => (statusFilter.value === 'all' || pkg.status === statusFilter.value)
      && [pkg.carrier, pkg.parcelType, pkg.trackingLast6, packageStatusLabel(pkg.status)]
        .some(value => String(value || '').toLowerCase().includes(query)));
    if (sort.value === 'oldest') rows.reverse();
    if (sort.value === 'carrier') rows.sort((a, b) => String(a.carrier || 'Other').localeCompare(String(b.carrier || 'Other')));
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const start = (currentPage - 1) * pageSize;
    const pageRows = rows.slice(start, start + pageSize);
    document.querySelector('#package-pagination').hidden = rows.length === 0;
    document.querySelector('#package-range').textContent = `Showing ${start + 1}–${Math.min(start + pageSize, rows.length)} of ${rows.length} packages`;
    document.querySelector('#package-prev').disabled = currentPage === 1;
    document.querySelector('#package-next').disabled = currentPage === pageCount;
    document.querySelector('#package-pages').innerHTML = Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1;
      return `<button type="button" data-package-page="${page}" aria-label="Page ${page}"${page === currentPage ? ' aria-current="page"' : ''}>${page}</button>`;
    }).join('');
    const hasFilters = Boolean(query) || statusFilter.value !== 'all';
    empty.hidden = rows.length > 0;
    document.querySelector('.packages-columns').hidden = rows.length === 0;
    document.querySelector('#package-empty-title').textContent = hasFilters ? 'No matching packages' : 'No packages yet';
    document.querySelector('#package-empty-note').textContent = hasFilters
      ? 'Choose All packages or try a different search.'
      : 'Packages for your suite will appear here when they arrive.';
    list.innerHTML = pageRows.map(pkg => `<article class="packages-record" aria-label="${escape(pkg.carrier || 'Other')} ${escape(pkg.parcelType || 'Package')}">
      <div class="packages-reference"><span class="packages-mobile-label">Ref. number</span><span>${references.get(pkg.id)}</span></div>
      <div class="packages-resident"><h3>${escape(pkg.residentName || getCurrentResident()?.name || 'Resident')}</h3><p>Suite ${escape(pkg.suite)}</p></div>
      <div class="packages-identity"><span class="packages-carrier-logo"><img src="${escape(carrierLogoSrc(pkg.carrier))}" alt="" width="30" height="30"></span><div><h3>${escape(pkg.carrier || 'Other')} · ${escape(pkg.parcelType || 'Package')}</h3><p>Tracking # ${escape(pkg.trackingLast6 || 'Not recorded')}</p></div></div>
      <div class="packages-received"><span class="packages-mobile-label">Received</span>${receivedDate(pkg.receivedAt)}</div>
      <div class="packages-status-detail"><span class="packages-status ${pkg.status === 'pending' ? 'is-waiting' : 'is-complete'}">${escape(packageStatusLabel(pkg.status))}</span><small>${escape(statusDescription(pkg))}</small></div>
      ${pkg.note ? `<p class="packages-note"><i data-icon="file"></i>${escape(pkg.note)}</p>` : ''}
    </article>`).join('');
    renderIcons(list);
  }

  function resetPage() { currentPage = 1; render(); }
  search.addEventListener('input', resetPage);
  statusFilter.addEventListener('change', resetPage);
  sort.addEventListener('change', resetPage);
  document.querySelector('#package-pagination').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.id === 'package-prev') currentPage--;
    else if (button.id === 'package-next') currentPage++;
    else currentPage = Number(button.dataset.packagePage);
    render();
    document.querySelector(`[data-package-page="${currentPage}"]`)?.focus({ preventScroll: true });
    document.querySelector('.packages-panel').scrollIntoView({ block: 'start' });
  });
  window.addEventListener('storage', event => {
    if (event.key === PACKAGE_STORAGE_KEY || event.key === null) render();
  });
  render();
})();

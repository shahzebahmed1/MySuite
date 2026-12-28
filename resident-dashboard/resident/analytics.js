(() => {
  if (portal.page !== 'analytics') return;
  const root = document.querySelector('#workspace'),
    h = htmlSafe;
  const sections = [
    'Overview',
    'Financials',
    'Maintenance',
    'Amenities',
    'Operations',
    'Property',
    'Engagement',
  ];
  const labels = [
    'Activity by type',
    'Expense categories',
    'Requests by category',
    'Confirmed bookings by space',
    'Log entries by category',
    'Building activity',
    'Views by type',
  ];
  const links = ['', 'finance', 'service-requests', 'amenities', 'daily-log', 'management', 'announcements'];
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' }).format(new Date());
  const shift = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
  const money = (v) =>
    v.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 });
  const fmt = (k, v) =>
    v == null
      ? '—'
      : /Payments|Expenses|budget|Budget|charges|fees|Reserve/.test(k)
        ? money(v)
        : v.toLocaleString('en-CA') + (k.includes('%') ? '%' : '');
  let params = new URLSearchParams(location.search),
    section = params.get('section') || 'Overview',
    metric = '',
    report,
    request = 0;
  if (!sections.includes(section)) section = 'Overview';
  root.innerHTML = `<div class="ms-actions ms-tabs">${sections.map((s) => `<button class="secondary" data-section="${s}">${s}</button>`).join('')}</div>
    <form id="report-form" class="ms-actions">
    <label>Period<select name="period"><option value="1">Today</option><option value="7">Last 7 days</option><option selected value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="year">Year to date</option><option value="custom">Custom dates</option></select></label>
    <label>From<input type="date" name="start" required value="${shift(today, -29)}"></label>
    <label>Through<input type="date" name="end" required value="${today}"></label>
    ${portal.me.role === 'manager' && portal.properties.length > 1 ? '<label>Scope<select name="all"><option value="no">Current property</option><option value="yes">All managed properties</option></select></label>' : ''}
    <button type="submit">Apply</button><a id="excel">Excel ↓</a><button type="button" class="secondary" id="print">Print / PDF</button></form><div id="results" aria-live="polite"></div>`;
  const form = root.querySelector('form'),
    out = root.querySelector('#results');
  form.onchange = (e) => {
    const { start, end, period } = form.elements;
    if (e.target === period && period.value !== 'custom') {
      start.value =
        period.value === 'year' ? today.slice(0, 4) + '-01-01' : shift(today, 1 - Number(period.value));
      end.value = today;
    } else if (e.target === start || e.target === end) period.value = 'custom';
    if (form.checkValidity()) load();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    load();
  };
  root.querySelector('#print').onclick = () => window.print();
  function render() {
    const r = report,
      index = sections.indexOf(r.section);
    const metrics = Object.entries(r.totals);
    if (!Object.hasOwn(r.totals, metric)) metric = metrics[0][0];
    const max = Math.max(1, ...r.series.map((x) => Math.abs(x[metric] || 0)));
    const rows = (items) =>
      items
        .map(([k, v]) => `<div class="ms-line"><strong>${h(k)}</strong><span>${h(v)}</span></div>`)
        .join('') || '<p>No activity for this period.</p>';
    const destination = portal.pages.find((p) => p.key === links[index]);
    const target =
      portal.me.boardManager && ['service-requests', 'amenities'].includes(links[index])
        ? { ...destination, href: 'operations.html?view=' + links[index] }
        : destination;
    const multi = r.properties.length > 1;
    out.innerHTML = `<p>${h(r.properties.map((p) => p.name).join(' + '))} · ${r.start} to ${r.end} · Compared with ${r.previous} to ${shift(r.start, -1)}</p>
      <div class="ms-stats ms-pick">${metrics
        .map(([k, v]) => {
          const last = r.prior[k];
          const diff = last && v != null ? Math.round(((v - last) / Math.abs(last)) * 100) : null;
          return `<button data-metric="${h(k)}" aria-pressed="${metric === k}"><span>${h(k)}</span><strong>${fmt(k, v)}</strong><small>${diff === null ? 'Previous ' + fmt(k, last) : (diff > 0 ? '+' : '') + diff + '% vs. prior'}</small></button>`;
        })
        .join('')}</div>
      <div class="ms-grid"><div><section class="ms-panel"><h2>${metric}</h2>
      <div class="ms-bars">${r.series.map((bin, i) => `<button data-bin="${i}" title="${bin.start} – ${bin.end} · ${fmt(metric, bin[metric])}"><span style="height:${Math.max(1, (Math.abs(bin[metric] || 0) * 96) / max)}%;background:${bin[metric] < 0 ? '#cf7543' : ''}"></span><small>${bin.start.slice(5)}</small></button>`).join('')}</div>
      <p id="point">Select a bar to see the period total.</p>
      <details><summary>View data table</summary>${rows(r.series.map((b) => [b.start + ' – ' + b.end, fmt(metric, b[metric])]))}</details></section></div>
      <div><section class="ms-panel"><h2>${labels[index]}</h2>${rows(r.groups.map(([k, v]) => [k, index === 1 ? money(v) : v]))}${target && !multi ? `<a href="${target.href}">Open ${target.title} →</a>` : ''}</section>
      ${r.details.map(([title, items]) => `<section class="ms-panel"><h2>${h(title)}</h2>${rows(items)}</section>`).join('')}
      ${index === 5 ? `<section class="ms-panel"><h2>Occupancy today</h2>${rows(r.occupancy)}</section>` : ''}
      ${multi ? `<section class="ms-panel"><h2>${metric} by property</h2>${rows(r.properties.map((p) => [p.name, fmt(metric, p[metric])]))}</section>` : ''}</div></div>
      <small>Amounts in CAD. Payments use the payment date. Log entries use the log date. Other records use their creation date and current status. A dash means there are no observations.</small>`;
  }
  async function load() {
    const version = ++request;
    root
      .querySelectorAll('[data-section]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.section === section)));
    const query = new URLSearchParams(new FormData(form));
    query.set('section', section);
    const url = '/api/analytics?' + query;
    root.querySelector('#excel').removeAttribute('href');
    out.textContent = 'Loading analytics…';
    try {
      const res = await fetch(url),
        data = await res.json();
      if (version !== request) return;
      if (!res.ok) throw new Error(data.error);
      report = data;
      root.querySelector('#excel').href = url + '&format=xlsx';
      render();
    } catch (err) {
      if (version === request) out.textContent = err.message;
    }
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.section) {
      section = b.dataset.section;
      metric = '';
      load();
    }
    if (b.dataset.metric) {
      metric = b.dataset.metric;
      render();
    }
    if (b.dataset.bin) root.querySelector('#point').textContent = b.title;
  });
  load();
})();

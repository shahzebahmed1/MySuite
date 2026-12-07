/* Resident long-term absence notices, using the shared absence store. */
(() => {
  const account = getCurrentResident();
  const form = document.querySelector('#record-form');
  const createPanel = document.querySelector('#record-create-panel');
  const listPanel = document.querySelector('#record-list-panel');
  const list = document.querySelector('#record-list');
  const search = document.querySelector('#record-search');
  const error = document.querySelector('#record-error');
  const newButton = document.querySelector('#record-new');
  let sending = false;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const dateFormat = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Edmonton' });
  function today() {
    const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Edmonton' }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }
  function offsetDay(days) {
    const date = new Date(`${today()}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }
  function formatDate(value) {
    const date = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(date.getTime()) ? dateFormat.format(date) : 'Not recorded';
  }
  function formatRange(from, to) {
    const start = new Date(`${from}T12:00:00Z`), end = new Date(`${to}T12:00:00Z`);
    return Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) && start <= end
      ? dateFormat.formatRange(start, end) : `${formatDate(from)} – ${formatDate(to)}`;
  }
  function recordStatus(item) {
    return item.returnDate < today() ? 'past' : item.awayFrom > today() ? 'upcoming' : 'active';
  }
  function ownRecords() {
    return account?.id && account?.suite ? getAbsencesForSuite(String(account.suite)) : [];
  }
  function seedExamples() {
    if (!account?.id || !account?.suite) return;
    const key = `mysuite-record-absence-examples-v1-${account.id}`;
    if (readSaved(key, false)) return;
    const existing = getAbsences();
    const examples = [
      { awayFrom: offsetDay(-4), returnDate: offsetDay(5), holdPackages: true, checkResidence: true, waterOff: true, notes: 'Away visiting family. Please hold packages until I return.' },
      { awayFrom: offsetDay(12), returnDate: offsetDay(25), holdPackages: true, checkResidence: false, waterOff: false, notes: 'Upcoming holiday travel. My emergency contact has a spare key.' },
      { awayFrom: offsetDay(-30), returnDate: offsetDay(-20), holdPackages: false, checkResidence: true, waterOff: true, notes: 'Out of town for work.' }
    ].map((entry, index) => ({ id: `record-absence-${account.id}-${index}`, suite: String(account.suite), residentName: account.name,
      emergencyName: 'Taylor Morgan', emergencyPhone: '(403) 555-0198', createdAt: `${offsetDay(-35)}T10:00:00`, ...entry }));
    const ids = new Set(existing.map(item => item.id));
    existing.push(...examples.filter(item => !ids.has(item.id)));
    localStorage.setItem(ABSENCE_STORAGE_KEY, JSON.stringify(existing));
    localStorage.setItem(key, 'true');
  }
  function render() {
    const query = search.value.trim().toLowerCase(), order = { active: 0, upcoming: 1, past: 2 };
    const all = ownRecords().sort((a, b) => order[recordStatus(a)] - order[recordStatus(b)]
      || (recordStatus(a) === 'past' ? b.awayFrom.localeCompare(a.awayFrom) : a.awayFrom.localeCompare(b.awayFrom)));
    const rows = all.filter(item => [item.awayFrom, item.returnDate, item.emergencyName, item.notes, formatDate(item.awayFrom), formatDate(item.returnDate)].some(value => String(value || '').toLowerCase().includes(query)));
    list.innerHTML = rows.map(item => `<details class="record-row" data-record-id="${escape(item.id)}"><summary><span><strong>${escape(formatRange(item.awayFrom, item.returnDate))}</strong></span><span><strong>${escape(item.emergencyName)}</strong><small>${escape(item.emergencyPhone)}</small></span><span class="sr-exp-chevron" aria-hidden="true"><i data-icon="chevron"></i></span></summary>
      <div class="record-details"><h3>While you are away</h3><dl><div><dt>Hold packages</dt><dd>${item.holdPackages ? 'Requested' : 'Not requested'}</dd></div><div><dt>Periodic suite checks</dt><dd>${item.checkResidence ? 'Permission granted' : 'Not requested'}</dd></div><div><dt>Water turned off</dt><dd>${item.waterOff ? 'Yes' : 'No'}</dd></div><div><dt>Emergency contact</dt><dd>${escape(item.emergencyName)} · <a href="tel:${escape(String(item.emergencyPhone).replace(/[^\d+]/g, ''))}">${escape(item.emergencyPhone)}</a></dd></div></dl><h3>Additional notes</h3><p>${escape(item.notes || 'No additional notes provided.')}</p></div></details>`).join('');
    if (typeof renderIcons === 'function') renderIcons(list);
    const empty = document.querySelector('#record-empty');
    empty.hidden = rows.length > 0;
    empty.querySelector('h2').textContent = all.length ? 'No matching notices' : 'No absence notices yet';
    empty.querySelector('p').textContent = all.length ? 'Try a different search or clear your search.' : 'Add an absence to let the building know when you will be away.';
    document.querySelector('.record-columns').hidden = rows.length === 0;
    document.querySelector('#record-count').textContent = `${rows.length} ${rows.length === 1 ? 'notice' : 'notices'}`;
  }
  const back = document.querySelector('#record-back') || document.createElement('button');
  if (!back.id) {
    back.type = 'button'; back.className = 'record-back'; back.hidden = true;
    back.innerHTML = '<i data-icon="left"></i>Back to absences';
  }
  function showForm(show) {
    document.body.toggleAttribute('data-record-creating', show);
    if (!document.querySelector('#record-back')) {
      const heading = document.querySelector('.topbar-page-copy h1'), note = document.querySelector('.topbar-page-note');
      if (heading) {
        (heading.closest('.record-page-title-row') || heading).before(back);
        heading.textContent = show ? 'Create an Absence Notice' : 'Long-Term Absence';
      }
      if (note) note.hidden = show;
      back.hidden = !show;
    }
    newButton.hidden = show;
    createPanel.hidden = !show; listPanel.hidden = show; error.hidden = true;
    renderIcons(back);
    if (show) {
      form.elements.awayFrom.min = today();
      form.elements.returnDate.min = form.elements.awayFrom.value || today();
      form.elements.awayFrom.focus();
    } else newButton.focus();
  }
  newButton.addEventListener('click', () => showForm(true));
  back.addEventListener('click', () => { if (!sending) showForm(false); });
  document.querySelector('#record-cancel').addEventListener('click', () => { form.reset(); showForm(false); });
  search.addEventListener('input', render);
  form.elements.awayFrom.addEventListener('change', () => { form.elements.returnDate.min = form.elements.awayFrom.value || today(); });
  form.addEventListener('submit', event => {
    event.preventDefault(); if (sending) return; error.hidden = true;
    const fields = Object.fromEntries(new FormData(form));
    const controls = [...form.querySelectorAll('input, select, textarea, button')];
    sending = true; back.disabled = true; controls.forEach(control => { control.disabled = true; });
    try {
      if (!account?.suite) throw new Error('Sign in to your suite before sending a notice.');
      if (fields.awayFrom < today()) throw new Error('Choose an away-from date of today or later.');
      const digits = fields.emergencyPhone.replace(/\D/g, '').length;
      if (digits < 7 || digits > 15) throw new Error('Enter a valid emergency contact phone number.');
      const result = createAbsence({ ...fields, suite: account.suite, residentName: account.name,
        holdPackages: fields.holdPackages === 'true', checkResidence: fields.checkResidence === 'true', waterOff: fields.waterOff === 'true' });
      if (!result.ok) throw new Error(result.message);
      form.reset(); search.value = ''; render(); showForm(false); toast('Absence notice sent.');
    } catch (problem) {
      error.textContent = problem.message || 'This could not be saved. Please try again.'; error.hidden = false; error.scrollIntoView({ block: 'nearest' });
    } finally {
      sending = false; back.disabled = false; controls.forEach(control => { control.disabled = false; });
    }
  });
  window.addEventListener('storage', event => { if (!event.key || event.key === ABSENCE_STORAGE_KEY) render(); });
  window.addEventListener('focus', render);
  document.addEventListener('DOMContentLoaded', () => {
    if (document.body.dataset.recordPage === 'absence') return;
    const heading = document.querySelector('.topbar-page-copy h1');
    if (!heading) return;
    const row = document.createElement('div'); row.className = 'record-page-title-row';
    heading.before(row); row.append(heading, newButton);
  });
  try { seedExamples(); } catch { /* Render existing notices if demo storage is unavailable. */ }
  render();
})();

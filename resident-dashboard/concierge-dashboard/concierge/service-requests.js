/* Service Requests uses the same local request store as the resident dashboard. */
(() => {
  const search = document.querySelector('#service-search');
  const status = document.querySelector('#service-status');
  const form = document.querySelector('#maintenance-form');
  const error = document.querySelector('#maintenance-error');
  const listPanel = document.querySelector('#maintenance-list');
  const createPanel = document.querySelector('#maintenance-create');
  const fileInput = document.querySelector('#service-files');
  const fileStatus = document.querySelector('#service-file-status');
  let pendingFiles = [];
  let sending = false;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const labels = { pending: 'Submitted', 'in-progress': 'In progress', completed: 'Completed' };
  const dateFormat = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Edmonton' });
  function date(value) {
    const parsed = new Date(value);
    return value && !Number.isNaN(parsed.getTime()) ? dateFormat.format(parsed) : 'Not recorded';
  }
  function render() {
    const suite = String(getCurrentResident()?.suite || '').trim();
    const query = search.value.trim().toLowerCase();
    const all = suite ? sortMaintenanceNewestFirst(getMaintenance()).filter(item => String(item.suite) === suite) : [];
    const openCount = all.filter(item => item.status !== 'completed').length;
    const doneCount = all.filter(item => item.status === 'completed').length;
    const currentStatus = status.value || 'all';
    status.options[0].textContent = `All (${all.length})`;
    status.options[1].textContent = `Open (${openCount})`;
    status.options[2].textContent = `Completed (${doneCount})`;
    status.value = currentStatus;
    const rows = all.filter(item => (currentStatus === 'all'
      || (currentStatus === 'open' ? item.status !== 'completed' : item.status === currentStatus))
      && [item.title, item.note, item.category, item.location].some(value => String(value || '').toLowerCase().includes(query)));
    document.querySelector('#maintenance-rows').innerHTML = rows.map(item => `<details class="service-request" data-request-id="${escape(item.id)}">
      <summary><span class="service-title"><strong>${escape(maintenanceSummary(item))}</strong><small>${escape(item.category || 'Service request')}</small></span>
      <span class="service-location">${escape(item.location || `Suite ${item.suite}`)}</span>
      <time datetime="${escape(item.reportedAt)}">${escape(date(item.reportedAt))}</time>
      <span class="service-status is-${escape(item.status)}">${escape(labels[item.status] || 'Submitted')}</span>
      <span class="sr-exp-chevron" aria-hidden="true"><i data-icon="chevron"></i></span></summary>
      <div class="service-request-details"><h3>Detailed Description</h3><p>${escape(item.note || 'No additional details provided.')}</p><dl><div><dt>Resident</dt><dd>${escape(item.residentName || getCurrentResident()?.name)} · Suite ${escape(item.suite)}</dd></div><div><dt>Submitted by</dt><dd>${escape(item.reportedBy || 'Not recorded')}</dd></div><div><dt>Priority</dt><dd>${escape(({low: 'Low', normal: 'Normal', high: 'High'})[item.priority] || 'Normal')}</dd></div><div><dt>Permission to Enter</dt><dd>${item.permissionToEnter === true ? 'Granted' : item.permissionToEnter === false ? 'Not granted — arrange access with the resident' : 'Not recorded'}</dd></div>${item.assignedTo ? `<div><dt>Assigned to</dt><dd>${escape(item.assignedTo)}</dd></div>` : ''}${item.status === 'completed' ? `<div><dt>Completed</dt><dd>${escape(date(item.completedAt))}${item.completedBy ? ` · ${escape(item.completedBy)}` : ''}</dd></div>` : ''}</dl>${item.attachments?.length ? `<h3 class="service-attachments-title">Attachments</h3><ul class="service-saved-files">${item.attachments.map(file => `<li><button type="button" class="service-download" data-request="${escape(item.id)}" data-file="${escape(file.id)}"><i data-icon="paperclip"></i><span>${escape(file.name)}</span><small>Download</small></button></li>`).join('')}</ul>` : ''}</div>
    </details>`).join('');
    const empty = document.querySelector('#maintenance-empty');
    empty.hidden = rows.length > 0;
    empty.querySelector('h2').textContent = all.length ? 'No matching requests' : 'No service requests yet';
    empty.querySelector('p').textContent = all.length ? 'Choose All requests or try a different search.' : 'Use New request to tell us what needs attention.';
    document.querySelector('.service-columns').hidden = rows.length === 0;
    document.querySelector('#service-count').textContent = `${rows.length} ${rows.length === 1 ? 'request' : 'requests'}`;
    renderIcons(document.querySelector('#maintenance-rows'));
  }
  function showForm(show) {
    document.body.toggleAttribute('data-service-request-creating', show);
    const heading = document.querySelector('.topbar-page-copy h1');
    const description = document.querySelector('.topbar-page-note');
    const back = document.querySelector('#service-back');
    if (heading) (heading.closest('.service-page-title-row') || heading).before(back);
    document.querySelector('#service-new').hidden = show;
    back.hidden = !show;
    if (heading) heading.textContent = show ? 'Create a Service Request' : 'Service Requests';
    if (description) description.hidden = show;
    createPanel.hidden = !show;
    listPanel.hidden = show;
    error.hidden = true;
    if (show) form.elements.category.focus();
    else document.querySelector('#service-new').focus();
  }
  document.querySelector('#service-new').addEventListener('click', () => showForm(true));
  document.querySelector('#service-back').addEventListener('click', () => showForm(false));
  document.querySelector('#service-cancel').addEventListener('click', () => { form.reset(); pendingFiles = []; renderFiles(); showForm(false); });
  search.addEventListener('input', render);
  status.addEventListener('change', render);
  window.addEventListener('storage', event => { if (!event.key || event.key === MAINTENANCE_STORAGE_KEY) render(); });
  function renderFiles() {
    document.querySelector('#service-pending-files').innerHTML = pendingFiles.map((file, index) => `<li><span>${escape(file.name)}<small>${(file.size / 1024 / 1024).toFixed(2)} MB</small></span><button type="button" data-remove-file="${index}" aria-label="Remove ${escape(file.name)}">Remove</button></li>`).join('');
    fileStatus.textContent = '';
  }
  document.querySelector('#service-upload-button').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const problems = [];
    for (const file of fileInput.files) {
      if (pendingFiles.length >= 5) { problems.push('You can attach up to 5 files.'); break; }
      if (file.size > 10 * 1024 * 1024) { problems.push(`${file.name} exceeds the 10 MB limit.`); continue; }
      if (!file.type.startsWith('image/') && !/\.(pdf|docx?|txt)$/i.test(file.name)) { problems.push(`${file.name} is not a supported file type.`); continue; }
      if (!pendingFiles.some(existing => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) pendingFiles.push(file);
    }
    fileInput.value = ''; renderFiles(); fileStatus.textContent = problems.join(' ');
  });
  document.querySelector('#service-pending-files').addEventListener('click', event => {
    const button = event.target.closest('[data-remove-file]');
    if (button) { pendingFiles.splice(Number(button.dataset.removeFile), 1); renderFiles(); }
  });
  document.querySelector('#maintenance-rows').addEventListener('click', async event => {
    const button = event.target.closest('[data-file]');
    if (!button) return;
    const suite = String(getCurrentResident()?.suite || '');
    const request = getMaintenance().find(item => item.id === button.dataset.request && String(item.suite) === suite);
    const file = request?.attachments?.find(item => item.id === button.dataset.file);
    if (!file) return;
    try {
      const blob = await serviceAttachmentStore('readonly', store => store.get(file.id));
      if (!(blob instanceof Blob)) throw new Error();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = file.name;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { toast('This attachment could not be downloaded. Please try again.'); }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    error.hidden = true;
    const fields = Object.fromEntries(new FormData(form));
    const title = fields.title.trim();
    const note = fields.note.trim();
    const resident = getCurrentResident();
    if (!resident?.suite || title.length < 3 || note.length < 10) {
      error.textContent = !resident?.suite ? 'Sign in to your suite to send a request.' : 'Enter a clear subject and a detailed description of at least 10 characters.';
      error.hidden = false;
      error.scrollIntoView({ block: 'nearest' });
      return;
    }
    const attachments = pendingFiles.map(file => ({ id: crypto.randomUUID(), name: file.name, size: file.size, type: file.type }));
    const files = [...pendingFiles];
    sending = true; form.setAttribute('aria-busy', 'true');
    const controls = [...form.querySelectorAll('input, select, textarea, button')];
    controls.forEach(control => { control.disabled = true; });
    document.querySelector('#service-back').disabled = true;
    try {
      if (files.length) await serviceAttachmentStore('readwrite', store => {
        files.forEach((file, index) => store.put(file, attachments[index].id));
      });
      addMaintenance({ ...fields, title, note, permissionToEnter: fields.permissionToEnter === 'yes', attachments, suite: resident.suite, reportedBy: resident.name });
      form.reset(); pendingFiles = []; renderFiles(); search.value = ''; status.value = 'all'; render(); showForm(false);
      document.querySelector('.service-request summary')?.focus();
      toast('Service request submitted.');
    } catch {
      if (attachments.length) await serviceAttachmentStore('readwrite', store => attachments.forEach(file => store.delete(file.id))).catch(() => {});
      error.textContent = 'Your request could not be saved. Please try again.';
      error.hidden = false;
    } finally {
      sending = false; form.removeAttribute('aria-busy');
      controls.forEach(control => { control.disabled = false; });
      document.querySelector('#service-back').disabled = false;
    }
  });
  document.addEventListener('DOMContentLoaded', () => {
    const actions = document.querySelector('.home-topbar-actions');
    if (actions && !actions.querySelector('.sr-exp-topbar-search')) {
      const field = document.createElement('label');
      field.className = 'sr-exp-topbar-search';
      field.innerHTML = '<i data-icon="search"></i><input type="search" placeholder="Search MySuite" aria-label="Search MySuite"/>';
      actions.appendChild(field);
      renderIcons(field);
      const input = field.querySelector('input');
      const popoverInput = document.querySelector('#home-topbar-query');
      const trigger = document.querySelector('[data-topbar="search"]');
      input.addEventListener('focus', () => {
        const panel = document.querySelector('#home-topbar-search');
        if (panel && panel.hidden && trigger) trigger.click();
        input.focus();
      });
      input.addEventListener('input', () => {
        if (popoverInput) {
          popoverInput.value = input.value;
          popoverInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }
  });
  render();
})();

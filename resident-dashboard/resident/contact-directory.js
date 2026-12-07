/* Resident directory selection uses the shared, permission-filtered contact rows. */
(() => {
  const list = document.querySelector('#dir-contact-list');
  const detail = document.querySelector('#dir-contact-detail');
  if (!list || !detail) return;
  let rows = [];
  let selectedId;
  let activeTab;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function selectContact(id) {
    const row = rows.find(contact => contact.id === id);
    selectedId = row?.id;
    list.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.contactId === selectedId));
    });
    if (!row) {
      detail.innerHTML = '<p class="dir-detail-empty">Contact details will appear here when a match is available.</p>';
      return;
    }
    const phone = String(row.phone || '').replace(/[^\d+]/g, '');
    const email = String(row.email || '').trim();
    detail.innerHTML = `
      <div class="dir-detail-identity">
        <span class="dir-contact-avatar" aria-hidden="true">${escape(row.initials || contactInitials(row.name))}</span>
        <div><h2>${escape(row.name)}</h2><p>${escape(row.roleLabel || '')}</p></div>
      </div>
      <dl class="dir-detail-fields">
        <div><dt>Phone</dt><dd>${phone ? `<a class="dir-phone-link" href="tel:${escape(phone)}"><i data-icon="phone"></i>${escape(row.phone)}</a>` : 'No phone number on file.'}</dd></div>
        <div><dt>Email</dt><dd>${email ? `<a href="mailto:${escape(encodeURIComponent(email))}">${escape(email)}</a>` : 'No email address on file.'}</dd></div>
      </dl>
      ${row.kind === 'contractor'
        ? `<section class="dir-detail-documents" data-contractor-id="${escape(row.id)}" aria-label="Contractor documents"><h3>Documents</h3><div class="dir-inline-documents"></div></section>`
        : `<div class="dir-detail-notes"><h3>Notes</h3><p>${escape(row.notes || 'No notes on file.')}</p></div>`}`;
    if (row.kind === 'contractor') {
      document.dispatchEvent(new CustomEvent('directory:documents', {
        detail: { contractorId: row.id, container: detail.querySelector('.dir-inline-documents') }
      }));
    }
    renderIcons(detail);
  }

  document.addEventListener('directory:rendered', event => {
    rows = event.detail.rows;
    if (activeTab !== event.detail.tab) selectedId = undefined;
    activeTab = event.detail.tab;
    document.querySelector('#dir-result-count').textContent = `${rows.length} ${rows.length === 1 ? 'contact' : 'contacts'}`;
    document.querySelector('#dir-empty').hidden = rows.length > 0;
    list.innerHTML = rows.map(row => `<li><button type="button" data-contact-id="${escape(row.id)}" aria-controls="dir-contact-detail" aria-pressed="false"><span class="dir-list-name">${escape(row.name)}</span><span class="dir-list-role">${escape(row.roleLabel || '')}</span></button></li>`).join('');
    selectContact(rows.some(row => row.id === selectedId) ? selectedId : rows[0]?.id);
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-contact-id]');
    if (button) selectContact(button.dataset.contactId);
  });
})();

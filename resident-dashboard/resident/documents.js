/* MySuite — Documents, a Drive-style file browser.
   Requires: shared/icons.js, shared/utils.js, documents-data.js */

(() => {
  const $ = selector => document.querySelector(selector);
  const crumbsEl = $('#drive-crumbs');
  const bodyEl = $('#drive-body');
  const searchInput = $('#drive-search-input');
  const searchClear = $('#drive-search-clear');
  const sortSelect = $('#drive-sort');
  const viewToggle = $('#drive-view-toggle');
  const menuEl = $('#drive-menu');
  const previewEl = $('#drive-preview');
  if (!bodyEl || !previewEl) return;

  const FOLDERS = DOCUMENT_FOLDERS;
  const VIEW_KEY = 'mysuite-documents-view';
  const state = {
    folder: null,
    query: '',
    sort: 'date',
    view: readSaved(VIEW_KEY, 'grid') === 'list' ? 'list' : 'grid',
    selectedId: null
  };
  let menuDocId = null;
  let lastFocus = null;

  const esc = value => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const ICONS = {
    folder: '<img src="../assets/icons/folder-closed.png" alt="" width="48" height="48" draggable="false">',
    folderOpen: '<img src="../assets/icons/folder-open.png" alt="" width="48" height="48" draggable="false">',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#d93025" stroke="none"/><path d="M14 2l5 5h-4a1 1 0 0 1-1-1z" fill="#f4a39d" stroke="none"/><text x="11.5" y="17.5" text-anchor="middle" font-size="6" font-weight="700" fill="#fff" stroke="none" font-family="Arial,sans-serif">PDF</text></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
    external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    open: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
  };

  const FOLDER_INDEX = {};
  (function indexFolders(list, parent) {
    list.forEach(f => { FOLDER_INDEX[f.id] = { ...f, parent }; indexFolders(f.children || [], f.id); });
  })(FOLDERS, null);
  const folderLabel = id => FOLDER_INDEX[id]?.label || '';
  const childrenOf = id => (id ? (FOLDER_INDEX[id]?.children || []) : FOLDERS);
  const ancestorsOf = id => {
    const out = [];
    let p = FOLDER_INDEX[id]?.parent;
    while (p) { out.unshift(p); p = FOLDER_INDEX[p].parent; }
    return out;
  };
  const descendantIds = id => [id, ...childrenOf(id).flatMap(c => descendantIds(c.id))];
  const docsIn = id => BUILDING_DOCUMENTS.filter(d => d.category === id);
  const countFiles = id => BUILDING_DOCUMENTS.filter(d => descendantIds(id).includes(d.category)).length;

  function sortDocs(docs) {
    const copy = [...docs];
    if (state.sort === 'name') copy.sort((a, b) => a.title.localeCompare(b.title));
    else if (state.sort === 'size') copy.sort((a, b) => parseFloat(b.size) * (/MB/.test(b.size) ? 1024 : 1) - parseFloat(a.size) * (/MB/.test(a.size) ? 1024 : 1));
    else copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return copy;
  }

  function matches(doc, query) {
    return [doc.title, doc.filename, doc.categoryLabel, doc.audienceLabel, doc.sharedBy, doc.summary]
      .join(' ').toLowerCase().includes(query);
  }

  function renderCrumbs() {
    const show = Boolean(state.folder || state.query);
    crumbsEl.hidden = !show;
    if (!show) {
      crumbsEl.innerHTML = '';
      return;
    }
    const sep = '<span class="drive-crumb-sep" aria-hidden="true">›</span>';
    const parts = ['<button type="button" class="drive-crumb" data-nav="root">File Library</button>'];
    if (state.query) {
      parts.push(sep, '<span class="drive-crumb current" aria-current="page">Search results</span>');
    } else {
      ancestorsOf(state.folder).forEach(id => parts.push(sep, `<button type="button" class="drive-crumb" data-crumb-folder="${esc(id)}">${esc(folderLabel(id))}</button>`));
      parts.push(sep, `<span class="drive-crumb current" aria-current="page">${esc(folderLabel(state.folder))}</span>`);
    }
    crumbsEl.innerHTML = parts.join('');
  }

  function folderCard(folder) {
    const count = countFiles(folder.id);
    return `<button type="button" class="drive-folder" data-folder="${esc(folder.id)}">
      <span class="drive-folder-icon">${ICONS.folder}</span>
      <span class="drive-folder-text">
        <strong>${esc(folder.label)}</strong>
        <small>${count} ${count === 1 ? 'file' : 'files'}</small>
      </span>
    </button>`;
  }

  function fileCard(doc) {
    const selected = doc.id === state.selectedId;
    return `<div class="drive-file${selected ? ' selected' : ''}" role="button" tabindex="0" data-doc="${esc(doc.id)}" aria-pressed="${selected}" aria-label="${esc(doc.title)}, ${esc(doc.audienceLabel)}, PDF, modified ${esc(doc.updatedLabel)}">
      <span class="drive-file-footer">
        <span class="drive-file-type">${ICONS.pdf}</span>
        <span class="drive-file-name">${esc(doc.title)}</span>
        <button type="button" class="drive-more" data-menu="${esc(doc.id)}" aria-label="More actions for ${esc(doc.title)}" aria-haspopup="menu">${ICONS.more}</button>
      </span>
      <span class="drive-file-sub">${esc(doc.audienceLabel)}</span>
    </div>`;
  }

  function folderListRow(folder) {
    const count = countFiles(folder.id);
    return `<tr class="drive-row" tabindex="0" data-folder="${esc(folder.id)}">
      <td class="drive-cell-name"><span class="drive-file-type">${ICONS.folder}</span><span class="drive-row-title">${esc(folder.label)}</span></td>
      <td class="drive-cell-owner">—</td>
      <td class="drive-cell-date">—</td>
      <td class="drive-cell-size">${count} ${count === 1 ? 'file' : 'files'}</td>
      <td class="drive-cell-actions"></td>
    </tr>`;
  }

  function listRow(doc) {
    const selected = doc.id === state.selectedId;
    return `<tr class="drive-row${selected ? ' selected' : ''}" tabindex="0" data-doc="${esc(doc.id)}" aria-selected="${selected}">
      <td class="drive-cell-name"><span class="drive-file-type">${ICONS.pdf}</span><span class="drive-row-title">${esc(doc.title)}${doc.badge ? `<em class="drive-badge">${esc(doc.badge)}</em>` : ''}</span></td>
      <td class="drive-cell-owner">${esc(doc.sharedBy)}<br><small>${esc(doc.audienceLabel)}</small></td>
      <td class="drive-cell-date">${esc(doc.updatedLabel)}</td>
      <td class="drive-cell-size">${esc(doc.size)}</td>
      <td class="drive-cell-actions"><button type="button" class="drive-more" data-menu="${esc(doc.id)}" aria-label="More actions for ${esc(doc.title)}" aria-haspopup="menu">${ICONS.more}</button></td>
    </tr>`;
  }

  function filesBlock(docs, heading, headingClass = '') {
    if (!docs.length) return '';
    const content = state.view === 'grid'
      ? `<div class="drive-grid">${docs.map(fileCard).join('')}</div>`
      : `<div class="drive-table-wrap"><table class="drive-table">
          <thead><tr><th scope="col">Name</th><th scope="col" class="drive-cell-owner">Shared by</th><th scope="col" class="drive-cell-date">Modified</th><th scope="col" class="drive-cell-size">File size</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
          <tbody>${docs.map(listRow).join('')}</tbody></table></div>`;
    return `<section class="drive-section" aria-label="${esc(heading)}"><h2${headingClass ? ` class="${headingClass}"` : ''}>${esc(heading)}</h2>${content}</section>`;
  }

  function render() {
    renderCrumbs();
    searchClear.hidden = !state.query;
    const query = state.query.trim().toLowerCase();
    let html = '';

    if (query) {
      const results = sortDocs(BUILDING_DOCUMENTS.filter(d => matches(d, query)));
      html = results.length
        ? filesBlock(results, `${results.length} ${results.length === 1 ? 'result' : 'results'} for “${state.query.trim()}”`)
        : `<div class="drive-empty"><strong>No results found</strong><p>Try a different word, or clear the search to browse all folders.</p><button type="button" class="drive-btn" data-nav="clear">Clear search</button></div>`;
    } else if (state.folder) {
      const subs = childrenOf(state.folder);
      const docs = sortDocs(docsIn(state.folder));
      if (!subs.length && !docs.length) {
        html = `<div class="drive-empty"><strong>This folder is empty</strong><p>Files shared by management will appear here.</p></div>`;
      } else if (state.view === 'grid') {
        html = `<section class="drive-section" aria-label="${esc(folderLabel(state.folder))}"><div class="drive-grid">${subs.map(folderCard).join('')}${docs.map(fileCard).join('')}</div></section>`;
      } else {
        html = `<section class="drive-section" aria-label="${esc(folderLabel(state.folder))}"><div class="drive-table-wrap"><table class="drive-table">
          <thead><tr><th scope="col">Name</th><th scope="col" class="drive-cell-owner">Shared by</th><th scope="col" class="drive-cell-date">Modified</th><th scope="col" class="drive-cell-size">File size</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
          <tbody>${subs.map(folderListRow).join('')}${docs.map(listRow).join('')}</tbody></table></div></section>`;
      }
    } else {
      const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const recent = sortDocs(BUILDING_DOCUMENTS.filter(d => new Date(`${d.updatedAt}T00:00:00`).getTime() >= cutoff));
      const recentHtml = recent.length
        ? filesBlock(recent, 'Recently Uploaded', 'drive-home-heading')
        : `<section class="drive-section" aria-label="Recently Uploaded"><h2 class="drive-home-heading">Recently Uploaded</h2><p class="drive-section-empty">No files have been uploaded in the last 30 days.</p></section>`;
      html = recentHtml + `<section class="drive-section" aria-label="File Library"><h2 class="drive-home-heading">File Library</h2>
        <div class="drive-folders">${FOLDERS.map(folderCard).join('')}</div></section>`;
    }
    bodyEl.innerHTML = html;
    viewToggle.innerHTML = state.view === 'grid' ? ICONS.list : ICONS.grid;
    viewToggle.setAttribute('aria-label', state.view === 'grid' ? 'Switch to list layout' : 'Switch to grid layout');
    viewToggle.title = viewToggle.getAttribute('aria-label');
  }

  /* Preview */
  function renderSection(section) {
    const paragraphs = (section.paragraphs || []).map(t => `<p>${esc(t)}</p>`).join('');
    const bullets = (section.bullets || []).length ? `<ul>${section.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : '';
    const table = section.table ? `<div class="drive-paper-table-wrap"><table class="drive-paper-table"><thead><tr>${section.table.headers.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${section.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    return `<section><h3>${esc(section.heading)}</h3>${paragraphs}${bullets}${table}</section>`;
  }

  function openPreview(id) {
    trackView('document',id);
    const upload=BUILDING_DOCUMENTS.find(d=>d.id===id)?.attachments?.[0];
    if(upload){location.href='/api/files/'+upload.id;return;}
    const doc = BUILDING_DOCUMENTS.find(d => d.id === id);
    if (!doc) return;
    lastFocus = document.activeElement;
    previewEl.dataset.docId = doc.id;
    previewEl.innerHTML = `<header class="drive-preview-bar">
        <button type="button" class="drive-icon-btn" data-preview="close" aria-label="Close preview"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
        <span class="drive-file-type">${ICONS.pdf}</span>
        <h2 class="drive-preview-title">${esc(doc.filename)}</h2>
        <div class="drive-preview-actions">
          <button type="button" class="drive-icon-btn" data-preview="open" aria-label="Open PDF in a new tab" title="Open in a new tab">${ICONS.external}</button>
          <button type="button" class="drive-icon-btn" data-preview="download" aria-label="Download" title="Download">${ICONS.download}</button>
        </div>
      </header>
      <div class="drive-preview-stage">
        <article class="drive-paper" aria-label="Document preview">
          <h2>${esc(doc.title)}</h2>
          <p class="drive-paper-meta">${esc(doc.categoryLabel)} · Updated ${esc(doc.updatedLabel)} · Shared by ${esc(doc.sharedBy)}</p>
          <p class="drive-paper-summary">${esc(doc.summary)}</p>
          ${(doc.sections || []).map(renderSection).join('')}
        </article>
      </div>
      <footer class="drive-preview-foot">${esc(doc.pages)} ${doc.pages === 1 ? 'page' : 'pages'} · ${esc(doc.size)}</footer>`;
    if (!previewEl.open) previewEl.showModal();
    previewEl.querySelector('[data-preview="close"]').focus();
  }

  function openPdf(doc) {
    if (doc.attachments?.length) return downloadPdf(doc);
    const win = window.open('about:blank', '_blank');
    if (!win) { toast('Allow popups to open the PDF, or use Download.'); return; }
    win.opener = null;
    const url = URL.createObjectURL(buildDocumentPdfBlob(doc));
    win.location.replace(url);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadPdf(doc) {
    trackView('document',doc.id);
    if(doc.attachments?.length){location.href='/api/files/'+doc.attachments[0].id;return;}
    const url = URL.createObjectURL(buildDocumentPdfBlob(doc));
    const a = document.createElement('a');
    a.href = url; a.download = doc.filename || 'document.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('Download started.');
  }

  /* Menu */
  function openMenu(button, id) {
    menuDocId = id;
    state.selectedId = id;
    menuEl.innerHTML = `<button type="button" role="menuitem" data-menu-action="preview">${ICONS.open}Preview</button>
      <button type="button" role="menuitem" data-menu-action="open">${ICONS.external}Open in new tab</button>
      <button type="button" role="menuitem" data-menu-action="download">${ICONS.download}Download</button>`;
    menuEl.showPopover();
    const r = button.getBoundingClientRect();
    const w = menuEl.offsetWidth, h = menuEl.offsetHeight;
    menuEl.style.left = `${Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8))}px`;
    menuEl.style.top = `${r.bottom + 6 + h > window.innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
    menuEl.querySelector('button').focus();
  }

  const closeMenu = () => { if (menuEl.matches(':popover-open')) menuEl.hidePopover(); };

  menuEl.addEventListener('click', event => {
    const action = event.target.closest('[data-menu-action]')?.dataset.menuAction;
    const doc = BUILDING_DOCUMENTS.find(d => d.id === menuDocId);
    closeMenu();
    if (!action || !doc) return;
    if (action === 'preview') openPreview(doc.id);
    if (action === 'open') openPdf(doc);
    if (action === 'download') downloadPdf(doc);
  });
  menuEl.addEventListener('keydown', event => {
    const items = [...menuEl.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') { event.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  window.addEventListener('resize', closeMenu);

  /* Events */
  bodyEl.addEventListener('click', event => {
    const more = event.target.closest('[data-menu]');
    if (more) { render(); const fresh = bodyEl.querySelector(`[data-menu="${more.dataset.menu}"]`); openMenu(fresh || more, more.dataset.menu); return; }
    const folder = event.target.closest('[data-folder]');
    if (folder) { state.folder = folder.dataset.folder; state.selectedId = null; render(); window.scrollTo({ top: 0 }); return; }
    if (event.target.closest('[data-nav="clear"]')) { clearSearch(); return; }
    const item = event.target.closest('[data-doc]');
    if (item) {
      state.selectedId = item.dataset.doc;
      bodyEl.querySelectorAll('[data-doc]').forEach(el => {
        const on = el.dataset.doc === state.selectedId;
        el.classList.toggle('selected', on);
        el.setAttribute(el.matches('tr') ? 'aria-selected' : 'aria-pressed', String(on));
      });
    }
  });
  bodyEl.addEventListener('dblclick', event => {
    const item = event.target.closest('[data-doc]');
    if (item && !event.target.closest('[data-menu]')) openPreview(item.dataset.doc);
  });
  bodyEl.addEventListener('keydown', event => {
    const item = event.target.closest('[data-doc]');
    if (!item || event.target.closest('[data-menu]')) return;
    if (event.key === 'Enter') { event.preventDefault(); openPreview(item.dataset.doc); }
    if (event.key === ' ') { event.preventDefault(); item.click(); }
  });
  bodyEl.addEventListener('contextmenu', event => {
    const item = event.target.closest('[data-doc]');
    if (!item) return;
    event.preventDefault();
    const anchor = item.querySelector('[data-menu]');
    if (anchor) { openMenu(anchor, item.dataset.doc); }
  });

  crumbsEl.addEventListener('click', event => {
    if (event.target.closest('[data-nav="root"]')) { state.folder = null; clearSearch(); return; }
    const crumb = event.target.closest('[data-crumb-folder]');
    if (crumb) { state.folder = crumb.dataset.crumbFolder; state.selectedId = null; clearSearch(); }
  });

  function clearSearch() {
    state.query = '';
    searchInput.value = '';
    render();
  }

  searchInput.addEventListener('input', () => { state.query = searchInput.value; render(); });
  searchClear.addEventListener('click', () => { clearSearch(); searchInput.focus(); });
  sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; render(); });
  viewToggle.addEventListener('click', () => {
    state.view = state.view === 'grid' ? 'list' : 'grid';
    save(VIEW_KEY, state.view);
    render();
  });

  previewEl.addEventListener('click', event => {
    const doc = BUILDING_DOCUMENTS.find(d => d.id === previewEl.dataset.docId);
    const action = event.target.closest('[data-preview]')?.dataset.preview;
    if (action === 'close') previewEl.close();
    else if (action === 'open' && doc) openPdf(doc);
    else if (action === 'download' && doc) downloadPdf(doc);
    else if (event.target === previewEl) previewEl.close();
  });
  previewEl.addEventListener('close', () => { lastFocus?.isConnected && lastFocus.focus?.(); });

  render();
})();

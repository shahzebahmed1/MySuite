const fs = require('fs');
const read = p => fs.readFileSync(p, 'utf8');
const write = (p, t) => fs.writeFileSync(p, t, 'utf8');
function swap(text, from, to, label) {
  if (!text.includes(from)) throw new Error('Missing target: ' + label);
  return text.replace(from, () => to);
}

/* ---------- data ---------- */
let data = read('resident/documents-data.js');
data = swap(data, 'const BUILDING_DOCUMENTS = [];', `/* Folder tree. Nest folders with "children". A document belongs to the folder
   whose id matches its "category" value. Edit freely. */
const DOCUMENT_FOLDERS = [
  { id: 'bylaws', label: 'Bylaws & Rules', children: [
    { id: 'bylaws-parking', label: 'Parking & EV Charging' },
    { id: 'bylaws-pets', label: 'Pets & Common Areas' }
  ] },
  { id: 'minutes', label: 'Meeting Minutes', children: [
    { id: 'minutes-agm', label: 'Annual General Meetings' },
    { id: 'minutes-board', label: 'Board Meetings' }
  ] },
  { id: 'financials', label: 'Financials', children: [
    { id: 'financials-budgets', label: 'Budgets' },
    { id: 'financials-reserve', label: 'Reserve Fund Studies' }
  ] },
  { id: 'forms', label: 'Forms & Notices' },
  { id: 'guides', label: 'Building Guides' }
];

const BUILDING_DOCUMENTS = [];`, 'data');
write('resident/documents-data.js', data);

/* ---------- js ---------- */
let js = read('resident/documents.js');
js = swap(js, "const FOLDERS = DOCUMENT_CATEGORIES.filter(c => c.id !== 'all');", 'const FOLDERS = DOCUMENT_FOLDERS;', 'FOLDERS');
js = swap(js, "const previewEl = $('#drive-preview');", "const previewEl = $('#drive-preview');\n  const treeEl = $('#drive-tree');\n  const expanded = new Set();", 'treeEl');
js = swap(js, `  const folderLabel = id => FOLDERS.find(f => f.id === id)?.label || '';
  const docsIn = id => BUILDING_DOCUMENTS.filter(d => d.category === id);`,
`  const FOLDER_INDEX = {};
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
  const countFiles = id => BUILDING_DOCUMENTS.filter(d => descendantIds(id).includes(d.category)).length;`, 'helpers');

const oldCrumbs = js.slice(js.indexOf('  function renderCrumbs() {'), js.indexOf('  function folderCard(folder) {'));
js = swap(js, oldCrumbs, `  function renderCrumbs() {
    const show = Boolean(state.folder || state.query);
    crumbsEl.hidden = !show;
    if (!show) { crumbsEl.innerHTML = ''; return; }
    const sep = '<span class="drive-crumb-sep" aria-hidden="true">›</span>';
    const parts = ['<button type="button" class="drive-crumb" data-nav="root">Documents</button>'];
    if (state.query) {
      parts.push(sep, '<span class="drive-crumb current" aria-current="page">Search results</span>');
    } else {
      ancestorsOf(state.folder).forEach(id => parts.push(sep, \`<button type="button" class="drive-crumb" data-crumb-folder="\${esc(id)}">\${esc(folderLabel(id))}</button>\`));
      parts.push(sep, \`<span class="drive-crumb current" aria-current="page">\${esc(folderLabel(state.folder))}</span>\`);
    }
    crumbsEl.innerHTML = parts.join('');
  }

  const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  function renderTree() {
    if (!treeEl) return;
    if (state.folder) ancestorsOf(state.folder).forEach(id => expanded.add(id));
    const node = (f, depth) => {
      const kids = f.children || [];
      const open = expanded.has(f.id);
      const current = state.folder === f.id && !state.query;
      return \`<li role="none">
        <div class="drive-tree-row\${current ? ' current' : ''}" style="--depth:\${depth}">
          \${kids.length
            ? \`<button type="button" class="drive-tree-toggle\${open ? ' open' : ''}" data-tree-toggle="\${esc(f.id)}" aria-label="\${open ? 'Collapse' : 'Expand'} \${esc(f.label)}" aria-expanded="\${open}">\${CHEVRON}</button>\`
            : '<span class="drive-tree-spacer"></span>'}
          <button type="button" class="drive-tree-item" role="treeitem" data-tree-folder="\${esc(f.id)}"\${current ? ' aria-current="page"' : ''}>\${ICONS.folder}<span>\${esc(f.label)}</span></button>
        </div>
        \${kids.length && open ? \`<ul role="group">\${kids.map(k => node(k, depth + 1)).join('')}</ul>\` : ''}
      </li>\`;
    };
    const rootCurrent = !state.folder && !state.query;
    treeEl.innerHTML = \`<ul role="tree" aria-label="Folders"><li role="none">
      <div class="drive-tree-row root\${rootCurrent ? ' current' : ''}" style="--depth:0">
        <span class="drive-tree-spacer"></span>
        <button type="button" class="drive-tree-item" role="treeitem" data-tree-root\${rootCurrent ? ' aria-current="page"' : ''}>\${ICONS.folder}<span>Documents</span></button>
      </div>
      <ul role="group">\${FOLDERS.map(f => node(f, 1)).join('')}</ul>
    </li></ul>\`;
  }

`, 'crumbs');

js = swap(js, 'const count = docsIn(folder.id).length;', 'const count = countFiles(folder.id);', 'count');

js = swap(js, `      const docs = sortDocs(docsIn(state.folder));
      html = docs.length
        ? filesBlock(docs, 'Files')
        : \`<div class="drive-empty"><strong>This folder is empty</strong><p>Files shared by management will appear here.</p></div>\`;`,
`      const subs = childrenOf(state.folder);
      const subHtml = subs.length
        ? \`<section class="drive-section" aria-label="Folders"><h2>Folders</h2><div class="drive-folders">\${subs.map(folderCard).join('')}</div></section>\`
        : '';
      const docs = sortDocs(docsIn(state.folder));
      const emptyHtml = \`<div class="drive-empty"><strong>This folder is empty</strong><p>Files shared by management will appear here.</p></div>\`;
      html = subHtml + (docs.length ? filesBlock(docs, 'Files') : (subs.length ? '' : emptyHtml));`, 'folder view');

js = swap(js, '    bodyEl.innerHTML = html;\n', '    bodyEl.innerHTML = html;\n    renderTree();\n', 'renderTree call');

js = swap(js, `  crumbsEl.addEventListener('click', event => {
    if (event.target.closest('[data-nav="root"]')) { state.folder = null; clearSearch(); }
  });`, `  crumbsEl.addEventListener('click', event => {
    if (event.target.closest('[data-nav="root"]')) { state.folder = null; clearSearch(); return; }
    const crumb = event.target.closest('[data-crumb-folder]');
    if (crumb) { state.folder = crumb.dataset.crumbFolder; state.selectedId = null; clearSearch(); }
  });

  treeEl?.addEventListener('click', event => {
    const toggle = event.target.closest('[data-tree-toggle]');
    if (toggle) {
      const id = toggle.dataset.treeToggle;
      if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
      renderTree();
      return;
    }
    const folder = event.target.closest('[data-tree-folder]');
    const root = event.target.closest('[data-tree-root]');
    if (!folder && !root) return;
    state.folder = folder ? folder.dataset.treeFolder : null;
    state.selectedId = null;
    clearSearch();
  });`, 'crumb handler');
write('resident/documents.js', js);

/* ---------- html ---------- */
let html = read('resident/documents.html');
html = html.replace(/(\s*)<nav class="drive-crumbs" id="drive-crumbs" aria-label="Folder path"><\/nav>\r?\n\s*<div id="drive-body"><\/div>/,
  '$1<div class="drive-layout">$1 <aside class="drive-tree" id="drive-tree" aria-label="Folder tree"></aside>$1 <div class="drive-main">$1  <nav class="drive-crumbs" id="drive-crumbs" aria-label="Folder path"></nav>$1  <div id="drive-body"></div>$1 </div>$1</div>');
if (!html.includes('drive-layout')) throw new Error('html not patched');
html = html.replace('documents.js?v=2', 'documents.js?v=3').replace('documents.css?v=2', 'documents.css?v=3');
write('resident/documents.html', html);

/* ---------- css ---------- */
let css = read('resident/documents.css');
css += `

/* Folder tree */
.drive-layout { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 20px; align-items: start; border-top: 1px solid var(--home-line); padding-top: 16px; }
.drive-main { min-width: 0; }
.drive-layout .drive-crumbs { border-top: 0; padding-top: 0; }
.drive-tree { position: sticky; top: 16px; max-height: calc(100dvh - 48px); overflow: auto; padding: 4px 8px 4px 0; border-right: 1px solid var(--home-line); scrollbar-width: thin; scrollbar-color: var(--home-line) transparent; }
.drive-tree ul { list-style: none; margin: 0; padding: 0; }
.drive-tree-row { display: flex; align-items: center; gap: 2px; padding-left: calc(var(--depth, 0) * 16px); border-radius: 10px; }
.drive-tree-row:hover { background: var(--home-hover); }
.drive-tree-row.current { background: var(--home-icon-tint); }
.drive-tree-toggle, .drive-tree-spacer { display: grid; place-items: center; flex: 0 0 24px; width: 24px; height: 32px; }
.drive-tree-toggle { padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--home-muted); cursor: pointer; }
.drive-tree-toggle:hover { color: var(--home-ink); }
.drive-tree-toggle svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; transition: transform 150ms ease; }
.drive-tree-toggle.open svg { transform: rotate(90deg); }
.drive-tree-item { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; min-height: 34px; padding: 0 8px 0 2px; border: 0; background: transparent; color: var(--home-ink); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
.drive-tree-row.current .drive-tree-item { font-weight: 650; }
.drive-tree-item svg { width: 18px; height: 18px; flex-shrink: 0; color: var(--home-muted); }
.drive-tree-row.current .drive-tree-item svg { color: var(--home-action); }
.drive-tree-item span { min-width: 0; overflow-wrap: anywhere; }
.drive-tree :is(button):focus-visible { outline: 2px solid var(--home-action); outline-offset: -2px; }

@media (max-width: 900px) {
  .drive-layout { grid-template-columns: minmax(0, 1fr); }
  .drive-tree { display: none; }
}
`;
write('resident/documents.css', css);
console.log('patched');

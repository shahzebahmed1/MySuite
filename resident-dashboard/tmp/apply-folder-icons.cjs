const fs = require('fs');
let js = fs.readFileSync('resident/documents.js', 'utf8');
const swap = (from, to) => { if (!js.includes(from)) throw new Error('Missing: ' + from.slice(0, 50)); js = js.replace(from, () => to); };

const start = js.indexOf("    folder: '<svg");
const end = js.indexOf('\n', start);
js = js.slice(0, start)
  + `    folder: '<img src="../assets/icons/folder-closed.png" alt="" width="48" height="48" draggable="false">',\n`
  + `    folderOpen: '<img src="../assets/icons/folder-open.png" alt="" width="48" height="48" draggable="false">',`
  + js.slice(end);

swap('<button type="button" class="drive-tree-item" role="treeitem" data-tree-root${rootCurrent ? \' aria-current="page"\' : \'\'}>${ICONS.folder}',
     '<button type="button" class="drive-tree-item" role="treeitem" data-tree-root${rootCurrent ? \' aria-current="page"\' : \'\'}>${ICONS.folderOpen}');
swap("${current ? ' aria-current=\"page\"' : ''}>${ICONS.folder}<span>${esc(f.label)}</span>",
     "${current ? ' aria-current=\"page\"' : ''}>${kids.length && open ? ICONS.folderOpen : ICONS.folder}<span>${esc(f.label)}</span>");
fs.writeFileSync('resident/documents.js', js, 'utf8');

let css = fs.readFileSync('resident/documents.css', 'utf8');
const cswap = (from, to) => { if (!css.includes(from)) throw new Error('Missing css: ' + from.slice(0, 40)); css = css.replace(from, () => to); };
cswap('.drive-folder-icon { display: grid; place-items: center; width: 28px; height: 28px; color: var(--home-muted); flex-shrink: 0; }\n.drive-folder-icon svg { width: 26px; height: 26px; }',
      '.drive-folder-icon { display: grid; place-items: center; width: 32px; height: 32px; flex-shrink: 0; }\n.drive-folder-icon img { width: 36px; height: 36px; display: block; }');
cswap('.drive-tree-item svg { width: 18px; height: 18px; flex-shrink: 0; color: var(--home-muted); }\n.drive-tree-row.current .drive-tree-item svg { color: var(--home-action); }',
      '.drive-tree-item img { width: 24px; height: 24px; flex-shrink: 0; display: block; user-select: none; }');
fs.writeFileSync('resident/documents.css', css, 'utf8');

let html = fs.readFileSync('resident/documents.html', 'utf8');
html = html.replace('documents.js?v=3', 'documents.js?v=4').replace('documents.css?v=3', 'documents.css?v=4');
fs.writeFileSync('resident/documents.html', html, 'utf8');
console.log('ok');

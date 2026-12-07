const fs = require('fs');
let css = fs.readFileSync('resident/documents.css', 'utf8');
css += `
/* Tree root: reads as a quiet heading until selected, then as a pill like the rest. */
.drive-tree-item { line-height: 1.3; padding-top: 6px; padding-bottom: 6px; }
.drive-tree-row.root { margin-bottom: 6px; }
.drive-tree-row.root .drive-tree-item { padding: 8px 14px; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; color: var(--home-muted); transition: color 150ms ease; }
.drive-tree-row.root:hover .drive-tree-item { color: var(--home-ink); }
.drive-tree-row.root.current .drive-tree-item { color: var(--home-ink); }
.drive-tree-row.root:not(.current):hover { background: var(--home-hover); }
`;
fs.writeFileSync('resident/documents.css', css, 'utf8');
let html = fs.readFileSync('resident/documents.html', 'utf8');
html = html.replace('documents.css?v=5', 'documents.css?v=6');
fs.writeFileSync('resident/documents.html', html, 'utf8');
console.log('ok');

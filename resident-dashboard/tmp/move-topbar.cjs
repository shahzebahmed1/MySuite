const fs = require('fs');

/* ---------- js: search icon joins the account cluster on subpages ---------- */
let js = fs.readFileSync('resident/home-topbar.js', 'utf8');
const oldLine = 'bar.innerHTML = `${searchIconHtml}${accountHtml}<div class="topbar-page-copy"><h1></h1><p class="topbar-page-note" hidden></p></div>${searchPopover}`;';
if (!js.includes(oldLine)) throw new Error('subpage innerHTML not found');
js = js.replace(oldLine, () => 'const searchButtonHtml = \'<button type="button" class="topbar-icon" data-topbar="search" aria-label="Search" title="Search" aria-expanded="false" aria-controls="home-topbar-search"><i data-icon="search"></i></button>\';\n    const pageAccountHtml = accountHtml.replace(\'<div class="home-topbar-account">\', () => \'<div class="home-topbar-account">\' + searchButtonHtml);\n    bar.innerHTML = `<div class="topbar-page-copy"><h1></h1><p class="topbar-page-note" hidden></p></div>${pageAccountHtml}${searchPopover}`;');
fs.writeFileSync('resident/home-topbar.js', js, 'utf8');

/* ---------- css: title block and controls share the first row ---------- */
let css = fs.readFileSync('resident/home-topbar.css', 'utf8');
css += `
/* Subpages: title and note on the left, search/notifications/settings/profile on the right, one row. */
.home-topbar.is-page-header { align-items:start; margin-bottom:20px; row-gap:0; }
.home-topbar.is-page-header .topbar-page-copy { grid-column:1; grid-row:1; }
.home-topbar.is-page-header .home-topbar-account { grid-column:2; grid-row:1; align-self:start; }
.home-topbar.is-page-header .topbar-popover { left:auto; right:0; }
`;
fs.writeFileSync('resident/home-topbar.css', css, 'utf8');

/* ---------- html: bump cache keys on every resident page ---------- */
let bumped = 0;
for (const name of fs.readdirSync('resident').filter(n => n.endsWith('.html'))) {
  const p = 'resident/' + name;
  const before = fs.readFileSync(p, 'utf8');
  const after = before
    .replace('home-topbar.css?v=title-align-1', 'home-topbar.css?v=title-up-1')
    .replace('home-topbar.js?v=events-page-1', 'home-topbar.js?v=title-up-1');
  if (after !== before) { fs.writeFileSync(p, after, 'utf8'); bumped += 1; }
}
console.log('ok, pages bumped:', bumped);

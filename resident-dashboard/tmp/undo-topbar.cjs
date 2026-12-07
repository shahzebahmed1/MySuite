const fs = require('fs');

/* js: restore the original subpage markup (search icon on the left, title row below) */
let js = fs.readFileSync('resident/home-topbar.js', 'utf8');
const start = js.indexOf("const searchButtonHtml = ");
const endMarker = '${pageAccountHtml}${searchPopover}`;';
const end = js.indexOf(endMarker);
if (start < 0 || end < 0) throw new Error('new topbar markup not found');
js = js.slice(0, start)
  + 'bar.innerHTML = `${searchIconHtml}${accountHtml}<div class="topbar-page-copy"><h1></h1><p class="topbar-page-note" hidden></p></div>${searchPopover}`;'
  + js.slice(end + endMarker.length);
fs.writeFileSync('resident/home-topbar.js', js, 'utf8');

/* css: drop the two appended blocks */
let css = fs.readFileSync('resident/home-topbar.css', 'utf8');
const cut = css.indexOf('/* Subpages: title and note on the left');
if (cut < 0) throw new Error('appended css not found');
css = css.slice(0, cut).replace(/\s+$/, '') + '\n';
fs.writeFileSync('resident/home-topbar.css', css, 'utf8');

/* html: fresh cache keys so browsers drop the changed files */
let n = 0;
for (const name of fs.readdirSync('resident').filter(f => f.endsWith('.html'))) {
  const p = 'resident/' + name;
  const a = fs.readFileSync(p, 'utf8');
  const b = a
    .replace('home-topbar.css?v=title-up-2', 'home-topbar.css?v=title-align-2')
    .replace('home-topbar.js?v=title-up-1', 'home-topbar.js?v=events-page-2');
  if (a !== b) { fs.writeFileSync(p, b, 'utf8'); n += 1; }
}
console.log('reverted, pages updated:', n);

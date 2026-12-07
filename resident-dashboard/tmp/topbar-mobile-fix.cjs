const fs = require('fs');
let css = fs.readFileSync('resident/home-topbar.css', 'utf8');
css += `@media (max-width: 700px) {
  .home-topbar.is-page-header { row-gap:14px; }
  .home-topbar.is-page-header .home-topbar-account { grid-column:1 / -1; grid-row:1; justify-self:end; }
  .home-topbar.is-page-header .topbar-page-copy { grid-column:1 / -1; grid-row:2; }
}
`;
fs.writeFileSync('resident/home-topbar.css', css, 'utf8');
let n = 0;
for (const name of fs.readdirSync('resident').filter(f => f.endsWith('.html'))) {
  const p = 'resident/' + name;
  const a = fs.readFileSync(p, 'utf8');
  const b = a.replace('home-topbar.css?v=title-up-1', 'home-topbar.css?v=title-up-2');
  if (a !== b) { fs.writeFileSync(p, b, 'utf8'); n += 1; }
}
console.log('ok', n);

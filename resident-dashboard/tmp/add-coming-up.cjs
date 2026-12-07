const fs = require('fs');

/* ---------- html ---------- */
let html = fs.readFileSync('resident/events.html', 'utf8');
const startMarker = /(\s*)<section class="page-panel events-calendar-card" aria-label="Events">/;
const endMarker = /(<\/section>)(\r?\n)(\s*)<\/div>(\r?\n)(\s*)<footer class="page-footer">/;
if (!startMarker.test(html) || !endMarker.test(html)) throw new Error('events.html markers missing');
html = html.replace(startMarker, '$1<div class="events-body">$1 <section class="page-panel events-calendar-card" aria-label="Events">');
html = html.replace(endMarker, '$1$2     <aside class="page-panel events-coming-up" aria-labelledby="events-coming-up-title">$2      <h2 id="events-coming-up-title">Coming up</h2>$2      <ul class="events-coming-list" id="events-coming-list"></ul>$2     </aside>$2     </div>$2$3</div>$4$5<footer class="page-footer">');
html = html.replace(/events-page\.js\?v=[^"]*/, 'events-page.js?v=coming-up-1').replace(/events\.css\?v=[^"]*/, 'events.css?v=coming-up-1');
fs.writeFileSync('resident/events.html', html, 'utf8');

/* ---------- js ---------- */
let js = fs.readFileSync('resident/events-page.js', 'utf8');
const anchor = 'function syncUrl() {';
if (!js.includes(anchor)) throw new Error('events-page.js anchor missing');
js = js.replace(anchor, `/* "Coming up" side panel: the next events from now, independent of the calendar range. */
function comingUpWhen(date) {
  const startOfDay = value => { const d = new Date(value); d.setHours(0, 0, 0, 0); return d; };
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);
  const time = formatClock(date);
  let day;
  if (days === 0) day = 'Today';
  else if (days === 1) day = 'Tomorrow';
  else if (days > 1 && days < 7) day = date.toLocaleDateString('en-CA', { weekday: 'long' });
  else day = date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  return [day, time].filter(Boolean).join(' · ');
}

function renderComingUp() {
  const list = document.querySelector('#events-coming-list');
  if (!list) return;
  const now = new Date();
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const items = sortEventsSoonestFirst(
    getBuildingEvents().filter(item => new Date(item.eventDate) >= startToday)
  ).slice(0, 5);
  if (!items.length) {
    list.innerHTML = '<li class="events-coming-empty">No upcoming events right now.</li>';
    return;
  }
  list.innerHTML = items.map(item => {
    const date = new Date(item.eventDate);
    const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    return \`<li>
      <button type="button" class="events-coming-item" data-event="\${escapeAnnouncementHtml(item.id)}">
        <span class="events-coming-date" aria-hidden="true"><span>\${month}</span><strong>\${date.getDate()}</strong></span>
        <span class="events-coming-copy">
          <strong>\${escapeAnnouncementHtml(item.title)}</strong>
          <small>\${escapeAnnouncementHtml(comingUpWhen(date))}</small>
        </span>
      </button>
    </li>\`;
  }).join('');
}

function syncUrl() {`);
js = js.replace('function renderEventsPage() {\n', 'function renderEventsPage() {\n  renderComingUp();\n');
fs.writeFileSync('resident/events-page.js', js, 'utf8');

/* ---------- css ---------- */
let css = fs.readFileSync('resident/events.css', 'utf8');
css += `

/* Coming up: next events beside the calendar. */
.events-body { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.events-coming-up { position: sticky; top: 16px; padding: 20px 18px; }
body.sidebar-merge .events-coming-up h2 { margin: 0 0 14px; font-size: 20px; }
.events-coming-list { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.events-coming-item { display: grid; grid-template-columns: 48px minmax(0, 1fr); align-items: center; gap: 14px; width: 100%; padding: 8px; border: 0; border-radius: 14px; background: transparent; color: var(--home-ink); font: inherit; text-align: left; cursor: pointer; transition: background-color 150ms ease; }
.events-coming-item:hover { background: var(--home-icon-tint); }
.events-coming-item:focus-visible { outline: 2px solid var(--home-action); outline-offset: 2px; }
.events-coming-date { display: grid; place-items: center; align-content: center; gap: 1px; width: 48px; height: 52px; border-radius: 12px; background: #eaf0fb; color: #375478; }
.events-coming-date span { font-size: 10px; font-weight: 650; letter-spacing: 0.06em; line-height: 1; }
.events-coming-date strong { font-size: 18px; font-weight: 650; line-height: 1.1; font-variant-numeric: tabular-nums; }
.events-coming-copy { display: grid; gap: 2px; min-width: 0; }
.events-coming-copy strong { font-size: 14px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.events-coming-copy small { color: var(--home-muted); font-size: 12px; line-height: 1.4; font-variant-numeric: tabular-nums; }
.events-coming-empty { padding: 8px; color: var(--home-muted); font-size: 14px; }
html[data-home-mode="dark"] .events-coming-date { background: #22334a; color: #a8c6ef; }
@media (max-width: 1250px) {
  .events-body { grid-template-columns: minmax(0, 1fr); }
  .events-coming-up { position: static; }
}
`;
fs.writeFileSync('resident/events.css', css, 'utf8');
console.log('ok');

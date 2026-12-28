function recordsOf(kind) {
  return portal.items.filter((e) => e.kind === kind);
}
function htmlSafe(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
async function sendAction(action, fields = {}, url = '/api/action') {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Member': portal.me.id },
    body: JSON.stringify({ ...fields, action }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to save changes.');
  return data;
}
function encodeFiles(files) {
  return Promise.all(
    [...files]
      .filter((f) => f.size)
      .map(
        (f) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: f.name, bytes: reader.result.split(',')[1] });
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(f);
          }),
      ),
  );
}
function trackView(kind, id) {
  sendAction('view', { kind, id }).catch(() => {});
}
document.addEventListener('DOMContentLoaded', () => {
  const { me, page, properties } = portal;
  const bar = document.querySelector('.home-topbar-account');
  const bell = bar?.querySelector('[data-action="notifications"]');
  const logout = '<form method="post" action="/logout"><button class="ms-button">Log out</button></form>';
  const propertyOptions = properties
    .map((p) => `<option value="${p.id}" ${p.id === me.id ? 'selected' : ''}>${htmlSafe(p.name)}</option>`)
    .join('');
  if (properties.length > 1)
    document
      .querySelector('.sidebar nav')
      .insertAdjacentHTML(
        'afterbegin',
        `<select aria-label="Property" class="ms-property">${propertyOptions}</select>`,
      );
  document.addEventListener('change', async (e) => {
    if (!e.target.matches('.ms-property')) return;
    try {
      await sendAction('switch', { id: e.target.value }, '/api/property');
      location.assign('./');
    } catch (err) {
      alert(err.message);
    }
  });
  const notices = recordsOf('notification');
  bell?.classList.toggle(
    'ms-unread',
    notices.some((n) => n.status !== 'read'),
  );
  document.addEventListener(
    'click',
    async (e) => {
      const button = e.target.closest(
        '[data-action="notifications"],[data-action="settings"],.topbar-profile',
      );
      if (!button) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (button === bell) {
        openModal(
          'Notifications',
          `<div class="suite-ui">${notices.map((n) => `<div class="ms-line"><span>${htmlSafe(n.title)}</span>${n.status !== 'read' ? `<button data-read="${n.id}">Mark read</button>` : ''}</div>`).join('') || 'You’re all caught up.'}</div>`,
        );
        document.querySelectorAll('[data-read]').forEach(
          (b) =>
            (b.onclick = async () => {
              try {
                await sendAction('read', { id: b.dataset.read });
                notices.find((n) => n.id === b.dataset.read).status = 'read';
                b.remove();
                bell.classList.toggle(
                  'ms-unread',
                  notices.some((n) => n.status !== 'read'),
                );
              } catch (err) {
                alert(err.message);
              }
            }),
        );
      } else
        openModal(
          'MySuite',
          `<div class="suite-ui"><h3>${htmlSafe(me.name)}</h3><p>${me.title} · ${htmlSafe(portal.building.name)}</p><div class="ms-actions"><a href="my-account.html">My Account</a>${logout}</div></div>`,
        );
    },
    true,
  );
  if (me.role === 'board' && page === 'home') {
    document
      .querySelector('main footer')
      ?.insertAdjacentHTML(
        'beforebegin',
        `<section class="suite-ui ms-board"><h2>Board business</h2><div class="ms-actions"><a href="governance.html">${recordsOf('approval').filter((a) => a.status === 'open').length} pending approvals</a><a href="daily-log.html">Activity Log</a><a href="analytics.html">Analytics →</a></div></section>`,
      );
    if (me.boardManager)
      document
        .querySelector('.ms-board .ms-actions')
        ?.insertAdjacentHTML(
          'afterbegin',
          '<a href="operations.html">Property Operations</a><a href="management.html">Property &amp; People</a>',
        );
  }
  if (me.role !== 'board')
    document.querySelectorAll('[data-toggle-board-badge]').forEach((el) => {
      for (const a of ['data-toggle-board-badge', 'role', 'tabindex', 'aria-pressed', 'title', 'aria-label'])
        el.removeAttribute(a);
    });
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});

// Keep idle queues up to date without interrupting form entry or open details.
(() => {
  let dirty = false,
    notified = false;
  document.addEventListener('input', () => {
    dirty = true;
  });
  async function refresh() {
    if (document.hidden) return;
    try {
      const res = await fetch('/api/revision');
      if (res.status === 401) {
        location.replace('/login');
        return;
      }
      if (!res.ok) return;
      const { member, version, boardManager } = await res.json();
      if (member !== portal.me.id || (portal.me.boardManager && !boardManager)) {
        location.replace('./');
        return;
      }
      if (version === portal.version || notified) return;
      if (
        !dirty &&
        !document.querySelector('details[open],dialog[open],form[aria-busy=true]') &&
        [
          'home',
          'daily-log',
          'service-requests',
          'packages',
          'long-term-absence',
          'announcements',
          'visitors',
          'operations',
        ].includes(portal.page)
      ) {
        location.reload();
        return;
      }
      notified = true;
      const button = document.createElement('button');
      button.className = 'ms-button ms-refresh';
      button.textContent = 'Updates available. Refresh';
      button.onclick = () => location.reload();
      document.body.append(button);
    } catch {
      /* Retry after a temporary connection failure. */
    }
  }
  setInterval(refresh, 12000);
  document.addEventListener('visibilitychange', refresh);
})();

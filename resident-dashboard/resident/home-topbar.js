(() => {
  if (document.documentElement.dataset.dashboardShell !== 'monochrome') return;
  const main = document.querySelector('main');
  if (!main || main.querySelector('.home-topbar')) return;

  const isHome = /(?:^|\/)(?:index\.html)?$/.test(location.pathname.replace(/\/+$/, '/') || '/');
  const useSearchField = isHome || document.body.hasAttribute('data-topbar-search');
  const bar = document.createElement('div');
  bar.className = 'home-topbar';
  bar.setAttribute('aria-label', 'Dashboard shortcuts');

  const searchIconHtml = `<div class="home-topbar-actions">
    <button type="button" class="topbar-icon" data-topbar="search" aria-label="Search" title="Search" aria-expanded="false" aria-controls="home-topbar-search"><i data-icon="search"></i></button>
  </div>`;

  const searchBubbleHtml = `<div class="home-topbar-actions">
    <label class="topbar-search-field" for="home-topbar-query">
      <button type="button" class="topbar-icon" data-topbar="search" aria-label="Search the portal" aria-expanded="false" aria-controls="home-topbar-search"><i data-icon="search"></i></button>
      <input id="home-topbar-query" type="search" placeholder="Search your building..." autocomplete="off" aria-label="Search your building" aria-controls="home-topbar-search">
    </label>
  </div>`;

  const accountHtml = `<div class="home-topbar-account">
    <button type="button" class="topbar-icon" data-action="notifications" aria-label="Notifications" title="Notifications"><i data-icon="bell"></i></button>
    <button type="button" class="topbar-icon" data-action="settings" aria-label="Settings" title="Settings"><i data-icon="settings"></i></button>
    <button type="button" class="topbar-profile" data-avatar-cycle aria-label="Account menu">
      <span class="topbar-avatar"></span>
      <span class="topbar-profile-copy"><strong></strong><small>Resident</small></span>
      <i data-icon="chevron"></i>
    </button>
  </div>`;

  const searchPopover = useSearchField
    ? `<section class="topbar-popover topbar-popover-search" id="home-topbar-search" hidden aria-label="Portal search"><strong>Find a page</strong><div class="topbar-search-results"></div></section>`
    : `<section class="topbar-popover topbar-popover-search" id="home-topbar-search" hidden aria-label="Portal search">
    <label class="topbar-search-inline" for="home-topbar-query">
      <i data-icon="search"></i>
      <input id="home-topbar-query" type="search" placeholder="Search your building…" autocomplete="off" aria-label="Search your building">
    </label>
    <div class="topbar-search-results"></div>
  </section>`;

  if (isHome) {
    bar.innerHTML = `<div class="topbar-heading"><h1></h1></div>
      ${searchBubbleHtml}
      ${accountHtml}
      ${searchPopover}`;
  } else {
    bar.classList.add('is-page-header');
    bar.innerHTML = `${useSearchField ? searchBubbleHtml : searchIconHtml}${accountHtml}<div class="topbar-page-copy"><h1></h1><p class="topbar-page-note" hidden></p></div>${searchPopover}`;
  }

  main.prepend(bar);
  if (isHome) document.body.setAttribute('data-home-title-in-topbar', '');
  else document.body.setAttribute('data-page-title-in-topbar', '');

  const account = typeof getCurrentResident === 'function' ? getCurrentResident() : null;
  const name = account?.name || 'Maria Santos';
  const role = account?.title || 'Resident';
  const initials = (account?.initials || name.split(/\s+/).map(part => part[0]).slice(0, 2).join('')).toUpperCase();
  bar.querySelector('.topbar-profile-copy strong').textContent = name;
  bar.querySelector('.topbar-profile-copy small').textContent = role;
  bar.querySelector('.topbar-avatar').textContent = initials;

  if (isHome) {
    bar.querySelector('.topbar-heading h1').textContent = `Welcome home, ${name.split(/\s+/)[0]}`;
  } else if (document.body.hasAttribute('data-hide-page-copy')) {
    bar.querySelector('.topbar-page-copy')?.remove();
    main.querySelector('.page-header')?.remove();
  } else {
    const pageHeader = main.querySelector('.page-header');
    const sourceTitle = pageHeader?.querySelector('h1') || main.querySelector('.page-shell h1');
    const sourceNote = pageHeader?.querySelector('.welcome-note');
    const titleEl = bar.querySelector('.topbar-page-copy h1');
    const noteEl = bar.querySelector('.topbar-page-note');
    const title = (sourceTitle?.textContent || document.title.replace(/^MySuite\s*[—–-]\s*/, '') || 'MySuite').trim();
    titleEl.textContent = title;
    if (sourceNote?.textContent.trim()) {
      noteEl.textContent = sourceNote.textContent.trim();
      noteEl.hidden = false;
    }
    if (pageHeader) pageHeader.hidden = true;
    else if (sourceTitle) sourceTitle.hidden = true;
  }

  if (typeof renderIcons === 'function') renderIcons(bar);

  const pages = [
    ['Home', './'],
    ['My Account', 'my-account.html'],
    ['Payments', 'payments.html'],
    ['Documents', 'documents.html'],
    ['Contact directory', 'contact-directory.html'],
    ['Packages', 'packages.html'],
    ['Activity Log', 'daily-log.html'],
    ['Amenity Bookings', 'amenities.html'],
    ['Long-Term Absence', 'long-term-absence.html'],
    ['Service Requests', 'service-requests.html'],
    ['Community Updates', 'announcements.html'],
    ['Events', 'events.html']
  ];
  const input = bar.querySelector('#home-topbar-query');
  const results = bar.querySelector('.topbar-search-results');

  function search() {
    results.replaceChildren();
    const matches = pages.filter(([label]) => label.toLowerCase().includes(input.value.trim().toLowerCase()));
    for (const [label, url] of matches) {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      results.append(link);
    }
    if (!matches.length) results.textContent = 'No matching pages.';
  }

  function close() {
    const panel = bar.querySelector('#home-topbar-search');
    const button = bar.querySelector('[data-topbar="search"]');
    if (panel) panel.hidden = true;
    button?.setAttribute('aria-expanded', 'false');
  }

  function openSearch() {
    const panel = bar.querySelector('#home-topbar-search');
    const button = bar.querySelector('[data-topbar="search"]');
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    search();
    input.focus();
  }

  if (isHome) {
    input.addEventListener('input', () => { search(); openSearch(); });
    input.addEventListener('focus', openSearch);
    search();
  } else {
    input.addEventListener('input', search);
  }

  bar.addEventListener('click', event => {
    const button = event.target.closest('[data-topbar="search"]');
    if (!button) return;
    const panel = bar.querySelector('#home-topbar-search');
    if (panel.hidden) openSearch();
    else if (!isHome) close();
    else input.focus();
  });

  document.addEventListener('click', event => { if (!bar.contains(event.target)) close(); });
  bar.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      close();
      if (isHome) input.blur();
      else bar.querySelector('[data-topbar="search"]')?.focus();
    }
  });
})();

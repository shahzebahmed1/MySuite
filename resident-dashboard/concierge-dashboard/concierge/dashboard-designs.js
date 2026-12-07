/* MySuite — Sidebar toggle & 4 dashboard design options.
   Requires: app.js, home-priority.js, shared/icons.js */

(() => {
  const HERO_PILLS_KEY = 'mysuite-home-hero-pills-v1';
  const HERO_PILLS_VALID = ['welcome', 'fobs', 'parking', 'storage'];

  function getHeroPills() {
    const saved = readSaved(HERO_PILLS_KEY, []);
    if (!Array.isArray(saved)) return new Set();
    return new Set(saved.filter(k => HERO_PILLS_VALID.includes(k)));
  }

  function toggleHeroPill(el) {
    const key = el?.dataset?.heroPill;
    if (!HERO_PILLS_VALID.includes(key)) return;
    const pills = getHeroPills();
    const next = !pills.has(key);
    if (next) pills.add(key);
    else pills.delete(key);
    save(HERO_PILLS_KEY, [...pills]);
    el.classList.toggle('is-pill', next);
    el.setAttribute('aria-pressed', String(next));
  }

  const briefSection = document.querySelector('.home-brief');
  const altContainer = document.querySelector('#alt-dashboard');
  if (!briefSection || !altContainer) return;

  const HERO_DIVIDER_KEY = 'mysuite-home-hero-divider-v1';

  function isHeroDividerVisible() {
    return readSaved(HERO_DIVIDER_KEY, true) !== false;
  }

  altContainer.addEventListener('click', event => {
    const dividerEl = event.target.closest('[data-hero-divider]');
    if (dividerEl) {
      const next = !isHeroDividerVisible();
      save(HERO_DIVIDER_KEY, next);
      dividerEl.classList.toggle('is-hidden', !next);
      dividerEl.setAttribute('aria-pressed', String(next));
      return;
    }
    const pillEl = event.target.closest('[data-hero-pill]');
    if (pillEl) toggleHeroPill(pillEl);
  });

  altContainer.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const pillEl = event.target.closest('[data-hero-pill]');
    if (!pillEl) return;
    event.preventDefault();
    toggleHeroPill(pillEl);
  });

  const esc = value => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function getDesign() {
    const saved = readSaved(STORAGE_KEY, 'option1');
    return VALID.includes(saved) ? saved : 'option1';
  }

  function formatMoney(cents) {
    if (typeof homeBriefMoney === 'function') return homeBriefMoney(cents);
    return `$${(Number(cents || 0) / 100).toFixed(2)}`;
  }

  function shortDate(iso) {
    if (typeof homeBriefShortDate === 'function') return homeBriefShortDate(iso);
    return String(iso || '');
  }

  function getDashboardData() {
    const allNotices = typeof homeAnnouncements === 'function' ? homeAnnouncements() : [];
    const updates = allNotices.filter(item => item.type !== 'event');
    const events = allNotices.filter(item => item.type === 'event');
    const nextPayment = null;
    const bookings = typeof residentBookings === 'function' ? residentBookings() : [];
    const requests = (typeof forResidentSuite === 'function' && typeof sortMaintenanceNewestFirst === 'function' && typeof getMaintenance === 'function')
      ? forResidentSuite(sortMaintenanceNewestFirst(getMaintenance()))
      : [];
    const violations = typeof homeViolations === 'function' ? homeViolations() : [];
    const resident = typeof getCurrentConcierge === 'function' ? getCurrentConcierge() : null;
    const suite = resident?.suite || '101';
    const fobs = (typeof MOCK_DATA !== 'undefined' && Array.isArray(MOCK_DATA.activeFobs))
      ? MOCK_DATA.activeFobs.map(f => `Fob #${f}`).join(', ')
      : 'Fob #1483, Fob #2948';
    const parking = (typeof MOCK_DATA !== 'undefined' && MOCK_DATA.suiteDetails?.parking) || 'P2 · Stall 114';
    const storage = (typeof MOCK_DATA !== 'undefined' && MOCK_DATA.suiteDetails?.storage) || 'Locker 2B';

    return { updates, events, nextPayment, bookings, requests, violations, suite, fobs, parking, storage };
  }

  function renderNoticeRow(item) {
    const meta = item.type === 'event' && item.eventWhen
      ? item.eventWhen
      : [item.category, typeof homeBriefAge === 'function' ? homeBriefAge(item.postedAt) : ''].filter(Boolean).join(' · ');
    return `<li>
      <button class="alt-row" type="button" data-announcement="${esc(item.id)}">
        <span class="alt-row-copy">
          <strong>${esc(item.title)}</strong>
          <span>${esc(item.summary || item.body || '')}</span>
          <em>${esc(meta)}</em>
        </span>
        <i data-icon="chevron"></i>
      </button>
    </li>`;
  }

  function renderRequestRow(req) {
    const done = req.status === 'completed';
    const pillClass = done ? 'is-done' : 'is-needs';
    const label = done ? 'Completed' : req.status === 'in-progress' ? 'In progress' : 'Pending';
    return `<li>
      <button class="alt-row" type="button" data-request="${esc(req.id)}">
        <span class="alt-row-copy">
          <strong>${esc(req.title || req.category || 'Service request')}</strong>
          <span>${esc(req.note || '')}</span>
          <em>Suite ${esc(req.suite || '101')}</em>
        </span>
        <span class="home-pill ${pillClass}">${esc(label)}</span>
      </button>
    </li>`;
  }

  function renderViolationRow(item) {
    const state = typeof homeViolationState === 'function'
      ? homeViolationState(item.status)
      : { tone: 'needs', label: item.status || 'Open' };
    const meta = [
      item.reference,
      shortDate(item.issuedOn),
      item.fineCents ? `${formatMoney(item.fineCents)} fine` : ''
    ].filter(Boolean).join(' · ');
    return `<li>
      <button class="alt-row" type="button" data-violation="${esc(item.id)}">
        <span class="alt-row-copy">
          <strong>${esc(item.category || 'Violation')}</strong>
          <span>${esc(item.summary || '')}</span>
          <em>${esc(meta)}</em>
        </span>
        <span class="home-pill is-${esc(state.tone)}">${esc(state.label)}</span>
      </button>
    </li>`;
  }

  function renderBookingRow(entry) {
    const row = entry?.row || entry;
    const status = entry?.status || { label: 'Upcoming', pill: 'pending-badge' };
    const when = typeof formatScheduleWhen === 'function' ? formatScheduleWhen(row) : (row.date || '');
    const endLabel = entry?.end && typeof formatBookingClock === 'function' ? ` · Ends at ${formatBookingClock(entry.end)}` : '';
    const pillClass = status.pill === 'active-badge' ? 'is-done' : status.pill === 'soon-badge' ? 'is-needs' : 'is-progress';
    return `<li>
      <a class="alt-row" href="amenities.html#mine">
        <span class="alt-row-copy">
          <strong>${esc(row.amenity || 'Booking')}</strong>
          <span>${esc(when + endLabel)}</span>
        </span>
        <span class="home-pill ${pillClass}">${esc(status.label)}</span>
      </a>
    </li>`;
  }

  /* Option 2: Suite Hero + 2x2 Grid */
  function renderOption2(d) {
    const payLabel = d.nextPayment ? formatMoney(d.nextPayment.amountCents) : '$0.00';
    const paySub = d.nextPayment ? `Due ${shortDate(d.nextPayment.dueDate)}` : 'Paid in full';
    const resident = typeof getCurrentConcierge === 'function' ? getCurrentConcierge() : null;
    const firstName = (resident?.name || 'Shahzeb').split(/\s+/)[0];
    const isSplitShop = document.body.dataset.shopPlacement === 'split';
    const isFullHero = document.body.dataset.heroWidth === 'full';
    const updatesCard = `
        <section class="alt-card">
          <div class="alt-head"><h2>Community Updates</h2><a class="alt-link" href="announcements.html">View All <i data-icon="chevron"></i></a></div>
          <ul class="alt-list">${d.updates.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
        </section>`;
    const scheduleItems = [
      ...d.events.map(event => ({ kind:'Event', event, date:new Date(event.eventDate || event.postedAt).getTime() })),
      ...d.bookings.map(booking => ({ kind:'Amenity Booking', booking, date:new Date(booking.start || booking.row?.date || booking.date).getTime() }))
    ].filter(item => item.kind !== 'Event' || !Number.isFinite(item.date) || item.date >= Date.now())
      .sort((a,b) => (Number.isFinite(a.date) ? a.date : Infinity) - (Number.isFinite(b.date) ? b.date : Infinity));
    const scheduleRows = scheduleItems.slice(0,4).map(item => {
      if (item.event) {
        const event=item.event;
        return `<li><button class="alt-row" type="button" data-announcement="${esc(event.id)}"><span class="alt-row-copy"><strong>${esc(event.title)}</strong><span>${esc(event.eventWhen || shortDate(event.eventDate))}</span></span><span class="home-pill is-progress">Event</span></button></li>`;
      }
      const row=item.booking.row || item.booking;
      const when=typeof formatScheduleWhen === 'function' ? formatScheduleWhen(row) : row.date || '';
      return `<li><a class="alt-row" href="amenities.html"><span class="alt-row-copy"><strong>${esc(row.amenity || 'Amenity Booking')}</strong><span>${esc(when)}</span><em>${esc([row.residentName, row.suite ? 'Suite '+row.suite : ''].filter(Boolean).join(' \u00b7 '))}</em></span><span class="home-pill is-progress">Amenity Booking</span></a></li>`;
    }).join('');
    const eventsAndBookings = `
      <section class="alt-card hero-span-two concierge-schedule-card">
        <div class="alt-head"><h2>Upcoming Schedule</h2><a class="alt-link" href="amenities.html">Create Booking <i data-icon="chevron"></i></a></div>
        <ul class="alt-list">${scheduleRows || '<li class="alt-empty">No upcoming events or amenity bookings.</li>'}</ul>
      </section>`;
    const requestsCard = `
        <section class="alt-card hero-span-two">
          <div class="alt-head"><h2>Maintenance Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
          <ul class="alt-list">${d.requests.slice(0, 2).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
        </section>`;
    const violationsCard = `
      <section class="alt-card${isSplitShop ? '' : ' hero-span-two'}">
        <div class="alt-head"><h2>Packages Awaiting Pickup</h2><a class="alt-link" href="packages.html">View All <i data-icon="chevron"></i></a></div>
        <ul class="alt-list">${sortPackagesNewestFirst(getPackages()).filter(p => p.status === 'pending').slice(0,3).map(p => `<li><a class="alt-row" href="packages.html"><span class="alt-row-copy"><strong>Suite ${esc(p.suite)}${p.residentName ? ' ? '+esc(p.residentName) : ''}</strong><span>${esc(p.carrier || 'Other')} ? ${esc(p.type || 'Package')}</span></span><span class="home-pill is-needs">Awaiting pickup</span></a></li>`).join('') || '<li class="alt-empty">No packages awaiting pickup.</li>'}</ul>
      </section>`;
    const bottomRightSlot = isSplitShop
      ? `<div class="hero-split-pair">
          ${violationsCard}
          <section class="alt-card hero-shop-split-card">
            <div class="alt-head"><h2>Building Shop</h2></div>
            <div class="hero-shop-split-body">
              <p>Fobs, batteries &amp; everyday supplies.</p>
              <button class="alt-btn-primary" type="button" data-action="shop">Browse Shop</button>
            </div>
          </section>
        </div>`
      : violationsCard;
    const shopBanner = `
        <section class="alt-card hero-span-full hero-shop-banner" aria-label="Building shop">
          <div class="hero-shop-banner-copy">
            <strong>Little essentials. One convenient place.</strong>
            <span>Fobs, batteries &amp; everyday supplies.</span>
          </div>
          <button class="alt-btn-primary" type="button" data-action="shop">Browse Shop</button>
        </section>`;
    const activePills = getHeroPills();
    const pillAttrs = key => {
      const on = activePills.has(key);
      return `data-hero-pill="${key}" role="button" tabindex="0" aria-pressed="${on}" class="${key === 'welcome' ? 'hero-suite-welcome' : 'hero-suite-stat'}${on ? ' is-pill' : ''}"`;
    };
    const dividerOn = isHeroDividerVisible();
    const inlineRight = `<div class="hero-inline-weather" aria-label="Local weather in Calgary, AB: -2°C, Snowing">
          <div class="hero-weather-snow" aria-hidden="true">
            <span class="snow-flake f1"></span>
            <span class="snow-flake f2"></span>
            <span class="snow-flake f3"></span>
            <span class="snow-flake f4"></span>
            <span class="snow-flake f5"></span>
          </div>
          <div class="hero-inline-weather-main">
            <svg class="hero-inline-weather-icon is-snowing" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path class="snow-cloud" d="M6.5 16h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8.2 7.5 4 4 0 0 0 6.5 16Z"/>
              <circle class="snow-dot d1" cx="8.5" cy="19" r="1.15" fill="currentColor" stroke="none"/>
              <circle class="snow-dot d2" cx="12" cy="20.5" r="1.15" fill="currentColor" stroke="none"/>
              <circle class="snow-dot d3" cx="15.5" cy="19" r="1.15" fill="currentColor" stroke="none"/>
            </svg>
            <strong class="hero-inline-weather-temp">-2&deg;C</strong>
          </div>
          <div class="hero-inline-weather-meta">
            <span class="hero-inline-weather-city">Calgary, AB</span>
            <span class="hero-inline-weather-cond">Snowing</span>
          </div>
        </div>`;
    const suiteBar = `
        <section class="hero-suite-bar has-inline-right has-inline-weather" aria-label="Concierge shift overview">
          <div class="hero-suite-main">
            <div class="hero-suite-head">
              <div class="hero-suite-title-row">
                <h1 ${pillAttrs('welcome')}>Good Morning, ${esc(firstName)}</h1>
                <span class="hero-role-badge">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <path d="m9 12 2 2 4-4"/>
                  </svg>
                  <span>Concierge</span>
                </span>
              </div>
              <time class="concierge-hero-date" datetime="${esc(conciergeToday())}">${esc(new Intl.DateTimeFormat('en-US', { timeZone:'America/Edmonton', weekday:'long', month:'long', day:'numeric' }).format(new Date()))}</time>
              <button class="hero-shop-pill" type="button" data-action="shop">Browse Shop <i data-icon="chevron"></i></button>
            </div>
          </div>
          ${inlineRight}
        </section>`;
    const activity = getConciergeActivity().entries.filter(e => e.date === conciergeToday()).sort((a,b) => b.time.localeCompare(a.time));
    const paymentCard = `
      <section class="alt-card concierge-activity-card" aria-label="Today's Activity Log">
        <div class="alt-head"><h2>Activity Log</h2><a class="alt-link" href="daily-log.html">View Log <i data-icon="chevron"></i></a></div>
        ${activity.length ? `<ul class="alt-list">${activity.slice(0,2).map(e => `<li><a class="alt-row" href="daily-log.html"><span class="alt-row-copy"><strong>${esc(e.time)}</strong><span>${esc(e.text)}</span><em>${esc(e.author)}</em></span></a></li>`).join('')}</ul>` : '<p class="alt-empty">Keep arrivals, handovers, and shift notes in one place.</p>'}
        <a class="alt-btn-primary" href="daily-log.html">Add Log Entry</a>
      </section>`;

    if (isFullHero) {
      return `
        ${suiteBar}
        ${paymentCard}
        <div class="hero-two-by-two">
          ${updatesCard}
          ${eventsAndBookings}
          ${requestsCard}
          ${bottomRightSlot}
          ${shopBanner}
        </div>`;
    }

    return `
      <div class="hero-top-split">
        ${suiteBar}
        ${paymentCard}
      </div>

      <div class="hero-two-by-two">
        ${updatesCard}
        ${eventsAndBookings}
        ${requestsCard}
        ${bottomRightSlot}
        ${shopBanner}
      </div>`;
  }

  /* Option 3: White Bubbles Shell (Fernly-inspired) */
  function renderOption3(d) {
    const payLabel = d.nextPayment ? formatMoney(d.nextPayment.amountCents) : '$0.00';
    const paySub = d.nextPayment ? `Due ${shortDate(d.nextPayment.dueDate)}` : 'Paid in full';
    const openViolations = d.violations.filter(v => v.status !== 'paid');
    const openRequests = d.requests.filter(r => r.status !== 'completed');
    return `
      <div class="bubble-canvas">
        <div class="bubble-kpi-row">
          <div class="bubble-kpi is-featured">
            <small>Condo Fee</small>
            <strong>${esc(payLabel)}</strong>
            <span>${esc(paySub)}</span>
          </div>
          <div class="bubble-kpi">
            <small>Upcoming Bookings</small>
            <strong>${d.bookings.length}</strong>
            <span>${esc(d.bookings[0]?.row?.amenity ? `Next: ${d.bookings[0].row.amenity}` : 'None scheduled')}</span>
          </div>
          <div class="bubble-kpi">
            <small>Service Requests</small>
            <strong>${openRequests.length}</strong>
            <span>${d.requests.length} total for Suite ${esc(d.suite)}</span>
          </div>
          <div class="bubble-kpi">
            <small>Open Violations</small>
            <strong>${openViolations.length}</strong>
            <span>${esc(d.parking)} · ${esc(d.storage)}</span>
          </div>
        </div>

        <div class="bubble-grid">
          <div style="display:grid;gap:14px;">
            <section class="bubble-card">
              <div class="alt-head"><h2>Community Updates</h2><a class="alt-link" href="announcements.html">View All <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.updates.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
            </section>
            <section class="bubble-card">
              <div class="alt-head"><h2>Maintenance Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.requests.slice(0, 3).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
            </section>
          </div>
          <div style="display:grid;gap:14px;">
            <section class="bubble-card">
              <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">Calendar <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
            </section>
            <section class="bubble-card">
              <div class="alt-head"><h2>Upcoming Bookings</h2><a class="alt-link" href="amenities.html">Book a space <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.bookings.slice(0, 2).map(renderBookingRow).join('') || '<li class="alt-empty">No upcoming bookings.</li>'}</ul>
            </section>
          </div>
        </div>
      </div>`;
  }

  /* Option 4: Framed White Shell + Editorial Split */
  function renderOption4(d) {
    const payLabel = d.nextPayment ? formatMoney(d.nextPayment.amountCents) : '$0.00';
    const paySub = d.nextPayment ? `Condo Fee · Due ${shortDate(d.nextPayment.dueDate)}` : 'Paid in full';
    return `
      <div class="editorial-grid">
        <div class="editorial-stream">
          <section class="editorial-section">
            <div class="alt-head"><h2>Community Updates</h2><a class="alt-link" href="announcements.html">View All Updates <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.updates.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
          </section>
          <section class="editorial-section">
            <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">View Calendar <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
          </section>
          <section class="editorial-section">
            <div class="alt-head"><h2>Maintenance Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.requests.slice(0, 3).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
          </section>
        </div>

        <aside class="editorial-rail">
          <section class="alt-card">
            <div class="alt-head"><h2>Payments</h2><a class="alt-link" href="payments.html">History <i data-icon="chevron"></i></a></div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
              <div>
                <strong style="font-size:28px;font-weight:600;letter-spacing:-0.03em;">${esc(payLabel)}</strong>
                <div style="color:var(--home-muted);font-size:13px;">${esc(paySub)}</div>
              </div>
              <a class="alt-btn-primary" href="payments.html">Make Payment</a>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding-top:12px;border-top:1px solid var(--home-line);font-size:12.5px;">
              <div><div style="color:var(--home-muted)">Fobs</div><strong>${esc(d.fobs)}</strong></div>
              <div><div style="color:var(--home-muted)">Parking</div><strong>${esc(d.parking)}</strong></div>
              <div><div style="color:var(--home-muted)">Storage</div><strong>${esc(d.storage)}</strong></div>
            </div>
          </section>

          <section class="alt-card">
            <div class="alt-head"><h2>Upcoming Bookings</h2><a class="alt-link" href="amenities.html">Book a space <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.bookings.slice(0, 2).map(renderBookingRow).join('') || '<li class="alt-empty">No upcoming bookings.</li>'}</ul>
          </section>

          <section class="alt-card">
            <div class="alt-head"><h2>Violations</h2><a class="alt-link" href="my-account.html#violations">View All <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.violations.filter(v => v.status !== 'paid').slice(0, 2).map(renderViolationRow).join('') || '<li class="alt-empty">No open violations.</li>'}</ul>
          </section>
        </aside>
      </div>`;
  }

  /* Option 5: Warm Forest & Pastel Editorial (keeping all MySuite content) */
  function renderOption5(d) {
    const payLabel = d.nextPayment ? formatMoney(d.nextPayment.amountCents) : '$0.00';
    const paySub = d.nextPayment ? `Due ${shortDate(d.nextPayment.dueDate)}` : 'Paid in full';
    const openRequests = d.requests.filter(r => r.status !== 'completed');
    const openViolations = d.violations.filter(v => v.status !== 'paid');
    const resident = typeof getCurrentConcierge === 'function' ? getCurrentConcierge() : null;
    const firstName = (resident?.name || 'Shahzeb').split(/\s+/)[0];

    return `
      <div class="forest-wrap">
        <div class="forest-head">
          <div>
            <h1>Welcome Home, ${esc(firstName)}</h1>
            <p>Suite ${esc(d.suite)} at The Point on the Bow · ${esc(d.fobs)} · ${esc(d.parking)}</p>
          </div>
          <div class="forest-head-actions">
            <a class="forest-btn-green" href="payments.html">Make Payment</a>
          </div>
        </div>

        <div class="forest-banner">
          <div>
            <strong>Condo Fee ${esc(payLabel)} · ${esc(paySub)}</strong>
            <span>${openRequests.length} open service requests and ${d.bookings.length} upcoming bookings for Suite ${esc(d.suite)}.</span>
          </div>
          <a class="forest-banner-cta" href="amenities.html">Book a space ›</a>
        </div>

        <div class="forest-kpis">
          <a class="forest-kpi is-pink" href="payments.html">
            <div class="forest-kpi-top"><span>Condo Fee</span><i data-icon="dollar"></i></div>
            <strong>${esc(payLabel)}</strong>
            <small>${esc(paySub)}</small>
          </a>
          <a class="forest-kpi is-sage" href="amenities.html">
            <div class="forest-kpi-top"><span>Upcoming Bookings</span><i data-icon="pool"></i></div>
            <strong>${d.bookings.length}</strong>
            <small>${esc(d.bookings[0]?.row?.amenity ? `Next: ${d.bookings[0].row.amenity}` : 'None scheduled')}</small>
          </a>
          <a class="forest-kpi is-sand" href="service-requests.html">
            <div class="forest-kpi-top"><span>Service Requests</span><i data-icon="wrench"></i></div>
            <strong>${openRequests.length}</strong>
            <small>${d.requests.length} total for Suite ${esc(d.suite)}</small>
          </a>
          <a class="forest-kpi is-moss" href="my-account.html#violations">
            <div class="forest-kpi-top"><span>Open Violations</span><i data-icon="alert"></i></div>
            <strong>${openViolations.length}</strong>
            <small>${esc(d.storage)}</small>
          </a>
        </div>

        <div class="forest-grid">
          <div style="display:grid;gap:16px;">
            <section class="forest-card">
              <div class="alt-head"><h2>Community Updates</h2><a class="alt-link" href="announcements.html">View All Updates <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.updates.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
            </section>
            <section class="forest-card">
              <div class="alt-head"><h2>Maintenance Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.requests.slice(0, 3).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
            </section>
          </div>
          <div style="display:grid;gap:16px;">
            <section class="forest-card">
              <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">View Calendar <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
            </section>
            <section class="forest-card">
              <div class="alt-head"><h2>Upcoming Bookings</h2><a class="alt-link" href="amenities.html">Book a space <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.bookings.slice(0, 2).map(renderBookingRow).join('') || '<li class="alt-empty">No upcoming bookings.</li>'}</ul>
            </section>
            <section class="forest-card">
              <div class="alt-head"><h2>Violations</h2><a class="alt-link" href="my-account.html#violations">View All <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${openViolations.slice(0, 2).map(renderViolationRow).join('') || '<li class="alt-empty">No open violations.</li>'}</ul>
            </section>
          </div>
        </div>
      </div>`;
  }

  function syncOption6Chrome(active) {
    const topbar = document.querySelector('.home-topbar');
    const heading = document.querySelector('.topbar-heading');
    if (!topbar || !heading) return;
    if (active) {
      if (heading.parentElement === topbar) briefSection.prepend(heading);
    } else if (heading.parentElement !== topbar) {
      topbar.appendChild(heading);
    }
  }

  function renderPermanentDashboard() {
    const d = getDashboardData();
    briefSection.hidden = true;
    altContainer.hidden = false;
    altContainer.innerHTML = renderOption2(d);
    if (typeof renderIcons === 'function') renderIcons(altContainer);
  }

  window.addEventListener('DOMContentLoaded', renderPermanentDashboard);
  window.addEventListener('focus', renderPermanentDashboard);
  window.addEventListener('storage', event => { if (event.key === CONCIERGE_ACTIVITY_KEY) renderPermanentDashboard(); });
  if (document.readyState !== 'loading') renderPermanentDashboard();
})();

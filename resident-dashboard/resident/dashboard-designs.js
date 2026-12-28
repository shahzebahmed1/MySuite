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
    const nextPayment = typeof homeNextPayment === 'function' ? homeNextPayment() : null;
    const bookings = typeof residentBookings === 'function' ? residentBookings() : [];
    const requests = (typeof forResidentSuite === 'function' && typeof sortMaintenanceNewestFirst === 'function' && typeof getMaintenance === 'function')
      ? forResidentSuite(sortMaintenanceNewestFirst(getMaintenance()))
      : [];
    const violations = typeof homeViolations === 'function' ? homeViolations() : [];
    const resident = typeof getCurrentResident === 'function' ? getCurrentResident() : null;
    const suite = resident?.suite || '';
    const fobs = (typeof MOCK_DATA !== 'undefined' && Array.isArray(MOCK_DATA.activeFobs))
      ? MOCK_DATA.activeFobs.map(f => `Fob #${f}`).join(', ')
      : 'None';
    const parking = (typeof MOCK_DATA !== 'undefined' && MOCK_DATA.suiteDetails?.parking) || 'Unassigned';
    const storage = (typeof MOCK_DATA !== 'undefined' && MOCK_DATA.suiteDetails?.storage) || 'Unassigned';

    return { updates, events, nextPayment, bookings, requests, violations, suite, fobs, parking, storage };
  }

  function announcementPostedLabel(value, now = new Date()) {
    const raw=String(value || '');
    const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw+'T12:00:00' : raw);
    if(Number.isNaN(date.getTime())) return '';
    const options={timeZone:'America/Edmonton',year:'numeric',month:'numeric',day:'numeric'};
    const calendarDay = input => {
      const parts=new Intl.DateTimeFormat('en-US',options).formatToParts(input);
      const part=type=>Number(parts.find(p=>p.type===type).value);
      return Date.UTC(part('year'),part('month')-1,part('day'));
    };
    const age=Math.round((calendarDay(now)-calendarDay(date))/86400000);
    if(age===0) return 'Today';
    if(age===1) return 'Yesterday';
    if(age>1 && age<7) return `${age} days ago`;
    return date.toLocaleDateString('en-US',{timeZone:'America/Edmonton',month:'short',day:'numeric',year:'numeric'});
  }

  function renderNoticeRow(item, featured = false) {
    const isEvent = item.type === 'event';
    const postedDate = new Date(item.postedAt);
    const postedLabel = !isEvent ? announcementPostedLabel(item.postedAt) : '';
    const fullPostedDate = postedLabel ? postedDate.toLocaleDateString('en-US', {timeZone:'America/Edmonton',month:'long',day:'numeric',year:'numeric'}) : '';
    const meta = isEvent && item.eventWhen
      ? eventPreviewWhen(item)
      : [item.category, typeof homeBriefAge === 'function' ? homeBriefAge(item.postedAt) : ''].filter(Boolean).join(' · ');
    return `<li>
      <button class="alt-row${isEvent ? ' event-row' : ' announcement-preview-row'}" type="button" data-announcement="${esc(item.id)}">
        ${isEvent ? renderEventDate(item) : ''}
        <span class="alt-row-copy">
          <strong>${esc(item.title)}</strong>
          <span>${esc(featured === true ? item.cardPreview || item.cardBody || item.summary || item.body || '' : item.summary || item.body || '')}</span>
          
        </span>
        <i data-icon="chevron"></i>
      </button>
    </li>`;
  }

  function renderRequestRow(req) {
    const done = req.status === 'completed';
    const pillClass = done ? 'is-done' : 'is-needs';
    const label = done ? 'Completed' : ({'in-progress':'In progress','scheduled':'Scheduled','awaiting-parts':'Awaiting parts','on-hold':'On hold'}[req.status] || 'Submitted');
    return `<li>
      <button class="alt-row" type="button" data-request="${esc(req.id)}">
        <span class="alt-row-copy">
          <strong>${esc(req.title || req.category || 'Service request')}</strong>
          <span>${esc(req.note || '')}</span>
          <em>Suite ${esc(req.suite || '')}</em>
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
        </span>
      </button>
    </li>`;
  }

  function datePartsFromValue(value) {
    const raw = String(value || '').trim();
    if (!raw) return null;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T12:00:00`) : new Date(raw);
    if (Number.isNaN(date.getTime())) return null;
    return {
      month: date.toLocaleDateString('en-CA', { month: 'short' }).toUpperCase(),
      day: String(date.getDate()).padStart(2, '0'),
      year: String(date.getFullYear()),
      label: date.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    };
  }

  function bookingDateParts(row) { return datePartsFromValue(row?.date); }
  function eventDateParts(item) { return datePartsFromValue(item?.eventDate || item?.date); }

  function renderDateTile(parts) {
    if (!parts) return '';
    return `<span class="booking-date-tile" role="img" aria-label="${esc(parts.label)}">
      <span class="booking-date-month" aria-hidden="true">${esc(parts.month)}</span>
      <strong aria-hidden="true">${esc(parts.day)}</strong>
    </span>`;
  }

  function renderBookingDate(row) { return renderDateTile(bookingDateParts(row)); }
  function renderEventDate(item) { return renderDateTile(eventDateParts(item)); }

  function previewDate(value) {
    const raw=String(value || '').trim();
    const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw+'T12:00:00' : raw);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' });
  }

  function eventPreviewWhen(item) {
    const when=String(item.eventWhen || previewDate(item.eventDate || item.date));
    return when.replace(/,?\s*\b(?:19|20)\d{2}\b/g, '').replace(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g, day => day.slice(0,3)).trim();
  }

  function renderBookingRow(entry) {
    const row = entry?.row || entry;
    const status = entry?.status || { label: 'Upcoming', pill: 'pending-badge' };
    const dateLabel=previewDate(row.date);
    let startLabel=entry?.start && typeof formatBookingClock === 'function' ? formatBookingClock(entry.start) : row.time || '';
    const endLabel=entry?.end && typeof formatBookingClock === 'function' ? formatBookingClock(entry.end) : '';
    const startPeriod=startLabel.match(/(AM|PM)$/i)?.[1];
    const endPeriod=endLabel.match(/(AM|PM)$/i)?.[1];
    if(startPeriod && endPeriod && startPeriod.toUpperCase()===endPeriod.toUpperCase()) startLabel=startLabel.replace(/\s*(AM|PM)$/i,'');
    const timeLabel=[startLabel,endLabel].filter(Boolean).join('\u2013').replace(/:00\b/g,'');
    const pillClass = status.pill === 'active-badge' ? 'is-done' : status.pill === 'soon-badge' ? 'is-needs' : 'is-progress';
    return `<li>
      <a class="alt-row booking-row" href="amenities.html#mine" aria-label="${esc([row.amenity || 'Booking',dateLabel,timeLabel,status.label].filter(Boolean).join(', '))}">
        ${renderBookingDate(row)}
        <span class="alt-row-copy">
          <strong>${esc(row.amenity || 'Booking')}</strong>
          <span class="booking-detail-line"><span>${esc(timeLabel)}</span><span class="home-pill ${pillClass}">${esc(status.label)}</span></span>
        </span>
      </a>
    </li>`;
  }

  /* Option 2: Suite Hero + 2x2 Grid */
  function renderOption2(d, reference = false) {
    const payLabel = d.nextPayment ? formatMoney(d.nextPayment.amountCents) : '$0.00';
    const paySub = d.nextPayment ? `Due ${shortDate(d.nextPayment.dueDate)}` : 'Paid in full';
    const resident = typeof getCurrentResident === 'function' ? getCurrentResident() : null;
    const firstName = (resident?.name || 'Resident').split(/\s+/)[0];
    const isSplitShop = document.body.dataset.shopPlacement === 'split';
    const isFullHero = !reference && document.body.dataset.heroWidth === 'full';
    const updatesCard = `
        <section class="alt-card community-updates-card">
          <div class="alt-head"><h2>Community Updates</h2><a class="alt-link" href="announcements.html">View All <i data-icon="chevron"></i></a></div>
          <ul class="alt-list">${d.updates.slice(0, 1).map(item => renderNoticeRow(item, true)).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
        </section>`;
    const eventsAndBookings = `
        <div class="hero-split-pair">
          <section class="alt-card home-schedule-preview">
            <div class="alt-head"><h2>My Bookings</h2><a class="alt-link" href="amenities.html">Create Booking <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.bookings.slice(0, 2).map(renderBookingRow).join('') || '<li class="alt-empty">No upcoming bookings.</li>'}</ul>
          </section>
          <section class="alt-card home-schedule-preview">
            <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">View Calendar <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
          </section>
        </div>`;
    const requestsCard = `
        <section class="alt-card hero-span-two">
          <div class="alt-head"><h2>My Service Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
          <ul class="alt-list">${d.requests.slice(0, 2).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
        </section>`;
    const violationsCard = `
        <section class="alt-card${isSplitShop ? '' : ' hero-span-two'}">
          <div class="alt-head"><h2>Violations</h2><a class="alt-link" href="my-account.html#violations">View All <i data-icon="chevron"></i></a></div>
          <ul class="alt-list">${d.violations.filter(v => v.status !== 'paid').slice(0, 2).map(renderViolationRow).join('') || '<li class="alt-empty">No open violations.</li>'}</ul>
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
    const inlineRight = isFullHero
      ? `<div class="hero-inline-payment" aria-label="Upcoming payment">
          <button class="hero-inline-divider${dividerOn ? '' : ' is-hidden'}" type="button" data-hero-divider aria-label="Toggle payment divider" aria-pressed="${dividerOn}"></button>
          <div class="hero-inline-pay-copy">
            <small class="hero-inline-pay-eyebrow">Upcoming Payment</small>
            <strong class="hero-inline-pay-amount">${esc(payLabel)}</strong>
            <span class="hero-inline-pay-sub">${esc(paySub)}</span>
          </div>
          <div class="hero-inline-pay-actions">
            <a class="alt-btn-primary hero-inline-pay-btn" href="payments.html">Pay now</a>
          </div>
        </div>`
      : `<div class="hero-inline-weather" data-toggle-board-badge role="button" tabindex="0" aria-pressed="${document.documentElement.dataset.boardBadgeVisible !== 'false'}" title="Show or hide Board Member badge" aria-label="Toggle Board Member badge. Local weather in Calgary, AB: -2°C, Snowing">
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
        <section class="hero-suite-bar has-inline-right${isFullHero ? ' has-inline-payment' : ' has-inline-weather'}" aria-label="Suite summary">
          <div class="hero-suite-main">
            <div class="hero-suite-head">
              <div class="hero-suite-title-row">
                <h1 ${pillAttrs('welcome')}>Welcome Home, ${esc(firstName)}</h1>
                ${portal.me.role === "board" ? `<span class="hero-role-badge">` : `<span hidden style="display:none">`}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <path d="m9 12 2 2 4-4"/>
                  </svg>
                  <span>Board member</span>
                </span>
              </div>
              <button class="hero-shop-pill" type="button" data-action="shop">Browse Shop <i data-icon="chevron"></i></button>
            </div>
            <div class="hero-suite-stats">
              <div ${pillAttrs('fobs')}>
                <span class="hero-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="7.5" cy="12" r="2"/><path d="M12.5 10h5.5"/><path d="M12.5 14h4"/></svg>
                </span>
                <span class="hero-stat-copy"><small>Active Fobs</small><strong>${esc(d.fobs)}</strong></span>
              </div>
              <span class="hero-stat-divider" aria-hidden="true"></span>
              <div ${pillAttrs('parking')}>
                <span class="hero-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>
                </span>
                <span class="hero-stat-copy"><small>Parking</small><strong>${esc(d.parking)}</strong></span>
              </div>
              <span class="hero-stat-divider" aria-hidden="true"></span>
              <div ${pillAttrs('storage')}>
                <span class="hero-stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
                </span>
                <span class="hero-stat-copy"><small>Storage</small><strong>${esc(d.storage)}</strong></span>
              </div>
            </div>
          </div>
          ${inlineRight}
        </section>`;
    const paymentCard = `
        <section class="hero-payment-card" aria-label="Payment summary">
          <div class="alt-head">
            <h2>Payments</h2>
            <a class="alt-link" href="payments.html">History <i data-icon="chevron"></i></a>
          </div>
          <div class="hero-payment-row">
            <div class="hero-payment-copy">
              <strong class="hero-pay-amount">${esc(payLabel)}</strong>
              <small class="hero-pay-due">${d.nextPayment?esc(d.nextPayment.label)+' \u00b7 ':''}${esc(paySub)}</small>
            </div>
            <a class="alt-btn-primary" href="payments.html">Make Payment</a>
          </div>
        </section>`;

    if (reference) {
      return `<div class="reference-dashboard">
        ${suiteBar}
        <div class="reference-main-column">${updatesCard}${requestsCard}${violationsCard}</div>
        <div class="reference-side-column">${paymentCard}${eventsAndBookings}</div>
      </div>`;
    }

    if (isFullHero) {
      return `
        ${suiteBar}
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
            <small>My Bookings</small>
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
              <ul class="alt-list">${d.updates.slice(0, 1).map(item => renderNoticeRow(item, true)).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
            </section>
            <section class="bubble-card">
              <div class="alt-head"><h2>My Service Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.requests.slice(0, 3).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
            </section>
          </div>
          <div style="display:grid;gap:14px;">
            <section class="bubble-card">
              <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">Calendar <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
            </section>
            <section class="bubble-card">
              <div class="alt-head"><h2>My Bookings</h2><a class="alt-link" href="amenities.html">Book a space <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.bookings.slice(0, 2).map(renderBookingRow).join('') || '<li class="alt-empty">No upcoming bookings.</li>'}</ul>
            </section>
          </div>
        </div>
      </div>`;
  }

  /* Option 4: Framed White Shell + Editorial Split */
  function renderOption4(d) {
    const payLabel = d.nextPayment ? formatMoney(d.nextPayment.amountCents) : '$0.00';
    const paySub = d.nextPayment ? `${esc(d.nextPayment.label)} · Due ${shortDate(d.nextPayment.dueDate)}` : 'Paid in full';
    return `
      <div class="editorial-grid">
        <div class="editorial-stream">
          <section class="editorial-section">
            <div class="alt-head"><h2>Community Updates</h2><a class="alt-link" href="announcements.html">View All Updates <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.updates.slice(0, 1).map(item => renderNoticeRow(item, true)).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
          </section>
          <section class="editorial-section">
            <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">View Calendar <i data-icon="chevron"></i></a></div>
            <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
          </section>
          <section class="editorial-section">
            <div class="alt-head"><h2>My Service Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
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
            <div class="alt-head"><h2>My Bookings</h2><a class="alt-link" href="amenities.html">Book a space <i data-icon="chevron"></i></a></div>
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
    const resident = typeof getCurrentResident === 'function' ? getCurrentResident() : null;
    const firstName = (resident?.name || 'Resident').split(/\s+/)[0];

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
            <div class="forest-kpi-top"><span>My Bookings</span><i data-icon="pool"></i></div>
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
              <ul class="alt-list">${d.updates.slice(0, 1).map(item => renderNoticeRow(item, true)).join('') || '<li class="alt-empty">No updates right now.</li>'}</ul>
            </section>
            <section class="forest-card">
              <div class="alt-head"><h2>My Service Requests</h2><a class="alt-link" href="service-requests.html">View All <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.requests.slice(0, 3).map(renderRequestRow).join('') || '<li class="alt-empty">No service requests.</li>'}</ul>
            </section>
          </div>
          <div style="display:grid;gap:16px;">
            <section class="forest-card">
              <div class="alt-head"><h2>Upcoming Events</h2><a class="alt-link" href="events.html">View Calendar <i data-icon="chevron"></i></a></div>
              <ul class="alt-list">${d.events.slice(0, 2).map(renderNoticeRow).join('') || '<li class="alt-empty">No upcoming events.</li>'}</ul>
            </section>
            <section class="forest-card">
              <div class="alt-head"><h2>My Bookings</h2><a class="alt-link" href="amenities.html">Book a space <i data-icon="chevron"></i></a></div>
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
    altContainer.innerHTML = renderOption2(d, document.documentElement.hasAttribute('data-reference-layout'));
    if (typeof renderIcons === 'function') renderIcons(altContainer);
  }

  window.addEventListener('DOMContentLoaded', renderPermanentDashboard);
  window.addEventListener('resident-dashboard-layout-change', renderPermanentDashboard);
  if (document.readyState !== 'loading') renderPermanentDashboard();
})();

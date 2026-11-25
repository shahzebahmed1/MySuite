import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const residentDir = path.join(__dirname, '..', 'resident');

const NAV = [
  { href: './', label: 'Home', icon: 'home' },
  { href: 'announcements.html', label: 'Community Updates', icon: 'megaphone', group: 'Your building' },
  { href: 'events.html', label: 'Events', icon: 'calendar' },
  { href: 'packages.html', label: 'Packages', icon: 'package' },
  { href: 'contact-directory.html', label: 'Contact directory', icon: 'users' },
  { href: 'amenities.html', label: 'Amenities', icon: 'pool', group: 'Home services' },
  { href: 'elevator-bookings.html', label: 'Book elevator', icon: 'elevator' },
  { href: 'maintenance.html', label: 'Maintenance', icon: 'wrench' },
  { href: 'long-term-absence.html', label: 'Long-term absence', icon: 'suitcase' },
  { href: 'incident-report.html', label: 'Incident Reports', icon: 'alert', group: 'Records' },
  { href: 'daily-log.html', label: 'Activity Log', icon: 'clipboard' }
];

function sidebar(active) {
  let html = '';
  let lastGroup = null;
  for (const item of NAV) {
    if (item.group && item.group !== lastGroup) {
      html += `    <p class="nav-group">\n     ${item.group}\n    </p>\n`;
      lastGroup = item.group;
    }
    const isActive = item.href === active;
    html += `    <a${isActive ? ' aria-current="page"' : ''} class="nav-item${isActive ? ' active' : ''}" href="${item.href}">\n     <i data-icon="${item.icon}">\n     </i>\n     ${item.label}\n    </a>\n`;
  }
  return html;
}

function page({ file, title, active, breadcrumb, extraCss = [], extraJs = [], lateJs = [], main, portalRole = 'resident' }) {
  const css = [
    '../shared/tokens.css?v=e0df8a2e8a54',
    '../shared/base.css?v=695979e8e412',
    'home-fonts.css?v=a29019b07f42',
    'home-dashboard.css?v=31481a3b5af7',
    'home-topbar.css?v=title-align-1',
    'home-dark-mode.css?v=d929640f6459',
    'resident-supplied-logo.css?v=cc2687299f4b',
    'home-fit-overview.css?v=a54a2b9e8d12',
    'home-priority.css?v=booking-layout-switch-32',
    'pages.css?v=5',
    ...extraCss
  ].map(h => `  <link href="${h}" rel="stylesheet"/>`).join('\n');

  const early = [
    'resident-shared-appearance.js?v=bbf62bc37dee',
    'home-preferences.js?v=01fd9f25cf9b',
    'home-dark-mode.js?v=f4466eadf92e',
    'home-start-position.js?v=9f5832c5b76d'
  ].map(s => `  <script src="${s}"></script>`).join('\n');

  const deferred = [
    '../shared/icons.js?v=1849b2733794',
    '../shared/utils.js?v=4e85d6218aa8',
    '../shared/mockdata.js?v=active-fob-numbers-23',
    ...extraJs,
    'page-common.js?v=2',
    'home-topbar.js?v=events-page-1',
    ...lateJs,
    'resident-supplied-logo.js?v=da567e51a7c7'
  ].map(s => `  <script defer src="${s}"></script>`).join('\n');

  const crumb = breadcrumb || title;
  const html = `<!DOCTYPE html>
<html lang="en">
 <head>
  <meta charset="utf-8"/>
  <meta content="width=device-width,initial-scale=1" name="viewport"/>
  <meta content="#fafafa" name="theme-color"/>
  <title>MySuite — ${title}</title>
${early}
${css}
${deferred}
 </head>
 <body class="sidebar-merge resident-sidebar" data-dashboard-card-layout="" data-sidebar-palette="original-cream" data-time="afternoon" data-portal-role="${portalRole}" data-breadcrumb="${crumb}">
  <button aria-controls="sidebar" aria-expanded="false" aria-label="Open navigation" class="mobile-toggle icon-button" data-action="menu">
   <i data-icon="menu"></i>
  </button>
  <div class="scrim" data-action="close-menu"></div>
  <aside aria-label="Main navigation" class="sidebar" id="sidebar">
   <a class="brand" href="./">
    MySuite
    <span class="brand-dot">.</span>
   </a>
   <nav>
${sidebar(active)}
   </nav>
   <div class="sidebar-bottom">
    <a class="logout" href="../">
     <i data-icon="logout"></i>
     Log out
    </a>
   </div>
  </aside>
  <main>
${main}
   <footer class="page-footer">
    <span>MySuite · Resident portal.</span>
    <button data-action="help" type="button">Need a hand?</button>
   </footer>
  </main>
  <dialog id="modal">
   <div class="dialog-top">
    <p class="eyebrow">MYSUITE</p>
    <button aria-label="Close dialog" class="icon-button" data-action="close-modal" type="button">
     <i data-icon="close"></i>
    </button>
   </div>
   <h2 id="modal-title"></h2>
   <div id="modal-body"></div>
  </dialog>
  <div class="toast" id="toast" role="status"></div>
 </body>
</html>
`;
  fs.writeFileSync(path.join(residentDir, file), html);
  console.log('wrote', file);
}

page({
  file: 'announcements.html',
  title: 'Community Updates',
  active: 'announcements.html',
  extraCss: ['announcements.css?v=1'],
  extraJs: ['announcements-data.js?v=2', 'announcements.js?v=2'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Community Updates</h1>
      <p class="welcome-note">Read the latest news and updates for your building.</p>
     </div>
    </header>
    <section class="page-panel announcements-list-card" aria-label="Recent announcements">
     <div id="announcement-list" class="announcement-list page-list"></div>
     <p id="announcement-empty" class="ann-empty" hidden>No announcements yet.</p>
    </section>
   </div>`
});

page({
  file: 'events.html',
  title: 'Events',
  active: 'events.html',
  extraCss: ['events.css?v=11', 'announcements.css?v=1'],
  extraJs: ['announcements-data.js?v=2', 'events-page.js?v=9'],
  main: `   <div class="page-shell events-layout">
    <header class="page-header">
     <div>
      <h1>Events</h1>
      <p class="welcome-note">Browse the building calendar or scan upcoming events in a list.</p>
     </div>
    </header>
    <section class="page-panel events-calendar-card" aria-label="Events">
     <div class="events-mode-row">
      <div class="events-view-switch" role="tablist" aria-label="Events views">
       <button type="button" role="tab" aria-selected="true" data-events-mode="calendar">Calendar</button>
       <button type="button" role="tab" aria-selected="false" data-events-mode="list" tabindex="-1">List</button>
      </div>
     </div>
     <div class="events-cal-toolbar" id="events-cal-toolbar">
      <div class="events-cal-heading" id="events-cal-nav">
       <button type="button" data-cal-nav="prev" aria-label="Previous"><i data-icon="left"></i></button>
       <h2 id="events-calendar-label">Month</h2>
       <button type="button" data-cal-nav="next" aria-label="Next"><i data-icon="chevron"></i></button>
      </div>
      <div class="events-view-switch" role="tablist" aria-label="Calendar range">
       <button type="button" role="tab" aria-selected="true" data-events-range="month">Month</button>
       <button type="button" role="tab" aria-selected="false" data-events-range="week" tabindex="-1">Week</button>
       <button type="button" role="tab" aria-selected="false" data-events-range="day" tabindex="-1">Day</button>
      </div>
     </div>
     <div id="events-calendar-panel">
      <div class="events-cal-weekdays" id="events-cal-weekdays" aria-hidden="true">
       <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
      </div>
      <div id="events-calendar-grid" class="events-cal-grid is-month"></div>
     </div>
     <div id="events-list-panel" hidden>
      <h2 class="events-list-title">Upcoming Events</h2>
      <div id="events-list" class="announcement-list"></div>
      <p id="events-empty" class="events-empty" hidden>No upcoming events right now.</p>
     </div>
    </section>
   </div>`
});

page({
  file: 'packages.html',
  title: 'Packages',
  active: 'packages.html',
  extraJs: ['packages-data.js?v=1', 'packages-page.js?v=1'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Packages</h1>
      <p class="welcome-note">Track packages waiting for your suite and recent deliveries.</p>
     </div>
    </header>
    <div class="page-tabs" role="tablist" aria-label="Package status">
     <button type="button" role="tab" aria-selected="true" data-pkg-tab="pending">Pending <span data-tab-count>0</span></button>
     <button type="button" role="tab" aria-selected="false" data-pkg-tab="history" tabindex="-1">History <span data-tab-count>0</span></button>
    </div>
    <section class="page-panel">
     <div id="package-list" class="package-list page-list"></div>
     <p id="package-empty" class="page-empty" hidden>No packages in this list.</p>
    </section>
   </div>`
});

page({
  file: 'contact-directory.html',
  title: 'Contact directory',
  active: 'contact-directory.html',
  extraCss: ['../shared/contact-directory.css?v=2'],
  extraJs: ['../shared/contact-directory-data.js?v=1', '../shared/contact-directory-app.js?v=1'],
  main: `   <div class="page-shell">
    <section class="page-panel dir-card" aria-label="Contact directory">
     <header class="page-header dir-page-header">
      <div>
       <h1>Contact directory</h1>
       <p class="welcome-note">Find building contacts and approved contractors. Resident contact details are private.</p>
      </div>
     </header>
     <div class="dir-tabs" role="tablist">
      <button type="button" class="dir-tab active" role="tab" aria-selected="true" data-tab="building">Building contacts</button>
      <button type="button" class="dir-tab" role="tab" aria-selected="false" data-tab="contractors">Approved contractors</button>
     </div>
     <div class="dir-toolbar">
      <label class="dir-search">
       <i data-icon="search"></i>
       <input id="dir-search" type="search" placeholder="Search name, trade or phone" autocomplete="off">
      </label>
     </div>
     <div class="dir-table-wrap">
      <table class="dir-table">
       <thead>
        <tr>
         <th id="dir-col-name">Contact</th>
         <th>Phone</th>
         <th>Email</th>
         <th id="dir-col-actions" hidden>Actions</th>
        </tr>
       </thead>
       <tbody id="dir-tbody"></tbody>
      </table>
      <p id="dir-empty" class="dir-empty" hidden>No contacts match that search.</p>
     </div>
    </section>
   </div>
  <dialog id="contractor-modal" class="contractor-modal contractor-details-modal" aria-labelledby="contractor-modal-title">
   <div class="contractor-modal-inner">
    <header class="contractor-modal-header">
     <div class="contractor-modal-heading">
      <h2 id="contractor-modal-title">Contractor</h2>
      <p id="contractor-modal-trade" class="contractor-modal-trade">Trade</p>
      <div id="contractor-header-contacts" class="contractor-contact-list" aria-label="Contact information"></div>
     </div>
     <button type="button" class="icon-button" data-action="close-contractor-modal" aria-label="Close contractor details"><i data-icon="close"></i></button>
    </header>
    <div id="contractor-modal-body" class="contractor-modal-body"></div>
   </div>
  </dialog>`
});

page({
  file: 'amenities.html',
  title: 'Amenities',
  active: 'amenities.html',
  extraJs: ['amenities-data.js?v=1', 'amenities-page.js?v=1'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Amenities</h1>
      <p class="welcome-note">Book shared spaces like the pool or common area, and review your reservations.</p>
     </div>
    </header>
    <p id="amenity-page-error" class="page-error" role="alert" hidden></p>
    <div class="page-tabs" role="tablist" aria-label="Amenities">
     <button type="button" role="tab" aria-selected="true" data-amenity-tab="book">Book</button>
     <button type="button" role="tab" aria-selected="false" data-amenity-tab="active" tabindex="-1">Active <span data-tab-count>0</span></button>
     <button type="button" role="tab" aria-selected="false" data-amenity-tab="past" tabindex="-1">Past <span data-tab-count>0</span></button>
    </div>
    <section id="amenity-book-panel" class="page-panel">
     <h2>Choose a space</h2>
     <form id="amenity-form" class="page-form">
      <fieldset class="amenity-choices">
       <legend class="sr-only">Amenity</legend>
       <label class="amenity-choice"><input type="radio" name="amenity" value="common-area" required><span class="amenity-choice-icon"><i data-icon="users"></i></span><strong>Common area</strong><span>$20 per booking</span></label>
       <label class="amenity-choice"><input type="radio" name="amenity" value="pool"><span class="amenity-choice-icon"><i data-icon="pool"></i></span><strong>Pool</strong><span>$20 per booking</span></label>
       <label class="amenity-choice"><input type="radio" name="amenity" value="gym-test"><span class="amenity-choice-icon"><i data-icon="activity"></i></span><strong>Gym</strong><span>$20 per booking</span></label>
      </fieldset>
      <div class="form-grid">
       <label>Date<input name="date" type="date" required></label>
       <label>Start time<input name="startTime" type="time" value="14:00" required></label>
       <label>End time<input name="endTime" type="time" value="15:00" required></label>
       <label>Notes <span class="sr-only">(optional)</span><input name="notes" type="text" maxlength="200" placeholder="Optional"></label>
      </div>
      <p id="amenity-form-error" class="form-message is-error" role="alert" hidden></p>
      <button class="button" type="submit">Confirm booking <i data-icon="arrow"></i></button>
     </form>
    </section>
    <section id="amenity-list-panel" class="page-panel" hidden>
     <h2 id="amenity-list-title">Active bookings</h2>
     <div id="amenity-list" class="page-list"></div>
     <p id="amenity-empty" class="page-empty" hidden>No bookings here yet.</p>
    </section>
   </div>`
});

page({
  file: 'elevator-bookings.html',
  title: 'Book elevator',
  active: 'elevator-bookings.html',
  extraCss: ['elevator-bookings.css?v=1'],
  extraJs: ['../shared/elevator-booking-data.js?v=1', 'elevator-bookings.js?v=1'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Book elevator</h1>
      <p class="welcome-note">Reserve the service elevator for a move or delivery. Overlapping times are not allowed.</p>
     </div>
    </header>
    <div class="elevator-tabs page-tabs" role="tablist" aria-label="Elevator requests">
     <button type="button" id="elevator-tab-create" role="tab" aria-selected="true" aria-controls="elevator-create-panel" data-elevator-tab="create"><span data-tab-label>Submit a request</span></button>
     <button type="button" id="elevator-tab-open" role="tab" aria-selected="false" aria-controls="elevator-requests-panel" tabindex="-1" data-elevator-tab="open"><span data-tab-label>Open requests</span><span data-tab-count>0</span></button>
     <button type="button" id="elevator-tab-past" role="tab" aria-selected="false" aria-controls="elevator-requests-panel" tabindex="-1" data-elevator-tab="past"><span data-tab-label>Past requests</span><span data-tab-count>0</span></button>
    </div>
    <div class="elevator-layout">
     <section id="elevator-create-panel" class="page-panel" role="tabpanel" aria-labelledby="elevator-tab-create" tabindex="0">
      <h2>New booking</h2>
      <form id="elevator-form" class="arrive-form page-form">
       <div class="arrive-fields">
        <label>Date<input id="elv-date" name="date" type="date" required></label>
        <div class="time-row">
         <label>Start time<input id="elv-start" name="startTime" type="time" required></label>
         <label>End time<input id="elv-end" name="endTime" type="time" required></label>
        </div>
        <label>Reason
         <select name="reason" required>
          <option value="">Select a reason</option>
          <option value="Move">Move</option>
          <option value="Delivery">Delivery</option>
          <option value="Other">Other</option>
         </select>
        </label>
        <label>Notes <span class="sr-only">(optional)</span><textarea name="notes" rows="3" maxlength="500" placeholder="Optional details for the desk"></textarea></label>
       </div>
       <p id="form-message" class="form-message" role="status" hidden></p>
       <button class="button" type="submit">Submit request <i data-icon="arrow"></i></button>
      </form>
     </section>
     <section id="elevator-requests-panel" class="page-panel" role="tabpanel" aria-labelledby="elevator-tab-open" tabindex="0" hidden>
      <h2 id="elevator-list-title">Open requests</h2>
      <div id="booking-list" class="page-list"></div>
      <p id="booking-empty" class="page-empty" hidden>You have no open elevator requests.</p>
     </section>
    </div>
   </div>`
});

page({
  file: 'maintenance.html',
  title: 'Maintenance',
  active: 'maintenance.html',
  extraJs: ['maintenance-data.js?v=1', 'maintenance-page.js?v=1'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Maintenance</h1>
      <p class="welcome-note">Request a repair and keep track of maintenance in your home.</p>
     </div>
    </header>
    <div class="page-tabs" role="tablist" aria-label="Maintenance requests">
     <button type="button" role="tab" aria-selected="true" data-maint-tab="create">Submit a request</button>
     <button type="button" role="tab" aria-selected="false" data-maint-tab="open" tabindex="-1">Open <span data-tab-count>0</span></button>
     <button type="button" role="tab" aria-selected="false" data-maint-tab="past" tabindex="-1">Past <span data-tab-count>0</span></button>
    </div>
    <p id="maintenance-error" class="page-error" role="alert" hidden></p>
    <section id="maintenance-create" class="page-panel">
     <h2>How can we help?</h2>
     <form id="maintenance-form" class="page-form">
      <label>Request title<input name="title" type="text" required minlength="3" maxlength="100" placeholder="For example, kitchen tap is leaking"></label>
      <div class="form-grid">
       <label>Category
        <select name="category" required>
         <option value="">Choose a category</option>
         <option>Plumbing</option>
         <option>Heating &amp; cooling</option>
         <option>Electrical</option>
         <option>Doors &amp; windows</option>
         <option>Appliances</option>
         <option>Other</option>
        </select>
       </label>
       <label>Location
        <select name="location" required>
         <option value="">Choose a location</option>
         <option>Kitchen</option>
         <option>Bathroom</option>
         <option>Bedroom</option>
         <option>Living room</option>
         <option>Other area</option>
        </select>
       </label>
      </div>
      <label>Description<textarea name="note" required minlength="10" maxlength="2000" rows="5" placeholder="Describe the issue, when it started, and anything the team should know."></textarea></label>
      <button class="button" type="submit">Submit request <i data-icon="arrow"></i></button>
     </form>
    </section>
    <section id="maintenance-list" class="page-panel" hidden>
     <h2 id="maintenance-list-title">Open requests</h2>
     <div id="maintenance-rows" class="page-list"></div>
     <p id="maintenance-empty" class="page-empty" hidden>No requests in this list.</p>
    </section>
   </div>`
});

page({
  file: 'long-term-absence.html',
  title: 'Long-term absence',
  active: 'long-term-absence.html',
  extraCss: ['long-term-absence.css?v=1'],
  extraJs: ['../shared/absence-data.js?v=1', 'long-term-absence.js?v=1'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Long-term absence</h1>
      <p class="welcome-note">Tell the building when you will be away so the desk can help with packages and emergencies.</p>
     </div>
    </header>
    <div class="absence-tabs page-tabs" role="tablist" aria-label="Absence requests">
     <button type="button" id="absence-tab-create" role="tab" aria-selected="true" aria-controls="absence-create-panel" data-absence-tab="create"><span data-tab-label>Submit a request</span></button>
     <button type="button" id="absence-tab-open" role="tab" aria-selected="false" aria-controls="absence-requests-panel" tabindex="-1" data-absence-tab="open"><span data-tab-label>Open requests</span><span data-tab-count>0</span></button>
     <button type="button" id="absence-tab-past" role="tab" aria-selected="false" aria-controls="absence-requests-panel" tabindex="-1" data-absence-tab="past"><span data-tab-label>Past requests</span><span data-tab-count>0</span></button>
    </div>
    <div class="absence-layout">
     <section id="absence-create-panel" class="page-panel" role="tabpanel" aria-labelledby="absence-tab-create" tabindex="0">
      <h2>Notify the building</h2>
      <form id="absence-form" class="arrive-form page-form">
       <div class="arrive-fields">
        <div class="date-row">
         <label>Away from<input name="awayFrom" type="date" required></label>
         <label>Return date<input name="returnDate" type="date" required></label>
        </div>
        <label>Emergency contact name<input name="emergencyName" type="text" required autocomplete="name" placeholder="Full name"></label>
        <label>Emergency contact phone<input name="emergencyPhone" type="tel" required autocomplete="tel" placeholder="Phone number"></label>
        <fieldset class="check-group">
         <legend>While you are away</legend>
         <label class="check-row"><input type="checkbox" name="holdPackages" value="true"><span>Hold packages at the desk</span></label>
         <label class="check-row"><input type="checkbox" name="checkResidence" value="true"><span>Check the residence periodically</span></label>
         <label class="check-row"><input type="checkbox" name="waterOff" value="true"><span>Turn water off if possible</span></label>
        </fieldset>
        <label>Notes <span class="sr-only">(optional)</span><textarea name="notes" rows="3" maxlength="500" placeholder="Optional details for the desk"></textarea></label>
       </div>
       <p id="form-message" class="form-message" role="status" hidden></p>
       <button class="button" type="submit">Submit notice <i data-icon="arrow"></i></button>
      </form>
     </section>
     <section id="absence-requests-panel" class="page-panel" role="tabpanel" aria-labelledby="absence-tab-open" tabindex="0" hidden>
      <h2 id="absence-list-title">Open requests</h2>
      <div id="absence-list" class="page-list"></div>
      <p id="absence-empty" class="page-empty" hidden>You have no open absence notices.</p>
     </section>
    </div>
   </div>`
});

page({
  file: 'incident-report.html',
  title: 'Incident Reports',
  active: 'incident-report.html',
  extraJs: ['incident-report-data.js?v=1', 'incident-report-page.js?v=1'],
  main: `   <div class="page-shell">
    <header class="page-header">
     <div>
      <h1>Incident Reports</h1>
      <p class="welcome-note">Report a building concern and review the reports you have submitted.</p>
     </div>
    </header>
    <div class="page-tabs" role="tablist" aria-label="Incident reports">
     <button type="button" role="tab" aria-selected="true" data-incident-tab="create">Report an incident</button>
     <button type="button" role="tab" aria-selected="false" data-incident-tab="mine" tabindex="-1">My reports <span data-tab-count>0</span></button>
    </div>
    <section id="incident-create" class="page-panel">
     <h2>What happened?</h2>
     <form id="incident-form" class="page-form">
      <div class="form-grid">
       <label>When did it occur?<input name="occurredAt" type="datetime-local" required></label>
       <label>Location<input name="location" type="text" required maxlength="120" placeholder="Lobby, parkade, hallway…"></label>
       <label>Type
        <select name="type" required>
         <option value="">Choose a type</option>
         <option>Noise</option>
         <option>Safety</option>
         <option>Property damage</option>
         <option>Parking</option>
         <option>Water leak</option>
         <option>Other</option>
        </select>
       </label>
       <label>People involved <span class="sr-only">(optional)</span><input name="peopleInvolved" type="text" maxlength="200" placeholder="Optional"></label>
      </div>
      <label>Description<textarea name="description" required minlength="20" maxlength="5000" rows="6" placeholder="Describe what you observed."></textarea></label>
      <p id="incident-error" class="form-message is-error" role="alert" hidden></p>
      <button class="button" type="submit">Submit report <i data-icon="arrow"></i></button>
     </form>
    </section>
    <section id="incident-list-panel" class="page-panel" hidden>
     <h2>My reports</h2>
     <div id="incident-list" class="page-list"></div>
     <p id="incident-empty" class="page-empty" hidden>You have not submitted any incident reports yet.</p>
    </section>
   </div>`
});

page({
  file: 'daily-log.html',
  title: 'Activity Log',
  active: 'daily-log.html',
  extraCss: ['daily-log.css?v=1'],
  extraJs: ['daily-log.js?v=1'],
  main: `   <div class="resident-log-layout page-shell">
    <section class="resident-journal page-panel" aria-labelledby="activity-title">
     <header class="resident-log-heading page-header">
      <div>
       <h1 id="activity-title">Activity Log</h1>
       <p class="welcome-note">Record your activity and keep important notes close by.</p>
      </div>
     </header>
     <div class="resident-log-date">
      <button class="icon-button" type="button" data-day="-1" aria-label="Previous day"><i data-icon="left"></i></button>
      <label><span class="sr-only">Activity date</span><input type="date" id="activity-date" required></label>
      <button class="icon-button" type="button" data-day="1" aria-label="Next day"><i data-icon="chevron"></i></button>
     </div>
     <div class="resident-log-scroll">
      <table>
       <thead><tr><th scope="col">Time</th><th scope="col">Entry</th><th scope="col">Recorded By</th><th scope="col"><span class="sr-only">Entry options</span></th></tr></thead>
       <tbody id="activity-rows"></tbody>
      </table>
      <p class="resident-log-empty page-empty" id="activity-empty">No entries for this day. Add your first entry below.</p>
     </div>
     <form id="activity-form" class="resident-log-composer">
      <label><span class="sr-only">Entry time</span><input type="time" id="activity-time" required></label>
      <label><span class="sr-only">Log entry</span><textarea id="activity-entry" placeholder="Write a log entry?" maxlength="2000" rows="1" required></textarea></label>
      <button class="button" type="submit">Save</button>
      <button class="button outline" type="button" id="activity-cancel" hidden>Cancel edit</button>
     </form>
    </section>
    <section class="resident-notes page-panel" aria-labelledby="notes-title">
     <header><h2 id="notes-title"><i data-icon="clipboard"></i> Important notes</h2></header>
     <div class="resident-note-scroll">
      <table>
       <thead><tr><th scope="col">Note</th><th scope="col">Recorded By</th><th scope="col"><span class="sr-only">Note options</span></th></tr></thead>
       <tbody id="note-rows"></tbody>
      </table>
      <p class="resident-log-empty page-empty" id="notes-empty">Keep reminders and important details here.</p>
     </div>
     <form id="note-form" class="resident-note-composer">
      <label><span class="sr-only">Important note</span><textarea id="note-entry" placeholder="Write an important note?" maxlength="2000" rows="1" required></textarea></label>
      <button class="button" type="submit">Save</button>
      <button class="button outline" type="button" id="note-cancel" hidden>Cancel edit</button>
     </form>
    </section>
    <p id="activity-status" class="resident-log-status" role="status" aria-live="polite"></p>
   </div>`
});

console.log('done');

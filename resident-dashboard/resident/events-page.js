/* Building events — month / week / day calendar + list.
   Requires: icons.js, utils.js, mockdata.js, announcements-data.js */

const EVENT_CHIP_COLORS = ['is-blue', 'is-rose', 'is-teal', 'is-amber'];
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isBuildingEvent(item) {
  return item?.type === 'event';
}

function getBuildingEvents() {
  return getAnnouncements().filter(isBuildingEvent).map(normalizeBuildingEvent);
}

function normalizeBuildingEvent(item) {
  const eventDate = item.eventDate || item.postedAt;
  return { ...item, eventDate };
}

function sortEventsSoonestFirst(list) {
  return [...list].sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
}

function formatEventDay(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function formatClock(date) {
  try {
    return date.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase();
  } catch {
    return '';
  }
}

function formatEventTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return formatClock(date);
}

function formatEventTimeRange(item) {
  const startDate = new Date(item.eventDate);
  if (Number.isNaN(startDate.getTime())) return item.eventWhen || '';
  const endDate = new Date(startDate);
  endDate.setMinutes(endDate.getMinutes() + 60);
  return `${formatClock(startDate)} - ${formatClock(endDate)}`;
}

function eventDayKey(isoOrDate) {
  if (isoOrDate instanceof Date) {
    if (Number.isNaN(isoOrDate.getTime())) return '';
    return `${isoOrDate.getFullYear()}-${String(isoOrDate.getMonth() + 1).padStart(2, '0')}-${String(isoOrDate.getDate()).padStart(2, '0')}`;
  }
  const raw = String(isoOrDate || '');
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return eventDayKey(d);
}

function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function eventChipTone(item) {
  let hash = 0;
  for (const char of String(item.id || item.title || '')) hash = (hash + char.charCodeAt(0) * 17) % EVENT_CHIP_COLORS.length;
  return EVENT_CHIP_COLORS[hash];
}

function eventDetailHtml(item) {
  const when = item.eventWhen || [formatEventDay(item.eventDate), formatEventTime(item.eventDate)].filter(Boolean).join(' · ');
  const meta = [when, item.category, item.postedBy].filter(Boolean).join(' · ');
  return `<div class="dialog-info">${escapeAnnouncementHtml(meta)}</div><p class="announcement-message">${escapeAnnouncementHtml(item.body || item.summary || '')}</p>`;
}

function renderEventRow(item) {
  const when = item.eventWhen || [formatEventDay(item.eventDate), formatEventTime(item.eventDate)].filter(Boolean).join(' · ');
  const icon = ['pool', 'users', 'building', 'megaphone', 'calendar'].includes(item.icon) ? item.icon : 'calendar';
  return `<button type="button" class="announcement event-row" data-event="${escapeAnnouncementHtml(item.id)}">
    <span class="tile-icon"><i data-icon="${icon}"></i></span>
    <span>
      <strong>${escapeAnnouncementHtml(item.title)}</strong>
      <small>${escapeAnnouncementHtml(item.summary || '')}</small>
      <em>${escapeAnnouncementHtml(when)}</em>
    </span>
    <i data-icon="chevron"></i>
  </button>`;
}

function renderEventChip(item, { compact = false } = {}) {
  const range = formatEventTimeRange(item);
  const label = range ? `${range} ${item.title}` : item.title;
  return `<button type="button" class="events-cal-chip ${eventChipTone(item)}${compact ? ' is-compact' : ''}" data-event="${escapeAnnouncementHtml(item.id)}" title="${escapeAnnouncementHtml(label)}">
    <span class="events-cal-chip-time">${escapeAnnouncementHtml(range)}</span>
    <span class="events-cal-chip-title">${escapeAnnouncementHtml(item.title)}</span>
  </button>`;
}

let calendarCursor = new Date();
calendarCursor.setHours(12, 0, 0, 0);
let eventsMode = 'calendar'; /* calendar | list */
let calendarRange = 'month'; /* month | week | day */

function rangeBounds() {
  if (calendarRange === 'week') {
    const start = startOfWeek(calendarCursor);
    start.setHours(0, 0, 0, 0);
    const end = addDays(start, 7);
    return { start, end };
  }
  if (calendarRange === 'day') {
    const start = new Date(calendarCursor);
    start.setHours(0, 0, 0, 0);
    const end = addDays(start, 1);
    return { start, end };
  }
  const start = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1);
  const end = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1);
  return { start, end };
}

function upcomingEvents() {
  const { start, end } = rangeBounds();
  return sortEventsSoonestFirst(
    getBuildingEvents().filter(item => {
      const when = new Date(item.eventDate);
      return when >= start && when < end;
    })
  );
}

function eventsOnDay(key) {
  return sortEventsSoonestFirst(getBuildingEvents().filter(item => eventDayKey(item.eventDate) === key));
}

function todayKey() {
  return eventDayKey(new Date());
}

function renderDayCell(date, { maxChips = 3, showWeekday = false } = {}) {
  const key = eventDayKey(date);
  const dayEvents = eventsOnDay(key);
  const classes = ['events-cal-cell'];
  if (key < todayKey()) classes.push('is-past');
  if (key === todayKey()) classes.push('is-today');
  if (dayEvents.length) classes.push('has-event');

  const visible = dayEvents.slice(0, maxChips);
  const overflow = dayEvents.length - visible.length;
  const chips = visible.map(item => renderEventChip(item)).join('');
  const more = overflow > 0 ? `<span class="events-cal-more">+${overflow} more</span>` : '';
  const weekday = showWeekday
    ? `<span class="events-cal-weekday">${WEEKDAY_LABELS[date.getDay()]}</span>`
    : '';

  return `<div class="${classes.join(' ')}" data-day="${key}">
    <div class="events-cal-dayhead">
      ${weekday}
      <span class="events-cal-daynum">${date.getDate()}</span>
    </div>
    <div class="events-cal-events">${chips}${more}</div>
  </div>`;
}

function syncModeButtons() {
  document.querySelectorAll('[data-events-mode]').forEach(button => {
    const on = button.dataset.eventsMode === eventsMode;
    button.setAttribute('aria-selected', String(on));
    button.tabIndex = on ? 0 : -1;
  });
}

function syncRangeButtons() {
  document.querySelectorAll('[data-events-range]').forEach(button => {
    const on = button.dataset.eventsRange === calendarRange;
    button.setAttribute('aria-selected', String(on));
    button.tabIndex = on ? 0 : -1;
  });
}

function updateLabel() {
  const label = document.querySelector('#events-calendar-label');
  if (!label) return;

  if (calendarRange === 'month') {
    label.textContent = calendarCursor.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
  } else if (calendarRange === 'week') {
    const start = startOfWeek(calendarCursor);
    const end = addDays(start, 6);
    const sameMonth = start.getMonth() === end.getMonth();
    const startText = start.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
    const endText = end.toLocaleDateString('en-CA', sameMonth ? { day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
    label.textContent = `${startText} – ${endText}`;
  } else {
    label.textContent = calendarCursor.toLocaleDateString('en-CA', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }
}

function renderMonthView(grid, weekdays) {
  if (weekdays) {
    weekdays.hidden = false;
    weekdays.innerHTML = WEEKDAY_LABELS.map(day => `<span>${day}</span>`).join('');
  }
  grid.className = 'events-cal-grid is-month';

  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const first = new Date(year, month, 1, 12);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startPad + daysInMonth) / 7) * 7;
  const cells = [];

  for (let i = 0; i < totalCells; i += 1) {
    const dayNumber = i - startPad + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      cells.push('<div class="events-cal-cell is-pad" aria-hidden="true"></div>');
      continue;
    }
    cells.push(renderDayCell(new Date(year, month, dayNumber, 12), { maxChips: 3 }));
  }
  grid.innerHTML = cells.join('');
}

function renderWeekView(grid, weekdays) {
  if (weekdays) {
    weekdays.hidden = false;
    weekdays.innerHTML = WEEKDAY_LABELS.map(day => `<span>${day}</span>`).join('');
  }
  grid.className = 'events-cal-grid is-week';
  const start = startOfWeek(calendarCursor);
  grid.innerHTML = Array.from({ length: 7 }, (_, index) =>
    renderDayCell(addDays(start, index), { maxChips: 8 })
  ).join('');
}

function renderDayView(grid, weekdays) {
  if (weekdays) weekdays.hidden = true;
  grid.className = 'events-cal-grid is-day';
  const key = eventDayKey(calendarCursor);
  const dayEvents = eventsOnDay(key);
  const classes = ['events-day-board'];
  if (key < todayKey()) classes.push('is-past');
  if (key === todayKey()) classes.push('is-today');

  const body = dayEvents.length
    ? dayEvents.map(item => renderEventChip(item)).join('')
    : '<p class="events-empty">No events on this day.</p>';

  grid.innerHTML = `<div class="${classes.join(' ')}" data-day="${key}">
    <div class="events-cal-events is-day-list">${body}</div>
  </div>`;
}

function refreshUpcoming() {
  const listEl = document.querySelector('#events-list');
  const emptyEl = document.querySelector('#events-empty');
  if (!listEl) return;
  const items = upcomingEvents();
  if (!items.length) {
    listEl.innerHTML = '';
    if (emptyEl) {
      emptyEl.textContent = calendarRange === 'day'
        ? 'No events on this day.'
        : calendarRange === 'week'
          ? 'No events in this week.'
          : 'No events in this month.';
      emptyEl.hidden = false;
    }
    return;
  }
  if (emptyEl) emptyEl.hidden = true;
  listEl.innerHTML = items.map(renderEventRow).join('');
  renderIcons(listEl);
}

/* "Coming up" side panel: the next events from now, independent of the calendar range. */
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
    return `<li>
      <button type="button" class="events-coming-item" data-event="${escapeAnnouncementHtml(item.id)}">
        <span class="events-coming-date" aria-hidden="true"><span>${month}</span><strong>${date.getDate()}</strong></span>
        <span class="events-coming-copy">
          <strong>${escapeAnnouncementHtml(item.title)}</strong>
          <small>${escapeAnnouncementHtml(comingUpWhen(date))}</small>
        </span>
      </button>
    </li>`;
  }).join('');
}

function syncUrl() {
  const url = new URL(location.href);
  if (eventsMode === 'list') url.hash = 'list';
  else if (calendarRange === 'week') url.hash = 'week';
  else if (calendarRange === 'day') url.hash = 'day';
  else url.hash = '';
  history.replaceState(null, '', url.pathname + url.search + url.hash);
}

function renderEventsPage() {
  renderComingUp();
  const grid = document.querySelector('#events-calendar-grid');
  const weekdays = document.querySelector('#events-cal-weekdays');
  const calendarPanel = document.querySelector('#events-calendar-panel');
  const listPanel = document.querySelector('#events-list-panel');
  const heading = document.querySelector('#events-cal-nav');
  const rangeSwitch = document.querySelector('#events-range-switch');

  syncModeButtons();
  syncRangeButtons();

  updateLabel();
  if (heading) heading.hidden = false;
  if (rangeSwitch) rangeSwitch.hidden = false;
  renderIcons(document.querySelector('#events-cal-nav'));

  if (eventsMode === 'list') {
    if (calendarPanel) calendarPanel.hidden = true;
    if (listPanel) listPanel.hidden = false;
    refreshUpcoming();
    return;
  }

  if (calendarPanel) calendarPanel.hidden = false;
  if (listPanel) listPanel.hidden = true;
  if (!grid) return;

  if (calendarRange === 'week') renderWeekView(grid, weekdays);
  else if (calendarRange === 'day') renderDayView(grid, weekdays);
  else renderMonthView(grid, weekdays);
}

function selectEventsMode(mode) {
  eventsMode = mode === 'list' ? 'list' : 'calendar';
  syncUrl();
  renderEventsPage();
}

function selectEventsRange(range) {
  calendarRange = ['month', 'week', 'day'].includes(range) ? range : 'month';
  eventsMode = 'calendar';
  syncUrl();
  renderEventsPage();
}

function shiftCalendar(delta) {
  if (calendarRange === 'week') calendarCursor = addDays(calendarCursor, delta * 7);
  else if (calendarRange === 'day') calendarCursor = addDays(calendarCursor, delta);
  else {
    const day = Math.min(calendarCursor.getDate(), 28);
    calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + delta, day, 12);
  }
  renderEventsPage();
}

function openEvent(id) {
  const item = normalizeBuildingEvent(findAnnouncementById(id));
  if (!item || !isBuildingEvent(item)) return;
  const reg=recordsOf('registration').find(r=>r.eventId===id);
  const active=reg?.status==='registered';
  const canJoin=reg?.status!=='attended'&&item.eventDate.slice(0,10)>=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Edmonton'}).format(new Date());
  openModal(item.title,eventDetailHtml(item)+(canJoin?`<button class="ms-button" id="rsvp">${active?'Cancel registration':'Register for event'}</button>`:''));
  document.querySelector('#rsvp')?.addEventListener('click',async event=>{
    event.target.disabled=true;
    try{
      const saved=await sendAction('register',{id,register:!active});
      if(reg)Object.assign(reg,saved);else portal.items.push(saved);
      document.querySelector('#modal').close();
      toast(active?'Registration cancelled.':'Registration saved.');
    }catch(err){event.target.disabled=false;toast(err.message);}
  });
}

function initialState() {
  const hash = location.hash.replace('#', '');
  const params = new URLSearchParams(location.search);
  const view = hash || params.get('view') || 'month';
  if (view === 'list') {
    eventsMode = 'list';
    calendarRange = 'month';
    return;
  }
  eventsMode = 'calendar';
  calendarRange = ['week', 'day'].includes(view) ? view : 'month';
}

initialState();
renderEventsPage();
renderIcons();

document.addEventListener('click', event => {
  const mode = event.target.closest('[data-events-mode]');
  if (mode) {
    selectEventsMode(mode.dataset.eventsMode);
    return;
  }

  const range = event.target.closest('[data-events-range]');
  if (range) {
    selectEventsRange(range.dataset.eventsRange);
    return;
  }

  const nav = event.target.closest('[data-cal-nav]');
  if (nav) {
    shiftCalendar(nav.dataset.calNav === 'prev' ? -1 : 1);
    return;
  }

  const day = event.target.closest('[data-day]');
  if (day && !event.target.closest('[data-event]') && eventsMode === 'calendar' && calendarRange === 'month') {
    const [y, m, d] = day.dataset.day.split('-').map(Number);
    calendarCursor = new Date(y, m - 1, d, 12);
    selectEventsRange('day');
    return;
  }

  const chipOrRow = event.target.closest('[data-event]');
  if (chipOrRow) openEvent(chipOrRow.dataset.event);
});

window.addEventListener('hashchange', () => {
  initialState();
  renderEventsPage();
});

window.addEventListener('storage', event => {
  if (event.key !== ANNOUNCEMENT_STORAGE_KEY && event.key !== null) return;
  renderEventsPage();
});

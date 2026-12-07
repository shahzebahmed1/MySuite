/* Building-wide calendar exposes only amenity names and reserved times. */
(() => {
  const panel = document.querySelector('#amenity-calendar-panel');
  const grid = document.querySelector('#amenity-calendar-grid');
  const filter = document.querySelector('#amenity-calendar-space');
  const today = () => amenityNowParts().date;
  let selectedDay = today();
  let month = new Date(`${selectedDay.slice(0, 7)}-01T12:00:00Z`);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const monthFormat = new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dayFormat = new Intl.DateTimeFormat('en-CA', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const dayKey = date => date.toISOString().slice(0, 10);
  function clock(value) {
    const [hour, minute] = value.split(':').map(Number);
    return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  }
  function rows() {
    const stored = getAmenityBookings();
    const ids = new Set(stored.map(row => row.id));
    return [...stored, ...demoAmenityActiveBookings(), ...demoAmenityPastBookings()]
      .filter(row => row.status === 'confirmed' && (stored.includes(row) || !ids.has(row.id)))
      .filter(row => filter.value === 'all' || row.amenity === filter.value)
      .map(row => ({ amenity: row.amenity, date: row.date, endDate: row.endDate || row.date,
        startTime: row.startTime, endTime: row.endTime, daily: row.bookingType === 'daily',
        name: BOOKABLE_AMENITIES[row.amenity]?.name || 'Amenity' }))
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  }
  function onDay(rows, date) {
    return rows.filter(row => `${row.date}T${row.startTime}` < `${date}T23:59`
      && `${row.endDate}T${row.endTime}` > `${date}T00:00`);
  }
  function render(focusDay = false) {
    try {
      const bookings = rows();
      document.querySelector('#amenity-calendar-month').textContent = monthFormat.format(month);
      const first = new Date(month); first.setUTCDate(1 - month.getUTCDay());
      const last = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0, 12));
      const count = Math.ceil((month.getUTCDay() + last.getUTCDate()) / 7) * 7;
      grid.innerHTML = Array.from({ length: count }, (_, index) => {
        const date = new Date(first); date.setUTCDate(first.getUTCDate() + index);
        const key = dayKey(date), entries = onDay(bookings, key);
        const label = `${dayFormat.format(date)}, ${entries.length} ${entries.length === 1 ? 'booking' : 'bookings'}`;
        const names = entries.slice(0, 2).map(entry => `<span class="amenity-calendar-chip">${escape(entry.name)}</span>`).join('');
        return `<button type="button" class="amenity-calendar-day${date.getUTCMonth() !== month.getUTCMonth() ? ' is-outside' : ''}${key === today() ? ' is-today' : ''}" data-booking-day="${key}" aria-label="${escape(label)}" aria-pressed="${key === selectedDay}" tabindex="${key === selectedDay ? '0' : '-1'}"><span class="amenity-day-number">${date.getUTCDate()}</span><span class="amenity-day-summary">${names}${entries.length > 2 ? `<span class="amenity-calendar-more">+${entries.length - 2} more</span>` : ''}</span>${entries.length ? `<span class="amenity-mobile-count">${entries.length}</span>` : ''}</button>`;
      }).join('');
      const entries = onDay(bookings, selectedDay);
      document.querySelector('#amenity-day-heading').textContent = dayFormat.format(new Date(`${selectedDay}T12:00:00Z`));
      document.querySelector('#amenity-day-count').textContent = `${entries.length} ${entries.length === 1 ? 'booking' : 'bookings'}${filter.value === 'all' ? ' across the building' : ''}`;
      document.querySelector('#amenity-day-bookings').innerHTML = entries.length ? entries.map(entry => {
        const range = entry.daily ? 'All day' : `${entry.date < selectedDay ? '12:00 AM' : clock(entry.startTime)} – ${entry.endDate > selectedDay ? '12:00 AM' : clock(entry.endTime)}`;
        return `<article class="amenity-agenda-booking"><strong>${escape(entry.name)}</strong><span>${escape(range)}</span></article>`;
      }).join('') : '<p class="amenity-calendar-empty">No bookings for this date. Choose another date or space to see reserved times.</p>';
      if (focusDay) grid.querySelector(`[data-booking-day="${selectedDay}"]`)?.focus({ preventScroll: true });
    } catch (error) {
      document.querySelector('#amenity-day-bookings').textContent = error.message || 'Could not load the building calendar. Please try again.';
    }
  }
  function selectDate(key, focus = false) {
    selectedDay = key; month = new Date(`${key.slice(0, 7)}-01T12:00:00Z`); render(focus);
  }
  function moveMonth(offset) {
    month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1, 12));
    selectedDay = dayKey(month); render();
  }
  for (const [id, space] of Object.entries(BOOKABLE_AMENITIES)) {
    const option = document.createElement('option'); option.value = id; option.textContent = space.name; filter.append(option);
  }
  document.querySelector('#amenity-month-prev').addEventListener('click', () => moveMonth(-1));
  document.querySelector('#amenity-month-next').addEventListener('click', () => moveMonth(1));
  document.querySelector('#amenity-calendar-today').addEventListener('click', () => selectDate(today()));
  filter.addEventListener('change', () => render());
  grid.addEventListener('click', event => { const button = event.target.closest('[data-booking-day]'); if (button) selectDate(button.dataset.bookingDay, true); });
  grid.addEventListener('keydown', event => {
    const button = event.target.closest('[data-booking-day]'); if (!button) return;
    const date = new Date(`${button.dataset.bookingDay}T12:00:00Z`);
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -date.getUTCDay(), End: 6 - date.getUTCDay() };
    if (!(event.key in offsets)) return;
    event.preventDefault(); date.setUTCDate(date.getUTCDate() + offsets[event.key]); selectDate(dayKey(date), true);
  });
  document.addEventListener('amenity:calendar-open', () => render());
})();

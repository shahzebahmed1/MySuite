/* Simplified resident amenities booking UI. Requires amenities-data.js. */
(function initAmenitiesPage() {
  let tab = location.hash==='#mine'?'mine':'book';
  const viewButton = document.querySelector('#amenity-view-bookings');
  const calendarButton = document.querySelector('#amenity-view-calendar');
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'amenity-back';
  backButton.hidden = true;
  backButton.innerHTML = '<i data-icon="left"></i>Back to Amenity Bookings';
  const form = document.querySelector('#amenity-form');
  const formError = document.querySelector('#amenity-form-error');
  const pageError = document.querySelector('#amenity-page-error');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));

  const choices=form.querySelector('.amenity-choices');
  const photos={'common-area':'common-area',pool:'pool','gym-test':'gym','games-room-test':'games-room'};
  choices.innerHTML='<legend class="sr-only">Amenity</legend>'+Object.entries(BOOKABLE_AMENITIES).filter(([,a])=>a.bookingType!=='daily').map(([id,a])=>`<label class="amenity-choice"><input type="radio" name="amenity" value="${escape(id)}" required><img class="amenity-photo" src="../assets/amenity-${photos[id]||'common-area'}.jpg" alt=""><span class="amenity-photo-copy"><strong>${escape(a.name)}</strong><span>${formatAmenityPrice(a.feeCents)} per booking</span></span></label>`).join('');
  function formatTime(value) {
    const [hour, minute] = String(value || '').split(':').map(Number);
    if (!Number.isFinite(hour)) return value || '';
    return `${hour % 12 || 12}:${String(minute || 0).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  }

  function formatDate(date) {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
      }).format(new Date(`${date}T12:00:00Z`));
    } catch {
      return date;
    }
  }

  function showError(el, message) {
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function bookings() {
    try {
      const owned = myAmenityBookings();
      return owned.sort((a, b) => {
        const activeOrder = Number(amenityBookingIsUpcoming(b)) - Number(amenityBookingIsUpcoming(a));
        const dateOrder = `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`);
        return activeOrder || (amenityBookingIsUpcoming(a) ? dateOrder : -dateOrder);
      });
    } catch (error) {
      showError(pageError, error.message || 'Could not load bookings.');
      return [];
    }
  }

  function render() {
    const all = bookings();
    viewButton.hidden = tab !== 'book';
    calendarButton.hidden = tab === 'calendar';
    backButton.hidden = tab === 'book';
    const heading = document.querySelector('.topbar-page-copy h1');
    const description = document.querySelector('.topbar-page-note');
    if (heading) heading.textContent = tab === 'book' ? 'Amenity Bookings' : tab === 'mine' ? 'My Bookings' : 'Building Bookings';
    if (description) description.hidden = tab !== 'book';
    document.querySelector('#amenity-book-panel').hidden = tab !== 'book';
    const listPanel = document.querySelector('#amenity-list-panel');
    listPanel.hidden = tab !== 'mine';
    document.querySelector('#amenity-calendar-panel').hidden = tab !== 'calendar';
    if (tab === 'calendar') { document.dispatchEvent(new Event('amenity:calendar-open')); return; }
    if (tab === 'book') return;

    const rows = all;
    const list = document.querySelector('#amenity-list');
    const empty = document.querySelector('#amenity-empty');
    if (!rows.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = 'Your amenity bookings will appear here.';
      return;
    }
    empty.hidden = true;
    list.innerHTML = rows.map(row => {
      const name = BOOKABLE_AMENITIES[row.amenity]?.name || row.amenity;
      const when = `${formatDate(row.date)} · ${formatTime(row.startTime)} – ${formatTime(row.endTime)}`;
      const upcoming = amenityBookingIsUpcoming(row);
      const label = row.status === 'cancelled' ? 'Cancelled' : upcoming ? 'Upcoming' : 'Completed';
      const cancel = upcoming && !row.demo
        ? `<button class="button outline compact" type="button" data-cancel-amenity="${escape(row.id)}">Cancel</button>`
        : `<span class="page-pill ${row.status === 'cancelled' ? 'is-pending' : 'is-done'}">${escape(label)}</span>`;
      return `<article class="page-row">
        <div><strong>${escape(name)}</strong><span>${escape(when)}</span>${row.notes ? `<small>${escape(row.notes)}</small>` : ''}</div>
        ${cancel}
      </article>`;
    }).join('');
  }

  form?.addEventListener('submit', async event => {
    event.preventDefault();
    showError(formError, '');
    const data = Object.fromEntries(new FormData(form));
    try {
      await createAmenityBooking(data);
      form.reset();
      const date = form.elements.namedItem('date');
      if (date) date.value = amenityNowParts().date;
      tab = 'mine';
      render();
      toast('Amenity booked.');
      renderIcons(document.querySelector('#amenity-list'));
    } catch (error) {
      showError(formError, error.message || 'Could not book that time.');
    }
  });

  document.addEventListener('click', async event => {
    const cancel = event.target.closest('[data-cancel-amenity]');
    if (!cancel) return;
    try {
      await cancelAmenityBooking(cancel.dataset.cancelAmenity);
      toast('Booking cancelled.');
      render();
    } catch (error) {
      showError(pageError, error.message || 'Could not cancel that booking.');
    }
  });

  viewButton.addEventListener('click', () => { tab = 'mine'; render(); backButton.focus(); });
  calendarButton.addEventListener('click', () => { tab = 'calendar'; render(); backButton.focus(); });
  backButton.addEventListener('click', () => { tab = 'book'; render(); viewButton.focus(); });
  document.addEventListener('DOMContentLoaded', () => {
    const heading = document.querySelector('.topbar-page-copy h1');
    if (!heading) return;
    const row = document.createElement('div'); row.className = 'amenity-heading-row';
    const actions = document.createElement('div'); actions.className = 'amenity-heading-actions';
    heading.before(backButton, row); row.append(heading, actions); actions.append(calendarButton, viewButton);
    renderIcons(backButton);
    render();
  });
  const dateInput = form?.elements.namedItem('date');
  if (dateInput && !dateInput.value) {
    try { dateInput.value = amenityNowParts().date; dateInput.min = amenityNowParts().date; } catch { /* ignore */ }
  }
  render();
  renderIcons(document.querySelector('#amenity-book-panel'));
  window.addEventListener('storage', event => { if (!event.key || event.key === AMENITY_STORAGE_KEY) render(); });
})();

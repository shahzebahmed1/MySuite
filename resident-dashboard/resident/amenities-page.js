/* Simplified resident amenities booking UI. Requires amenities-data.js. */
(function initAmenitiesPage() {
  let tab = 'book';
  const form = document.querySelector('#amenity-form');
  const formError = document.querySelector('#amenity-form-error');
  const pageError = document.querySelector('#amenity-page-error');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));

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
      const demos = [...demoAmenityActiveBookings(), ...demoAmenityPastBookings()]
        .filter(row => !owned.some(item => item.id === row.id));
      return [...owned, ...demos].sort((a, b) => {
        const activeOrder = Number(amenityBookingIsUpcoming(b)) - Number(amenityBookingIsUpcoming(a));
        return activeOrder || `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`);
      });
    } catch (error) {
      showError(pageError, error.message || 'Could not load bookings.');
      return [];
    }
  }

  function render() {
    const all = bookings();
    const active = all.filter(row => amenityBookingIsUpcoming(row));
    const past = all.filter(row => !amenityBookingIsUpcoming(row));
    document.querySelectorAll('[data-amenity-tab]').forEach(button => {
      const selected = button.dataset.amenityTab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      const count = button.querySelector('[data-tab-count]');
      if (count) count.textContent = button.dataset.amenityTab === 'active' ? active.length : past.length;
    });
    document.querySelector('#amenity-book-panel').hidden = tab !== 'book';
    const listPanel = document.querySelector('#amenity-list-panel');
    listPanel.hidden = tab === 'book';
    if (tab === 'book') return;

    const rows = tab === 'active' ? active : past;
    document.querySelector('#amenity-list-title').textContent = tab === 'active' ? 'Active bookings' : 'Past bookings';
    const list = document.querySelector('#amenity-list');
    const empty = document.querySelector('#amenity-empty');
    if (!rows.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = tab === 'active' ? 'You have no upcoming amenity bookings.' : 'No past bookings yet.';
      return;
    }
    empty.hidden = true;
    list.innerHTML = rows.map(row => {
      const name = BOOKABLE_AMENITIES[row.amenity]?.name || row.amenity;
      const when = `${formatDate(row.date)} · ${formatTime(row.startTime)} – ${formatTime(row.endTime)}`;
      const cancel = tab === 'active' && !row.demo
        ? `<button class="button outline compact" type="button" data-cancel-amenity="${escape(row.id)}">Cancel</button>`
        : `<span class="page-pill ${row.status === 'cancelled' ? 'is-pending' : 'is-done'}">${escape(row.status || 'confirmed')}</span>`;
      return `<article class="page-row">
        <div><strong>${escape(name)}</strong><span>${escape(when)}</span>${row.notes ? `<small>${escape(row.notes)}</small>` : ''}</div>
        ${cancel}
      </article>`;
    }).join('');
  }

  form?.addEventListener('submit', event => {
    event.preventDefault();
    showError(formError, '');
    const data = Object.fromEntries(new FormData(form));
    try {
      createAmenityBooking(data);
      form.reset();
      const date = form.elements.namedItem('date');
      if (date) date.value = amenityNowParts().date;
      tab = 'active';
      render();
      toast('Amenity booked.');
      renderIcons(document.querySelector('#amenity-list'));
    } catch (error) {
      showError(formError, error.message || 'Could not book that time.');
    }
  });

  document.addEventListener('click', event => {
    const tabButton = event.target.closest('[data-amenity-tab]');
    if (tabButton) {
      tab = tabButton.dataset.amenityTab;
      render();
      return;
    }
    const cancel = event.target.closest('[data-cancel-amenity]');
    if (!cancel) return;
    try {
      cancelAmenityBooking(cancel.dataset.cancelAmenity);
      toast('Booking cancelled.');
      render();
    } catch (error) {
      showError(pageError, error.message || 'Could not cancel that booking.');
    }
  });

  const dateInput = form?.elements.namedItem('date');
  if (dateInput && !dateInput.value) {
    try { dateInput.value = amenityNowParts().date; dateInput.min = amenityNowParts().date; } catch { /* ignore */ }
  }
  render();
  renderIcons(document.querySelector('#amenity-book-panel'));
})();

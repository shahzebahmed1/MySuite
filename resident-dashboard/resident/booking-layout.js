(() => {
  const key = 'mysuite-resident-booking-layout-v1';
  const column = document.querySelector('.home-bookings-column');
  const control = document.querySelector('.booking-layout-control');
  if (!column || !control) return;
  const heading = column.querySelector('.bookings-section-heading');
  const promo = column.querySelector('#booking-promo');
  const bookings = column.querySelector('#schedule');
  const services = column.querySelector('#maint-queue');
  if (!promo || !bookings || !services) return;

  function apply(value) {
    const layout = ['card-first', 'title-first', 'bookings-first'].includes(value) ? value : 'title-first';
    const order = layout === 'card-first'
      ? [promo, heading, bookings]
      : layout === 'bookings-first' ? [heading, bookings, promo]
      : [heading, promo, bookings];
    const fragment = document.createDocumentFragment();
    order.filter(Boolean).forEach(node => fragment.append(node));
    column.insertBefore(fragment, services);
    column.dataset.bookingLayout = layout;
    control.querySelectorAll('input').forEach(input => {
      input.checked = input.value === layout;
    });
  }

  let initial = 'title-first';
  try { initial = localStorage.getItem(key) || initial; } catch {}
  apply(initial);
  control.addEventListener('change', event => {
    if (!event.target.matches('input[name="booking-layout"]')) return;
    apply(event.target.value);
    try { localStorage.setItem(key, event.target.value); } catch {}
  });
  window.addEventListener('storage', event => {
    if (event.key === key) apply(event.newValue);
  });
})();

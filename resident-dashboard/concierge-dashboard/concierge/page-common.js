/* Shared chrome for resident subpages. Requires icons.js, utils.js, mockdata.js. */
renderIcons();
applyLoggedInUser('concierge');

function closeMenu() {
  document.querySelector('.sidebar')?.classList.remove('open');
  document.querySelector('.scrim')?.classList.remove('visible');
  document.querySelector('.mobile-toggle')?.setAttribute('aria-expanded', 'false');
}

document.querySelector('.sidebar nav')?.addEventListener('click', event => {
  const link = event.target.closest('a.nav-item');
  if (!link) return;
  closeMenu();
});

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'menu') {
    const open = document.querySelector('.sidebar')?.classList.toggle('open');
    document.querySelector('.scrim')?.classList.toggle('visible', open);
    document.querySelector('.mobile-toggle')?.setAttribute('aria-expanded', String(Boolean(open)));
    return;
  }
  if (action === 'close-menu') closeMenu();
  if (action === 'close-modal') modal?.close();
  if (action === 'notifications') {
    openModal('Notifications', '<p>Nothing new right now.</p><div class="dialog-info">Building notices and package updates will appear here.</div>');
    return;
  }
  if (action === 'settings') {
    openModal('Settings', '<p>Account and building preferences will live here.</p><div class="dialog-info">Notifications · Appearance · Privacy</div>');
    return;
  }
  if (action === 'help') {
    openModal('Concierge Help', '<p>Use these pages to track packages, service requests, bookings, and community updates across the building.</p>');
  }
});

modal?.addEventListener('click', event => {
  if (event.target === modal) {
    const r = modal.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) modal.close();
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenu();
});

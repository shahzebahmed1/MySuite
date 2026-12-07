/* MySuite — Resident sidebar status counts.
   Adds pending package and open service-request counts to the navigation. */

(() => {
  function navItem(href) {
    return [...document.querySelectorAll('.sidebar .nav-item')]
      .find(item => item.getAttribute('href') === href) || null;
  }

  function setBadge(link, count, label) {
    if (!link) return;
    link.querySelector('.sidebar-status-badge')?.remove();
    if (!count) return;
    const badge = document.createElement('span');
    badge.className = 'sidebar-status-badge';
    badge.textContent = String(count);
    badge.title = `${count} ${label}`;
    link.append(badge);
  }

  function render() {
    let packages = 0;
    let requests = 0;
    try {
      const suite = String(getCurrentResident?.()?.suite || '');
      const mine = item => !suite || String(item.suite || '') === suite;
      packages = (typeof getPackages === 'function' ? getPackages() : [])
        .filter(item => item.status === 'pending' && mine(item)).length;
      requests = (typeof getMaintenance === 'function' ? getMaintenance() : [])
        .filter(item => item.status !== 'completed' && mine(item)).length;
    } catch { /* Sidebar counts are optional when local records are unavailable. */ }

    setBadge(navItem('packages.html'), packages, packages === 1 ? 'pending package' : 'pending packages');
    setBadge(navItem('service-requests.html'), requests, requests === 1 ? 'open service request' : 'open service requests');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
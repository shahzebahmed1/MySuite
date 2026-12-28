const PACKAGE_STORAGE_KEY='packages';
function getPackages(){return recordsOf('package');}
function sortPackagesNewestFirst(list) {
  return [...list].sort((a, b) => new Date(b.receivedAt) - new Date(a.receivedAt));
}

function formatPackageTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

/* "today 9:05 a.m." / "yesterday" / "3 days ago" — an arrival time alone reads
   as if the package landed this morning, however old it actually is. */
function formatPackageAge(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const startOfDay = value => {
    const copy = new Date(value);
    copy.setHours(0, 0, 0, 0);
    return copy;
  };
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (days < 0) return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (days === 0) return `today ${formatPackageTime(iso)}`;
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatPackageWhen(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    return `${date} · ${formatPackageTime(iso)}`;
  } catch {
    return '';
  }
}

function formatDateTime(iso) {
  if (!iso) return '—';
  return formatPackageWhen(iso) || '—';
}

function carrierLogoFile(carrier) {
  const map = {
    Amazon: 'amazon.svg',
    UPS: 'ups.svg',
    FedEx: 'fedex.svg',
    'Canada Post': 'canada-post.svg',
    Other: 'other.svg'
  };
  return map[carrier] || 'other.svg';
}

function carrierLogoSrc(carrier) {
  return `../assets/carriers/${carrierLogoFile(carrier || 'Other')}`;
}

function carrierLogoHtml(carrier) {
  const label = carrier || 'Other';
  return `<span class="carrier-cell"><img class="carrier-logo" src="${carrierLogoSrc(label)}" alt="" width="28" height="28">${label}</span>`;
}

function packageStatusLabel(status) {
  if (status === 'delivered') return 'Delivered';
  if (status === 'picked-up') return 'Picked up';
  if (status === 'pending') return 'Awaiting pickup';
  return status || 'Awaiting pickup';
}

function packageStatusClass(status) {
  if (status === 'pending') return 'status';
  return 'assigned-badge';
}

function countPending(list) {
  return list.filter(p => p.status === 'pending').length;
}

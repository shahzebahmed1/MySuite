const MAINTENANCE_STORAGE_KEY='requests';
function getMaintenance(){return recordsOf('request');}
function sortMaintenanceNewestFirst(list) {
  return [...list].sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt));
}

function formatMaintenanceTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatMaintenanceWhen(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    return `${date} · ${formatMaintenanceTime(iso)}`;
  } catch {
    return '';
  }
}

function formatMaintenanceDateTime(iso) {
  if (!iso) return '—';
  return formatMaintenanceWhen(iso) || '—';
}

function parseMaintenanceReportedAt(value) {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function maintenanceSummary(item) {
  return String(item?.title || item?.note || 'Maintenance request').trim();
}

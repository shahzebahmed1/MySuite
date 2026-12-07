/* Resident maintenance queue (localStorage).
   Requires: shared/utils.js, shared/mockdata.js (DEMO_RESIDENTS, getCurrentResident). */

const MAINTENANCE_STORAGE_KEY = 'mysuite-resident-maintenance-v2';

const MAINTENANCE_SEED = [
  {
    id: 'mnt-4822',
    suite: '101',
    residentName: 'Maria Santos',
    title: 'Kitchen tap dripping',
    note: 'Cold water tap in the kitchen drips overnight.',
    status: 'pending',
    reportedAt: demoDaysAgo(3, 8, 40),
    reportedBy: 'Front desk',
    completedAt: null,
    completedBy: null
  },
  {
    id: 'mnt-4817',
    suite: '101',
    residentName: 'Maria Santos',
    title: 'Hallway light replaced',
    note: 'Replaced the faulty light fixture outside the suite.',
    status: 'completed',
    reportedAt: demoDaysAgo(12, 10, 0),
    reportedBy: 'Front desk',
    completedAt: demoDaysAgo(11, 15, 30),
    completedBy: 'Marcus Torres'
  },
  {
    id: 'mnt-4821',
    suite: '1204',
    residentName: 'Alex Morgan',
    title: 'Kitchen sink leak',
    note: 'Water leaking from pipe below the kitchen sink.',
    status: 'pending',
    reportedAt: demoDaysAgo(6, 9, 20),
    reportedBy: 'Front desk',
    completedAt: null,
    completedBy: null
  },
  {
    id: 'mnt-4820',
    suite: '312',
    residentName: 'Priya Nair',
    title: 'HVAC noise',
    note: 'Loud humming from HVAC unit at night.',
    status: 'pending',
    reportedAt: demoDaysAgo(5, 14, 5),
    reportedBy: 'Front desk',
    completedAt: null,
    completedBy: null
  },
  {
    id: 'mnt-4819',
    suite: '709',
    residentName: 'Marcus Webb',
    title: 'Door intercom',
    note: 'Building entry intercom not ringing suite.',
    status: 'pending',
    reportedAt: demoDaysAgo(4, 11, 40),
    reportedBy: 'Front desk',
    completedAt: null,
    completedBy: null
  }
];

function findMaintenanceResidentBySuite(suite) {
  const key = String(suite || '').trim();
  return DEMO_RESIDENTS.find(r => r.suite === key) || null;
}

function getMaintenance() {
  const stored = readSaved(MAINTENANCE_STORAGE_KEY, null);
  const list = Array.isArray(stored) ? stored : MAINTENANCE_SEED.map(item => ({ ...item }));
  const demoKey = 'mysuite-service-request-examples-v1';
  if (!readSaved(demoKey, false)) {
    const ids = new Set(list.map(item => item.id));
    DEMO_RESIDENTS.filter(resident => ['101', '501'].includes(String(resident.suite))).forEach(resident => {
      const examples = [
        { title: 'Bathroom extractor fan is noisy', category: 'Electrical', location: 'Bathroom', note: 'The extractor fan rattles when switched on. It started two days ago.', status: 'pending', days: 1 },
        { title: 'Bedroom heating is not working', category: 'Heating & cooling', location: 'Bedroom', note: 'The bedroom stays cold even when the thermostat is turned up.', status: 'in-progress', days: 4, assignedTo: 'Morgan Taylor' },
        { title: 'Balcony door handle repaired', category: 'Doors & windows', location: 'Living room', note: 'The loose handle was tightened and the door now closes properly.', status: 'completed', days: 9, completedAt: demoDaysAgo(7, 14, 30), completedBy: 'Morgan Taylor' }
      ];
      examples.forEach((example, index) => {
        const id = `sr-demo-${resident.suite}-${index + 1}`;
        if (ids.has(id)) return;
        const { days, ...fields } = example;
        list.push({ id, suite: resident.suite, residentName: resident.name, reportedBy: resident.name,
          reportedAt: demoDaysAgo(days, 10, 15), completedAt: null, completedBy: null, ...fields });
      });
    });
    save(MAINTENANCE_STORAGE_KEY, list);
    save(demoKey, true);
  }
  return list;
}

function setMaintenance(list) {
  save(MAINTENANCE_STORAGE_KEY, list);
}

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

function addMaintenance(fields) {
  const suite = String(fields.suite || '').trim();
  const title = String(fields.title || '').trim();
  const note = String(fields.note || '').trim();
  const resident = getCurrentResident();
  const list = getMaintenance();
  const entry = {
    id: `mnt-${Date.now()}`,
    suite,
    residentName: resident?.name || '',
    title: title || note || 'Service request',
    category: String(fields.category || '').trim(),
    location: String(fields.location || '').trim(),
    priority: ['low', 'normal', 'high'].includes(fields.priority) ? fields.priority : 'normal',
    permissionToEnter: fields.permissionToEnter === true,
    attachments: Array.isArray(fields.attachments) ? fields.attachments : [],
    note,
    status: 'pending',
    reportedAt: parseMaintenanceReportedAt(fields.reportedAt),
    reportedBy: (fields.reportedBy || resident?.name || 'Resident').trim(),
    completedAt: null,
    completedBy: null
  };
  list.push(entry);
  localStorage.setItem(MAINTENANCE_STORAGE_KEY, JSON.stringify(list));
  return entry;
}

function markMaintenanceCompleted(ids, by = getCurrentResident()?.name || 'Resident') {
  const idSet = new Set((ids || []).map(String));
  if (idSet.size === 0) return [];
  const now = new Date().toISOString();
  const done = [];
  const list = getMaintenance().map(m => {
    if (!idSet.has(m.id) || !['pending', 'in-progress'].includes(m.status)) return m;
    const next = {
      ...m,
      status: 'completed',
      completedAt: now,
      completedBy: by
    };
    done.push(next);
    return next;
  });
  setMaintenance(list);
  return done;
}

function renderMaintenancePendingRow(item) {
  const metaBits = [];
  if (item.note && item.note !== item.title) metaBits.push(item.note);
  metaBits.push(formatMaintenanceDateTime(item.reportedAt), item.reportedBy);
  const meta = metaBits.filter(Boolean).join(' · ');
  return `<article class="pending-row maint-pending-row" data-maint-id="${item.id}">
    <div class="pending-who">
      <strong>${item.suite}</strong>
    </div>
    <div class="pending-detail maint-pending-detail">
      <div class="pending-detail-text">
        <strong>${maintenanceSummary(item)}</strong>
        <span>${meta}</span>
      </div>
    </div>
    <div class="pending-actions">
      <button type="button" class="button compact" data-complete-maint="${item.id}">Mark complete</button>
    </div>
  </article>`;
}

function renderMaintenanceHistoryRow(item) {
  return `<tr data-maint-id="${item.id}">
    <td class="suite-cell"><strong>${item.suite}</strong></td>
    <td>${maintenanceSummary(item)}</td>
    <td>${formatMaintenanceDateTime(item.reportedAt)}</td>
    <td>${item.reportedBy || '—'}</td>
    <td>${formatMaintenanceDateTime(item.completedAt)}</td>
    <td>${item.completedBy || '—'}</td>
  </tr>`;
}

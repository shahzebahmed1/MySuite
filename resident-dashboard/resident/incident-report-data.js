/* Resident-submitted incident reports (localStorage). */
const RESIDENT_INCIDENT_STORAGE_KEY = 'mysuite-resident-incidents-v1';

const RESIDENT_INCIDENT_SEED = [
  {
    id: 'rinc-seed-1',
    occurredAt: demoDaysAgo(6, 21, 10),
    location: 'Floor 9 hallway',
    type: 'Noise',
    description: 'Loud music after quiet hours near Suite 903. Lasted about 20 minutes.',
    peopleInvolved: 'Suite 903',
    reportedBy: 'Maria Santos',
    suite: '101',
    residentId: 'acct-resident-maria',
    createdAt: demoDaysAgo(6, 21, 25),
    status: 'open'
  }
];

function getResidentIncidents() {
  const stored = readSaved(RESIDENT_INCIDENT_STORAGE_KEY, null);
  if (!Array.isArray(stored) || stored.length === 0) {
    save(RESIDENT_INCIDENT_STORAGE_KEY, RESIDENT_INCIDENT_SEED);
    return RESIDENT_INCIDENT_SEED.map(item => ({ ...item }));
  }
  return stored.map(item => ({ ...item }));
}

function setResidentIncidents(list) {
  save(RESIDENT_INCIDENT_STORAGE_KEY, list);
}

function getMyResidentIncidents() {
  const account = getCurrentResident();
  const id = account?.id;
  const suite = String(account?.suite || '').trim();
  return getResidentIncidents()
    .filter(item => item.residentId === id || String(item.suite || '').trim() === suite)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

function createResidentIncident(fields) {
  const account = getCurrentResident();
  if (!account?.suite) throw new Error('Sign in as a resident to submit an incident report.');
  const occurredAt = String(fields.occurredAt || '').trim();
  const location = String(fields.location || '').trim();
  const type = String(fields.type || '').trim();
  const description = String(fields.description || '').trim();
  const peopleInvolved = String(fields.peopleInvolved || '').trim();
  if (!occurredAt || !location || !type || description.length < 20) {
    throw new Error('Fill in when it happened, where, the type, and a short description.');
  }
  const entry = {
    id: `rinc-${crypto.randomUUID()}`,
    occurredAt: new Date(occurredAt).toISOString(),
    location,
    type,
    description,
    peopleInvolved,
    reportedBy: account.name,
    suite: account.suite,
    residentId: account.id,
    createdAt: new Date().toISOString(),
    status: 'open'
  };
  const list = getResidentIncidents();
  list.push(entry);
  setResidentIncidents(list);
  return entry;
}

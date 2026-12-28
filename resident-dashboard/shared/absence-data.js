const ABSENCE_STORAGE_KEY='absences';
function getAbsences(){return recordsOf('absence');}
function parseAbsenceDate(dateStr) {
  if (!dateStr) return NaN;
  const [y, mo, d] = String(dateStr).split('-').map(Number);
  return new Date(y, mo - 1, d).getTime();
}

function toBool(value) {
  return value === true || value === 'true' || value === 'on' || value === '1';
}

function sortAbsencesByAway(list) {
  return [...list].sort((a, b) => parseAbsenceDate(a.awayFrom) - parseAbsenceDate(b.awayFrom));
}

async function createAbsence(payload) {
  const absence=await sendAction('absence',payload);
  portal.items.unshift(absence);
  return {ok:true,absence};
}
function formatAbsenceDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const [y, mo, d] = dateStr.split('-').map(Number);
    return new Date(y, mo - 1, d).toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

function formatAbsenceChecks(absence) {
  const parts = [];
  if (absence.holdPackages) parts.push('Hold packages at desk');
  if (absence.checkResidence) parts.push('Check residence');
  if (absence.waterOff) parts.push('Water turned off');
  return parts;
}

function startOfLocalDay(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function isAbsencePast(absence, now = new Date()) {
  return parseAbsenceDate(absence.returnDate) < startOfLocalDay(now);
}

function isAbsenceActive(absence, now = new Date()) {
  const today = startOfLocalDay(now);
  const from = parseAbsenceDate(absence.awayFrom);
  const to = parseAbsenceDate(absence.returnDate);
  return from <= today && to >= today;
}

function isAbsenceUpcoming(absence, now = new Date()) {
  return parseAbsenceDate(absence.awayFrom) > startOfLocalDay(now);
}

function getAbsencesForSuite(suite) {
  const key = String(suite || '').trim();
  return sortAbsencesByAway(getAbsences().filter(a => a.suite === key));
}

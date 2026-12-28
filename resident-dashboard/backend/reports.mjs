import { check } from './actions.mjs';
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' });
const dateOf = (d) => dateFormat.format(d);
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const sum = (rows) => rows.reduce((s, r) => s + r.data.amountCents, 0) / 100;
const mean = (values) =>
  values.length ? Math.round((10 * values.reduce((a, b) => a + b, 0)) / values.length) / 10 : null;
const elapsed = (rows, field) =>
  mean(rows.filter((r) => r.data[field]).map((r) => (Date.parse(r.data[field]) - r.createdAt) / 3600000));
function totals(entries) {
  const of = (k) => entries.filter((e) => e.kind === k);
  const jobs = of('request'),
    paid = of('charge').filter((c) => c.status === 'paid'),
    due = of('charge').filter((c) => c.status === 'due');
  const balances = new Map();
  for (const e of of('reserve').sort((a, b) => a.createdAt - b.createdAt)) balances.set(e.propertyId, e);
  const parcels = of('package'),
    bookings = of('booking'),
    logs = of('log'),
    views = of('view');
  const collected = sum(paid),
    expenses = sum(of('expense')),
    budget = sum(of('budget'));
  const completed = jobs.filter((r) => r.status === 'completed').length;
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
  return {
    Overview: {
      'Payments received': collected,
      'Requests submitted': jobs.length,
      'Bookings made': bookings.length,
      'Packages received': parcels.length,
    },
    Financials: {
      'Payments received': collected,
      'Unpaid charges issued': sum(due),
      'Collection (%)': pct(collected, collected + sum(due)),
      Expenses: expenses,
      'Operating budget': budget,
      'Reserve balance': balances.size ? sum([...balances.values()]) : null,
      'Budget remaining': budget - expenses,
    },
    Maintenance: {
      'Requests submitted': jobs.length,
      'Still open': jobs.length - completed,
      Completed: completed,
      'First response (h)': elapsed(jobs, 'startedAt'),
      'Resolution (h)': elapsed(jobs, 'completedAt'),
    },
    Amenities: {
      'Bookings made': bookings.length,
      'Confirmed bookings': confirmed.length,
      'Cancelled (%)': pct(bookings.length - confirmed.length, bookings.length),
      'Booked fees': sum(confirmed),
    },
    Operations: {
      'Packages received': parcels.length,
      'Awaiting pickup': parcels.filter((p) => p.status === 'pending').length,
      'Pickup time (h)': elapsed(parcels, 'pickedUpAt'),
      'Security rounds': logs.filter((r) => r.data.category === 'Security round').length,
      Incidents: logs.filter((r) => r.data.category === 'Incident').length,
    },
    Engagement: {
      'Recorded views': views.length,
      'Document interactions': views.filter((r) => r.data.resource === 'document').length,
      'Update views': views.filter((r) => r.data.resource === 'announcement').length,
      'Updates posted': of('announcement').length,
      'Active users': new Set(of('login').map((r) => r.owner)).size,
      Voters: new Set(of('ballot').map((r) => r.owner)).size,
      Registrations: of('registration').filter((r) => r.status !== 'cancelled').length,
      Attended: of('registration').filter((r) => r.status === 'attended').length,
    },
    Property: {
      'Move-ins': of('move-in').length,
      'Move-outs': of('move-out').length,
      'Absences reported': of('absence').length,
      'Visitors checked in': of('visitor').length,
    },
  };
}
function breakdown(rows, section, me, amenities) {
  const groups = new Map();
  function count(name, amount = 1) {
    groups.set(name, (groups.get(name) || 0) + amount);
  }
  for (const { kind, data, status } of rows) {
    if (
      section === 'Overview' &&
      ['request', 'package', 'booking', 'log', 'visitor', 'announcement'].includes(kind)
    )
      count(kind);
    if (section === 'Maintenance' && kind === 'request') count(data.category || 'General');
    if (section === 'Operations' && kind === 'log') count(data.category || 'General');
    if (section === 'Amenities' && kind === 'booking' && status === 'confirmed')
      count(amenities[data.amenity] || 'Other');
    if (section === 'Financials' && kind === 'expense') count(data.title, data.amountCents / 100);
    if (section === 'Engagement' && kind === 'view') count(data.resource);
    if (section === 'Property' && ['visitor', 'absence', 'move-in', 'move-out'].includes(kind)) count(kind);
  }
  return [...groups].map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v]).sort((a, b) => b[1] - a[1]);
}
export async function report(db, req, res) {
  const { me, query } = req;
  const end = query.end || dateOf(new Date()),
    start = query.start || shift(dateOf(new Date()), -29);
  for (const d of [start, end])
    check(
      typeof d === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(d) &&
        Number.isFinite(Date.parse(d)) &&
        shift(d, 0) === d,
      'Invalid date.',
      400,
    );
  const days = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
  check(days > 0 && days <= 1096, 'Choose up to three years.', 400);
  const previous = shift(start, -days),
    section = String(query.section || 'Overview');
  check(Object.hasOwn(totals([]), section), 'Choose a report.', 400);
  const properties = await db.member.findMany({
    where: {
      userId: req.member.userId,
      active: true,
      role: me.role,
      ...(me.role === 'manager' && query.all === 'yes' ? {} : { id: me.id }),
    },
    include: { property: true },
  });
  const propertyId = { in: properties.map((p) => p.propertyId) };
  const [entries, units] = await Promise.all([
    db.entry.findMany({
      where: {
        propertyId,
        kind: {
          in: [
            'request',
            'charge',
            'budget',
            'expense',
            'booking',
            'log',
            'announcement',
            'view',
            'reserve',
            'registration',
            'move-in',
            'move-out',
            'login',
            'ballot',
            'visitor',
            'absence',
            'package',
            'amenity',
          ],
        },
      },
    }),
    db.unit.findMany({ where: { propertyId } }),
  ]);
  const amenities = Object.fromEntries(
    entries.filter((e) => e.kind === 'amenity').map((e) => [e.data.code, e.data.name]),
  );
  const current = [],
    prior = [];
  const buckets = [];
  const span = Math.ceil(days / 12);
  for (let i = 0; i < days; i += span)
    buckets.push({ start: shift(start, i), end: shift(start, Math.min(days - 1, i + span - 1)), rows: [] });
  for (const e of entries) {
    const d =
      e.kind === 'charge' && e.status === 'paid'
        ? e.data.paidOn
        : e.kind === 'log'
          ? e.data.date
          : dateOf(e.createdAt);
    if (d < previous || d > end) continue;
    if (d < start) prior.push(e);
    else {
      current.push(e);
      buckets[Math.floor((Date.parse(d) - Date.parse(start)) / 86400000 / span)].rows.push(e);
    }
  }
  const data = {
    section,
    start,
    end,
    previous,
    totals: totals(current)[section],
    prior: totals(prior)[section],
    series: buckets.map(({ start, end, rows }) => ({ start, end, ...totals(rows)[section] })),
    groups: breakdown(current, section, me, amenities),
    properties: properties.map((p) => ({
      name: p.property.name,
      ...totals(current.filter((e) => e.propertyId === p.propertyId))[section],
    })),
    occupancy: ['Owner', 'Tenant', 'Vacant'].map((type) => [
      type,
      units.filter((u) => u.occupancy === type).length,
    ]),
  };
  const groupBy = (list, key) => {
    const counts = new Map();
    for (const r of list) {
      const group = key(r);
      counts.set(group, (counts.get(group) || 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1]);
  };
  data.details = [];
  if (section === 'Maintenance') {
    const jobs = current.filter((e) => e.kind === 'request');
    data.details.push([
      'Repeat locations',
      groupBy(jobs, (r) => r.data.location || 'Common area')
        .filter(([, n]) => n > 1)
        .map(([l, n], i) => [me.role === 'manager' ? l : 'Location ' + (i + 1), n]),
    ]);
    if (me.role === 'manager')
      data.details.push([
        'Requests by technician',
        groupBy(jobs, (r) => r.data.technicianName || r.data.technician || 'New'),
      ]);
  }
  if (section === 'Amenities') {
    const reserved = current.filter((e) => e.kind === 'booking' && e.status === 'confirmed');
    data.details.push(
      ['Start times', groupBy(reserved, (e) => e.data.startTime.slice(0, 2) + ':00')],
      [
        'Busiest days',
        groupBy(reserved, (e) =>
          new Date(e.data.date + 'T12:00Z').toLocaleDateString('en-CA', { weekday: 'long', timeZone: 'UTC' }),
        ),
      ],
    );
  }
  if (query.format === 'xlsx') {
    const { default: Excel } = await import('exceljs');
    const book = new Excel.Workbook();
    function sheet(name, rows) {
      const s = book.addWorksheet(name);
      s.addRows(rows);
      s.columns.forEach((c) => (c.width = 27));
      s.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      s.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2049AA' } };
      s.views = [{ state: 'frozen', ySplit: 1 }];
    }
    sheet(section, [
      ['Metric', start + ' to ' + end, 'Previous period'],
      ...Object.entries(data.totals).map(([k, v]) => [k, v, data.prior[k]]),
    ]);
    sheet('Trend', [Object.keys(data.series[0]), ...data.series.map((r) => Object.values(r))]);
    sheet('Communities', [Object.keys(data.properties[0]), ...data.properties.map((r) => Object.values(r))]);
    sheet('Breakdown', [['Category', 'Value'], ...data.groups]);
    for (const [title, rows] of data.details) sheet(title, [['Group', 'Count'], ...rows]);
    if (section === 'Property') sheet('Occupancy today', [['Type', 'Units'], ...data.occupancy]);
    return res.attachment('MySuite-' + section + '.xlsx').send(Buffer.from(await book.xlsx.writeBuffer()));
  }
  res.json(data);
}

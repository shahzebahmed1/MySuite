export const titles = {
  resident: 'Resident',
  board: 'Resident + Board Member',
  manager: 'Manager',
  concierge: 'Concierge',
  technician: 'Service Technician',
};
export const membership = { user: true, property: true, unit: true };
export function identity(member) {
  const { id, role, propertyId, user, unit, delegated } = member;
  const resident = ['board', 'resident'].includes(role);
  const admin = role === 'manager' || (role === 'board' && delegated);
  return {
    id,
    role,
    propertyId,
    name: user.name,
    initials: user.name
      .split(/ +/)
      .map((s) => s[0])
      .slice(0, 2)
      .join(''),
    suite: unit?.suite,
    title: titles[role],
    resident,
    admin,
    desk: role === 'concierge' || role === 'manager',
    insights: ['manager', 'board'].includes(role),
    logs: role !== 'resident',
  };
}

export function navigation(m) {
  const pages = [];
  function add(key, title, icon, group = '', legacy = false) {
    pages.push({ key, title, icon, group, legacy, href: key === 'home' ? './' : key + '.html' });
  }
  add('home', 'Home', 'home', '', m.resident);
  add('my-account', 'My Account', 'person', '', m.resident);
  if (m.insights) add('analytics', 'Analytics', 'activity');
  if (m.resident) add('payments', 'Payments', 'file', '', true);
  add('documents', 'Documents', 'file', '', m.resident);
  add('announcements', 'Community Updates', 'megaphone', 'Your building', m.resident);
  add('events', 'Events', 'calendar', '', m.resident);
  if (m.resident || m.desk) add('packages', 'Packages', 'package', '', m.resident);
  add('contact-directory', 'Contact Directory', 'users', '', m.resident);
  if (m.role !== 'technician')
    add('amenities', 'Amenity Bookings', 'pool', m.resident ? 'Home services' : 'Operations', m.resident);
  add(
    'service-requests',
    'Service Requests',
    'wrench',
    m.role === 'technician' ? 'Operations' : '',
    m.resident,
  );
  if (m.resident || m.desk)
    add(
      'long-term-absence',
      m.resident ? 'Long-Term Absence' : 'Long-Term Absences',
      'suitcase',
      '',
      m.resident,
    );
  if (m.logs) add('daily-log', 'Activity Log', 'activity');
  if (m.desk) add('visitors', 'Visitors', 'users');
  if (m.insights) {
    add('governance', 'Board Business', 'users', 'Governance');
    add('finance', 'Financial Overview', 'file');
  }
  if (m.admin) {
    add('management', 'Property & People', 'building', 'Management');
    add('publishing', 'Publish & Share', 'megaphone');
    add('resources', 'Vendors & Amenities', 'pool');
  } else if (m.role === 'board') add('publishing', 'Publish & Share', 'megaphone');
  return pages;
}

// Check the property before evaluating any role, including downloads.
export function visible(m, e) {
  if (!e || e.propertyId !== m.propertyId) return false;
  const own = m.id === e.owner;
  switch (e.kind) {
    case 'profile':
    case 'notification':
    case 'ack':
      return own;
    case 'registration':
    case 'charge':
      return own || m.role === 'manager';
    case 'package':
    case 'absence':
      return own || m.desk;
    case 'request':
      return own || ['manager', 'technician', 'concierge'].includes(m.role);
    case 'visitor':
      return m.desk;
    case 'log':
    case 'handover':
      return m.logs;
    case 'booking':
      return own || m.desk;
    case 'document':
      return (
        own ||
        e.data.audience === 'community' ||
        m.role === 'manager' ||
        (e.data.audience === 'board' && m.insights)
      );
    case 'announcement':
    case 'vendor':
    case 'contact':
    case 'amenity':
      return true;
    case 'reserve':
    case 'meeting':
    case 'approval':
    case 'motion':
    case 'project':
    case 'expense':
    case 'budget':
      return m.insights;
    default:
      return false;
  }
}
export function publicEntry(m, e) {
  const { id, suite, kind, status, createdAt, updatedAt, data, files = [] } = e;
  const item = { ...data, id, suite, kind, status, createdAt, updatedAt, attachments: files };
  if (kind === 'document' && data.updatedAt) item.updatedAt = data.updatedAt;

  if (kind === 'motion') {
    const votes = Object.values(data.votes);
    delete item.votes;
    item.vote = data.votes[m.id];
    item.for = votes.filter((v) => v === 'Yes').length;
    item.against = votes.length - item.for;
  }
  return item;
}
export const fileSelection = { select: { id: true, name: true } };
export async function snapshot(db, member) {
  const me = identity(member),
    propertyId = me.propertyId;
  const [entries, members, units, properties] = await Promise.all([
    db.entry.findMany({
      where: { propertyId },
      orderBy: { createdAt: 'desc' },
      include: { files: fileSelection },
    }),
    db.member.findMany({
      where: { propertyId, ...(!me.admin ? { active: true } : {}) },
      include: membership,
    }),
    me.admin ? db.unit.findMany({ where: { propertyId } }) : [],
    db.member.findMany({ where: { userId: member.userId, active: true }, include: { property: true } }),
  ]);
  const items = entries.filter((e) => visible(me, e)).map((e) => publicEntry(me, e));
  const rows = (kind) => items.filter((i) => i.kind === kind);
  const people = members
    .filter((p) => (p.active || me.admin) && (me.admin || me.desk || p.role === 'board' || p.id === me.id))
    .map((p) => {
      const { id, name, suite, title, role } = identity(p);
      return {
        name,
        suite,
        role,
        title,
        ...(me.desk || me.admin ? { id, active: p.active, delegated: p.delegated } : {}),
      };
    });
  const amenities = Object.fromEntries(rows('amenity').map((a) => [a.code, a]));
  const bookings = rows('booking');
  if (me.resident)
    for (const e of entries) {
      if (e.kind !== 'booking' || e.owner === me.id || e.status !== 'confirmed') continue;
      const { amenity, date, endDate, startTime, endTime } = e.data;
      bookings.push({ amenity, date, endDate, startTime, endTime, status: e.status });
    }
  const amenitySchedule = bookings
    .filter((b) => b.status === 'confirmed')
    .map((b) => {
      const start = new Date(b.date + 'T' + b.startTime);
      return {
        ...b,
        amenity: amenities[b.amenity]?.name,
        time: start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        duration: (new Date((b.endDate || b.date) + 'T' + b.endTime) - start) / 60000 + ' min',
      };
    });
  const profile = rows('profile')[0];
  return {
    me,
    building: { name: member.property.name },
    pages: navigation(me),
    people,
    units,
    items,
    amenities,
    bookings,
    amenitySchedule,
    properties: properties.map((m) => ({ id: m.id, name: m.property.name })),
    payments: rows('charge').filter((p) => p.suite === me.suite && p.status !== 'void'),
    profile: profile?.state,
    activeFobs: profile?.activeFobs,
    suiteDetails: profile?.suiteDetails,
    notices: profile?.notices || [],
    violations: profile?.violations || [],
    suiteRecord: profile?.suiteRecord,
  };
}

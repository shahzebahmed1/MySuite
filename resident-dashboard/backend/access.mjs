export const titles = {
  resident: 'Resident',
  board: 'Resident + Board Member',
  manager: 'Manager',
  concierge: 'Concierge',
  technician: 'Service Technician',
};
export const membership = { user: true, property: true, unit: true };
// Existing demo databases may still have tenant units. Never convert them implicitly.
const staffRoles = ['manager', 'concierge', 'technician'];
const ownerRoles = ['resident', 'board'];
export const portalMember = {
  active: true,
  OR: [{ role: { in: staffRoles } }, { role: { in: ownerRoles }, unit: { is: { occupancy: 'Owner' } } }],
};

// "board" is the existing shared audience. Confidential files have a separate key.
const audiences = {
  community: { label: 'Entire community', readers: [...ownerRoles, 'manager'] },
  owners: { label: 'Owners only', readers: ownerRoles },
  board: { label: 'Board and management', readers: ['board', 'manager'] },
  'board-only': { label: 'Board only', readers: ['board'] },
  staff: { label: 'Staff only', readers: staffRoles },
  private: { label: 'Individual owner', readers: ['manager'] },
};
export function publishingOptions(m) {
  if (!m.insights) return [];
  return Object.entries(audiences)
    .filter(([key]) => {
      if (key === 'board-only') return m.role === 'board';
      if (key === 'staff') return m.manager;
      if (key === 'private') return m.admin;
      return true;
    })
    .map(([key, rule]) => [key, rule.label]);
}
export function documentReaders(audience) {
  return Object.hasOwn(audiences, audience) ? audiences[audience].readers : [];
}
function readsAudience(m, audience) {
  const roles = documentReaders(audience);
  return roles.includes(m.role) || (m.manager && roles.includes('manager'));
}

export function identity(member) {
  const { id, role, propertyId, user, unit, delegated } = member;
  const resident = ownerRoles.includes(role) && unit?.occupancy === 'Owner';
  const boardManager =
    role === 'board' &&
    resident &&
    member.active &&
    member.property.id === propertyId &&
    member.property.boardManagerId === id;
  const manager = role === 'manager' || boardManager;
  const admin = manager || (role === 'board' && delegated);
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
    title: boardManager ? 'Board Member + Manager' : titles[role],
    resident,
    boardManager,
    manager,
    admin,
    desk: role === 'concierge' || manager,
    insights: ['manager', 'board'].includes(role),
    logs: ['concierge', 'manager', 'board', 'technician'].includes(role),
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
    if (m.boardManager) add('operations', 'Property Operations', 'building', 'Management');
    add('management', 'Property & People', 'building', m.boardManager ? '' : 'Management');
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
    case 'ack':
      return own;
    case 'notification':
      // Recheck the audience if a board member's role changed after publication.
      return (
        own &&
        (!e.data.documentAudience ||
          e.data.documentAudience === 'private' ||
          readsAudience(m, e.data.documentAudience))
      );
    case 'registration':
    case 'charge':
      return own || m.manager;
    case 'package':
    case 'absence':
      return own || m.desk;
    case 'request':
      return own || m.desk || m.role === 'technician';
    case 'visitor':
      return m.desk;
    case 'log':
    case 'handover':
      return m.logs;
    case 'booking':
      return own || m.desk;
    case 'document':
      return (e.data.audience === 'private' && own) || readsAudience(m, e.data.audience);
    case 'board-manager-change':
      return m.manager;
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
  if (kind === 'document') {
    item.audienceLabel = audiences[data.audience]?.label;
    if (data.updatedAt) item.updatedAt = data.updatedAt;
  }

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
export async function snapshot(db, member, personal = false) {
  const me = identity(member),
    propertyId = me.propertyId;
  // Personal templates must never treat another household's records as the manager's own.
  const scope = me.boardManager && personal ? { ...me, desk: false, manager: false, admin: false } : me;
  const [entries, members, units, properties] = await Promise.all([
    db.entry.findMany({
      where: { propertyId },
      orderBy: { createdAt: 'desc' },
      include: { files: fileSelection },
    }),
    db.member.findMany({
      where: { propertyId, ...(!scope.admin ? portalMember : {}) },
      include: membership,
    }),
    scope.admin ? db.unit.findMany({ where: { propertyId } }) : [],
    db.member.findMany({ where: { userId: member.userId, ...portalMember }, include: { property: true } }),
  ]);
  const items = entries
    .filter((e) => visible(e.kind === 'notification' ? me : scope, e))
    .map((e) => publicEntry(me, e));
  const appointed = members.find((p) => p.id === member.property.boardManagerId);
  if (appointed) {
    const contact = items.find((r) => r.kind === 'contact' && r.roleLabel === 'Property manager');
    if (contact)
      Object.assign(contact, { name: appointed.user.name, initials: identity(appointed).initials });
  }
  const rows = (kind) => items.filter((i) => i.kind === kind);
  const people = members
    .filter(
      (p) => (p.active || scope.admin) && (scope.admin || scope.desk || p.role === 'board' || p.id === me.id),
    )
    .map((p) => {
      const { id, name, suite, title, role, boardManager } = identity(p);
      return {
        name,
        suite,
        role,
        title,
        boardManager,
        ...(scope.desk || scope.admin ? { id, active: p.active, delegated: p.delegated } : {}),
        ...(scope.admin ? { owner: p.unit?.occupancy === 'Owner', demo: p.demo } : {}),
      };
    });
  const amenities = Object.fromEntries(rows('amenity').map((a) => [a.code, a]));
  const bookings = rows('booking');
  if (me.resident && !scope.desk)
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
    publishingOptions: publishingOptions(me),
    people,
    units,
    items,
    amenities,
    bookings,
    amenitySchedule,
    properties: properties.map((m) => ({ id: m.id, name: m.property.name })),
    payments: entries
      .filter((e) => e.kind === 'charge' && e.owner === me.id && e.status !== 'void')
      .map((e) => publicEntry(me, e)),
    profile: profile?.state,
    activeFobs: profile?.activeFobs,
    suiteDetails: profile?.suiteDetails,
    notices: profile?.notices || [],
    violations: profile?.violations || [],
    suiteRecord: profile?.suiteRecord,
  };
}

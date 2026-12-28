import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../backend/app.mjs';
import { changeBoardManager } from '../backend/actions.mjs';
import { seed } from '../backend/seed.mjs';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import Excel from 'exceljs';

const name = 'test-' + randomUUID() + '.db';
const db = new PrismaClient({ datasourceUrl: 'file:./' + name });
let server, base;
const member =
  (id) =>
  async (path = '/api/state', body = null, expected = 200) => {
    const login = await fetch(base + '/login', {
      method: 'POST',
      body: new URLSearchParams({ member: id }),
      redirect: 'manual',
    });
    assert.equal(login.status, 303);
    const headers = {
      Cookie: login.headers.get('set-cookie').split(';')[0],
      'X-Member': id,
      'content-type': 'application/json',
    };
    const result = await fetch(base + path, {
      headers,
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    });
    if (result.status !== expected)
      assert.fail([id, path, result.status, expected, (await result.text()).slice(0, 180)].join(' '));
    return result.headers.get('content-type')?.includes('application/json') ? result.json() : result;
  };
const resident = member('bow-101'),
  board = member('bow-1204'),
  manager = member('bow-manager'),
  tech = member('bow-technician'),
  desk = member('bow-concierge'),
  other = member('park-101');
const save = (who, action, fields = {}, status = 200) => who('/api/action', { ...fields, action }, status);
const find = (state, id) => state.items.find((i) => i.id === id);
before(async () => {
  const source = new PrismaClient();
  const schema = await source.$queryRawUnsafe(
    "SELECT sql FROM sqlite_master WHERE type IN ('table','index') AND name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY type DESC",
  );
  await source.$disconnect();
  assert.ok(schema.length, 'Run npm run setup first.');
  for (const row of schema) await db.$executeRawUnsafe(row.sql);
  await seed(db);
  server = createApp(db).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  server?.close();
  await db.$disconnect();
  await unlink(new URL('../prisma/' + name, import.meta.url)).catch(() => {});
});
test('session, membership and role restrictions', async () => {
  assert.equal((await fetch(base + '/api/state')).status, 401);
  await resident('/resident/daily-log.html', null, 403);
  await resident('/resident/analytics.html', null, 403);
  await tech('/api/analytics', null, 403);
  await resident('/api/property', { id: 'park-101' }, 403);
  await manager('/api/property', { id: 'park-manager' });
  const b = await board();
  assert.ok(b.me.resident && b.me.insights && !b.me.admin);
  assert.ok(b.items.every((e) => e.kind !== 'charge' || e.suite === '1204'));
  assert.ok(b.pages.some((p) => p.key === 'governance') && b.pages.some((p) => p.key === 'payments'));
  await save(resident, 'member', {}, 403);
});
test('service request reaches the technician directly, files scoped, changes persist', async () => {
  const request = await save(resident, 'request', {
    title: 'Dripping tap',
    suite: '1204',
    note: 'Please inspect the kitchen tap.',
    files: [{ name: 'note.txt', bytes: 'YWJj' }],
  });
  assert.equal(request.suite, '101');
  assert.equal(find(await tech(), request.id).status, 'pending');
  assert.ok(!find(await other(), request.id) && !find(await board(), request.id));
  const file = '/api/files/' + request.attachments[0].id;
  assert.equal(await (await tech(file)).text(), 'abc');
  assert.deepEqual(find(await desk(), request.id), find(await tech(), request.id));
  assert.equal(await (await desk(file)).text(), 'abc');
  await save(desk, 'progress', { id: request.id, status: 'in-progress' }, 403);
  await other(file, null, 403);
  await board(file, null, 403);
  await save(manager, 'progress', { id: request.id, status: 'completed' }, 403);
  await save(tech, 'progress', { id: request.id, status: 'in-progress' });
  const second = await save(manager, 'member', { name: 'Test technician', role: 'technician' });
  await save(member(second.id), 'progress', { id: request.id, status: 'completed' }, 409);
  await save(tech, 'progress', { id: request.id, status: 'completed', note: 'Repaired' });
  assert.equal(find(await resident(), request.id).workNote, 'Repaired');
  assert.equal(find(await desk(), request.id).workNote, 'Repaired');
  assert.equal(await (await desk(file)).text(), 'abc');
  assert.equal(await db.change.count({ where: { entryId: request.id } }), 3);
});
test('logs, handovers and deliveries go to their permitted audiences', async () => {
  const entry = await save(desk, 'log', {
    note: 'Test round',
    time: '08:00',
    date: '2026-12-01',
    category: 'Security round',
    files: [{ name: 'round.txt', bytes: 'YWJj' }],
  });
  const url = '/api/files/' + entry.attachments[0].id;
  for (const user of [desk, tech, board, manager]) {
    assert.ok(find(await user(), entry.id));
    assert.equal(await (await user(url)).text(), 'abc');
  }
  for (const user of [resident, member('park-manager'), member('park-concierge')]) await user(url, null, 403);
  assert.ok(!find(await resident(), entry.id));
  await save(manager, 'log', { note: 'Checked', time: '08:15', date: '2026-12-01' });
  const note = await save(desk, 'handover', { note: 'Gate', time: '09:00', date: '2026-12-01' });
  for (const user of [resident, board, tech]) {
    await save(user, 'log', {}, 403);
    await save(user, 'handover', {}, 403);
    await save(user, 'resolve', { id: note.id }, 403);
  }
  await save(manager, 'resolve', { id: note.id });
  const pkg = await save(desk, 'package', { carrier: 'Test', parcelType: 'Box', memberId: 'bow-101' });
  assert.equal(find(await resident(), pkg.id).status, 'pending');
  assert.ok(!find(await board(), pkg.id));
  await save(desk, 'release', { id: pkg.id, status: 'picked-up', name: 'Maria' });
  assert.equal(find(await resident(), pkg.id).status, 'picked-up');
  await save(desk, 'package', { carrier: 'Test', parcelType: 'Box', memberId: 'park-101' }, 403);
});
test('only one overlapping reservation, payment and cancellation rules', async () => {
  const data = { date: '2099-01-01', startTime: '10:00', endTime: '11:00', amenity: 'pool' };
  const outcomes = await Promise.allSettled([save(resident, 'booking', data), save(board, 'booking', data)]);
  assert.equal(outcomes.filter((o) => o.status === 'fulfilled').length, 1);
  const i = outcomes.findIndex((o) => o.status === 'fulfilled'),
    who = [resident, board][i],
    otherUser = [board, resident][i];
  const id = outcomes[i].value.id;
  await save(otherUser, 'booking', data, 409);
  await save(otherUser, 'cancel', { id }, 403);
  await save(who, 'cancel', { id });
  assert.ok(!(await who()).payments.some((c) => c.bookingId === id));
  const charge = await save(manager, 'finance', {
    kind: 'charge',
    memberId: 'bow-101',
    title: 'Key',
    date: '2027-01-01',
    amount: 35,
  });
  const payment = { charges: [{ id: charge.id, amount: 3500 }], method: 'Demo' };
  await save(board, 'pay', payment, 403);
  await save(resident, 'pay', payment);
  await save(resident, 'pay', payment, 400);
  assert.equal(find(await resident(), charge.id).status, 'paid');
});
test('private documents, board voting, temporary delegation and property scope', async () => {
  const doc = await save(manager, 'document', {
    title: 'Statement',
    audience: 'private',
    memberId: 'bow-101',
    files: [{ bytes: 'JVBERi0xLjQ=', name: 'sample.pdf' }],
  });
  assert.ok(find(await resident(), doc.id));
  assert.ok(!find(await board(), doc.id));
  const motion = await save(board, 'governance', {
    kind: 'motion',
    title: 'Roof',
    date: '2027-02-20',
    note: 'Inspection',
  });
  await save(manager, 'vote', { id: motion.id, vote: 'Yes' }, 403);
  await save(board, 'vote', { id: motion.id, vote: 'Yes' });
  await save(board, 'vote', { id: motion.id, vote: 'No' }, 409);
  for (const admin of [true, false]) {
    await save(manager, 'membership', { memberId: 'bow-1204', operation: 'delegate' });
    assert.equal((await board()).me.admin, admin);
  }
});
test('reporting is aggregated, filterable, exportable and restricted', async () => {
  const url = '/api/analytics?section=Financials&all=yes';
  const b = await board(url);
  assert.equal(b.properties.length, 1);
  assert.equal((await manager(url)).properties.length, 2);
  assert.ok(!JSON.stringify(b).includes('Maria'));
  await desk(url, null, 403);
  for (const [user, count] of [
    [manager, 2],
    [board, 1],
  ]) {
    const xlsx = await user(url + '&format=xlsx');
    const book = new Excel.Workbook();
    await book.xlsx.load(await xlsx.arrayBuffer());
    assert.equal(book.getWorksheet('Communities').rowCount, count + 1);
    const cells = book.worksheets.flatMap((sheet) => sheet.getSheetValues().flat());
    assert.ok(cells.includes('The Point on the Bow'));
    assert.equal(cells.includes('Parkview Gardens'), user === manager);
    assert.ok(!cells.includes('Maria Santos'));
  }
  await desk(url + '&format=xlsx', null, 403);
  await manager(url + '&start=not-a-date', null, 400);
});

test('registration, attendance, financial and engagement reports', async () => {
  const event = await save(manager, 'publish', {
    title: 'Picnic',
    note: 'In the park',
    category: 'Community',
    type: 'event',
    date: '2099-01-01',
    time: '11:00',
  });
  const r = await save(resident, 'register', { id: event.id, register: true });
  await save(board, 'attendance', { id: r.id }, 403);
  await save(manager, 'attendance', { id: r.id });
  assert.equal((await board('/api/analytics?section=Engagement')).totals.Attended, 1);
  const finances = await manager('/api/analytics?section=Financials&all=yes');
  assert.equal(
    finances.totals['Reserve balance'],
    finances.properties.reduce((s, p) => s + p['Reserve balance'], 0),
  );
});

test('idle technician queue refreshes, resident updates stay private and logout invalidates sessions', async () => {
  const watch = async (id) => {
    const response = await fetch(base + '/login', {
      method: 'POST',
      body: new URLSearchParams({ member: id }),
      redirect: 'manual',
    });
    const headers = { Cookie: response.headers.get('set-cookie').split(';')[0] };
    return async (path = '/api/revision', method = 'GET') =>
      fetch(base + path, { headers, method, redirect: 'manual' });
  };
  const watcher = await watch('bow-technician'),
    neighbor = await watch('bow-1204'),
    otherSite = await watch('park-technician');
  await save(resident, 'request', { title: 'Thermostat', note: 'Please check the display.' });
  assert.ok((await (await watcher()).json()).version);
  for (const user of [neighbor, otherSite]) assert.equal((await (await user()).json()).version, '');
  assert.equal((await watcher('/logout', 'POST')).status, 303);
  assert.equal((await watcher()).status, 401);
});

test('desk teams can trace current and past absences with emergency contacts at their property', async () => {
  const details = {
    awayFrom: '2099-02-01',
    returnDate: '2099-02-09',
    emergencyName: 'Example Contact',
    emergencyPhone: '5550100',
    notes: 'Check the mailbox',
  };
  const absence = await save(resident, 'absence', details);
  for (const user of [desk, manager]) {
    assert.equal(find(await user(), absence.id).emergencyPhone, details.emergencyPhone);
  }
  // Age this notice without allowing residents to backdate submissions.
  await db.entry.update({
    where: { id: absence.id },
    data: {
      data: { ...details, residentName: 'Maria Santos', awayFrom: '2001-02-01', returnDate: '2001-02-09' },
    },
  });
  for (const user of [desk, manager, resident]) {
    const record = find(await user(), absence.id);
    assert.equal(record.emergencyName, details.emergencyName);
    assert.equal(record.emergencyPhone, details.emergencyPhone);
    assert.equal(record.returnDate, '2001-02-09');
  }
  for (const user of [board, tech, other, member('park-concierge'), member('park-manager')]) {
    assert.ok(!find(await user(), absence.id));
    assert.ok(!JSON.stringify(await user()).includes(details.emergencyPhone));
  }
});

async function signedIn(id) {
  const login = await fetch(base + '/login', {
    method: 'POST',
    body: new URLSearchParams({ member: id }),
    redirect: 'manual',
  });
  assert.equal(login.status, 303);
  const headers = {
    Cookie: login.headers.get('set-cookie').split(';')[0],
    'X-Member': id,
    'Content-Type': 'application/json',
  };
  return (path, data) =>
    fetch(base + path, {
      headers,
      redirect: 'manual',
      ...(data ? { method: 'POST', body: JSON.stringify(data) } : {}),
    });
}

test('document publication, listings, notifications and downloads follow the audience', async () => {
  const pdf = { files: [{ name: 'sample.pdf', bytes: 'JVBERi0xLjQ=' }] };
  const cases = [
    ['community', manager, [resident, board, manager]],
    ['owners', manager, [resident, board]],
    ['board', manager, [board, manager]],
    ['board-only', board, [board]],
    ['staff', manager, [manager, desk, tech]],
    ['private', manager, [resident, manager]],
  ];
  for (const [audience, author, readers] of cases) {
    const title = 'Audience check ' + audience;
    const saved = await save(author, 'document', { ...pdf, audience, title, memberId: 'bow-101' });
    const doc = (await readers[0]()).items.find((e) => e.kind === 'document' && e.title === title);
    assert.equal(doc.audience, audience);
    if (!readers.includes(author)) assert.deepEqual(saved, { ok: true });
    const file = '/api/files/' + doc.attachments[0].id;
    for (const user of [
      resident,
      board,
      manager,
      desk,
      tech,
      other,
      member('park-1204'),
      member('park-manager'),
    ]) {
      const allowed = readers.includes(user);
      const state = await user();
      assert.equal(Boolean(find(state, doc.id)), allowed, audience);
      const notified = state.items.some(
        (e) => e.kind === 'notification' && e.title === 'New document · ' + title,
      );
      assert.equal(notified, audience === 'private' ? user === resident : allowed, audience);
      const download = await user(file, null, allowed ? 200 : 403);
      if (allowed) assert.equal(await download.text(), '%PDF-1.4');
    }
  }
  for (const [author, audience] of [
    [manager, 'board-only'],
    [manager, 'tenants'],
    [board, 'staff'],
    [board, 'private'],
    [desk, 'staff'],
    [resident, 'owners'],
    [tech, 'community'],
  ]) {
    await save(author, 'document', { ...pdf, title: 'Denied', audience, memberId: 'bow-101' }, 403);
  }
  await save(
    manager,
    'document',
    { ...pdf, title: 'Wrong property', audience: 'private', memberId: 'park-101' },
    403,
  );

  const session = await signedIn('bow-1204');
  const confidential = (await board()).items.find((r) => r.audience === 'board-only');
  const file = '/api/files/' + confidential.attachments[0].id;
  assert.equal((await session(file)).status, 200);
  await save(manager, 'membership', { operation: 'board', memberId: 'bow-1204' });
  try {
    assert.equal((await session(file)).status, 403);
    assert.equal((await session('/resident/publishing.html')).status, 403);
    const state = await (await session('/api/state')).json();
    assert.ok(!find(state, confidential.id));
    assert.ok(!JSON.stringify(state).includes(confidential.title));
    assert.ok(state.items.some((e) => e.audience === 'owners'));
    assert.equal(
      (await session('/api/action', { action: 'view', kind: 'document', id: confidential.id })).status,
      403,
    );
  } finally {
    await save(manager, 'membership', { operation: 'board', memberId: 'bow-1204' });
  }
});

test('resident portal is owner-only at creation, login, property selection and during an active session', async () => {
  assert.equal(await db.unit.count({ where: { occupancy: 'Tenant' } }), 0);
  const unit = (await manager()).units.find((u) => u.occupancy === 'Vacant');
  const fields = { unitId: unit.id, name: 'Demo Owner', role: 'resident' };
  await save(manager, 'member', { ...fields, occupancy: 'Tenant' }, 400);
  const person = await save(manager, 'member', fields);
  assert.equal((await db.unit.findUnique({ where: { id: unit.id } })).occupancy, 'Owner');
  const session = await signedIn(person.id);
  assert.equal((await session('/resident/')).status, 200);
  // Simulate a membership from a database created before the owner-only change.
  await db.unit.update({ where: { id: unit.id }, data: { occupancy: 'Tenant' } });
  const otherSite = await db.member.create({
    data: { userId: person.userId, role: 'technician', propertyId: 'park', demo: true },
  });
  const switcher = await signedIn(otherSite.id);
  assert.equal((await switcher('/api/property', { id: person.id })).status, 403);
  assert.equal((await (await switcher('/api/state')).json()).properties.length, 1);
  assert.equal((await session('/api/state')).status, 401);
  assert.equal((await session('/api/action', { action: 'ack', notice: 'Example' })).status, 401);
  assert.ok(!(await (await fetch(base + '/login')).text()).includes('value="' + person.id + '"'));
  const login = await fetch(base + '/login', {
    method: 'POST',
    body: new URLSearchParams({ member: person.id }),
    redirect: 'manual',
  });
  assert.equal(login.status, 403);
  assert.equal((await db.unit.findUnique({ where: { id: unit.id } })).occupancy, 'Tenant');
});

const sam = member('cedar-1204');
const nora = member('cedar-803');
const lena = member('cedar-101');
const changeManager = (who, previousId, memberId, status) =>
  save(who, 'board-manager', { previousId, memberId }, status);
async function rendered(who, page) {
  const html = await (await who('/resident/' + page)).text();
  return JSON.parse(html.match(/window\.portal=(.+?)<\/script>/)[1]);
}

test('a self-managed community has one manager on a board account, with personal pages kept separate', async () => {
  const state = await sam();
  assert.equal(state.me.role, 'board');
  assert.ok(state.me.manager && state.me.boardManager && state.me.resident && state.me.desk);
  assert.equal(state.people.filter((p) => p.boardManager).length, 1);
  assert.equal(state.people.filter((p) => p.role === 'manager').length, 0);
  assert.ok(
    ['payments', 'governance', 'operations', 'management', 'visitors'].every((key) =>
      state.pages.some((p) => p.key === key),
    ),
  );
  assert.equal((await nora()).me.manager, false);
  await nora('/resident/operations.html', null, 403);
  const charge = await save(sam, 'finance', {
    kind: 'charge',
    memberId: 'cedar-101',
    title: 'Suite repair',
    amount: 17,
    date: '2099-01-10',
  });
  assert.ok(find(await sam(), charge.id));
  assert.ok(!find(await nora(), charge.id));
  assert.ok(!find(await rendered(sam, 'payments.html'), charge.id));
  assert.ok(!(await sam()).payments.some((c) => c.id === charge.id));
  await save(sam, 'pay', { charges: [{ id: charge.id, amount: 1700 }], method: 'Demo' }, 403);
  const own = state.payments.find((c) => c.status === 'due');
  await save(sam, 'pay', { charges: [{ id: own.id, amount: own.amountCents }], method: 'Demo' });
  assert.equal(find(await sam(), own.id).status, 'paid');
  const task = await save(lena, 'request', {
    title: 'Repair light',
    note: 'Please replace the lobby light.',
  });
  const personalTask = await save(sam, 'request', { title: 'My tap', note: 'Please check my faucet.' });
  const work = await rendered(sam, 'operations.html?view=service-requests');
  const personal = await rendered(sam, 'service-requests.html');
  assert.ok(find(work, task.id) && find(personal, personalTask.id));
  assert.ok(!find(personal, task.id));
  await save(sam, 'progress', { id: task.id, status: 'completed' }, 403);
  const pkg = await save(sam, 'package', { memberId: 'cedar-101', carrier: 'Local', parcelType: 'Box' });
  assert.ok(!find(await rendered(sam, 'packages.html'), pkg.id));
  await save(sam, 'release', { id: pkg.id, status: 'delivered' });
  assert.equal(find(await lena(), pkg.id).status, 'delivered');
  const booking = await save(lena, 'booking', {
    date: '2099-01-01',
    startTime: '10:00',
    endTime: '11:00',
    amenity: 'pool',
    notes: 'Personal notes',
  });
  const calendar = await rendered(sam, 'amenities.html');
  assert.ok(!find(calendar, booking.id));
  assert.equal(calendar.bookings.filter((b) => b.date === '2099-01-01').length, 1);
  assert.ok(!JSON.stringify(calendar.bookings).includes('Personal notes'));
  await save(sam, 'cancel', { id: booking.id }, 403);
  await save(sam, 'log', { date: '2026-12-28', time: '08:20', note: 'Board manager check' });
  const motion = await save(sam, 'governance', {
    kind: 'motion',
    title: 'Roof',
    note: 'Roof review',
    date: '2099-01-01',
  });
  await save(sam, 'vote', { id: motion.id, vote: 'Yes' });
  await save(sam, 'vote', { id: motion.id, vote: 'Yes' }, 409);
  const event = await save(sam, 'publish', {
    type: 'event',
    title: 'Walkthrough',
    note: 'Monthly walkthrough',
    category: 'Community',
    date: '2099-02-03',
    time: '09:00',
  });
  const reg = await save(lena, 'register', { id: event.id, register: true });
  assert.ok(!find(await rendered(sam, 'events.html'), reg.id));
  await save(sam, 'attendance', { id: reg.id });
  const employee = await save(sam, 'member', { name: 'Temporary concierge', role: 'concierge' });
  await save(sam, 'membership', { operation: 'remove', memberId: employee.id });
  const report = await sam('/api/analytics?section=Maintenance&all=yes');
  assert.deepEqual(
    report.properties.map((p) => p.name),
    ['Cedar Court'],
  );
  assert.ok(report.details.some(([title]) => title === 'Requests by technician'));
  const workbook = new Excel.Workbook();
  await workbook.xlsx.load(
    await (await sam('/api/analytics?section=Maintenance&all=yes&format=xlsx')).arrayBuffer(),
  );
  assert.equal(workbook.getWorksheet('Communities').rowCount, 2);
  assert.ok(workbook.getWorksheet('Requests by technician'));
});

test('only a manager can appoint, replace or remove one eligible board manager at the active property', async () => {
  await changeManager(board, '', 'bow-1204', 403);
  await changeManager(manager, '', 'park-1204', 403);
  await changeManager(manager, '', 'bow-101', 403);
  await changeManager(manager, '', 'bow-technician', 403);
  await save(manager, 'membership', { operation: 'delegate', memberId: 'bow-1204' });
  assert.ok((await board()).me.admin && !(await board()).me.manager);
  await changeManager(board, '', 'bow-1204', 403);
  await changeManager(manager, '', 'bow-1204');
  assert.ok((await board()).me.boardManager);
  assert.ok(!(await member('park-1204')()).me.manager);
  await changeManager(manager, '', 'bow-1204', 409);
  for (const operation of ['board', 'remove', 'delegate'])
    await save(manager, 'membership', { operation, memberId: 'bow-1204' }, 409);
  await changeManager(manager, 'bow-1204', '');
  const after = await board();
  assert.ok(!after.me.admin && !after.me.manager && after.me.role === 'board' && after.me.resident);
  await board('/resident/management.html', null, 403);
});

test('a live management transfer updates documents, operational rights, reports and personal access', async () => {
  const former = await signedIn('cedar-1204'),
    next = await signedIn('cedar-803');
  const publish = (title, audience) =>
    save(sam, 'document', {
      title,
      audience,
      memberId: 'cedar-101',
      files: [{ name: 'file.pdf', bytes: 'JVBERi0xLjQ=' }],
    });
  const staff = await publish('Desk manual', 'staff');
  const confidential = await publish('Closed meeting', 'board-only');
  const notice = await publish('Personal letter', 'private');
  const file = (doc) => '/api/files/' + doc.attachments[0].id;
  for (const doc of [staff, notice]) {
    assert.equal((await former(file(doc))).status, 200);
    assert.equal((await next(file(doc))).status, 403);
    await manager(file(doc), null, 403);
  }
  assert.ok((await sam()).items.some((e) => e.title === 'New document · Desk manual'));
  assert.ok(!find(await rendered(sam, 'documents.html'), notice.id));
  await changeManager(sam, 'cedar-1204', '', 409);
  await changeManager(sam, 'cedar-1204', 'bow-1204', 403);
  await changeManager(nora, 'cedar-1204', 'cedar-803', 403);
  await changeManager(sam, 'cedar-1204', 'cedar-803');
  assert.equal((await (await former('/api/revision')).json()).boardManager, false);
  assert.equal((await (await next('/api/revision')).json()).boardManager, true);
  for (const doc of [notice, staff]) {
    assert.equal((await former(file(doc))).status, 403);
    assert.equal((await next(file(doc))).status, 200);
  }
  assert.equal((await former(file(confidential))).status, 200);
  assert.equal((await former('/resident/operations.html')).status, 403);
  assert.equal((await former('/resident/payments.html')).status, 200);
  assert.equal((await former('/api/action', { action: 'unit', suite: '804' })).status, 403);
  assert.equal((await next('/api/action', { action: 'unit', suite: '804' })).status, 200);
  assert.ok(!(await sam()).items.some((e) => e.title === 'New document · Desk manual'));
  const report = await (await former('/api/analytics?section=Maintenance&all=yes')).json();
  assert.ok(!report.details.some(([title]) => title === 'Requests by technician'));
  const history = (await nora()).items.find(
    (e) => e.kind === 'board-manager-change' && e.previousId === 'cedar-1204',
  );
  assert.equal(history.nextId, 'cedar-803');
  assert.equal(history.by, 'Sam Patel');
  await changeManager(nora, 'cedar-803', 'cedar-1204');
});

test('local setup and recovery require the expected appointment and cannot affect professional communities', async () => {
  const apply = (property, from, to) =>
    db.$transaction((tx) => changeBoardManager(tx, property, from, to, null));
  await assert.rejects(apply('bow', '', 'bow-1204'), { status: 403 });
  await db.property.create({ data: { id: 'willow', name: 'Willow Place' } });
  for (const [id, userId] of [
    ['willow-101', 'cedar-1204'],
    ['willow-102', 'cedar-803'],
  ]) {
    const unit = await db.unit.create({
      data: { propertyId: 'willow', suite: id.slice(-3), occupancy: 'Owner' },
    });
    await db.member.create({
      data: { id, propertyId: 'willow', userId, unitId: unit.id, role: 'board', demo: true },
    });
  }
  const session = await signedIn('cedar-1204');
  assert.equal((await session('/api/property', { id: 'willow-101' })).status, 200);
  assert.equal((await session('/resident/operations.html')).status, 403);
  await apply('willow', '', 'willow-101');
  assert.equal((await session('/resident/operations.html')).status, 200);
  const report = await (await session('/api/analytics?all=yes')).json();
  assert.deepEqual(
    report.properties.map((p) => p.name),
    ['Willow Place'],
  );
  await assert.rejects(apply('willow', '', 'willow-102'), { status: 409 });
  await assert.rejects(apply('willow', 'willow-101', 'cedar-803'), { status: 403 });
  await apply('willow', 'willow-101', 'willow-102');
  assert.equal((await session('/resident/operations.html')).status, 403);
  assert.ok((await sam()).me.boardManager);
  assert.equal(await db.change.count({ where: { actor: 'local-setup' } }), 2);
});

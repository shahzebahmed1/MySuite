import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../backend/app.mjs';
import { seed } from '../backend/seed.mjs';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';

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
  await other(file, null, 403);
  await board(file, null, 403);
  await save(manager, 'progress', { id: request.id, status: 'completed' }, 403);
  await save(tech, 'progress', { id: request.id, status: 'in-progress' });
  const second = await save(manager, 'member', { name: 'Test technician', role: 'technician' });
  await save(member(second.id), 'progress', { id: request.id, status: 'completed' }, 409);
  await save(tech, 'progress', { id: request.id, status: 'completed', note: 'Repaired' });
  assert.equal(find(await resident(), request.id).workNote, 'Repaired');
  assert.equal(await db.change.count({ where: { entryId: request.id } }), 3);
});
test('logs, handovers and deliveries go to their permitted audiences', async () => {
  const entry = await save(desk, 'log', {
    note: 'Test round',
    time: '08:00',
    date: '2026-12-01',
    category: 'Security round',
  });
  for (const user of [desk, tech, board, manager]) assert.ok(find(await user(), entry.id));
  assert.ok(!find(await resident(), entry.id));
  await save(tech, 'log', {}, 403);
  const note = await save(desk, 'handover', { note: 'Gate', time: '09:00', date: '2026-12-01' });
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
  const xlsx = await manager(url + '&format=xlsx');
  assert.equal(
    Buffer.from(await xlsx.arrayBuffer())
      .subarray(0, 2)
      .toString(),
    'PK',
  );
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

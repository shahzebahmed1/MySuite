import express from 'express';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { identity, membership, navigation, snapshot, visible } from './access.mjs';
import { act, check } from './actions.mjs';
import { report } from './reports.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const scriptData = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');
function signIn(members) {
  return `<!doctype html><html lang="en"><head><title>Sign in · MySuite</title><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/resident/home-fonts.css"><link rel="stylesheet" href="/resident/portal.css"></head>
    <body class="login"><main><div class="wordmark">MySuite<span>.</span></div>
    <h1>Choose a demo account</h1><p>Sign in to explore a community with fictional data.</p>
    ${[...new Set(members.map((p) => p.property.name))]
      .map(
        (name) =>
          `<h2>${escape(name)}</h2><div class="accounts">${members
            .filter((p) => p.property.name === name)
            .map((p) => {
              const m = identity(p);
              return `<form method="post" action="/login"><button name="member" value="${m.id}"><b>${escape(m.initials)}</b><span>${escape(m.name)}<small>${m.title}</small></span><i>→</i></button></form>`;
            })
            .join('')}</div>`,
      )
      .join('')}</main></body></html>`;
}
async function render(data, page) {
  const file = page.legacy ? (page.key === 'home' ? 'index' : page.key) : 'workspace';
  const html = await readFile(root + 'resident/' + file + '.html', 'utf8');
  const nav = data.pages
    .map(
      (p) => `${p.group ? '<p class="nav-group">' + p.group + '</p>' : ''}
    <a class="nav-item${p === page ? ' active' : ''}" ${p === page ? 'aria-current="page"' : ''} href="${p.href}"><i data-icon="${p.icon}"></i>${p.title}</a>`,
    )
    .join('');
  return html
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/i, () => '<nav>' + nav + '</nav>')
    .replace(
      /<div class="sidebar-bottom">[\s\S]*?<\/div>/,
      `<div class="sidebar-bottom"><form method="post" action="/logout"><button type="submit" class="logout"><i data-icon="logout"></i>Log out</button></form></div>`,
    )
    .replaceAll('Workspace title', page.title)
    .replace(
      '<head>',
      () =>
        `<head><script>window.portal=${scriptData({ ...data, page: page.key })}</script><script defer src="portal.js"></script>`,
    )
    .replace('</head>', '<link rel="stylesheet" href="portal.css"></head>');
}
export function createApp(db) {
  const app = express(),
    sessions = new Map(),
    revisions = new Map();
  // A lightweight signal for other open sessions. No record data travels in it.
  function refreshReaders(sender, result, action) {
    for (const [token, session] of sessions) {
      if (session.until < Date.now()) {
        sessions.delete(token);
        continue;
      }
      if (token === sender.token || session.propertyId !== sender.me.propertyId) continue;
      if (action === 'membership' && result.id === session.member) {
        session.role = result.role;
        revisions.set(token, randomUUID());
        continue;
      }
      const common = ['announcement', 'amenity'].includes(result.kind);
      const operations = ['log', 'handover'].includes(result.kind) && session.role !== 'resident';
      const queue =
        result.kind === 'request' && ['manager', 'concierge', 'technician'].includes(session.role);
      const desk =
        ['package', 'absence', 'visitor'].includes(result.kind) &&
        ['manager', 'concierge'].includes(session.role);
      const privateUpdate =
        ['package', 'request', 'charge'].includes(result.kind) &&
        session.suite &&
        session.suite === result.suite;
      if (common || operations || queue || desk || privateUpdate) revisions.set(token, randomUUID());
    }
  }
  app.use((req, res, next) => {
    check(['localhost', '127.0.0.1', '[::1]'].includes(req.hostname));
    if (req.method === 'POST' && req.headers.origin)
      check(req.headers.origin === 'http://' + req.headers.host);
    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    });
    req.token = req.headers.cookie?.match(/(?:^|; *)suite=([^;]+)/)?.[1];
    next();
  });
  app.use(express.urlencoded({ extended: false }), express.json({ limit: '70mb' }));
  app.get('/login', async (req, res) =>
    res.send(
      signIn(
        await db.member.findMany({
          where: { active: true, demo: true },
          include: membership,
          orderBy: { propertyId: 'asc' },
        }),
      ),
    ),
  );
  app.post('/login', async (req, res) => {
    const member = await db.member.findUnique({
      where: { id: String(req.body.member) },
      include: membership,
    });
    check(member?.active && member.demo);
    await db.entry.create({
      data: { propertyId: member.propertyId, kind: 'login', owner: member.id, data: { role: member.role } },
    });
    const token = randomUUID();
    sessions.delete(req.token);
    revisions.delete(req.token);
    sessions.set(token, {
      member: member.id,
      role: member.role,
      propertyId: member.propertyId,
      suite: member.unit?.suite,
      until: Date.now() + 12 * 3600000,
    });
    res.cookie('suite', token, { httpOnly: true, sameSite: 'strict', path: '/' }).redirect(303, '/resident/');
  });
  app.post('/logout', (req, res) => {
    sessions.delete(req.token);
    revisions.delete(req.token);
    res.clearCookie('suite').redirect(303, '/login');
  });
  app.get(
    /^\/(resident|shared|assets)\/[\w./-]+\.(js|css|woff2?|ttf|otf|png|jpg|jpeg|svg|webp|ico)$/,
    (req, res) => {
      res.sendFile(req.path.slice(1), { root, cacheControl: false });
    },
  );
  app.get('/favicon.ico', (_, res) => res.sendStatus(204));
  app.use(async (req, res, next) => {
    const session = sessions.get(req.token);
    const member =
      session?.until > Date.now()
        ? await db.member.findUnique({ where: { id: session.member }, include: membership })
        : null;
    if (!member?.active) {
      if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Please sign in again.' });
      return res.redirect('/login');
    }
    req.member = member;
    req.me = identity(member);
    if (req.method === 'POST')
      check(req.headers['x-member'] === member.id, 'Account changed. Refresh this page.', 409);
    next();
  });
  app.get(['/', '/resident'], (req, res, next) =>
    req.path === '/resident/' ? next() : res.redirect('/resident/'),
  );
  app.get('/api/state', async (req, res) => res.json(await snapshot(db, req.member)));
  app.post('/api/property', async (req, res) => {
    const member = await db.member.findUnique({ where: { id: String(req.body.id) } });
    check(member?.active && member.userId === req.member.userId);
    Object.assign(sessions.get(req.token), {
      member: member.id,
      role: member.role,
      propertyId: member.propertyId,
    });
    res.json({ ok: true });
  });
  app.get('/api/revision', (req, res) =>
    res.json({ member: req.me.id, version: revisions.get(req.token) || '' }),
  );
  app.post('/api/action', async (req, res) => {
    check(req.is('application/json'));
    const result = await db.$transaction(
      async (tx) => {
        const member = await tx.member.findUnique({ where: { id: req.me.id }, include: membership });
        check(member?.active);
        return act(tx, identity(member), req.body);
      },
      { timeout: 15000 },
    );
    refreshReaders(req, result, req.body.action);
    res.json(result);
  });
  app.get('/api/files/:id', async (req, res) => {
    const file = await db.attachment.findUnique({ where: { id: req.params.id }, include: { entry: true } });
    check(visible(req.me, file?.entry));
    res.attachment(file.name).type('application/octet-stream').send(Buffer.from(file.bytes));
  });
  app.get('/api/analytics', async (req, res) => {
    check(req.me.insights);
    await report(db, req, res);
  });
  app.get(/^\/resident\/(?:([a-z-]+)\.html)?$/, async (req, res) => {
    const key = !req.params[0] || req.params[0] === 'index' ? 'home' : req.params[0];
    check(navigation(req.me).some((p) => p.key === key));
    const version = revisions.get(req.token) || '';
    const data = await snapshot(db, req.member);
    data.version = version;
    res.send(
      await render(
        data,
        data.pages.find((p) => p.key === key),
      ),
    );
  });
  app.use((err, req, res, next) => {
    const status = err.code === 'P2002' ? 409 : err.status || 500;
    if (status >= 500) console.error(err);
    res
      .status(status)
      .json({
        error:
          err.code === 'P2002'
            ? 'That record already exists.'
            : status < 500
              ? err.message
              : 'Could not save or load this record.',
      });
  });
  return app;
}

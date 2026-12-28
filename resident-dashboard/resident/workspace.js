(() => {
  const root = document.getElementById('workspace');
  const { page, me, people, building, amenities } = portal;
  const h = htmlSafe,
    rows = recordsOf;
  const day = (d = new Date()) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' }).format(d);
  const clock = () =>
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Edmonton',
    }).format(new Date());
  const money = (n) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n / 100);
  const when = (d) =>
    new Date(d).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
  const open = (kind) => rows(kind).filter((x) => x.status === 'open');
  const sum = (list) => list.reduce((s, e) => s + e.amountCents, 0);
  const panel = (title, content, extra = '') =>
    `<section class="ms-panel ${extra}"><h2>${h(title)}</h2>${content}</section>`;
  const grid = (left, right) => `<div class="ms-grid"><div>${left}</div><div>${right}</div></div>`;
  const empty = (s = 'No records yet.') => `<p class="ms-empty">${h(s)}</p>`;
  const list = (items, render, msg) => items.map(render).join('') || empty(msg);
  const line = (title, sub = '', right = '') =>
    `<div class="ms-line"><div><strong>${h(title)}</strong>${sub ? `<small>${h(sub)}</small>` : ''}</div>${right}</div>`;
  const tag = (s) => `<span class="ms-tag">${h(s?.replaceAll('-', ' '))}</span>`;
  const attachments = (row) =>
    row.attachments.map((f) => `<a href="/api/files/${f.id}">${h(f.name)}</a>`).join(' ');
  const field = (label, name, type = 'text', value = '', required = true) =>
    `<label>${h(label)}<input name="${name}" type="${type}" ${type === 'number' ? 'min="0" step="0.01"' : ''} ${required ? 'required' : ''} value="${h(value)}"></label>`;
  const date = (label = 'Date') => field(label, 'date', 'date', day());
  const time = () => field('Time', 'time', 'time', clock());
  const amount = () => field('Amount (CAD)', 'amount', 'number');
  const title = () => field('Title', 'title');
  const area = (label = 'Details', required = true) =>
    `<label class="ms-wide">${label}<textarea name="note" rows="2" ${required ? 'required' : ''}></textarea></label>`;
  const files = (pdf = false) =>
    `<label>${pdf ? 'PDF file' : 'Attachments (optional)'}<input type="file" name="files" ${pdf ? 'accept=".pdf" required' : 'multiple'}></label>`;
  const select = (label, name, options) =>
    `<label>${h(label)}<select name="${name}" required>${options
      .map((pair) => {
        const [v, l] = Array.isArray(pair) ? pair : [pair, pair];
        return `<option value="${h(v)}">${h(l)}</option>`;
      })
      .join('')}</select></label>`;
  const residents = people.filter((p) => p.suite && p.active && p.owner !== false);
  const recipient = () =>
    select(
      'Resident',
      'memberId',
      residents.map((p) => [p.id, p.suite + ' · ' + p.name]),
    );
  const form = (
    action,
    content,
    label,
    values = {},
  ) => `<form data-op="${action}" class="ms-form${content ? '' : ' ms-quick'}">
    ${Object.entries(values)
      .map(([k, v]) => `<input type="hidden" name="${k}" value="${h(v)}">`)
      .join('')}
    ${content}<button type="submit">${h(label)}</button><span hidden role="alert"></span></form>`;
  const quick = (action, row, label, values = {}) => form(action, '', label, { id: row.id, ...values });
  const detail = (title, inside, info = '') =>
    `<details><summary>${h(title)} ${info}</summary>${inside}</details>`;
  const operationViews = new Map([
    ['home', 'Overview'],
    ['service-requests', 'Service requests'],
    ['packages', 'Packages'],
    ['long-term-absence', 'Absences'],
    ['amenities', 'Bookings'],
    ['events', 'Attendance'],
    ['documents', 'Documents'],
    ['contact-directory', 'Directory'],
  ]);
  const link = (key) =>
    page === 'operations' && operationViews.has(key) ? 'operations.html?view=' + key : key + '.html';
  function operations() {
    const requested = new URLSearchParams(location.search).get('view');
    const current = operationViews.has(requested) ? requested : 'home';
    const tabs = Array.from(
      operationViews,
      ([key, label]) => `<a href="${link(key)}" ${key === current ? 'aria-current="page"' : ''}>${label}</a>`,
    ).join('');
    return `<nav class="ms-operations" aria-label="Property operations">${tabs}</nav>` + views[current]();
  }
  const metrics = (items) =>
    `<div class="ms-stats">${items.map(([label, value, url]) => `<${url ? 'a href="' + link(url) + '"' : 'div'}><span>${h(label)}</span><strong>${h(value)}</strong></${url ? 'a' : 'div'}>`).join('')}</div>`;
  const work = rows('request').filter((x) => x.status !== 'completed');
  const pending = rows('package').filter((x) => x.status === 'pending');
  const today = day();
  const absences = rows('absence')
    .filter((x) => x.returnDate >= today)
    .sort((a, b) => a.awayFrom.localeCompare(b.awayFrom));
  const requestLine = (r) => line(r.title, 'Suite ' + r.suite + ' · ' + when(r.createdAt), tag(r.status));
  function home() {
    const cards = [['Open requests', work.length, 'service-requests']];
    if (me.desk)
      cards.push(
        ['Awaiting pickup', pending.length, 'packages'],
        ['Visitors on site', open('visitor').length, 'visitors'],
      );
    if (me.role === 'technician')
      cards.push(
        ['New requests', work.filter((r) => r.status === 'pending').length, 'service-requests'],
        ['Scheduled', work.filter((r) => r.status === 'scheduled').length, 'service-requests'],
      );
    if (me.insights) cards.push(['Board approvals', open('approval').length, 'governance']);
    else cards.push(['Handover notes', open('handover').length, 'daily-log']);
    return (
      `<div class="ms-hero"><div><small>${h(building.name)}</small><h2>Welcome, ${h(me.name.split(' ')[0])}</h2></div>${tag(me.title)}</div>` +
      metrics(cards) +
      grid(
        panel(
          'Service requests',
          list(work.slice(0, 5), requestLine) + `<a href="${link('service-requests')}">View requests →</a>`,
        ) +
          panel(
            'Latest activity',
            list(rows('log').slice(0, 3), (r) => line(r.note, r.date + ' · ' + r.time + ' · ' + r.by)) +
              '<a href="daily-log.html">Activity Log →</a>',
          ),
        panel(
          'Handover notes',
          list(open('handover').slice(0, 5), (r) => line(r.note, r.by), 'No outstanding notes.'),
        ) +
          (me.desk
            ? panel(
                'Expected absences',
                list(absences.slice(0, 4), (r) =>
                  line('Suite ' + r.suite, r.awayFrom + ' – ' + r.returnDate),
                ),
              )
            : '') +
          panel(
            'Community updates',
            list(rows('announcement').slice(0, 3), (a) => line(a.title, when(a.postedAt))),
          ),
      )
    );
  }
  function activity() {
    const selected = new URLSearchParams(location.search).get('day') || day();
    const logs = rows('log')
      .filter((r) => r.date === selected)
      .sort((a, b) => a.time.localeCompare(b.time));
    const logForm = me.desk
      ? form(
          'log',
          time() +
            select('Category', 'category', [
              'General',
              'Security round',
              'Incident',
              'Maintenance',
              'Contractor',
              'Delivery',
            ]) +
            area('Log entry') +
            files(),
          'Save entry',
          { date: selected },
        )
      : '';
    const noteForm = me.desk
      ? form('handover', area('Handover note'), 'Save note', { date: day(), time: clock() })
      : '';
    const by = (r) => `<span>${h(r.by)}</span>`;
    return (
      `<div class="ms-actions"><label>Log date <input type="date" id="log-day" value="${h(selected)}"></label></div>` +
      grid(
        panel(
          'Daily entries',
          `<div class="ms-log"><div class="ms-tr"><b>Time</b><b>Entry</b><b>Recorded by</b></div>
      ${list(logs, (r) => `<div class="ms-tr"><time>${h(r.time)}</time><div>${h(r.note)}<small>${h(r.category)} ${attachments(r)}</small></div>${by(r)}</div>`, 'No entries for this day.')}</div>` +
            logForm,
        ),
        panel(
          'Handover Notes',
          '<p>What the next shift needs to know.</p>' +
            list(
              open('handover'),
              (r) =>
                line(r.note, r.date + ' · ' + r.by, me.desk ? quick('resolve', r, 'Resolve') : '') +
                attachments(r),
              'No outstanding handover notes.',
            ) +
            noteForm +
            detail(
              'Resolved notes',
              list(
                rows('handover').filter((r) => r.status === 'resolved'),
                (r) => line(r.note, 'Resolved by ' + r.resolvedBy) + attachments(r),
              ),
            ),
        ),
      )
    );
  }
  function requests() {
    function job(r) {
      let actions = '';
      if (me.role === 'technician' && r.status !== 'completed' && (!r.technician || r.technician === me.id)) {
        actions =
          (r.status !== 'in-progress' ? quick('progress', r, 'Start work', { status: 'in-progress' }) : '') +
          form(
            'progress',
            select('Status', 'status', [
              ['completed', 'Completed'],
              ['scheduled', 'Scheduled'],
              ['awaiting-parts', 'Awaiting parts'],
              ['on-hold', 'On hold'],
              ['in-progress', 'In progress'],
            ]) +
              date('Visit date if scheduled') +
              area('Update for resident', false) +
              files(),
            'Update request',
            { id: r.id },
          );
      }
      return detail(
        'Suite ' + r.suite + ' · ' + r.title,
        line(
          r.note,
          [r.location, r.category, when(r.createdAt)].filter(Boolean).join(' · '),
          tag(r.permissionToEnter ? 'Entry authorized' : 'Contact before entry'),
        ) +
          (r.reportedBy || r.priority
            ? line(
                r.reportedBy ? 'Reported by ' + r.reportedBy : 'Request details',
                r.priority ? 'Priority: ' + r.priority : '',
              )
            : '') +
          (r.technicianName ? line(r.technicianName, [r.date, r.workNote].filter(Boolean).join(' · ')) : '') +
          attachments(r) +
          actions,
        tag(r.status),
      );
    }
    return (
      panel('Open requests', list(work, job, 'No open requests.')) +
      panel(
        'Schedule',
        list(
          work.filter((r) => r.status === 'scheduled').sort((a, b) => a.date.localeCompare(b.date)),
          (r) => line(r.date + ' · ' + r.title, 'Suite ' + r.suite),
        ),
      ) +
      panel(
        'Work history',
        list(
          rows('request').filter((r) => r.status === 'completed'),
          job,
        ),
      )
    );
  }
  function packages() {
    return grid(
      panel(
        'Awaiting pickup',
        list(pending, (r) =>
          detail(
            'Suite ' + r.suite + ' · ' + r.carrier,
            line(
              r.parcelType + ' · ' + (r.trackingLast6 || 'No tracking'),
              [when(r.createdAt), r.storageLocation].filter(Boolean).join(' · '),
            ) +
              form('release', field('Collected by', 'name'), 'Record pickup', {
                id: r.id,
                status: 'picked-up',
              }) +
              quick('release', r, 'Delivered to unit', { status: 'delivered' }),
          ),
        ),
      ) +
        panel(
          'Package history',
          list(
            rows('package').filter((r) => r.status !== 'pending'),
            (r) =>
              line(
                'Suite ' + r.suite + ' · ' + r.carrier,
                [r.pickedUpBy || r.deliveredBy, when(r.pickedUpAt || r.deliveredAt)]
                  .filter(Boolean)
                  .join(' · '),
                tag(r.status),
              ),
          ),
        ),
      panel(
        'Register a package',
        form(
          'package',
          recipient() +
            field('Carrier', 'carrier') +
            field('Package type', 'parcelType', 'text', 'Box') +
            field('Tracking reference', 'tracking', 'text', '', false) +
            field('Storage location', 'location', 'text', '', false),
          'Register and notify',
        ),
      ),
    );
  }
  function boardManagement() {
    if (!me.manager) return '';
    const current = people.find((p) => p.boardManager);
    const eligible = residents.filter((p) => p.role === 'board' && p.demo && !p.boardManager);
    const hasManager = people.some((p) => p.role === 'manager' && p.active && p.demo);
    const previousId = current?.id || '';
    const history = rows('board-manager-change');
    return panel(
      'Self-management',
      (current
        ? line(current.name, 'Suite ' + current.suite, tag('Board manager'))
        : '<p>One board member can manage this property using their existing account.</p>') +
        '<p>The appointed member keeps their personal and board access and gains manager access to operations, individual charges and private documents.</p>' +
        (eligible.length
          ? form(
              'board-manager',
              select(current ? 'New board manager' : 'Board member', 'memberId', [
                ['', 'Choose a board member'],
                ...eligible.map((p) => [p.id, p.name + ' · Suite ' + p.suite]),
              ]),
              current ? 'Transfer management' : 'Appoint manager',
              { previousId },
            )
          : empty('Add another owner with portal access to the board to make an appointment.')) +
        (current && hasManager
          ? form('board-manager', '', 'End board appointment as manager', { previousId, memberId: '' })
          : '') +
        (history.length
          ? detail(
              'Appointment history',
              list(history, (entry) =>
                line(
                  (entry.previousName || 'No board manager') + ' → ' + (entry.nextName || 'No board manager'),
                  entry.by + ' · ' + when(entry.createdAt),
                ),
              ),
            )
          : ''),
    );
  }
  function management() {
    const vacant = portal.units.filter((u) => u.occupancy === 'Vacant');
    const members = list(
      people.filter((p) => p.active),
      (p) => {
        let buttons = '';
        if (p.id !== me.id && p.role !== 'manager' && !p.boardManager) {
          const op = (operation, label) => quick('membership', p, label, { memberId: p.id, operation });
          if (me.manager && p.suite) {
            buttons += op('board', p.role === 'board' ? 'End board term' : 'Add to board');
            if (p.role === 'board')
              buttons += op(
                'delegate',
                p.delegated ? 'Remove limited admin access' : 'Grant limited admin access',
              );
          }
          buttons += op('remove', 'Deactivate');
        }
        return detail(
          p.name + (p.suite ? ' · ' + p.suite : ''),
          buttons || '<p>Active account</p>',
          tag(p.title + (p.delegated ? ' · Admin' : '')),
        );
      },
    );
    const add =
      select('Role', 'role', [
        ['resident', 'Resident'],
        ['board', 'Resident + Board Member'],
        ['technician', 'Technician'],
        ['concierge', 'Concierge'],
        ...(me.manager ? [['manager', 'Manager']] : []),
      ]) +
      field('Full name', 'name') +
      select(
        'Suite (owners only)',
        'unitId',
        vacant.length ? vacant.map((u) => [u.id, u.suite]) : [['none', 'Add a suite first']],
      ) +
      '<small>Resident and board accounts are for owners only.</small>';
    return grid(
      panel('Residents and staff', members) +
        panel(
          'Units',
          list(portal.units, (u) => line('Suite ' + u.suite, '', tag(u.occupancy))),
        ),
      boardManagement() +
        panel(
          'Property settings',
          form('property', field('Property name', 'name', 'text', building.name), 'Save name'),
        ) +
        panel('Add a unit', form('unit', field('Suite number', 'suite'), 'Add unit')) +
        panel('Create a demo account', form('member', add, 'Create account')),
    );
  }
  function publishing() {
    const categories = select('Category', 'category', [
      'Building update',
      'Community',
      'Maintenance',
      'Safety',
    ]);
    return grid(
      panel(
        'Community update',
        form('publish', title() + categories + area('Message'), 'Publish', { type: 'announcement' }),
      ) +
        panel(
          'Event',
          form('publish', title() + categories + date() + time() + area(), 'Publish event', {
            type: 'event',
          }),
        ),
      panel(
        'Share a document',
        form(
          'document',
          title() +
            select(
              'Audience',
              'audience',
              portal.publishingOptions.filter(([key]) => key !== 'private'),
            ) +
            '<small class="ms-wide" id="audience-note" aria-live="polite"></small>' +
            files(true),
          'Share PDF',
        ),
      ) +
        (portal.publishingOptions.some(([key]) => key === 'private')
          ? panel(
              'Private document for one owner',
              '<p>The selected owner and property managers can read this PDF.</p>' +
                form('document', title() + recipient() + files(true), 'Share with owner', {
                  audience: 'private',
                }),
            )
          : ''),
    );
  }
  function finance() {
    const charges = rows('charge').filter((r) => r.status !== 'void');
    return (
      metrics([
        ['Expenses', money(sum(rows('expense')))],
        ['Operating budgets', money(sum(rows('budget')))],
        ...(me.manager
          ? [
              ['Collected', money(sum(charges.filter((r) => r.status === 'paid')))],
              ['Outstanding', money(sum(charges.filter((r) => r.status === 'due')))],
            ]
          : []),
      ]) +
      grid(
        panel(
          'Budgets, expenses and reserve balances',
          list(
            portal.items.filter((r) => ['budget', 'expense', 'reserve'].includes(r.kind)),
            (r) => line(r.title, r.kind + ' · ' + when(r.createdAt), tag(money(r.amountCents))),
          ),
        ) +
          (me.manager
            ? panel(
                'Resident accounts',
                list(charges, (r) =>
                  line(
                    'Suite ' + r.suite + ' · ' + r.label,
                    r.dueDate + ' · ' + r.status,
                    tag(money(r.amountCents)),
                  ),
                ),
              )
            : ''),
        panel(
          'Financial trends',
          '<a href="analytics.html?section=Financials">View financial analytics →</a>',
        ) +
          (me.admin
            ? panel(
                'Record an amount',
                form(
                  'finance',
                  select('Type', 'kind', ['expense', 'budget', 'reserve']) + title() + amount(),
                  'Save record',
                ),
              ) +
              panel(
                'Issue a charge',
                form('finance', recipient() + title() + amount() + date('Due date'), 'Issue charge', {
                  kind: 'charge',
                }),
              )
            : ''),
      )
    );
  }
  function governance() {
    const kinds = [
      ['meeting', 'Meetings'],
      ['motion', 'Motions'],
      ['approval', 'Approvals'],
      ['project', 'Projects'],
    ];
    return grid(
      kinds
        .map(([kind, label]) =>
          panel(
            label,
            list(rows(kind), (r) => {
              const active = r.status === 'open',
                board = me.role === 'board';
              let extra = '';
              if (kind === 'motion') {
                extra = line(
                  'Yes · ' + r.for + '    No · ' + r.against,
                  r.vote ? 'Your vote · ' + r.vote : '',
                );
                if (board && active && !r.vote)
                  extra +=
                    quick('vote', r, 'Vote yes', { vote: 'Yes' }) +
                    quick('vote', r, 'Vote no', { vote: 'No' });
              }
              if (active && kind === 'approval' && board)
                extra +=
                  quick('decision', r, 'Approve', { status: 'approved' }) +
                  quick('decision', r, 'Decline', { status: 'declined' });
              if (active && kind !== 'approval')
                extra += detail(
                  'Close ' + kind,
                  form('close', area(kind === 'meeting' ? 'Meeting minutes' : 'Summary'), 'Save and close', {
                    kind,
                    id: r.id,
                  }),
                );
              return (
                line(
                  r.title,
                  [r.date, r.amountCents ? money(r.amountCents) : '', r.decidedBy]
                    .filter(Boolean)
                    .join(' · '),
                  tag(r.status),
                ) + `<p>${h(r.note)}</p>${extra}<p>${h(r.summary)}</p>`
              );
            }),
          ),
        )
        .join(''),
      panel(
        'New board item',
        form('governance', select('Type', 'kind', kinds) + title() + date() + area(), 'Create item'),
      ) +
        panel(
          'Board members',
          list(
            people.filter((p) => p.active !== false && p.role === 'board'),
            (p) => line(p.name, 'Suite ' + p.suite),
          ),
        ),
    );
  }
  function directory() {
    return grid(
      panel(
        'Building contacts',
        list(rows('contact'), (r) => line(r.name, r.phone || r.email)),
      ) +
        panel(
          'Vendors',
          list(rows('vendor'), (r) =>
            line(r.name, [r.category, r.phone, r.email].filter(Boolean).join(' · ')),
          ),
        ),
      panel(
        'Resident directory',
        list(
          people.filter((p) => p.active !== false && p.suite),
          (p) => line(p.name, 'Suite ' + p.suite),
        ),
      ),
    );
  }
  function absencePanels(query = '') {
    const past = rows('absence')
      .filter((r) => r.returnDate < today)
      .sort((a, b) => b.returnDate.localeCompare(a.returnDate));
    const matches = (r) =>
      [r.suite, r.residentName, r.emergencyName, r.emergencyPhone, r.awayFrom, r.returnDate, r.notes]
        .join(' ')
        .toLowerCase()
        .includes(query);
    const record = (r) =>
      detail(
        ['Suite ' + r.suite, r.residentName].filter(Boolean).join(' · '),
        line('Emergency contact', [r.emergencyName, r.emergencyPhone].filter(Boolean).join(' · ')) +
          line(
            [
              r.holdPackages ? 'Hold packages' : '',
              r.waterOff ? 'Water off' : '',
              r.checkResidence ? 'Check suite' : '',
            ]
              .filter(Boolean)
              .join(' · '),
            r.notes,
          ),
        `<small>${h(r.awayFrom)} – ${h(r.returnDate)}</small>`,
      );
    const section = (title, records) =>
      panel(title, list(records.filter(matches), record, query ? 'No matching absences.' : 'No absences.'));
    return section('Current and upcoming absences', absences) + section('Past absences', past);
  }
  const views = {
    home,
    operations,
    management,
    governance,
    finance,
    publishing,
    packages,
    'contact-directory': directory,
    'service-requests': requests,
    'daily-log': activity,
    'my-account': () =>
      panel(
        me.name,
        line(me.title, building.name) +
          '<form action="/logout" method="post"><button>Log out</button></form>',
      ),
    visitors: () =>
      grid(
        panel(
          'Visitor log',
          list(rows('visitor'), (r) =>
            line(
              r.name,
              'Suite ' + r.suite + ' · ' + when(r.createdAt),
              r.status === 'open' ? quick('checkout', r, 'Check out') : tag('Departed'),
            ),
          ),
        ),
        panel('Check in', form('visitor', recipient() + field('Visitor name', 'name'), 'Check in')),
      ),
    'long-term-absence': () =>
      '<div class="ms-actions"><label>Search absences<input id="absence-search" type="search" placeholder="Suite, name or date"></label></div>' +
      '<div id="absence-results">' +
      absencePanels() +
      '</div>',
    resources: () =>
      grid(
        panel(
          'Amenities',
          list(
            rows('amenity').filter((r) => !r.bookingType),
            (r) =>
              detail(
                r.name + ' · ' + money(r.feeCents),
                form('amenity', amount(), 'Update fee', { id: r.id }),
              ),
          ),
        ) +
          panel(
            'Vendors',
            list(rows('vendor'), (r) => line(r.name, r.phone)),
          ),
        panel('Add an amenity', form('amenity', field('Name', 'name') + amount(), 'Create amenity')) +
          panel(
            'Add a vendor',
            form(
              'vendor',
              field('Name', 'name') +
                field('Category', 'category') +
                field('Phone', 'phone') +
                field('Email', 'email', 'email', '', false),
              'Save vendor',
            ),
          ),
      ),
    amenities: () =>
      panel(
        'Reservations',
        list(
          rows('booking').sort((a, b) => b.date.localeCompare(a.date)),
          (r) =>
            line(
              amenities[r.amenity]?.name + ' · Suite ' + r.suite,
              r.date + ' · ' + r.startTime + ' – ' + r.endTime,
              tag(r.status),
            ),
        ),
      ),
    documents: () =>
      panel(
        'Shared documents',
        list(rows('document'), (r) =>
          line(
            r.title,
            r.audienceLabel,
            attachments(r) ||
              (r.sections
                ? detail(
                    'Read',
                    `<p>${h(r.summary)}</p>` +
                      r.sections
                        .map(
                          (s) =>
                            `<h3>${h(s.heading)}</h3><p>${h(s.body || s.text || s.paragraphs?.join(' '))}</p>`,
                        )
                        .join(''),
                  )
                : ''),
          ),
        ),
      ),
    events: () =>
      panel(
        'Community events',
        list(
          rows('announcement').filter((r) => r.type === 'event'),
          (r) =>
            line(r.title, r.eventWhen + ' · ' + r.body) +
            (me.manager
              ? detail(
                  'Attendance',
                  list(
                    rows('registration').filter((x) => x.eventId === r.id && x.status !== 'cancelled'),
                    (x) =>
                      line(
                        'Suite ' + x.suite,
                        x.status,
                        x.status === 'registered' ? quick('attendance', x, 'Mark attended') : '',
                      ),
                  ),
                )
              : ''),
        ),
      ),
    announcements: () =>
      panel(
        'Building updates',
        list(
          rows('announcement').filter((r) => !r.type),
          (r) => detail(r.title, line(r.postedBy, when(r.createdAt)) + '<p>' + h(r.body) + '</p>'),
        ),
      ),
    analytics: () => '',
  };
  if (page === 'home') {
    document.querySelector('.page-header')?.remove();
    document.querySelector('.topbar-heading')?.remove();
  }
  root.innerHTML = views[page]();
  const audience = root.querySelector('select[name="audience"]');
  if (audience) {
    const descriptions = {
      community: 'All owners, including board members, and property managers can read this PDF.',
      owners: 'Only owners, including board members, can read this PDF.',
      board: 'Board members and property managers can read this PDF.',
      'board-only': 'Only board members can read this PDF, including any board member serving as manager.',
      staff: 'Managers, concierge and service technicians can read this PDF.',
    };
    const explain = () => {
      root.querySelector('#audience-note').textContent = descriptions[audience.value];
    };
    audience.setAttribute('aria-describedby', 'audience-note');
    audience.addEventListener('change', explain);
    explain();
  }
  root.querySelector('#absence-search')?.addEventListener('input', (e) => {
    root.querySelector('#absence-results').innerHTML = absencePanels(e.target.value.trim().toLowerCase());
  });
  root.querySelector('#log-day')?.addEventListener('change', (e) => {
    if (e.target.value) location.search = '?day=' + e.target.value;
  });
  root.addEventListener('submit', async (event) => {
    const f = event.target;
    if (!f.dataset.op) return;
    event.preventDefault();
    const data = Object.fromEntries(new FormData(f));
    if (f.dataset.op === 'board-manager') {
      const next = people.find((p) => p.id === data.memberId);
      const current = people.find((p) => p.id === data.previousId);
      const notice = next
        ? `Appoint ${next.name} as manager of ${building.name}?` +
          (next.delegated ? ' This replaces their limited admin access.' : '')
        : 'End the board manager appointment and leave management with the existing property manager?';
      if (!confirm(notice + (current ? ` ${current.name} will keep personal and board access only.` : '')))
        return;
    }
    if (data.operation === 'remove' && !confirm('Deactivate this account and end access to this community?'))
      return;
    const error = f.querySelector('[role=alert]'),
      button = f.querySelector('button');
    button.disabled = true;
    error.hidden = true;
    try {
      if (f.elements.namedItem('files')) data.files = await encodeFiles(f.elements.namedItem('files').files);
      await sendAction(f.dataset.op, data);
      if (f.dataset.op === 'board-manager' && me.boardManager) {
        location.replace('./');
        return;
      }
      sessionStorage.setItem('saved', '1');
      location.reload();
    } catch (err) {
      button.disabled = false;
      error.textContent = err.message;
      error.hidden = false;
    }
  });
  if (sessionStorage.getItem('saved')) {
    sessionStorage.removeItem('saved');
    toast('Saved.');
  }
})();

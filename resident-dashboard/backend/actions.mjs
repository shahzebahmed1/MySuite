import { visible, publicEntry, fileSelection, titles } from './access.mjs';
export function check(condition, message = 'Access denied.', status = 403) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
function valid(condition, message = 'Check the required fields.') {
  check(condition, message, 400);
}
const choice = (item, list) => {
  valid(list.includes(item));
  return item;
};
const date = (value) => {
  valid(
    /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().startsWith(value),
    'Enter a valid date.',
  );
  return value;
};
const clock = (value) => {
  valid(/^([01]\d|2[0-3]):[0-5]\d$/.test(value));
  return value;
};
const cents = (v) => {
  valid(Number.isSafeInteger(v) && v > 0 && v <= 1e10, 'Enter a positive amount.');
  return v;
};
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Edmonton' }).format(new Date());
function uploads(files = []) {
  valid(Array.isArray(files) && files.length <= 5, 'Attach up to five files.');
  return files.map((f) => {
    valid(typeof f.bytes === 'string' && typeof f.name === 'string' && f.name.length < 256);
    const bytes = Buffer.from(f.bytes, 'base64');
    valid(bytes.length > 0 && bytes.length <= 10 * 1024 * 1024, 'Choose a file under 10 MB.');
    return { bytes, name: f.name.replace(/[^\w. -]/g, '_') };
  });
}
export async function act(tx, m, b) {
  const { propertyId, role } = m;
  const now = new Date(),
    stamp = now.toISOString();
  const own = { owner: m.id, suite: m.suite };
  const text = (k, required = true, n = 250) => {
    const value = typeof b[k] === 'string' ? b[k].trim() : '';
    valid(
      (!required || value) && value.length <= n && !/[<>]/.test(value),
      'Check ' + k + ' and remove angle brackets.',
    );
    return value;
  };
  const note = () => text('note', true, 5000);
  const change = (action) => ({ create: { actor: m.id, action } });
  const include = { files: fileSelection };
  const add = async (kind, data, extra = {}, files = []) => {
    const entry = await tx.entry.create({
      data: {
        kind,
        propertyId,
        data,
        ...extra,
        changes: change('created'),
        files: { create: uploads(files) },
      },
      include,
    });
    return publicEntry(m, entry);
  };
  const notify = async (where, title) => {
    const recipients = await tx.member.findMany({ where: { ...where, propertyId, active: true } });
    for (const r of recipients) await add('notification', { title }, { owner: r.id });
  };
  const find = async (kind, id = b.id) => {
    const entry = await tx.entry.findFirst({ where: { propertyId, id: String(id), kind } });
    check(visible(m, entry));
    return entry;
  };
  const update = async (e, data, status = e.status, action = status, files = []) => {
    const row = await tx.entry.update({
      where: { id: e.id },
      data: {
        status,
        data: { ...e.data, ...data },
        changes: change(action),
        files: { create: uploads(files) },
      },
      include,
    });
    return publicEntry(m, row);
  };
  const person = async (id = b.memberId) => {
    const member = await tx.member.findFirst({
      where: { propertyId, id: String(id) },
      include: { unit: true, user: true },
    });
    check(member);
    return member;
  };
  const target = async () => {
    const p = await person();
    valid(p.active && p.unit);
    return { owner: p.id, suite: p.unit.suite };
  };
  switch (b.action) {
    case 'request': {
      check(m.resident);
      const title = text('title'),
        description = note();
      valid(title.length >= 3 && description.length >= 10);
      const row = await add(
        'request',
        {
          title,
          note: description,
          category: text('category', false) || 'General',
          location: text('location', false),
          permissionToEnter: b.permissionToEnter === true,
          reportedAt: stamp,
          reportedBy: m.name,
          priority: text('priority', false),
        },
        { ...own, status: 'pending' },
        b.files,
      );
      await notify({ role: 'technician' }, 'New request · Suite ' + m.suite + ' · ' + title);
      return row;
    }
    case 'progress': {
      check(role === 'technician');
      const e = await find('request');
      check(
        !e.data.technician || e.data.technician === m.id,
        'Another technician has started this job.',
        409,
      );
      check(e.status !== 'completed', 'This request is already closed.', 409);
      const status = choice(b.status, ['scheduled', 'in-progress', 'awaiting-parts', 'on-hold', 'completed']);
      const more = {
        technician: m.id,
        technicianName: m.name,
        startedAt: e.data.startedAt || stamp,
        workNote: text('note', false, 2000) || e.data.workNote || '',
        completedAt: status === 'completed' ? stamp : null,
      };
      if (status === 'completed') more.completedBy = m.name;
      if (status === 'scheduled') {
        more.date = date(b.date);
        valid(more.date >= today());
      }
      await notify(
        { id: e.owner },
        e.data.title +
          ' · ' +
          status.replaceAll('-', ' ') +
          (status === 'scheduled' ? ' · ' + more.date : ''),
      );
      return update(e, more, status, status, b.files);
    }
    case 'package': {
      check(m.desk);
      const recipient = await target(),
        carrier = text('carrier');
      await notify({ id: recipient.owner }, carrier + ' package ready for pickup.');
      return add(
        'package',
        {
          carrier,
          parcelType: text('parcelType'),
          trackingLast6: text('tracking', false).slice(-6),
          receivedBy: m.name,
          receivedAt: stamp,
          storageLocation: text('location', false),
        },
        { ...recipient, status: 'pending' },
      );
    }
    case 'release': {
      check(m.desk);
      const e = await find('package');
      check(e.status === 'pending', 'Already released.', 409);
      const status = choice(b.status, ['picked-up', 'delivered']);
      await notify({ id: e.owner }, e.data.carrier + ' package ' + status.replace('-', ' ') + '.');
      return update(
        e,
        status === 'picked-up'
          ? { pickedUpAt: stamp, pickedUpBy: text('name'), recordedBy: m.name }
          : { deliveredAt: stamp, deliveredBy: m.name },
        status,
      );
    }
    case 'log':
    case 'handover': {
      check(m.desk);
      return add(
        b.action,
        {
          note: note(),
          by: m.name,
          date: date(b.date),
          time: clock(b.time),
          category: text('category', false),
        },
        {},
        b.files,
      );
    }
    case 'resolve':
      check(m.desk);
      return update(await find('handover'), { resolvedBy: m.name }, 'resolved');
    case 'visitor':
      check(m.desk);
      return add('visitor', { name: text('name'), by: m.name }, await target());
    case 'checkout':
      check(m.desk);
      return update(await find('visitor'), { leftAt: stamp }, 'departed');
    case 'absence': {
      check(m.resident);
      valid(date(b.awayFrom) >= today() && date(b.returnDate) >= b.awayFrom);
      return add(
        'absence',
        {
          residentName: m.name,
          awayFrom: b.awayFrom,
          returnDate: b.returnDate,
          emergencyName: text('emergencyName'),
          emergencyPhone: text('emergencyPhone'),
          holdPackages: !!b.holdPackages,
          checkResidence: !!b.checkResidence,
          waterOff: !!b.waterOff,
          notes: text('notes', false, 2000),
        },
        own,
      );
    }
    case 'booking': {
      check(m.resident);
      const code = text('amenity');
      const rows = await tx.entry.findMany({ where: { propertyId, kind: { in: ['amenity', 'booking'] } } });
      const space = rows.find((e) => e.kind === 'amenity' && e.data.code === code)?.data;
      valid(space);
      const daily = space.bookingType === 'daily',
        start = date(b.date),
        end = daily ? date(b.endDate) : start;
      const from = daily ? '00:00' : clock(b.startTime),
        to = daily ? '00:00' : clock(b.endTime);
      const begin = start + 'T' + from,
        finish = end + 'T' + to;
      const localTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'America/Edmonton',
        hour: '2-digit',
        minute: '2-digit',
      }).format(now);
      valid(
        begin < finish &&
          start >= today() &&
          (daily ||
            (begin > today() + 'T' + localTime &&
              from >= '08:00' &&
              to <= '22:00' &&
              Date.parse(finish) - Date.parse(begin) <= 28800000)),
        'Choose a valid future time.',
      );
      check(
        !rows.some(
          ({ status, data: r }) =>
            status === 'confirmed' &&
            r.amenity === code &&
            r.date + 'T' + r.startTime < finish &&
            (r.endDate || r.date) + 'T' + r.endTime > begin,
        ),
        'That time is already reserved.',
        409,
      );
      const feeCents =
        space.feeCents * (space.rateUnit === 'day' ? (Date.parse(end) - Date.parse(start)) / 86400000 : 1);
      const row = await add(
        'booking',
        {
          amenity: code,
          date: start,
          endDate: end,
          startTime: from,
          endTime: to,
          residentId: m.id,
          feeCents,
          notes: text('notes', false, 500),
          ...(daily ? { bookingType: 'daily', checkInDate: start, checkOutDate: end } : {}),
        },
        { ...own, status: 'confirmed' },
      );
      if (feeCents)
        await add(
          'charge',
          { label: space.name + ' · ' + start, dueDate: start, bookingId: row.id, amountCents: feeCents },
          { ...own, status: 'due' },
        );
      return row;
    }
    case 'cancel': {
      const row = await find('booking');
      check(row.owner === m.id && row.status === 'confirmed' && row.data.date >= today());
      const charges = await tx.entry.findMany({
        where: { propertyId, owner: m.id, kind: 'charge', status: 'due' },
      });
      for (const charge of charges) if (charge.data.bookingId === row.id) await update(charge, {}, 'void');
      return update(row, {}, 'cancelled');
    }
    case 'pay': {
      check(m.resident);
      valid(Array.isArray(b.charges) && b.charges.length > 0);
      for (const c of b.charges) {
        const charge = await find('charge', c.id);
        const amount = cents(c.amount);
        valid(
          charge.status === 'due' && amount <= charge.data.amountCents,
          'Refresh to see the current balance.',
        );
        if (amount < charge.data.amountCents)
          await add(
            'charge',
            { ...charge.data, amountCents: charge.data.amountCents - amount },
            { ...own, status: 'due' },
          );
        await update(charge, { paidOn: today(), method: text('method'), amountCents: amount }, 'paid');
      }
      return { ok: true };
    }
    case 'profile':
    case 'preferences': {
      check(m.resident);
      const e = await tx.entry.findFirst({ where: { propertyId, owner: m.id, kind: 'profile' } });
      valid(b.state && typeof b.state === 'object' && JSON.stringify(b.state).length < 50000);
      return update(e, { [b.action === 'profile' ? 'state' : 'preferences']: b.state }, 'open', b.action);
    }
    case 'ack':
      check(m.resident);
      return add('ack', { notice: text('notice') }, own);
    case 'read':
      return update(await find('notification'), {}, 'read');
    case 'view': {
      const entry = await find(choice(b.kind, ['document', 'announcement']));
      return add('view', { resource: entry.kind, record: entry.id }, own);
    }
    case 'publish': {
      check(m.insights);
      const title = text('title'),
        body = note();
      const type = choice(b.type, ['event', 'announcement']);
      const event =
        type === 'event'
          ? { type, eventDate: date(b.date) + 'T' + clock(b.time), eventWhen: b.date + ' · ' + b.time }
          : {};
      await notify({}, title);
      return add('announcement', {
        title,
        body,
        ...event,
        category: text('category'),
        icon: 'megaphone',
        summary: body.slice(0, 160),
        postedAt: stamp,
        postedBy: m.name,
        postedRole: role,
      });
    }
    case 'document': {
      check(m.insights);
      const audience = choice(
        b.audience,
        m.admin ? ['community', 'board', 'private'] : ['community', 'board'],
      );
      const recipient = audience === 'private' ? await target() : {};
      valid(b.files?.length === 1);
      const [file] = uploads(b.files);
      valid(file.bytes.subarray(0, 5).toString() === '%PDF-', 'Choose a PDF file.');
      const title = text('title');
      await notify(
        recipient.owner
          ? { id: recipient.owner }
          : audience === 'board'
            ? { role: { in: ['board', 'manager'] } }
            : {},
        'New document · ' + title,
      );
      return add(
        'document',
        {
          title,
          audience,
          category: 'forms',
          categoryLabel: 'Forms & Notices',
          filename: file.name,
          size: Math.ceil(file.bytes.length / 1024) + ' KB',
          pages: 1,
        },
        recipient,
        b.files,
      );
    }
    case 'register': {
      check(m.resident);
      const event = await find('announcement');
      valid(
        event.data.type === 'event' && event.data.eventDate.slice(0, 10) >= today(),
        'Registration has closed.',
      );
      const existing = (
        await tx.entry.findMany({ where: { propertyId, owner: m.id, kind: 'registration' } })
      ).find((r) => r.data.eventId === event.id);
      if (existing) {
        check(existing.status !== 'attended');
        return update(existing, {}, b.register ? 'registered' : 'cancelled');
      }
      valid(b.register === true);
      return add(
        'registration',
        { eventId: event.id, title: event.data.title },
        { ...own, status: 'registered' },
      );
    }
    case 'attendance': {
      check(role === 'manager');
      const row = await find('registration');
      check(row.status === 'registered');
      return update(row, { attendedAt: stamp }, 'attended');
    }
    case 'finance': {
      check(m.admin);
      const kind = choice(b.kind, ['charge', 'expense', 'budget', 'reserve']);
      const label = text('title'),
        amountCents = cents(Math.round(Number(b.amount) * 100));
      if (kind === 'charge') {
        const recipient = await target();
        await notify({ id: recipient.owner }, 'New charge · ' + label);
        return add(kind, { label, amountCents, dueDate: date(b.date) }, { ...recipient, status: 'due' });
      }
      return add(kind, { title: label, amountCents });
    }
    case 'governance': {
      check(m.insights);
      const kind = choice(b.kind, ['meeting', 'motion', 'project', 'approval']);
      return add(kind, {
        title: text('title'),
        note: note(),
        date: date(b.date),
        by: m.name,
        ...(kind === 'motion' ? { votes: {} } : {}),
      });
    }
    case 'vote': {
      check(role === 'board');
      const e = await find('motion');
      check(
        e.status === 'open' && !e.data.votes[m.id],
        'Voting is closed or your vote is already recorded.',
        409,
      );
      await add('ballot', { motion: e.id }, own);
      return update(
        e,
        { votes: { ...e.data.votes, [m.id]: choice(b.vote, ['Yes', 'No']) } },
        'open',
        'voted',
      );
    }
    case 'decision': {
      check(role === 'board');
      const e = await find('approval');
      check(e.status === 'open');
      return update(e, { decidedBy: m.name }, choice(b.status, ['approved', 'declined']));
    }
    case 'close': {
      check(m.insights);
      const row = await find(choice(b.kind, ['meeting', 'motion', 'project']));
      return update(row, { summary: note() }, 'closed');
    }
    case 'vendor':
      check(m.admin);
      return add('vendor', {
        name: text('name'),
        phone: text('phone'),
        category: text('category'),
        email: text('email', false),
        documents: [],
      });
    case 'amenity': {
      check(m.admin);
      const feeCents = Math.round(Number(b.amount) * 100);
      valid(feeCents === 0 || cents(feeCents));
      if (b.id) return update(await find('amenity'), { feeCents }, 'open', 'fee updated');
      return add('amenity', { code: crypto.randomUUID(), name: text('name'), icon: 'building', feeCents });
    }
    case 'property': {
      check(m.admin);
      return tx.property.update({ where: { id: propertyId }, data: { name: text('name') } });
    }
    case 'unit': {
      check(m.admin);
      const suite = text('suite');
      valid(/^[A-Za-z0-9-]{1,15}$/.test(suite));
      return tx.unit.create({ data: { propertyId, suite, occupancy: 'Vacant' } });
    }
    case 'member': {
      check(m.admin);
      const role = choice(b.role, Object.keys(titles));
      check(role !== 'manager' || m.role === 'manager');
      let unitId = null;
      if (['resident', 'board'].includes(role)) {
        const unit = await tx.unit.findFirst({
          where: { id: String(b.unitId), propertyId, occupancy: 'Vacant' },
        });
        valid(unit, 'Choose a vacant suite.');
        unitId = unit.id;
        await tx.unit.update({
          where: { id: unit.id },
          data: { occupancy: choice(b.occupancy, ['Owner', 'Tenant']) },
        });
      }
      const user = await tx.user.create({ data: { name: text('name') } });
      const member = await tx.member.create({
        data: { userId: user.id, propertyId, unitId, role, demo: true },
      });
      if (unitId) await add('move-in', { date: today() }, { owner: member.id });
      if (unitId)
        await add('profile', { activeFobs: [], suiteDetails: {}, state: null }, { owner: member.id });
      return member;
    }
    case 'membership': {
      check(m.admin);
      const member = await person();
      check(member.id !== m.id && member.active && member.role !== 'manager');
      if (b.operation === 'remove') {
        if (member.unitId) await add('move-out', { date: today() }, { owner: member.id });
        if (member.unitId)
          await tx.unit.update({ where: { id: member.unitId }, data: { occupancy: 'Vacant' } });
        return tx.member.update({ where: { id: member.id }, data: { active: false } });
      }
      check(member.unitId && role === 'manager');
      if (b.operation === 'delegate') {
        check(member.role === 'board');
        return tx.member.update({ where: { id: member.id }, data: { delegated: !member.delegated } });
      }
      valid(b.operation === 'board');
      return tx.member.update({
        where: { id: member.id },
        data: { role: member.role === 'board' ? 'resident' : 'board', delegated: false },
      });
    }
    default:
      check(false, 'Unknown action.', 400);
  }
}

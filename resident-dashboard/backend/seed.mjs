import {
  residents,
  records,
  ANNOUNCEMENT_SEED,
  BUILDING_DOCUMENTS,
  BOOKABLE_AMENITIES,
  CONTACT_BUILDING_SEED,
  CONTACT_CONTRACTOR_SEED,
} from './fixtures.mjs';

const ago = (days, hours = 0) => new Date(Date.now() - days * 86400000 + hours * 3600000);
const day = (date) => date.toISOString().slice(0, 10);

export async function seed(db) {
  if (await db.property.count()) return;
  await db.$transaction(
    async (tx) => {
      for (const [propertyId, name] of [
        ['bow', 'The Point on the Bow'],
        ['park', 'Parkview Gardens'],
        ['cedar', 'Cedar Court'],
      ]) {
        const selfManaged = propertyId === 'cedar';
        await tx.property.create({ data: { id: propertyId, name } });
        const entries = [];
        function add(kind, data, extra = {}) {
          entries.push({ propertyId, kind, data, ...extra });
        }
        const owners = [];
        for (const [i, r] of residents.entries()) {
          const suite = r.suite;
          const unit = await tx.unit.create({
            data: { propertyId, suite, occupancy: 'Owner' },
          });
          const id = propertyId + '-' + suite;
          const userName = selfManaged
            ? [
                'Lena Park',
                'Eli Wells',
                'Rosa Chen',
                'Anita Roy',
                'Maya Davis',
                'Jen Shah',
                'Nora Bell',
                'Ian Reed',
                'Sam Patel',
              ][i]
            : propertyId === 'bow'
              ? r.name
              : [
                  'Leah Grant',
                  'John Tran',
                  'Nadia Ali',
                  'Daniel Lee',
                  'Alexis Park',
                  'Carol Zhao',
                  'Lynn Pham',
                  'Mohamed Khan',
                  'Cam Jones',
                ][i];
          await tx.user.create({ data: { id, name: userName } });
          const board = i === 8 || (selfManaged && suite === '803');
          await tx.member.create({
            data: {
              userId: id,
              id,
              propertyId,
              unitId: unit.id,
              role: board ? 'board' : 'resident',
              demo: i === 0 || board,
            },
          });
          const owner = { owner: id, suite };
          owners.push(owner);
          add(
            'profile',
            {
              activeFobs: [1483 + i, 2948 + i],
              suiteDetails: { parking: 'P2 · Stall ' + (114 + i), storage: 'Locker ' + (2 + i) + 'B' },
              ...(i === 0 && propertyId === 'bow' ? records : {}),
              state: null,
            },
            owner,
          );
          for (let month = 0; month <= 18; month++) {
            const date = new Date();
            date.setDate(1);
            date.setMonth(date.getMonth() + 1 - month);
            const paid = month > 0 && !(month === 1 && i === 2);
            add(
              'charge',
              {
                label: 'Monthly condo fee',
                amountCents: 55000 + i * 950,
                dueDate: day(date),
                paidOn: paid ? day(date) : null,
              },
              { ...owner, status: paid ? 'paid' : 'due', createdAt: paid ? date : new Date() },
            );
          }
          add('notification', { title: 'Welcome to ' + name }, owner);
        }
        await tx.unit.create({ data: { propertyId, suite: '1401', occupancy: 'Vacant' } });
        if (selfManaged) {
          await tx.property.update({ where: { id: propertyId }, data: { boardManagerId: 'cedar-1204' } });
          add('board-manager-change', {
            previousId: '',
            previousName: '',
            nextId: 'cedar-1204',
            nextName: 'Sam Patel',
            by: 'Demo setup',
          });
        }
        const technicianName = selfManaged
          ? 'Omar Li'
          : propertyId === 'bow'
            ? 'Marcus Torres'
            : 'Ravi Singh';
        for (const [role, userName] of [
          ['manager', 'Sarah Wong'],
          ['concierge', selfManaged ? 'Avery Cole' : propertyId === 'bow' ? 'Jordan Kim' : 'Taylor Fox'],
          ['technician', technicianName],
        ]) {
          if (selfManaged && role === 'manager') continue;
          const userId = role === 'manager' ? role : propertyId + '-' + role;
          await tx.user.upsert({
            where: { id: userId },
            create: {
              id: userId,
              name: userName,
            },
            update: {},
          });
          await tx.member.create({
            data: { id: propertyId + '-' + role, propertyId, userId, role, demo: true },
          });
        }
        for (const [code, data] of Object.entries(BOOKABLE_AMENITIES))
          if (!data.test || ['games-room-test', 'gym-test'].includes(code)) add('amenity', { ...data, code });
        for (const data of CONTACT_BUILDING_SEED)
          add('contact', {
            ...data,
            name:
              data.id === 'cb-2'
                ? selfManaged
                  ? 'Sam Patel'
                  : 'Sarah Wong'
                : data.id === 'cb-3'
                  ? technicianName
                  : data.name,
            email: data.email.replace('thepoint', propertyId),
          });

        for (const data of CONTACT_CONTRACTOR_SEED) add('vendor', data);
        if (propertyId === 'bow') {
          for (const data of ANNOUNCEMENT_SEED)
            add('announcement', data, { createdAt: new Date(data.postedAt) });
          for (const data of BUILDING_DOCUMENTS) add('document', { ...data, audience: 'community' });
        }
        add('meeting', {
          title: 'Monthly board meeting',
          date: day(ago(-5)),
          note: 'Review the maintenance budget and reserve fund.',
        });
        add('motion', {
          title: 'Approve courtyard lighting',
          note: 'Replace the pathway fixtures with LED lighting.',
          votes: {},
        });
        add('approval', {
          title: 'Elevator inspection quote',
          amountCents: 128000,
          note: 'Annual safety inspection.',
        });
        add('project', {
          title: 'Lobby improvements',
          note: 'Collecting vendor estimates.',
          date: day(ago(-40)),
        });
        for (let i = 0; i < 18; i++) {
          const createdAt = ago(30 * i + 1);
          add('reserve', { title: 'Reserve fund balance', amountCents: 18650000 - i * 87500 }, { createdAt });
          add('budget', { title: 'Operating budget', amountCents: 450000 }, { createdAt });
          add(
            'expense',
            { title: 'Maintenance', amountCents: 232000 + ((i * 13971) % 165000) },
            { createdAt },
          );
        }
        for (let i = 0; i < 160; i++) {
          const days = Math.floor(i * 3.35);
          const createdAt = ago(days, -1);
          const who = owners[(i * 5) % owners.length];
          const common = { ...who, createdAt };
          const done = i > 2;
          const category = ['Plumbing', 'Electrical', 'Heating', 'Appliances'][i % 4];
          add(
            'request',
            {
              title: [
                'Kitchen tap dripping',
                'Hall light flickering',
                'Thermostat inspection',
                'Dryer vent cleaning',
              ][i % 4],
              note: 'Please arrange a visit to inspect the issue.',
              category,
              location: 'Suite ' + who.suite,
              reportedAt: createdAt,
              startedAt: done ? ago(days, i % 9) : null,
              completedAt: done ? ago(days, 10 + (i % 36)) : null,
              technician: done ? propertyId + '-technician' : null,
              technicianName: done ? technicianName : null,
            },
            { ...common, status: done ? 'completed' : 'pending' },
          );
          add(
            'package',
            {
              carrier: ['Amazon', 'FedEx', 'UPS'][i % 3],
              parcelType: 'Box',
              trackingLast6: String(315421 + i),
              receivedAt: createdAt,
              pickedUpAt: done ? ago(days, 2 + (i % 29)) : null,
            },
            { ...common, status: done ? 'picked-up' : 'pending' },
          );
          if (i % 4 !== 2)
            add(
              'booking',
              {
                amenity: i % 3 ? 'pool' : 'common-area',
                date: day(ago(days - 2)),
                startTime: '14:00',
                endTime: '15:00',
                feeCents: 2000,
                residentId: who.owner,
              },
              { ...common, status: i % 13 === 1 ? 'cancelled' : 'confirmed' },
            );
          add(
            'log',
            {
              category: i % 12 === 4 ? 'Incident' : 'Security round',
              note: i % 12 === 4 ? 'Reported a damaged door closer.' : 'Lobby and parkade checked.',
              by: 'Front desk',
              time: '07:30',
              date: day(createdAt),
            },
            { createdAt },
          );
        }
        await tx.entry.createMany({ data: JSON.parse(JSON.stringify(entries)) });
      }
    },
    { timeout: 30000 },
  );
}

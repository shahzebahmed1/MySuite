/* Client-side booking checks. The server validates ownership and conflicts again. */
const AMENITY_STORAGE_KEY = 'mysuite-amenity-bookings-v1';
const AMENITY_BOOKING_HOURS = { start: '08:00', end: '22:00' };
const amenityMinuteOfDay = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const amenityTimeOfDay = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const BOOKABLE_AMENITIES=portal.amenities;
function formatAmenityPrice(cents) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency', currency: 'CAD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2
  }).format(cents / 100);
}

function amenityPricing(amenities, values = {}) {
  const items = [...new Set(amenities)].map(id => {
    if (!Object.hasOwn(BOOKABLE_AMENITIES, id)) throw new Error('Choose an available amenity.');
    const config = BOOKABLE_AMENITIES[id];
    const days = Math.round((Date.parse(`${values.checkOutDate}T12:00:00Z`) - Date.parse(`${values.checkInDate}T12:00:00Z`)) / 86400000);
    const quantity = config.rateUnit === 'day' && Number.isInteger(days) && days > 0 ? days : 1;
    return { amenity: id, name: config.name, feeCents: config.feeCents * quantity, unitFeeCents: config.feeCents, quantity, rateUnit: config.rateUnit || 'booking' };
  });
  return { items, totalCents: items.reduce((total, item) => total + item.feeCents, 0) };
}

function amenityNowParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Edmonton', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now);
  const value = type => parts.find(part => part.type === type).value;
  return { date: `${value('year')}-${value('month')}-${value('day')}`, time: `${value('hour')}:${value('minute')}` };
}

function amenityResident() {
  const account = getSessionAccount('resident');
  if (!portal.me.resident || !account.suite) {
    throw new Error('Sign in to your resident portal to book an amenity.');
  }
  return account;
}

function getAmenityBookings(){return portal.bookings;}
function amenityBookingIsUpcoming(booking, now = amenityNowParts()) {
  return booking.status === 'confirmed' && `${booking.endDate || booking.date}T${booking.endTime}` > `${now.date}T${now.time}`;
}

function myAmenityBookings() {
  const resident = amenityResident();
  return getAmenityBookings().filter(row => row.residentId === resident.id)
    .sort((a, b) => {
      const activeOrder = Number(amenityBookingIsUpcoming(b)) - Number(amenityBookingIsUpcoming(a));
      return activeOrder || `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`);
    });
}

function reservedAmenityTimes(amenity, date) {
  return getAmenityBookings().filter(row => row.amenity === amenity && row.date === date && row.status === 'confirmed')
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .map(({ startTime, endTime }) => ({ startTime, endTime }));
}

function amenityReservedPeriods(amenities, date) {
  const start = `${date}T${AMENITY_BOOKING_HOURS.start}`;
  const end = `${date}T${AMENITY_BOOKING_HOURS.end}`;
  return getAmenityBookings().filter(row => row.status === 'confirmed' && amenities.includes(row.amenity)
    && `${row.date}T${row.startTime}` < end && `${row.endDate || row.date}T${row.endTime}` > start)
    .map(row => ({ amenity: row.amenity,
      startTime: `${row.date}T${row.startTime}` < start ? AMENITY_BOOKING_HOURS.start : row.startTime,
      endTime: `${row.endDate || row.date}T${row.endTime}` > end ? AMENITY_BOOKING_HOURS.end : row.endTime
    })).sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function availableAmenityWindows(amenities, date, now = amenityNowParts()) {
  const selected = [...new Set(amenities)].filter(id => Object.hasOwn(BOOKABLE_AMENITIES, id) && BOOKABLE_AMENITIES[id].bookingType !== 'daily');
  if (!selected.length || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < now.date) return [];
  const dayEnd = amenityMinuteOfDay(AMENITY_BOOKING_HOURS.end);
  let cursor = Math.max(amenityMinuteOfDay(AMENITY_BOOKING_HOURS.start), date === now.date ? (Math.floor(amenityMinuteOfDay(now.time) / 15) + 1) * 15 : 0);
  const windows = [];
  for (const period of amenityReservedPeriods(selected, date)) {
    const start = amenityMinuteOfDay(period.startTime), end = amenityMinuteOfDay(period.endTime);
    if (start > cursor && cursor < dayEnd) windows.push({ start: amenityTimeOfDay(cursor), end: amenityTimeOfDay(Math.min(start, dayEnd)) });
    cursor = Math.max(cursor, end);
  }
  if (cursor < dayEnd) windows.push({ start: amenityTimeOfDay(cursor), end: AMENITY_BOOKING_HOURS.end });
  return windows;
}

function validateAmenityBooking(values, now = amenityNowParts()) {
  amenityResident();
  if (!Object.hasOwn(BOOKABLE_AMENITIES, values.amenity)) throw new Error('Choose an available amenity.');
  const notes = String(values.notes || '').trim();
  if (notes.length > 500) throw new Error('Keep notes to 500 characters or fewer.');
  if (BOOKABLE_AMENITIES[values.amenity].bookingType === 'daily') {
    const checkInDate = String(values.checkInDate || '');
    const checkOutDate = String(values.checkOutDate || '');
    for (const date of [checkInDate, checkOutDate]) {
      const parsed = new Date(`${date}T12:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error('Choose valid check-in and check-out dates.');
    }
    if (checkInDate < now.date) throw new Error('Choose a check-in date today or later.');
    if (checkOutDate <= checkInDate) throw new Error('Check-out must be after check-in.');
    const candidate = { amenity: values.amenity, bookingType: 'daily', checkInDate, checkOutDate, date: checkInDate, endDate: checkOutDate, startTime: '00:00', endTime: '00:00', notes };
    if (getAmenityBookings().some(row => amenityBookingsOverlap(candidate, row))) throw new Error('This rental is already reserved during these dates.');
    return candidate;
  }
  const date = String(values.date || '');
  const startTime = String(values.startTime || '');
  const endTime = String(values.endTime || '');
  const parsed = new Date(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error('Choose a valid booking date.');
  }
  if (![startTime, endTime].every(value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value))) throw new Error('Choose a start and end time.');
  if (endTime <= startTime) throw new Error('End time must be after start time on the same day.');
  if (startTime < AMENITY_BOOKING_HOURS.start || endTime > AMENITY_BOOKING_HOURS.end) throw new Error('Timed amenities are available from 8:00 AM to 10:00 PM.');
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  if (minutes(endTime) - minutes(startTime) > 480) throw new Error('Timed amenities can be booked for a maximum of 8 hours.');
  if (`${date}T${startTime}` <= `${now.date}T${now.time}`) throw new Error('Choose a date and time in the future.');
  const rows = getAmenityBookings();
  const overlap = rows.some(row => amenityBookingsOverlap({ amenity: values.amenity, date, startTime, endTime }, row));
  if (overlap) throw new Error('That time is already reserved. Please choose another time.');
  return { amenity: values.amenity, date, startTime, endTime, notes };
}

function amenityBookingsOverlap(candidate, row) {
  return row.status === 'confirmed' && row.amenity === candidate.amenity
    && `${candidate.date}T${candidate.startTime}` < `${row.endDate || row.date}T${row.endTime}`
    && `${row.date}T${row.startTime}` < `${candidate.endDate || candidate.date}T${candidate.endTime}`;
}

async function createAmenityBooking(values){
  const candidate=validateAmenityBooking(values);
  portal.bookings.unshift(await sendAction('booking',candidate));
}
async function cancelAmenityBooking(id){
  const result=await sendAction('cancel',{id});
  Object.assign(portal.bookings.find(row=>row.id===id),result);
}

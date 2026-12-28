const { badRequest, notFound, conflict } = require('../utils/errors');
const { requireFields, cleanString, positiveNumber, oneOf } = require('../utils/validate');
const { requireJourneyDate } = require('../utils/dates');
const { publicTrip, publicOperator, seatLabels } = require('../models/serializers');
const { createId } = require('../utils/security');
const { COACH_TYPES, LAYOUTS } = require('../config/constants');

// Deterministic demo occupancy: some seats look pre-booked for a given
// trip+date even before real bookings exist, so seat maps feel alive.
function demoBookedSeats(trip, journeyDate) {
  const seedText = `${trip.id}|${journeyDate}`;
  let hash = 0;
  for (const ch of seedText) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const labels = seatLabels(trip);
  const booked = new Set();
  const count = 4 + (hash % 9);
  for (let i = 0; i < count; i += 1) {
    hash = (hash * 1103515245 + 12345) >>> 0;
    booked.add(labels[hash % labels.length]);
  }
  return booked;
}
function bookedSeats(store, trip, journeyDate) {
  const booked = demoBookedSeats(trip, journeyDate);
  for (const b of store.bookings) {
    if (b.tripId === trip.id && b.journeyDate === journeyDate && b.status !== 'cancelled') {
      b.seats.forEach((s) => booked.add(s));
    }
  }
  return booked;
}
function findTrip(store, id) {
  const trip = store.trips.find((t) => t.id === id);
  if (!trip) throw notFound('Trip not found');
  return trip;
}
function seatsAvailable(store, trip, journeyDate) {
  return seatLabels(trip).length - bookedSeats(store, trip, journeyDate).size;
}
function searchTrips(store, query) {
  const journeyDate = requireJourneyDate(query.date);
  const from = query.from ? cleanString(query.from, 'from') : null;
  const to = query.to ? cleanString(query.to, 'to') : null;
  if (from && to && from === to) throw badRequest('Departure and destination cannot be the same city');
  const operatorIds = query.operators ? String(query.operators).split(',').filter(Boolean) : null;
  let results = store.trips.filter((trip) => trip.status === 'active').map((trip) => {
    const route = store.routes.find((r) => r.id === trip.routeId);
    return { trip, route };
  }).filter(({ trip, route }) => {
    if (!route) return false;
    if (from && route.from !== from) return false;
    if (to && route.to !== to) return false;
    if (query.coachType && trip.coachType !== query.coachType) return false;
    if (operatorIds && !operatorIds.includes(trip.operatorId)) return false;
    if (query.maxFare && trip.fare > Number(query.maxFare)) return false;
    return true;
  }).map(({ trip }) => publicTrip(store, trip, journeyDate, seatsAvailable(store, trip, journeyDate)));
  const sort = query.sort || 'departure';
  if (sort === 'fare-low') results.sort((a, b) => a.fare - b.fare);
  else if (sort === 'fare-high') results.sort((a, b) => b.fare - a.fare);
  else if (sort === 'rating') results.sort((a, b) => (b.operator.rating || 0) - (a.operator.rating || 0));
  else results.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  return { journeyDate, count: results.length, trips: results };
}
function getTrip(store, id, query = {}) {
  const trip = findTrip(store, id);
  const journeyDate = requireJourneyDate(query.date);
  return publicTrip(store, trip, journeyDate, seatsAvailable(store, trip, journeyDate));
}
function getSeatMap(store, id, query = {}) {
  const trip = findTrip(store, id);
  const journeyDate = requireJourneyDate(query.date);
  const booked = bookedSeats(store, trip, journeyDate);
  const ladies = new Set(['A1', 'A2', 'B1', 'B2']);
  const cols = trip.layout === '2+1' ? 3 : 4;
  const rows = [];
  for (let r = 0; r < trip.rows; r += 1) {
    const row = [];
    for (let c = 1; c <= cols; c += 1) {
      const label = `${String.fromCharCode(65 + r)}${c}`;
      row.push({ label, status: booked.has(label) ? 'booked' : 'available', ladies: ladies.has(label) });
    }
    rows.push(row);
  }
  return {
    trip: publicTrip(store, trip, journeyDate, seatsAvailable(store, trip, journeyDate)),
    journeyDate, layout: trip.layout, rows,
    legend: { available: 'Available', booked: 'Booked', ladies: 'Reserved for ladies (front rows)' },
  };
}
function listTrips(store, query = {}) {
  const journeyDate = requireJourneyDate(query.date);
  return store.trips.map((t) => publicTrip(store, t, journeyDate, seatsAvailable(store, t, journeyDate)));
}
function validateTripBody(store, body, partial = false) {
  const data = {};
  const fields = partial ? Object.keys(body) : ['routeId', 'operatorId', 'departureTime', 'coachType', 'fare'];
  if (!partial) requireFields(body, fields);
  if (fields.includes('routeId')) {
    if (!store.routes.some((r) => r.id === body.routeId)) throw badRequest('routeId does not exist');
    data.routeId = body.routeId;
  }
  if (fields.includes('operatorId')) {
    if (!store.operators.some((o) => o.id === body.operatorId)) throw badRequest('operatorId does not exist');
    data.operatorId = body.operatorId;
  }
  if (fields.includes('departureTime')) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(body.departureTime))) throw badRequest('departureTime must be HH:MM (24h)');
    data.departureTime = body.departureTime;
  }
  if (fields.includes('coachType')) data.coachType = oneOf(body.coachType, COACH_TYPES, 'coachType');
  if (fields.includes('fare')) data.fare = Math.round(positiveNumber(body.fare, 'fare'));
  if (body.layout !== undefined) data.layout = oneOf(body.layout, LAYOUTS, 'layout');
  if (body.rows !== undefined) {
    const rows = Number(body.rows);
    if (!Number.isInteger(rows) || rows < 5 || rows > 15) throw badRequest('rows must be 5-15');
    data.rows = rows;
  }
  if (body.coachNo !== undefined) data.coachNo = cleanString(body.coachNo, 'coachNo', { max: 40 });
  if (body.status !== undefined) data.status = oneOf(body.status, ['active', 'inactive'], 'status');
  if (Array.isArray(body.boardingPoints)) data.boardingPoints = body.boardingPoints.map(String).filter(Boolean);
  if (Array.isArray(body.droppingPoints)) data.droppingPoints = body.droppingPoints.map(String).filter(Boolean);
  return data;
}
function createTrip(store, body) {
  const data = validateTripBody(store, body);
  const route = store.routes.find((r) => r.id === data.routeId);
  const trip = {
    id: createId('trip'), coachNo: `DHK-METRO-BA-${1000 + store.trips.length * 3}`,
    layout: data.coachType === 'Business' ? '2+1' : '2+2', rows: 11,
    boardingPoints: [route.from], droppingPoints: [route.to], status: 'active', ...data,
  };
  store.trips.push(trip);
  return publicTrip(store, trip, requireJourneyDate());
}
function updateTrip(store, id, body) {
  const trip = findTrip(store, id);
  Object.assign(trip, validateTripBody(store, body, true));
  return publicTrip(store, trip, requireJourneyDate());
}
function deleteTrip(store, id) {
  const trip = findTrip(store, id);
  if (store.bookings.some((b) => b.tripId === id && b.status !== 'cancelled')) {
    throw conflict('Trip has active bookings; set it inactive instead of deleting');
  }
  store.trips = store.trips.filter((t) => t.id !== id);
  return { ok: true, id };
}
// ---- Operators & routes (admin CRUD + public lists) ----
function listOperators(store) { return store.operators.map((o) => publicOperator(store, o)); }
function getOperator(store, id) {
  const op = store.operators.find((o) => o.id === id);
  if (!op) throw notFound('Operator not found');
  return { ...publicOperator(store, op), trips: store.trips.filter((t) => t.operatorId === id).length };
}
function createOperator(store, body) {
  requireFields(body, ['name']);
  const op = {
    id: createId('op'), name: cleanString(body.name, 'name', { min: 2, max: 80 }),
    color: /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : '#0e7a3d',
    tagline: cleanString(body.tagline || 'Intercity bus service', 'tagline', { max: 100 }),
    amenities: Array.isArray(body.amenities) ? body.amenities.map(String) : ['AC'],
    hotline: cleanString(body.hotline || '16000', 'hotline', { max: 20 }),
  };
  store.operators.push(op);
  return publicOperator(store, op);
}
function updateOperator(store, id, body) {
  const op = store.operators.find((o) => o.id === id);
  if (!op) throw notFound('Operator not found');
  if (body.name !== undefined) op.name = cleanString(body.name, 'name', { min: 2, max: 80 });
  if (body.tagline !== undefined) op.tagline = cleanString(body.tagline, 'tagline', { max: 100 });
  if (body.hotline !== undefined) op.hotline = cleanString(body.hotline, 'hotline', { max: 20 });
  if (Array.isArray(body.amenities)) op.amenities = body.amenities.map(String);
  return publicOperator(store, op);
}
function deleteOperator(store, id) {
  if (!store.operators.some((o) => o.id === id)) throw notFound('Operator not found');
  if (store.trips.some((t) => t.operatorId === id)) throw conflict('Operator still has trips; remove those first');
  store.operators = store.operators.filter((o) => o.id !== id);
  return { ok: true, id };
}
function listRoutes(store) {
  return store.routes.map((r) => ({ ...r, trips: store.trips.filter((t) => t.routeId === r.id && t.status === 'active').length }));
}
function createRoute(store, body) {
  requireFields(body, ['from', 'to', 'distanceKm', 'durationMin']);
  const from = cleanString(body.from, 'from'); const to = cleanString(body.to, 'to');
  if (from === to) throw badRequest('from and to cannot be the same');
  const route = { id: createId('route'), from, to, distanceKm: positiveNumber(body.distanceKm, 'distanceKm'), durationMin: positiveNumber(body.durationMin, 'durationMin') };
  store.routes.push(route);
  return route;
}
function updateRoute(store, id, body) {
  const route = store.routes.find((r) => r.id === id);
  if (!route) throw notFound('Route not found');
  if (body.from !== undefined) route.from = cleanString(body.from, 'from');
  if (body.to !== undefined) route.to = cleanString(body.to, 'to');
  if (body.distanceKm !== undefined) route.distanceKm = positiveNumber(body.distanceKm, 'distanceKm');
  if (body.durationMin !== undefined) route.durationMin = positiveNumber(body.durationMin, 'durationMin');
  return route;
}
function deleteRoute(store, id) {
  if (!store.routes.some((r) => r.id === id)) throw notFound('Route not found');
  if (store.trips.some((t) => t.routeId === id)) throw conflict('Route still has trips; remove those first');
  store.routes = store.routes.filter((r) => r.id !== id);
  return { ok: true, id };
}
function popularRoutes(store, limit = 6) {
  const counts = new Map();
  for (const b of store.bookings) {
    const trip = store.trips.find((t) => t.id === b.tripId);
    if (trip) counts.set(trip.routeId, (counts.get(trip.routeId) || 0) + b.seats.length);
  }
  return listRoutes(store)
    .map((r) => ({ ...r, bookedSeats: counts.get(r.id) || 0 }))
    .sort((a, b) => b.bookedSeats - a.bookedSeats || b.trips - a.trips)
    .slice(0, limit);
}
module.exports = {
  searchTrips, getTrip, getSeatMap, listTrips, createTrip, updateTrip, deleteTrip,
  listOperators, getOperator, createOperator, updateOperator, deleteOperator,
  listRoutes, createRoute, updateRoute, deleteRoute, popularRoutes,
  findTrip, bookedSeats, seatsAvailable,
};

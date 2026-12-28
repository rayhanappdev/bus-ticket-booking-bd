// Serializers: shape API output and never leak password hashes.
const { addMinutesToTime, formatDuration } = require('../utils/dates');
function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
}
function operatorRating(store, operatorId) {
  const list = store.reviews.filter((r) => r.operatorId === operatorId);
  if (!list.length) return { rating: 0, reviewCount: 0 };
  const avg = list.reduce((s, r) => s + r.rating, 0) / list.length;
  return { rating: Math.round(avg * 10) / 10, reviewCount: list.length };
}
function publicOperator(store, operator) {
  return { ...operator, ...operatorRating(store, operator.id) };
}
function publicTrip(store, trip, journeyDate, seatsAvailable) {
  const route = store.routes.find((r) => r.id === trip.routeId) || {};
  const operator = store.operators.find((o) => o.id === trip.operatorId) || {};
  return {
    ...trip,
    journeyDate: journeyDate || null,
    from: route.from, to: route.to,
    distanceKm: route.distanceKm,
    durationMin: route.durationMin,
    durationLabel: route.durationMin ? formatDuration(route.durationMin) : null,
    arrivalTime: route.durationMin ? addMinutesToTime(trip.departureTime, route.durationMin) : null,
    operator: publicOperator(store, operator),
    seatsAvailable: seatsAvailable === undefined ? null : seatsAvailable,
    totalSeats: seatLabels(trip).length,
  };
}
function seatLabels(trip) {
  const cols = trip.layout === '2+1' ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
  const labels = [];
  for (let row = 0; row < trip.rows; row += 1) {
    for (const col of cols) labels.push(`${String.fromCharCode(65 + row)}${cols.indexOf(col) + 1}`);
  }
  return labels;
}
function publicBooking(store, booking) {
  const trip = store.trips.find((t) => t.id === booking.tripId);
  return { ...booking, trip: trip ? publicTrip(store, trip, booking.journeyDate) : null };
}
module.exports = { publicUser, publicOperator, publicTrip, publicBooking, seatLabels, operatorRating };

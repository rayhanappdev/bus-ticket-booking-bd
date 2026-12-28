const { badRequest, notFound, conflict, forbidden } = require('../utils/errors');
const { requireFields, cleanString, requireBdPhone, isEmail, oneOf } = require('../utils/validate');
const { requireJourneyDate, departureDateTime } = require('../utils/dates');
const { createId, createPnr } = require('../utils/security');
const { publicBooking, seatLabels } = require('../models/serializers');
const tripService = require('./tripService');
const couponService = require('./couponService');
const { SERVICE_CHARGE_PER_SEAT, MAX_SEATS_PER_BOOKING, PAYMENT_METHODS, REFUND_POLICY, BOOKING_STATUSES } = require('../config/constants');

function quote(store, tripId, body = {}) {
  const trip = tripService.findTrip(store, tripId);
  const journeyDate = requireJourneyDate(body.date);
  const seats = Array.isArray(body.seats) ? body.seats.map(String) : [];
  if (!seats.length) throw badRequest('Select at least one seat');
  if (seats.length > MAX_SEATS_PER_BOOKING) throw badRequest(`You can book at most ${MAX_SEATS_PER_BOOKING} seats at a time`);
  if (new Set(seats).size !== seats.length) throw badRequest('Duplicate seats selected');
  const valid = new Set(seatLabels(trip));
  const invalid = seats.filter((s) => !valid.has(s));
  if (invalid.length) throw badRequest(`Invalid seat(s): ${invalid.join(', ')}`);
  const booked = tripService.bookedSeats(store, trip, journeyDate);
  const taken = seats.filter((s) => booked.has(s));
  if (taken.length) throw conflict(`Seat(s) already booked: ${taken.join(', ')}`, { seats: taken });
  const subtotal = trip.fare * seats.length;
  const serviceCharge = SERVICE_CHARGE_PER_SEAT * seats.length;
  let discount = 0; let couponCode = null;
  if (body.couponCode) {
    const coupon = couponService.findCoupon(store, body.couponCode);
    if (!coupon) throw notFound('Coupon code not found');
    discount = couponService.discountFor(coupon, subtotal);
    couponCode = coupon.code;
  }
  return {
    tripId, journeyDate, seats, farePerSeat: trip.fare, subtotal,
    serviceCharge, discount, couponCode, total: subtotal + serviceCharge - discount,
  };
}
function createBooking(store, user, body) {
  requireFields(body, ['tripId', 'date', 'seats', 'passenger', 'boardingPoint', 'paymentMethod']);
  const trip = tripService.findTrip(store, body.tripId);
  if (trip.status !== 'active') throw badRequest('This trip is not open for booking');
  const passenger = body.passenger || {};
  const name = cleanString(passenger.name, 'passenger.name', { min: 2, max: 80 });
  const phone = requireBdPhone(passenger.phone, 'passenger.phone');
  const email = passenger.email ? cleanString(passenger.email, 'passenger.email') : '';
  if (email && !isEmail(email)) throw badRequest('passenger.email is not valid');
  const boardingPoint = cleanString(body.boardingPoint, 'boardingPoint', { max: 80 });
  if (trip.boardingPoints.length && !trip.boardingPoints.includes(boardingPoint)) {
    throw badRequest(`Boarding point must be one of: ${trip.boardingPoints.join(', ')}`);
  }
  const paymentMethod = oneOf(body.paymentMethod, PAYMENT_METHODS, 'paymentMethod');
  const priced = quote(store, body.tripId, { date: body.date, seats: body.seats, couponCode: body.couponCode });
  let pnr = createPnr();
  while (store.bookings.some((b) => b.pnr === pnr)) pnr = createPnr();
  const booking = {
    id: createId('booking'), pnr, userId: user ? user.id : null,
    tripId: trip.id, journeyDate: priced.journeyDate, seats: priced.seats,
    passenger: { name, phone, email }, boardingPoint, paymentMethod,
    paymentStatus: paymentMethod === 'Cash on Delivery' ? 'pending' : 'paid',
    status: paymentMethod === 'Cash on Delivery' ? 'pending' : 'confirmed',
    farePerSeat: priced.farePerSeat, subtotal: priced.subtotal,
    serviceCharge: priced.serviceCharge, discount: priced.discount,
    couponCode: priced.couponCode, total: priced.total, refundAmount: 0,
    createdAt: new Date().toISOString(), cancelledAt: null,
  };
  store.bookings.push(booking);
  return publicBooking(store, booking);
}
function findBooking(store, idOrPnr) {
  const booking = store.bookings.find((b) => b.id === idOrPnr || b.pnr === String(idOrPnr).toUpperCase());
  if (!booking) throw notFound('Booking not found');
  return booking;
}
function assertCanView(user, booking) {
  if (!user) throw forbidden('Login or use PNR + phone lookup to view this booking');
  if (user.role !== 'admin' && booking.userId !== user.id) throw forbidden('This booking belongs to another account');
}
function getBooking(store, user, idOrPnr) {
  const booking = findBooking(store, idOrPnr);
  assertCanView(user, booking);
  return publicBooking(store, booking);
}
function lookupBooking(store, query) {
  if (!query.pnr || !query.phone) throw badRequest('pnr and phone are required');
  const booking = findBooking(store, query.pnr);
  const phone = requireBdPhone(query.phone);
  if (booking.passenger.phone !== phone) throw notFound('No booking matches this PNR and phone number');
  return publicBooking(store, booking);
}
function myBookings(store, user) {
  return store.bookings.filter((b) => b.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => publicBooking(store, b));
}
function refundPercentFor(hoursBeforeDeparture) {
  for (const [minHours, percent] of REFUND_POLICY) {
    if (hoursBeforeDeparture >= minHours) return percent;
  }
  return 0;
}
function cancelBooking(store, user, idOrPnr) {
  const booking = findBooking(store, idOrPnr);
  assertCanView(user, booking);
  if (booking.status === 'cancelled') throw conflict('Booking is already cancelled');
  if (booking.status === 'completed') throw conflict('Completed journeys cannot be cancelled');
  const trip = tripService.findTrip(store, booking.tripId);
  const departure = departureDateTime(booking.journeyDate, trip.departureTime);
  const hours = (departure.getTime() - Date.now()) / 3600000;
  if (hours < 0) throw conflict('This journey has already departed');
  const percent = refundPercentFor(hours);
  booking.refundAmount = booking.paymentStatus === 'paid' ? Math.floor((booking.total * percent) / 100) : 0;
  booking.refundPercent = percent;
  booking.status = 'cancelled';
  booking.cancelledAt = new Date().toISOString();
  return publicBooking(store, booking);
}
function listBookings(store, query = {}) {
  let list = [...store.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (query.status) list = list.filter((b) => b.status === query.status);
  if (query.search) {
    const q = String(query.search).toLowerCase();
    list = list.filter((b) => b.pnr.toLowerCase().includes(q) || b.passenger.name.toLowerCase().includes(q) || b.passenger.phone.includes(q));
  }
  return list.map((b) => publicBooking(store, b));
}
function updateBookingStatus(store, id, body) {
  const booking = findBooking(store, id);
  const status = oneOf(body.status, BOOKING_STATUSES, 'status');
  booking.status = status;
  if (status === 'confirmed' && booking.paymentStatus === 'pending') booking.paymentStatus = 'paid';
  if (status === 'cancelled' && !booking.cancelledAt) booking.cancelledAt = new Date().toISOString();
  return publicBooking(store, booking);
}
module.exports = { quote, createBooking, getBooking, lookupBooking, myBookings, cancelBooking, listBookings, updateBookingStatus, refundPercentFor, findBooking };

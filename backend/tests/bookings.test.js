const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs } = require('./helpers');
const { refundPercentFor } = require('../src/services/bookingService');
let ctx; let userToken;
before(async () => {
  ctx = await startTestServer();
  userToken = await loginAs(ctx.request, 'demo@jatribd.com', 'demo1234');
});
after(async () => { await ctx.close(); });

async function firstAvailableTrip() {
  const { json } = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Chattogram&date=${ctx.nextWeek}&coachType=AC`);
  const trip = json.trips[0];
  const seats = await ctx.request('GET', `/api/trips/${trip.id}/seats?date=${ctx.nextWeek}`);
  const free = seats.json.rows.flat().filter((s) => s.status === 'available').map((s) => s.label);
  return { trip, free };
}
test('quote calculates fare, service charge and coupon discount', async () => {
  const { trip, free } = await firstAvailableTrip();
  const { status, json } = await ctx.request('POST', `/api/trips/${trip.id}/quote`, {
    body: { date: ctx.nextWeek, seats: free.slice(0, 2), couponCode: 'JATRI10' },
  });
  assert.equal(status, 200);
  const q = json.quote;
  assert.equal(q.subtotal, trip.fare * 2);
  assert.equal(q.serviceCharge, 40);
  assert.equal(q.discount, Math.min(150, Math.floor(q.subtotal * 0.1)));
  assert.equal(q.total, q.subtotal + q.serviceCharge - q.discount);
});
test('quote rejects booked, invalid, duplicate and too many seats', async () => {
  const { trip, free } = await firstAvailableTrip();
  const seats = await ctx.request('GET', `/api/trips/${trip.id}/seats?date=${ctx.nextWeek}`);
  const booked = seats.json.rows.flat().find((s) => s.status === 'booked').label;
  const taken = await ctx.request('POST', `/api/trips/${trip.id}/quote`, { body: { date: ctx.nextWeek, seats: [booked] } });
  assert.equal(taken.status, 409);
  const invalid = await ctx.request('POST', `/api/trips/${trip.id}/quote`, { body: { date: ctx.nextWeek, seats: ['Z9'] } });
  assert.equal(invalid.status, 400);
  const dup = await ctx.request('POST', `/api/trips/${trip.id}/quote`, { body: { date: ctx.nextWeek, seats: [free[0], free[0]] } });
  assert.equal(dup.status, 400);
  const many = await ctx.request('POST', `/api/trips/${trip.id}/quote`, { body: { date: ctx.nextWeek, seats: free.slice(0, 7) } });
  assert.equal(many.status, 400);
});
test('booking creates PNR, blocks seats, appears in my bookings', async () => {
  const { trip, free } = await firstAvailableTrip();
  const chosen = free.slice(0, 2);
  const created = await ctx.request('POST', '/api/bookings', {
    token: userToken,
    body: {
      tripId: trip.id, date: ctx.nextWeek, seats: chosen,
      passenger: { name: 'Demo Passenger', phone: '01812345678', email: 'demo@jatribd.com' },
      boardingPoint: trip.boardingPoints[0], paymentMethod: 'bKash', couponCode: 'FIRST50',
    },
  });
  assert.equal(created.status, 201);
  const booking = created.json.booking;
  assert.match(booking.pnr, /^JBD[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(booking.status, 'confirmed');
  assert.equal(booking.discount, 50);
  const again = await ctx.request('POST', `/api/trips/${trip.id}/quote`, { body: { date: ctx.nextWeek, seats: chosen } });
  assert.equal(again.status, 409);
  const mine = await ctx.request('GET', '/api/bookings/my', { token: userToken });
  assert.ok(mine.json.bookings.some((b) => b.pnr === booking.pnr));
  ctx.bookingPnr = booking.pnr;
});
test('PNR + phone lookup works for guests, wrong phone 404s', async () => {
  const ok = await ctx.request('GET', `/api/bookings/lookup?pnr=${ctx.bookingPnr}&phone=01812345678`);
  assert.equal(ok.status, 200); assert.equal(ok.json.booking.pnr, ctx.bookingPnr);
  const bad = await ctx.request('GET', `/api/bookings/lookup?pnr=${ctx.bookingPnr}&phone=01999999999`);
  assert.equal(bad.status, 404);
});
test('cancel applies refund policy and frees the seats', async () => {
  const cancelled = await ctx.request('POST', `/api/bookings/${ctx.bookingPnr}/cancel`, { token: userToken });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.json.booking.status, 'cancelled');
  assert.equal(cancelled.json.booking.refundPercent, 90); // journey is a week away
  assert.ok(cancelled.json.booking.refundAmount > 0);
  const again = await ctx.request('POST', `/api/bookings/${ctx.bookingPnr}/cancel`, { token: userToken });
  assert.equal(again.status, 409);
});
test('refund policy bands are correct', () => {
  assert.equal(refundPercentFor(72), 90);
  assert.equal(refundPercentFor(30), 75);
  assert.equal(refundPercentFor(15), 50);
  assert.equal(refundPercentFor(8), 25);
  assert.equal(refundPercentFor(2), 0);
});
test('cash on delivery booking stays pending; invalid payment rejected', async () => {
  const { trip, free } = await firstAvailableTrip();
  const cod = await ctx.request('POST', '/api/bookings', {
    body: {
      tripId: trip.id, date: ctx.nextWeek, seats: [free[0]],
      passenger: { name: 'Guest User', phone: '01712345678' },
      boardingPoint: trip.boardingPoints[0], paymentMethod: 'Cash on Delivery',
    },
  });
  assert.equal(cod.status, 201);
  assert.equal(cod.json.booking.status, 'pending');
  assert.equal(cod.json.booking.paymentStatus, 'pending');
  const bad = await ctx.request('POST', '/api/bookings', {
    body: {
      tripId: trip.id, date: ctx.nextWeek, seats: [free[1]],
      passenger: { name: 'Guest User', phone: '01712345678' },
      boardingPoint: trip.boardingPoints[0], paymentMethod: 'Bitcoin',
    },
  });
  assert.equal(bad.status, 400);
});
test('coupon validation enforces minimum fare', async () => {
  const low = await ctx.request('POST', '/api/coupons/validate', { body: { code: 'EID200', subtotal: 800 } });
  assert.equal(low.status, 400);
  const ok = await ctx.request('POST', '/api/coupons/validate', { body: { code: 'EID200', subtotal: 2000 } });
  assert.equal(ok.status, 200); assert.equal(ok.json.discount, 200);
  const missing = await ctx.request('POST', '/api/coupons/validate', { body: { code: 'NOPE', subtotal: 2000 } });
  assert.equal(missing.status, 404);
});

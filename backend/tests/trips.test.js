const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs } = require('./helpers');
let ctx; let adminToken; let userToken;
before(async () => {
  ctx = await startTestServer();
  adminToken = await loginAs(ctx.request, 'admin@jatribd.com', 'admin1234');
  userToken = await loginAs(ctx.request, 'demo@jatribd.com', 'demo1234');
});
after(async () => { await ctx.close(); });

test('meta returns cities, operators, popular routes and offers', async () => {
  const { status, json } = await ctx.request('GET', '/api/meta');
  assert.equal(status, 200);
  assert.ok(json.cities.length >= 10);
  assert.ok(json.operators.length >= 6);
  assert.ok(json.popularRoutes.length > 0);
  assert.ok(json.offers.some((o) => o.code === 'JATRI10'));
});
test('search Dhaka to Chattogram returns sorted trips with availability', async () => {
  const { status, json } = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Chattogram&date=${ctx.tomorrow}`);
  assert.equal(status, 200); assert.ok(json.count >= 5);
  assert.ok(json.trips.every((t) => t.from === 'Dhaka' && t.to === 'Chattogram'));
  assert.ok(json.trips.every((t) => typeof t.seatsAvailable === 'number' && t.arrivalTime));
  const times = json.trips.map((t) => t.departureTime);
  assert.deepEqual(times, [...times].sort());
});
test('search filters by coach type, operator and max fare; sort by fare', async () => {
  const ac = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Chattogram&date=${ctx.tomorrow}&coachType=AC&sort=fare-low`);
  assert.ok(ac.json.trips.every((t) => t.coachType === 'AC'));
  const fares = ac.json.trips.map((t) => t.fare);
  assert.deepEqual(fares, [...fares].sort((a, b) => a - b));
  const cheap = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Chattogram&date=${ctx.tomorrow}&maxFare=600`);
  assert.ok(cheap.json.trips.every((t) => t.fare <= 600));
  const op = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Chattogram&date=${ctx.tomorrow}&operators=op-green-line`);
  assert.ok(op.json.trips.every((t) => t.operatorId === 'op-green-line'));
});
test('search rejects same city and past dates', async () => {
  const same = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Dhaka&date=${ctx.tomorrow}`);
  assert.equal(same.status, 400);
  const past = await ctx.request('GET', '/api/trips/search?from=Dhaka&to=Sylhet&date=2020-01-01');
  assert.equal(past.status, 400);
});
test('seat map has layout rows, booked seats and ladies marking', async () => {
  const search = await ctx.request('GET', `/api/trips/search?from=Dhaka&to=Chattogram&date=${ctx.nextWeek}&coachType=Business`);
  const trip = search.json.trips[0];
  assert.equal(trip.layout, '2+1');
  const { status, json } = await ctx.request('GET', `/api/trips/${trip.id}/seats?date=${ctx.nextWeek}`);
  assert.equal(status, 200);
  assert.equal(json.rows[0].length, 3);
  assert.equal(json.rows[0][0].ladies, true);
  const flat = json.rows.flat();
  assert.ok(flat.some((s) => s.status === 'booked'));
  assert.ok(flat.some((s) => s.status === 'available'));
});
test('operators list carries ratings; unknown operator 404s', async () => {
  const { json } = await ctx.request('GET', '/api/operators');
  const green = json.operators.find((o) => o.id === 'op-green-line');
  assert.ok(green.rating >= 4); assert.ok(green.reviewCount >= 1);
  const missing = await ctx.request('GET', '/api/operators/op-nope');
  assert.equal(missing.status, 404);
});
test('admin can create/update a trip; customers cannot', async () => {
  const body = { routeId: 'route-dhk-ctg', operatorId: 'op-ena', departureTime: '05:45', coachType: 'AC', fare: 790 };
  const denied = await ctx.request('POST', '/api/trips', { token: userToken, body });
  assert.equal(denied.status, 403);
  const created = await ctx.request('POST', '/api/trips', { token: adminToken, body });
  assert.equal(created.status, 201);
  const updated = await ctx.request('PUT', `/api/trips/${created.json.trip.id}`, { token: adminToken, body: { fare: 810 } });
  assert.equal(updated.json.trip.fare, 810);
  const removed = await ctx.request('DELETE', `/api/trips/${created.json.trip.id}`, { token: adminToken });
  assert.equal(removed.status, 200);
});
test('admin operator and route CRUD with conflict guards', async () => {
  const op = await ctx.request('POST', '/api/operators', { token: adminToken, body: { name: 'Test Paribahan', tagline: 'Demo' } });
  assert.equal(op.status, 201);
  const delOp = await ctx.request('DELETE', `/api/operators/${op.json.operator.id}`, { token: adminToken });
  assert.equal(delOp.status, 200);
  const guarded = await ctx.request('DELETE', '/api/operators/op-green-line', { token: adminToken });
  assert.equal(guarded.status, 409);
  const route = await ctx.request('POST', '/api/routes', { token: adminToken, body: { from: 'Dhaka', to: 'Khulna', distanceKm: 210, durationMin: 300 } });
  assert.equal(route.status, 201);
  const delRoute = await ctx.request('DELETE', `/api/routes/${route.json.route.id}`, { token: adminToken });
  assert.equal(delRoute.status, 200);
});
test('trip list paginates', async () => {
  const { json } = await ctx.request('GET', '/api/trips?page=1&limit=5');
  assert.equal(json.items.length, 5);
  assert.ok(json.pagination.total > 30);
});

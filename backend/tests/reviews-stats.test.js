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

test('reviews list with operator names and filter', async () => {
  const all = await ctx.request('GET', '/api/reviews');
  assert.ok(all.json.reviews.length >= 5);
  assert.ok(all.json.reviews[0].operatorName);
  const filtered = await ctx.request('GET', '/api/reviews?operatorId=op-green-line');
  assert.ok(filtered.json.reviews.every((r) => r.operatorId === 'op-green-line'));
});
test('logged-in user can review; rating validation enforced', async () => {
  const guest = await ctx.request('POST', '/api/reviews', { body: { operatorId: 'op-hanif', rating: 5, comment: 'Great trip overall' } });
  assert.equal(guest.status, 401);
  const bad = await ctx.request('POST', '/api/reviews', { token: userToken, body: { operatorId: 'op-hanif', rating: 9, comment: 'Great trip overall' } });
  assert.equal(bad.status, 400);
  const ok = await ctx.request('POST', '/api/reviews', { token: userToken, body: { operatorId: 'op-hanif', rating: 5, comment: 'Clean coach, on-time departure.' } });
  assert.equal(ok.status, 201);
  assert.ok(ok.json.operator.reviewCount >= 2);
});
test('admin stats: totals, 7-day revenue, popular routes, recent bookings', async () => {
  const denied = await ctx.request('GET', '/api/admin/stats', { token: userToken });
  assert.equal(denied.status, 403);
  const { status, json } = await ctx.request('GET', '/api/admin/stats', { token: adminToken });
  assert.equal(status, 200);
  assert.ok(json.totals.revenue > 0);
  assert.ok(json.totals.bookings >= 8);
  assert.equal(json.revenueLast7Days.length, 7);
  assert.ok(json.revenueLast7Days.some((d) => d.revenue > 0));
  assert.ok(json.popularRoutes.length > 0);
  assert.ok(json.recentBookings.length > 0);
});
test('admin booking list filters and status update', async () => {
  const pending = await ctx.request('GET', '/api/admin/bookings?status=pending', { token: adminToken });
  assert.ok(pending.json.items.every((b) => b.status === 'pending'));
  const target = pending.json.items[0];
  const updated = await ctx.request('PATCH', `/api/admin/bookings/${target.id}/status`, { token: adminToken, body: { status: 'confirmed' } });
  assert.equal(updated.json.booking.status, 'confirmed');
  assert.equal(updated.json.booking.paymentStatus, 'paid');
});
test('admin coupon CRUD', async () => {
  const created = await ctx.request('POST', '/api/coupons', {
    token: adminToken,
    body: { code: 'TEST25', type: 'percent', value: 25, maxDiscount: 300, minFare: 400, description: 'Test coupon' },
  });
  assert.equal(created.status, 201);
  const updated = await ctx.request('PUT', `/api/coupons/${created.json.coupon.id}`, { token: adminToken, body: { active: false } });
  assert.equal(updated.json.coupon.active, false);
  const removed = await ctx.request('DELETE', `/api/coupons/${created.json.coupon.id}`, { token: adminToken });
  assert.equal(removed.status, 200);
});
test('unknown API route returns JSON 404', async () => {
  const { status, json } = await ctx.request('GET', '/api/does-not-exist');
  assert.equal(status, 404); assert.ok(json.error);
});

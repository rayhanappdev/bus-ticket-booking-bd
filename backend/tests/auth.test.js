const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs } = require('./helpers');
const { hashPassword, verifyPassword, createPnr } = require('../src/utils/security');
const { normalizeBdPhone } = require('../src/utils/validate');
let ctx;
before(async () => { ctx = await startTestServer(); });
after(async () => { await ctx.close(); });

test('health endpoint responds', async () => {
  const { status, json } = await ctx.request('GET', '/api/health');
  assert.equal(status, 200); assert.equal(json.ok, true); assert.equal(json.app, 'JatriBD');
});
test('demo user can log in and fetch profile without hash leak', async () => {
  const token = await loginAs(ctx.request, 'demo@jatribd.com', 'demo1234');
  assert.ok(token);
  const { status, json } = await ctx.request('GET', '/api/auth/me', { token });
  assert.equal(status, 200); assert.equal(json.user.email, 'demo@jatribd.com');
  assert.equal(json.user.passwordHash, undefined);
});
test('wrong password is rejected', async () => {
  const { status } = await ctx.request('POST', '/api/auth/login', { body: { email: 'demo@jatribd.com', password: 'nope123' } });
  assert.equal(status, 401);
});
test('register validates BD phone and duplicate email', async () => {
  const bad = await ctx.request('POST', '/api/auth/register', { body: { name: 'Test User', email: 't@example.com', phone: '12345', password: 'secret1' } });
  assert.equal(bad.status, 400);
  const ok = await ctx.request('POST', '/api/auth/register', { body: { name: 'Test User', email: 't@example.com', phone: '+8801712345678', password: 'secret1' } });
  assert.equal(ok.status, 201); assert.equal(ok.json.user.phone, '01712345678');
  const dup = await ctx.request('POST', '/api/auth/register', { body: { name: 'Test User', email: 't@example.com', phone: '01712345678', password: 'secret1' } });
  assert.equal(dup.status, 409);
});
test('profile update works for logged-in user', async () => {
  const token = await loginAs(ctx.request, 'demo@jatribd.com', 'demo1234');
  const { status, json } = await ctx.request('PATCH', '/api/auth/profile', { token, body: { name: 'Demo Passenger BD' } });
  assert.equal(status, 200); assert.equal(json.user.name, 'Demo Passenger BD');
});
test('logout invalidates the session', async () => {
  const token = await loginAs(ctx.request, 'rahim@example.com', 'rahim1234');
  await ctx.request('POST', '/api/auth/logout', { token });
  const { status } = await ctx.request('GET', '/api/auth/me', { token });
  assert.equal(status, 401);
});
test('password hashing is salted and verifiable', () => {
  const a = hashPassword('secret1'); const b = hashPassword('secret1');
  assert.notEqual(a, b);
  assert.equal(verifyPassword('secret1', a), true);
  assert.equal(verifyPassword('wrong', a), false);
});
test('PNR format and BD phone normalization', () => {
  assert.match(createPnr(), /^JBD[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(normalizeBdPhone('8801812345678'), '01812345678');
  assert.equal(normalizeBdPhone('01212345678'), null);
});

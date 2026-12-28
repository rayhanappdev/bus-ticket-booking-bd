const { badRequest, unauthorized, conflict } = require('../utils/errors');
const { hashPassword, verifyPassword, createToken, createId } = require('../utils/security');
const { requireFields, cleanString, isEmail, requireBdPhone } = require('../utils/validate');
const { publicUser } = require('../models/serializers');
const env = require('../config/env');

function issueSession(store, user) {
  const token = createToken();
  store.sessions.set(token, { userId: user.id, expiresAt: Date.now() + env.sessionTtlMs });
  return { token, user: publicUser(user) };
}
function register(store, body) {
  requireFields(body, ['name', 'email', 'phone', 'password']);
  const name = cleanString(body.name, 'name', { min: 2, max: 80 });
  const email = cleanString(body.email, 'email').toLowerCase();
  if (!isEmail(email)) throw badRequest('email is not valid');
  const phone = requireBdPhone(body.phone);
  if (String(body.password).length < 6) throw badRequest('password must be at least 6 characters');
  if (store.users.some((u) => u.email === email)) throw conflict('An account with this email already exists');
  const user = {
    id: createId('user'), name, email, phone, role: 'customer',
    passwordHash: hashPassword(body.password), createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  return issueSession(store, user);
}
function login(store, body) {
  requireFields(body, ['email', 'password']);
  const email = String(body.email).trim().toLowerCase();
  const user = store.users.find((u) => u.email === email);
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    throw unauthorized('Invalid email or password');
  }
  return issueSession(store, user);
}
function logout(store, token) { if (token) store.sessions.delete(token); return { ok: true }; }
function updateProfile(store, user, body) {
  if (body.name !== undefined) user.name = cleanString(body.name, 'name', { min: 2, max: 80 });
  if (body.phone !== undefined) user.phone = requireBdPhone(body.phone);
  return publicUser(user);
}
module.exports = { register, login, logout, updateProfile };

const { badRequest, notFound } = require('../utils/errors');
const { requireFields, cleanString, positiveNumber, oneOf } = require('../utils/validate');
const { createId } = require('../utils/security');
function findCoupon(store, code) {
  return store.coupons.find((c) => c.code === String(code || '').trim().toUpperCase());
}
function discountFor(coupon, subtotal) {
  if (!coupon || !coupon.active) throw badRequest('Coupon is not active');
  if (subtotal < coupon.minFare) throw badRequest(`Coupon ${coupon.code} needs a minimum fare of ৳${coupon.minFare}`);
  const raw = coupon.type === 'percent' ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  return Math.min(raw, coupon.maxDiscount, subtotal);
}
function validateCoupon(store, body) {
  requireFields(body, ['code', 'subtotal']);
  const coupon = findCoupon(store, body.code);
  if (!coupon) throw notFound('Coupon code not found');
  const subtotal = positiveNumber(body.subtotal, 'subtotal');
  return { coupon, discount: discountFor(coupon, subtotal) };
}
function listCoupons(store, { activeOnly = false } = {}) {
  return store.coupons.filter((c) => !activeOnly || c.active);
}
function createCoupon(store, body) {
  requireFields(body, ['code', 'type', 'value']);
  const code = cleanString(body.code, 'code', { min: 3, max: 24 }).toUpperCase().replace(/\s+/g, '');
  if (findCoupon(store, code)) throw badRequest('Coupon code already exists');
  const coupon = {
    id: createId('coupon'), code,
    type: oneOf(body.type, ['percent', 'flat'], 'type'),
    value: positiveNumber(body.value, 'value'),
    maxDiscount: positiveNumber(body.maxDiscount || body.value, 'maxDiscount'),
    minFare: Number(body.minFare || 0),
    description: cleanString(body.description || code, 'description', { max: 160 }),
    active: body.active !== false,
  };
  store.coupons.push(coupon);
  return coupon;
}
function updateCoupon(store, id, body) {
  const coupon = store.coupons.find((c) => c.id === id);
  if (!coupon) throw notFound('Coupon not found');
  if (body.active !== undefined) coupon.active = Boolean(body.active);
  if (body.value !== undefined) coupon.value = positiveNumber(body.value, 'value');
  if (body.maxDiscount !== undefined) coupon.maxDiscount = positiveNumber(body.maxDiscount, 'maxDiscount');
  if (body.minFare !== undefined) coupon.minFare = Number(body.minFare) || 0;
  if (body.description !== undefined) coupon.description = cleanString(body.description, 'description', { max: 160 });
  return coupon;
}
function deleteCoupon(store, id) {
  if (!store.coupons.some((c) => c.id === id)) throw notFound('Coupon not found');
  store.coupons = store.coupons.filter((c) => c.id !== id);
  return { ok: true, id };
}
module.exports = { findCoupon, discountFor, validateCoupon, listCoupons, createCoupon, updateCoupon, deleteCoupon };

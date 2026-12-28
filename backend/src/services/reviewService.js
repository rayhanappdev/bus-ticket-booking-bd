const { badRequest } = require('../utils/errors');
const { requireFields, cleanString } = require('../utils/validate');
const { createId } = require('../utils/security');
const { operatorRating } = require('../models/serializers');
function listReviews(store, query = {}) {
  let list = [...store.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (query.operatorId) list = list.filter((r) => r.operatorId === query.operatorId);
  return list.map((r) => ({
    ...r,
    operatorName: (store.operators.find((o) => o.id === r.operatorId) || {}).name || '',
  }));
}
function createReview(store, user, body) {
  requireFields(body, ['operatorId', 'rating', 'comment']);
  if (!store.operators.some((o) => o.id === body.operatorId)) throw badRequest('operatorId does not exist');
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('rating must be an integer 1-5');
  const review = {
    id: createId('review'), operatorId: body.operatorId, userId: user.id,
    name: user.name, rating,
    comment: cleanString(body.comment, 'comment', { min: 3, max: 500 }),
    createdAt: new Date().toISOString(),
  };
  store.reviews.push(review);
  return { review, operator: operatorRating(store, body.operatorId) };
}
function deleteReview(store, id) {
  const before = store.reviews.length;
  store.reviews = store.reviews.filter((r) => r.id !== id);
  if (store.reviews.length === before) throw badRequest('Review not found');
  return { ok: true, id };
}
module.exports = { listReviews, createReview, deleteReview };

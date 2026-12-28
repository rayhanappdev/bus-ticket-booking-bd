const reviewService = require('../services/reviewService');
const { requireAuth, requireAdmin } = require('../middleware/auth');
function reviewController(store) {
  return {
    list: (req) => ({ body: { reviews: reviewService.listReviews(store, req.query) } }),
    create: (req) => ({ status: 201, body: reviewService.createReview(store, requireAuth(req), req.body) }),
    remove: (req) => { requireAdmin(req); return { body: reviewService.deleteReview(store, req.params.id) }; },
  };
}
module.exports = { reviewController };

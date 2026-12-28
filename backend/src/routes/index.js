const { Router } = require('./router');
const { authController } = require('../controllers/authController');
const { tripController } = require('../controllers/tripController');
const { bookingController } = require('../controllers/bookingController');
const { reviewController } = require('../controllers/reviewController');
const { statsController } = require('../controllers/statsController');

function buildRouter(store) {
  const r = new Router();
  const auth = authController(store);
  const trips = tripController(store);
  const bookings = bookingController(store);
  const reviews = reviewController(store);
  const stats = statsController(store);

  r.get('/api/health', stats.health);
  r.get('/api/meta', trips.meta);
  r.get('/api/cities', trips.cities);

  r.post('/api/auth/register', auth.register);
  r.post('/api/auth/login', auth.login);
  r.post('/api/auth/logout', auth.logout);
  r.get('/api/auth/me', auth.me);
  r.patch('/api/auth/profile', auth.updateProfile);

  r.get('/api/trips/search', trips.search);
  r.get('/api/trips', trips.list);
  r.get('/api/trips/:id', trips.get);
  r.get('/api/trips/:id/seats', trips.seats);
  r.post('/api/trips/:id/quote', tripsQuote(bookings));
  r.post('/api/trips', trips.create);
  r.put('/api/trips/:id', trips.update);
  r.delete('/api/trips/:id', trips.remove);

  r.get('/api/operators', trips.operators);
  r.get('/api/operators/:id', trips.operator);
  r.post('/api/operators', trips.createOperator);
  r.put('/api/operators/:id', trips.updateOperator);
  r.delete('/api/operators/:id', trips.removeOperator);

  r.get('/api/routes', trips.routes);
  r.post('/api/routes', trips.createRoute);
  r.put('/api/routes/:id', trips.updateRoute);
  r.delete('/api/routes/:id', trips.removeRoute);

  r.post('/api/bookings', bookings.create);
  r.get('/api/bookings/my', bookings.my);
  r.get('/api/bookings/lookup', bookings.lookup);
  r.get('/api/bookings/:id', bookings.get);
  r.post('/api/bookings/:id/cancel', bookings.cancel);

  r.get('/api/coupons', bookings.coupons);
  r.post('/api/coupons/validate', bookings.validateCoupon);
  r.post('/api/coupons', bookings.createCoupon);
  r.put('/api/coupons/:id', bookings.updateCoupon);
  r.delete('/api/coupons/:id', bookings.removeCoupon);

  r.get('/api/reviews', reviews.list);
  r.post('/api/reviews', reviews.create);
  r.delete('/api/reviews/:id', reviews.remove);

  r.get('/api/admin/stats', stats.adminStats);
  r.get('/api/admin/bookings', bookings.adminList);
  r.patch('/api/admin/bookings/:id/status', bookings.adminStatus);
  return r;
}
function tripsQuote(bookings) { return bookings.quote; }
module.exports = { buildRouter };

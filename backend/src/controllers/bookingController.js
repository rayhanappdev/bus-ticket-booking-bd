const bookingService = require('../services/bookingService');
const couponService = require('../services/couponService');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { paginate } = require('../utils/http');
function bookingController(store) {
  return {
    quote: (req) => ({ body: { quote: bookingService.quote(store, req.params.id, req.body) } }),
    create: (req) => ({ status: 201, body: { booking: bookingService.createBooking(store, req.user, req.body) } }),
    my: (req) => ({ body: { bookings: bookingService.myBookings(store, requireAuth(req)) } }),
    get: (req) => ({ body: { booking: bookingService.getBooking(store, req.user, req.params.id) } }),
    lookup: (req) => ({ body: { booking: bookingService.lookupBooking(store, req.query) } }),
    cancel: (req) => ({ body: { booking: bookingService.cancelBooking(store, req.user, req.params.id) } }),
    adminList: (req) => { requireAdmin(req); return { body: paginate(bookingService.listBookings(store, req.query), req.query) }; },
    adminStatus: (req) => { requireAdmin(req); return { body: { booking: bookingService.updateBookingStatus(store, req.params.id, req.body) } }; },
    coupons: (req) => ({ body: { coupons: couponService.listCoupons(store, { activeOnly: req.query.all !== '1' }) } }),
    validateCoupon: (req) => ({ body: couponService.validateCoupon(store, req.body) }),
    createCoupon: (req) => { requireAdmin(req); return { status: 201, body: { coupon: couponService.createCoupon(store, req.body) } }; },
    updateCoupon: (req) => { requireAdmin(req); return { body: { coupon: couponService.updateCoupon(store, req.params.id, req.body) } }; },
    removeCoupon: (req) => { requireAdmin(req); return { body: couponService.deleteCoupon(store, req.params.id) }; },
  };
}
module.exports = { bookingController };

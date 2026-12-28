const tripService = require('../services/tripService');
const { requireAdmin } = require('../middleware/auth');
const { paginate } = require('../utils/http');
function tripController(store) {
  return {
    cities: () => ({ body: { cities: store.cities } }),
    meta: () => ({
      body: {
        cities: store.cities,
        operators: tripService.listOperators(store),
        popularRoutes: tripService.popularRoutes(store, 6),
        offers: store.coupons.filter((c) => c.active),
      },
    }),
    search: (req) => ({ body: tripService.searchTrips(store, req.query) }),
    list: (req) => ({ body: paginate(tripService.listTrips(store, req.query), req.query) }),
    get: (req) => ({ body: { trip: tripService.getTrip(store, req.params.id, req.query) } }),
    seats: (req) => ({ body: tripService.getSeatMap(store, req.params.id, req.query) }),
    create: (req) => { requireAdmin(req); return { status: 201, body: { trip: tripService.createTrip(store, req.body) } }; },
    update: (req) => { requireAdmin(req); return { body: { trip: tripService.updateTrip(store, req.params.id, req.body) } }; },
    remove: (req) => { requireAdmin(req); return { body: tripService.deleteTrip(store, req.params.id) }; },
    operators: () => ({ body: { operators: tripService.listOperators(store) } }),
    operator: (req) => ({ body: { operator: tripService.getOperator(store, req.params.id) } }),
    createOperator: (req) => { requireAdmin(req); return { status: 201, body: { operator: tripService.createOperator(store, req.body) } }; },
    updateOperator: (req) => { requireAdmin(req); return { body: { operator: tripService.updateOperator(store, req.params.id, req.body) } }; },
    removeOperator: (req) => { requireAdmin(req); return { body: tripService.deleteOperator(store, req.params.id) }; },
    routes: () => ({ body: { routes: tripService.listRoutes(store) } }),
    createRoute: (req) => { requireAdmin(req); return { status: 201, body: { route: tripService.createRoute(store, req.body) } }; },
    updateRoute: (req) => { requireAdmin(req); return { body: { route: tripService.updateRoute(store, req.params.id, req.body) } }; },
    removeRoute: (req) => { requireAdmin(req); return { body: tripService.deleteRoute(store, req.params.id) }; },
  };
}
module.exports = { tripController };

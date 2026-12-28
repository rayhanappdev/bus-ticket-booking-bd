const statsService = require('../services/statsService');
const { requireAdmin } = require('../middleware/auth');
function statsController(store) {
  return {
    adminStats: (req) => { requireAdmin(req); return { body: statsService.adminStats(store) }; },
    health: () => ({ body: { ok: true, app: 'JatriBD', time: new Date().toISOString() } }),
  };
}
module.exports = { statsController };

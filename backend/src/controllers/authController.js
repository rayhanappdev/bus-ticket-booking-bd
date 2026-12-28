const authService = require('../services/authService');
const { publicUser } = require('../models/serializers');
const { requireAuth } = require('../middleware/auth');
function authController(store) {
  return {
    register: (req) => ({ status: 201, body: authService.register(store, req.body) }),
    login: (req) => ({ body: authService.login(store, req.body) }),
    logout: (req) => ({ body: authService.logout(store, req.token) }),
    me: (req) => ({ body: { user: publicUser(requireAuth(req)) } }),
    updateProfile: (req) => ({ body: { user: authService.updateProfile(store, requireAuth(req), req.body) } }),
  };
}
module.exports = { authController };

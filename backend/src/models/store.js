// In-memory store. Swap this module for a real database later; services
// only talk to these arrays/maps, never to storage details directly.
const { buildSeed } = require('../data/seed');
function createStore() {
  const seed = buildSeed();
  return { ...seed, sessions: new Map() };
}
module.exports = { createStore };

// Shared domain constants for JatriBD.
module.exports = {
  APP_NAME: 'JatriBD',
  CURRENCY: 'BDT',
  SERVICE_CHARGE_PER_SEAT: 20, // BDT, shown transparently at checkout
  MAX_SEATS_PER_BOOKING: 6,
  COACH_TYPES: ['AC', 'Non-AC', 'Business'],
  LAYOUTS: ['2+2', '2+1'],
  PAYMENT_METHODS: ['bKash', 'Nagad', 'Card', 'Cash on Delivery'],
  BOOKING_STATUSES: ['confirmed', 'pending', 'cancelled', 'completed'],
  // Refund policy: [minimum hours before departure, refund percent of fare paid]
  REFUND_POLICY: [[48, 90], [24, 75], [12, 50], [6, 25], [0, 0]],
};

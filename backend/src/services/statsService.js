const { todayString, addDays, toDateString } = require('../utils/dates');
const { publicBooking } = require('../models/serializers');
const tripService = require('./tripService');
function adminStats(store) {
  const active = store.bookings.filter((b) => b.status !== 'cancelled');
  const revenue = active.filter((b) => b.paymentStatus === 'paid').reduce((s, b) => s + b.total, 0);
  const today = todayString();
  const revenueLast7Days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDays(today, -i);
    const dayRevenue = active
      .filter((b) => b.paymentStatus === 'paid' && toDateString(new Date(b.createdAt)) === date)
      .reduce((s, b) => s + b.total, 0);
    revenueLast7Days.push({ date, revenue: dayRevenue });
  }
  const seatsBookedToday = active
    .filter((b) => b.journeyDate === today)
    .reduce((s, b) => s + b.seats.length, 0);
  const totalCapacity = store.trips.filter((t) => t.status === 'active')
    .reduce((s, t) => s + (t.layout === '2+1' ? 3 : 4) * t.rows, 0);
  return {
    totals: {
      operators: store.operators.length,
      routes: store.routes.length,
      trips: store.trips.length,
      activeTrips: store.trips.filter((t) => t.status === 'active').length,
      bookings: store.bookings.length,
      confirmedBookings: store.bookings.filter((b) => b.status === 'confirmed').length,
      pendingBookings: store.bookings.filter((b) => b.status === 'pending').length,
      cancelledBookings: store.bookings.filter((b) => b.status === 'cancelled').length,
      customers: store.users.filter((u) => u.role === 'customer').length,
      revenue,
      refunds: store.bookings.reduce((s, b) => s + (b.refundAmount || 0), 0),
      seatsBookedToday,
      occupancyTodayPercent: totalCapacity ? Math.round((seatsBookedToday / totalCapacity) * 100) : 0,
    },
    revenueLast7Days,
    popularRoutes: tripService.popularRoutes(store, 5),
    recentBookings: [...store.bookings]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8)
      .map((b) => publicBooking(store, b)),
    refundPolicy: '48h+: 90% · 24-48h: 75% · 12-24h: 50% · 6-12h: 25% · under 6h: 0%',
  };
}
module.exports = { adminStats };

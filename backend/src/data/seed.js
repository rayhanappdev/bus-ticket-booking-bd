// Demo seed data for JatriBD. Operator names are familiar Bangladeshi bus
// brands used as clearly-labelled demo data — no real booking happens here.
const { hashPassword } = require('../utils/security');
const { todayString, addDays } = require('../utils/dates');

const cities = [
  { name: 'Dhaka', terminals: ['Sayedabad', 'Gabtoli', 'Mohakhali', 'Arambag'] },
  { name: 'Chattogram', terminals: ['Dampara', 'Alankar', 'GEC Circle'] },
  { name: "Cox's Bazar", terminals: ['Kolatoli', 'Link Road'] },
  { name: 'Sylhet', terminals: ['Kadamtali', 'Humayun Rashid Chattar'] },
  { name: 'Khulna', terminals: ['Sonadanga', 'Royal Mor'] },
  { name: 'Rajshahi', terminals: ['Bhadra', 'Shiroil'] },
  { name: 'Barishal', terminals: ['Nathullabad', 'Rupatoli'] },
  { name: 'Rangpur', terminals: ['Kamarpara', 'Modern Mor'] },
  { name: 'Cumilla', terminals: ['Jangalia', 'Padua Bazar'] },
  { name: 'Mymensingh', terminals: ['Maskanda', 'Patgudam'] },
  { name: 'Bogura', terminals: ['Charmatha', 'Tinmatha'] },
  { name: 'Jashore', terminals: ['Monihar', 'New Market'] },
];

const operators = [
  { id: 'op-green-line', name: 'Green Line Paribahan', color: '#0e7a3d', tagline: 'Premium AC coaches', amenities: ['AC', 'Reclining seats', 'Blanket', 'Water'], hotline: '16557' },
  { id: 'op-shohagh', name: 'Shohagh Paribahan', color: '#b45309', tagline: 'Comfort on every route', amenities: ['AC', 'Wi-Fi', 'USB charging'], hotline: '16374' },
  { id: 'op-hanif', name: 'Hanif Enterprise', color: '#1d4ed8', tagline: 'Nationwide network', amenities: ['AC', 'Reclining seats', 'Water'], hotline: '16342' },
  { id: 'op-ena', name: 'Ena Transport', color: '#c2410c', tagline: 'Fast intercity service', amenities: ['AC', 'USB charging', 'Snacks'], hotline: '16570' },
  { id: 'op-saintmartin', name: 'Saintmartin Travels', color: '#0f766e', tagline: "Cox's Bazar specialist", amenities: ['AC', 'Blanket', 'Entertainment'], hotline: '16430' },
  { id: 'op-shyamoli', name: 'Shyamoli Paribahan', color: '#7c3aed', tagline: 'Trusted since decades', amenities: ['Reclining seats', 'Water'], hotline: '16460' },
  { id: 'op-royal', name: 'Royal Coach', color: '#be123c', tagline: 'Business class comfort', amenities: ['AC', 'Business seats', 'Wi-Fi', 'Meal'], hotline: '16599' },
  { id: 'op-soudia', name: 'Soudia Coach Service', color: '#0369a1', tagline: 'Southern routes expert', amenities: ['AC', 'Reclining seats'], hotline: '16455' },
];

const routes = [
  ['route-dhk-ctg', 'Dhaka', 'Chattogram', 265, 360],
  ['route-ctg-dhk', 'Chattogram', 'Dhaka', 265, 360],
  ['route-dhk-cox', 'Dhaka', "Cox's Bazar", 390, 540],
  ['route-cox-dhk', "Cox's Bazar", 'Dhaka', 390, 540],
  ['route-dhk-syl', 'Dhaka', 'Sylhet', 240, 330],
  ['route-syl-dhk', 'Sylhet', 'Dhaka', 240, 330],
  ['route-dhk-khl', 'Dhaka', 'Khulna', 210, 300],
  ['route-khl-dhk', 'Khulna', 'Dhaka', 210, 300],
  ['route-dhk-raj', 'Dhaka', 'Rajshahi', 255, 330],
  ['route-dhk-bar', 'Dhaka', 'Barishal', 170, 270],
  ['route-dhk-ran', 'Dhaka', 'Rangpur', 310, 420],
  ['route-ran-dhk', 'Rangpur', 'Dhaka', 310, 420],
  ['route-dhk-cum', 'Dhaka', 'Cumilla', 100, 150],
  ['route-dhk-mym', 'Dhaka', 'Mymensingh', 115, 180],
  ['route-ctg-cox', 'Chattogram', "Cox's Bazar", 155, 240],
  ['route-dhk-bog', 'Dhaka', 'Bogura', 200, 300],
  ['route-dhk-jas', 'Dhaka', 'Jashore', 185, 285],
  ['route-raj-dhk', 'Rajshahi', 'Dhaka', 255, 330],
].map(([id, from, to, distanceKm, durationMin]) => ({ id, from, to, distanceKm, durationMin }));

// Daily departures per route: [operatorId, time, coachType, fareBDT]
const schedules = {
  'route-dhk-ctg': [['op-green-line', '07:30', 'AC', 850], ['op-shohagh', '08:45', 'AC', 800], ['op-hanif', '10:15', 'Non-AC', 580], ['op-royal', '13:00', 'Business', 1200], ['op-ena', '16:30', 'AC', 820], ['op-shyamoli', '22:30', 'Non-AC', 550]],
  'route-ctg-dhk': [['op-green-line', '08:00', 'AC', 850], ['op-hanif', '11:00', 'Non-AC', 580], ['op-shohagh', '15:30', 'AC', 800], ['op-royal', '21:00', 'Business', 1200]],
  'route-dhk-cox': [['op-saintmartin', '07:00', 'AC', 1400], ['op-green-line', '09:30', 'Business', 1800], ['op-shohagh', '21:30', 'AC', 1350], ['op-hanif', '22:45', 'Non-AC', 950]],
  'route-cox-dhk': [['op-saintmartin', '08:30', 'AC', 1400], ['op-green-line', '20:00', 'Business', 1800], ['op-shohagh', '21:00', 'AC', 1350]],
  'route-dhk-syl': [['op-ena', '07:15', 'AC', 750], ['op-hanif', '09:00', 'Non-AC', 520], ['op-green-line', '14:00', 'AC', 780], ['op-shyamoli', '23:00', 'Non-AC', 500]],
  'route-syl-dhk': [['op-ena', '08:00', 'AC', 750], ['op-hanif', '13:30', 'Non-AC', 520], ['op-green-line', '22:00', 'AC', 780]],
  'route-dhk-khl': [['op-soudia', '07:45', 'AC', 700], ['op-shohagh', '10:30', 'Non-AC', 480], ['op-green-line', '21:30', 'AC', 720]],
  'route-khl-dhk': [['op-soudia', '08:15', 'AC', 700], ['op-hanif', '15:00', 'Non-AC', 480]],
  'route-dhk-raj': [['op-hanif', '07:00', 'AC', 720], ['op-shyamoli', '11:30', 'Non-AC', 500], ['op-royal', '22:15', 'Business', 1050]],
  'route-raj-dhk': [['op-hanif', '08:30', 'AC', 720], ['op-shyamoli', '14:00', 'Non-AC', 500]],
  'route-dhk-bar': [['op-soudia', '08:00', 'AC', 600], ['op-hanif', '12:00', 'Non-AC', 420], ['op-shohagh', '20:30', 'AC', 620]],
  'route-dhk-ran': [['op-ena', '07:30', 'AC', 850], ['op-hanif', '21:00', 'Non-AC', 600], ['op-green-line', '22:30', 'Business', 1250]],
  'route-ran-dhk': [['op-ena', '08:00', 'AC', 850], ['op-hanif', '20:30', 'Non-AC', 600]],
  'route-dhk-cum': [['op-ena', '08:00', 'AC', 350], ['op-hanif', '10:00', 'Non-AC', 250], ['op-shyamoli', '16:00', 'Non-AC', 240]],
  'route-dhk-mym': [['op-ena', '07:00', 'AC', 380], ['op-shyamoli', '12:30', 'Non-AC', 260]],
  'route-ctg-cox': [['op-saintmartin', '09:00', 'AC', 650], ['op-soudia', '14:30', 'Non-AC', 450], ['op-green-line', '21:00', 'AC', 680]],
  'route-dhk-bog': [['op-hanif', '08:15', 'AC', 650], ['op-shyamoli', '22:00', 'Non-AC', 450]],
  'route-dhk-jas': [['op-soudia', '07:30', 'AC', 620], ['op-shohagh', '21:45', 'Non-AC', 430]],
};

function boardingFor(cityName) {
  const city = cities.find((c) => c.name === cityName);
  return city ? city.terminals.slice(0, 3) : [cityName];
}

function buildTrips() {
  const trips = [];
  let n = 1000;
  for (const route of routes) {
    for (const [operatorId, time, coachType, fare] of schedules[route.id] || []) {
      n += 7;
      trips.push({
        id: `trip-${route.id.replace('route-', '')}-${time.replace(':', '')}-${operatorId.replace('op-', '')}`,
        routeId: route.id,
        operatorId,
        coachNo: `DHK-METRO-BA-${n}`,
        coachType,
        departureTime: time,
        fare,
        layout: coachType === 'Business' ? '2+1' : '2+2',
        rows: coachType === 'Business' ? 10 : 11,
        boardingPoints: boardingFor(route.from),
        droppingPoints: boardingFor(route.to),
        status: 'active',
      });
    }
  }
  return trips;
}

const coupons = [
  { id: 'coupon-jatri10', code: 'JATRI10', type: 'percent', value: 10, maxDiscount: 150, minFare: 500, description: '10% off up to ৳150 on fares over ৳500', active: true },
  { id: 'coupon-first50', code: 'FIRST50', type: 'flat', value: 50, maxDiscount: 50, minFare: 300, description: 'Flat ৳50 off your first booking', active: true },
  { id: 'coupon-eid200', code: 'EID200', type: 'flat', value: 200, maxDiscount: 200, minFare: 1500, description: 'Flat ৳200 off fares over ৳1,500', active: true },
  { id: 'coupon-student', code: 'STUDENT15', type: 'percent', value: 15, maxDiscount: 200, minFare: 600, description: '15% student discount up to ৳200', active: true },
];

function buildUsers() {
  return [
    { id: 'user-admin', name: 'JatriBD Admin', email: 'admin@jatribd.com', phone: '01700000000', role: 'admin', passwordHash: hashPassword('admin1234'), createdAt: new Date().toISOString() },
    { id: 'user-demo', name: 'Demo Passenger', email: 'demo@jatribd.com', phone: '01812345678', role: 'customer', passwordHash: hashPassword('demo1234'), createdAt: new Date().toISOString() },
    { id: 'user-rahim', name: 'Rahim Uddin', email: 'rahim@example.com', phone: '01911223344', role: 'customer', passwordHash: hashPassword('rahim1234'), createdAt: new Date().toISOString() },
  ];
}

// Seed bookings spread over the last 7 days so the admin revenue chart is real.
function buildBookings(trips) {
  const today = todayString();
  const samples = [
    ['user-demo', 'Demo Passenger', '01812345678', 0, 2, ['A1', 'A2'], 'bKash'],
    ['user-rahim', 'Rahim Uddin', '01911223344', 1, 1, ['B3'], 'Nagad'],
    ['user-demo', 'Demo Passenger', '01812345678', 2, 4, ['C1', 'C2'], 'Card'],
    [null, 'Fatema Begum', '01699887766', 3, 0, ['A3', 'A4', 'B3'], 'bKash'],
    [null, 'Karim Sheikh', '01555443322', 4, 6, ['D1'], 'Cash on Delivery'],
    [null, 'Nusrat Jahan', '01322110099', 5, 8, ['A1', 'A2'], 'Nagad'],
    [null, 'Tanvir Hasan', '01766554433', 6, 10, ['E3', 'E4'], 'bKash'],
    [null, 'Sharmin Akter', '01877665544', 6, 12, ['B1', 'B2'], 'Card'],
  ];
  return samples.map(([userId, name, phone, daysAgo, tripIndex, seats, paymentMethod], i) => {
    const trip = trips[tripIndex % trips.length];
    const subtotal = trip.fare * seats.length;
    const serviceCharge = 20 * seats.length;
    const created = new Date();
    created.setDate(created.getDate() - daysAgo);
    return {
      id: `booking-seed-${i + 1}`,
      pnr: `JBDSEED${i + 1}`,
      userId,
      tripId: trip.id,
      journeyDate: daysAgo === 0 ? addDays(today, 2) : addDays(today, 1),
      seats,
      passenger: { name, phone, email: userId === 'user-demo' ? 'demo@jatribd.com' : '' },
      boardingPoint: trip.boardingPoints[0],
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash on Delivery' ? 'pending' : 'paid',
      status: paymentMethod === 'Cash on Delivery' ? 'pending' : 'confirmed',
      farePerSeat: trip.fare,
      subtotal,
      serviceCharge,
      discount: 0,
      couponCode: null,
      total: subtotal + serviceCharge,
      refundAmount: 0,
      createdAt: created.toISOString(),
      cancelledAt: null,
    };
  });
}

const reviews = [
  { id: 'review-1', operatorId: 'op-green-line', userId: 'user-demo', name: 'Demo Passenger', rating: 5, comment: 'Very comfortable AC coach, departed on time from Sayedabad.', createdAt: new Date().toISOString() },
  { id: 'review-2', operatorId: 'op-shohagh', userId: 'user-rahim', name: 'Rahim Uddin', rating: 4, comment: 'Good seats and USB charging worked. Slight delay at Cumilla.', createdAt: new Date().toISOString() },
  { id: 'review-3', operatorId: 'op-saintmartin', userId: null, name: 'Nusrat Jahan', rating: 5, comment: "Best Cox's Bazar trip so far, blanket and water provided.", createdAt: new Date().toISOString() },
  { id: 'review-4', operatorId: 'op-hanif', userId: null, name: 'Karim Sheikh', rating: 4, comment: 'Non-AC but clean and the fare is fair for the distance.', createdAt: new Date().toISOString() },
  { id: 'review-5', operatorId: 'op-ena', userId: 'user-demo', name: 'Demo Passenger', rating: 4, comment: 'Sylhet route was smooth, staff were helpful with luggage.', createdAt: new Date().toISOString() },
  { id: 'review-6', operatorId: 'op-royal', userId: null, name: 'Tanvir Hasan', rating: 5, comment: 'Business 2+1 seats are worth it for Chattogram night trips.', createdAt: new Date().toISOString() },
];

function buildSeed() {
  const trips = buildTrips();
  return {
    cities: JSON.parse(JSON.stringify(cities)),
    operators: JSON.parse(JSON.stringify(operators)),
    routes: JSON.parse(JSON.stringify(routes)),
    trips,
    coupons: JSON.parse(JSON.stringify(coupons)),
    users: buildUsers(),
    bookings: buildBookings(trips),
    reviews: JSON.parse(JSON.stringify(reviews)),
  };
}
module.exports = { buildSeed };

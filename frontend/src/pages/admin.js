// Admin console shell + dashboard (stats, revenue chart, recent bookings).
import { api } from '../services/api.js';
import { isAdmin } from '../services/state.js';
import { esc } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { loading, errorState, badge } from '../components/ui.js';
import { revenueChart } from '../components/charts.js';
import { taka, prettyDate } from '../utils/format.js';
import { adminSection } from './adminManage.js';

const NAV = [
  ['dashboard', 'Dashboard', 'chart'],
  ['trips', 'Trips', 'bus'],
  ['bookings', 'Bookings', 'ticket'],
  ['operators', 'Operators', 'users'],
  ['routes', 'Routes', 'route'],
  ['coupons', 'Coupons', 'tag'],
];
export function consoleShell(active, bodyHtml) {
  return `<div class="container page"><div class="console">
    <aside class="console-sidebar"><h3>Admin console</h3><nav class="console-nav">
      ${NAV.map(([key, label, ic]) => `<a href="#/admin${key === 'dashboard' ? '' : `/${key}`}" class="${active === key ? 'active' : ''}">${icon(ic, 18)} ${label}</a>`).join('')}
    </nav><p class="muted small" style="margin-top:1rem">Demo data lives in memory and resets when the server restarts.</p></aside>
    <section id="console-body">${bodyHtml}</section></div></div>`;
}
export async function adminPage(root, section = 'dashboard') {
  if (!isAdmin()) {
    root.innerHTML = `<div class="container page"><div class="state"><h3>Admin access required</h3>
      <p class="muted">Login with the admin demo account to open the console.</p>
      <a class="btn btn-primary" href="#/login">Go to login</a></div></div>`;
    return;
  }
  root.innerHTML = consoleShell(section, loading('Loading console…'));
  const body = root.querySelector('#console-body');
  if (section !== 'dashboard') return adminSection(body, section);
  try {
    const stats = await api.get('/api/admin/stats');
    const t = stats.totals;
    const cards = [
      ['Revenue (paid)', taka(t.revenue)], ['Bookings', t.bookings],
      ['Confirmed', t.confirmedBookings], ['Pending', t.pendingBookings],
      ['Cancelled', t.cancelledBookings], ['Refunds issued', taka(t.refunds)],
      ['Active trips', `${t.activeTrips}/${t.trips}`], ['Customers', t.customers],
    ];
    body.innerHTML = `<h2>Dashboard</h2>
      <div class="grid grid-4">${cards.map(([label, value]) => `
        <div class="stat-card"><div class="label">${label}</div><div class="value">${value}</div></div>`).join('')}</div>
      <div class="grid grid-2" style="margin-top:1rem">
        <div class="card"><h3>Revenue — last 7 days</h3>${revenueChart(stats.revenueLast7Days)}</div>
        <div class="card"><h3>Popular routes</h3>
          ${stats.popularRoutes.map((r) => `<div class="summary-row"><span>${esc(r.from)} → ${esc(r.to)}</span><strong>${r.bookedSeats} seats</strong></div>`).join('')}
          <p class="muted small" style="margin-top:.8rem">Refund policy: ${esc(stats.refundPolicy)}</p></div>
      </div>
      <div class="card" style="margin-top:1rem"><h3>Recent bookings</h3><div class="table-wrap">
        <table class="table"><thead><tr><th>PNR</th><th>Passenger</th><th>Route</th><th>Date</th><th>Seats</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>${stats.recentBookings.map((b) => `<tr><td><strong>${esc(b.pnr)}</strong></td><td>${esc(b.passenger.name)}</td>
          <td>${esc(b.trip?.from || '')} → ${esc(b.trip?.to || '')}</td><td>${prettyDate(b.journeyDate)}</td>
          <td>${b.seats.map(esc).join(', ')}</td><td>${taka(b.total)}</td><td>${badge(b.status)}</td></tr>`).join('')}</tbody></table></div></div>`;
  } catch (err) { body.innerHTML = errorState(err.message); }
}

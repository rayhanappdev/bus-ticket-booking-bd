// My bookings + guest PNR lookup + ticket view + cancellation.
import { api, queryString } from '../services/api.js';
import { state } from '../services/state.js';
import { esc, toast, formData, openModal, confirmDialog } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { loading, emptyState, errorState, badge, ticketHtml } from '../components/ui.js';
import { taka, time12, prettyDate } from '../utils/format.js';

function bookingCard(b) {
  const t = b.trip || {};
  return `<div class="card booking-card" style="margin-bottom:1rem">
    <div><div class="row gap"><strong>${esc(t.from || '')} → ${esc(t.to || '')}</strong>${badge(b.status)}</div>
      <div class="muted small">${prettyDate(b.journeyDate)} · ${time12(t.departureTime)} · ${esc(t.operator?.name || '')} · Seats ${b.seats.map(esc).join(', ')}</div>
      <div class="muted small">PNR <strong>${esc(b.pnr)}</strong> · ${esc(b.passenger.name)} · ${esc(b.paymentMethod)} (${esc(b.paymentStatus)})</div>
      ${b.status === 'cancelled' && b.refundAmount ? `<div class="small danger">Refund ${taka(b.refundAmount)} (${b.refundPercent || 0}%)</div>` : ''}
    </div>
    <div class="right"><strong style="font-size:1.25rem">${taka(b.total)}</strong>
      <div class="row gap" style="margin-top:.5rem">
        <button class="btn btn-ghost btn-sm" data-ticket="${esc(b.pnr)}">${icon('ticket', 16)} Ticket</button>
        ${['confirmed', 'pending'].includes(b.status) ? `<button class="btn btn-danger btn-sm" data-cancel="${esc(b.pnr)}">Cancel</button>` : ''}
      </div></div></div>`;
}
export async function bookingsPage(root) {
  root.innerHTML = `<div class="container page"><h2>My bookings</h2>
    <div class="card" style="margin-bottom:1.2rem"><h3>Find a booking by PNR</h3>
      <form id="lookup-form" class="row gap wrap">
        <input class="input" name="pnr" placeholder="PNR e.g. JBDSEED1" required style="max-width:220px" />
        <input class="input" name="phone" placeholder="Mobile number" required style="max-width:220px" />
        <button class="btn btn-primary" type="submit">Find ticket</button></form>
      <div id="lookup-result"></div></div>
    <div id="my-bookings">${state.user ? loading() : emptyState('Login to see your bookings', 'Guest bookings can be found with the PNR lookup above.')}</div></div>`;

  function bindActions(scope) {
    scope.querySelectorAll('[data-ticket]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        const phone = scope.dataset.phone;
        const data = phone
          ? await api.get(`/api/bookings/lookup${queryString({ pnr: btn.dataset.ticket, phone })}`)
          : await api.get(`/api/bookings/${encodeURIComponent(btn.dataset.ticket)}`);
        const { root: modal } = openModal(`<h3>Your ticket</h3>${ticketHtml(data.booking)}
          <div class="row gap end" style="margin-top:1rem"><button class="btn btn-ghost" onclick="window.print()">${icon('print')} Print</button></div>`);
        modal.querySelector('.modal').classList.add('modal-wide');
      } catch (err) { toast(err.message, 'error'); }
    }));
    scope.querySelectorAll('[data-cancel]').forEach((btn) => btn.addEventListener('click', async () => {
      if (!await confirmDialog('Cancel this booking?', 'Refund depends on time left before departure (48h+: 90%, 24h+: 75%, 12h+: 50%, 6h+: 25%).')) return;
      try {
        const data = await api.post(`/api/bookings/${encodeURIComponent(btn.dataset.cancel)}/cancel`);
        toast(`Cancelled. Refund ${taka(data.booking.refundAmount)} (${data.booking.refundPercent}%)`);
        bookingsPage(root);
      } catch (err) { toast(err.message, 'error'); }
    }));
  }
  root.querySelector('#lookup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = formData(e.target);
    const box = root.querySelector('#lookup-result');
    try {
      const data = await api.get(`/api/bookings/lookup${queryString(values)}`);
      box.innerHTML = `<div style="margin-top:1rem" data-phone="${esc(values.phone)}">${bookingCard(data.booking)}</div>`;
      bindActions(box.firstElementChild);
    } catch (err) { box.innerHTML = `<p class="danger" style="margin-top:1rem">${esc(err.message)}</p>`; }
  });
  if (!state.user) return;
  try {
    const data = await api.get('/api/bookings/my');
    const box = root.querySelector('#my-bookings');
    box.innerHTML = data.bookings.length
      ? data.bookings.map(bookingCard).join('')
      : emptyState('No bookings yet', 'Search a route and book your first seat.');
    bindActions(box);
  } catch (err) {
    root.querySelector('#my-bookings').innerHTML = errorState(err.message);
  }
}

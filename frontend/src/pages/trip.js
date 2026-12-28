// Trip detail: seat selection, passenger form, coupon, demo payment, booking.
import { api } from '../services/api.js';
import { state } from '../services/state.js';
import { esc, toast, formData, openModal } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { loading, errorState, operatorAvatar, ticketHtml } from '../components/ui.js';
import { seatMapHtml } from '../components/seatMap.js';
import { taka, time12, prettyDate, stars } from '../utils/format.js';

export async function tripPage(root, tripId, params) {
  root.innerHTML = `<div class="container page">${loading('Loading seat map…')}</div>`;
  const date = params.date || '';
  let seatMap;
  try {
    seatMap = await api.get(`/api/trips/${encodeURIComponent(tripId)}/seats?date=${encodeURIComponent(date)}`);
  } catch (err) {
    root.innerHTML = `<div class="container page">${errorState(err.message)}</div>`;
    return;
  }
  const trip = seatMap.trip;
  const selected = [];
  let quote = null;
  root.innerHTML = `<div class="container page">
    <a href="#/search?from=${encodeURIComponent(trip.from)}&to=${encodeURIComponent(trip.to)}&date=${esc(seatMap.journeyDate)}">← Back to results</a>
    <div class="card" style="margin:1rem 0"><div class="trip-op" style="margin:0">${operatorAvatar(trip.operator, 52)}
      <div><h2 style="margin:0">${esc(trip.from)} → ${esc(trip.to)}</h2>
      <div class="muted">${esc(trip.operator.name)} · ${esc(trip.coachType)} · ${esc(trip.coachNo)} ·
      <span class="stars">${stars(trip.operator.rating)}</span> ${trip.operator.rating || 'New'}</div></div>
      <span class="chip chip-coach">${prettyDate(seatMap.journeyDate)}</span></div>
      <div class="trip-times" style="margin-top:1rem">
        <div><strong>${time12(trip.departureTime)}</strong><span>${esc(trip.from)}</span></div>
        <div class="trip-line"><span>${esc(trip.durationLabel)} · ${trip.distanceKm} km</span><i></i><small>${esc(trip.layout)} layout</small></div>
        <div class="right"><strong>${time12(trip.arrivalTime)}</strong><span>${esc(trip.to)}</span></div>
      </div></div>
    <div class="booking-layout">
      <section class="card"><h3>${icon('seat')} Choose your seats</h3>
        <p class="muted small">Up to 6 seats per booking. Front-row pink seats are reserved for ladies.</p>
        <div id="seatmap"></div></section>
      <section class="card"><h3>${icon('ticket')} Passenger & payment</h3>
        <form id="booking-form">
          <div class="field"><label>Passenger name</label><input class="input" name="name" required value="${esc(state.user?.name || '')}" placeholder="Full name" /></div>
          <div class="form-grid">
            <div class="field"><label>Mobile (01XXXXXXXXX)</label><input class="input" name="phone" required value="${esc(state.user?.phone || '')}" placeholder="01712345678" /></div>
            <div class="field"><label>Email (optional)</label><input class="input" name="email" type="email" value="${esc(state.user?.email || '')}" placeholder="you@example.com" /></div>
          </div>
          <div class="field"><label>Boarding point</label><select class="input" name="boardingPoint">
            ${trip.boardingPoints.map((p) => `<option>${esc(p)}</option>`).join('')}</select></div>
          <div class="field"><label>Payment method <span class="muted">(demo — no real charge)</span></label>
            <div class="payment-options">
              ${['bKash', 'Nagad', 'Card', 'Cash on Delivery'].map((m, i) => `
                <label class="payment-option"><input type="radio" name="paymentMethod" value="${m}" ${i === 0 ? 'checked' : ''} /> ${icon('wallet')} ${m}</label>`).join('')}
            </div></div>
          <div class="field"><label>Coupon code</label><div class="row gap">
            <input class="input grow" name="couponCode" placeholder="Try JATRI10" />
            <button type="button" class="btn btn-ghost" id="apply-coupon">Apply</button></div></div>
          <div id="summary"><p class="muted">Select seats to see the fare breakdown.</p></div>
          <button class="btn btn-primary btn-block" type="submit" id="book-btn" disabled>Confirm booking</button>
          <p class="muted small center">Free cancellation policy: 48h+ before departure = 90% refund.</p>
        </form></section>
    </div></div>`;

  const seatBox = root.querySelector('#seatmap');
  const summary = root.querySelector('#summary');
  const bookBtn = root.querySelector('#book-btn');
  const form = root.querySelector('#booking-form');

  function renderSeats() {
    seatBox.innerHTML = seatMapHtml(seatMap, selected);
    seatBox.querySelectorAll('[data-seat]').forEach((btn) => btn.addEventListener('click', () => {
      const label = btn.dataset.seat;
      const i = selected.indexOf(label);
      if (i >= 0) selected.splice(i, 1);
      else if (selected.length >= 6) return toast('You can select at most 6 seats', 'error');
      else selected.push(label);
      selected.sort();
      renderSeats();
      refreshQuote();
    }));
  }
  async function refreshQuote() {
    if (!selected.length) {
      quote = null;
      summary.innerHTML = '<p class="muted">Select seats to see the fare breakdown.</p>';
      bookBtn.disabled = true;
      return;
    }
    try {
      const couponCode = form.couponCode.value.trim();
      const data = await api.post(`/api/trips/${trip.id}/quote`, { date: seatMap.journeyDate, seats: selected, couponCode: couponCode || undefined });
      quote = data.quote;
      summary.innerHTML = `
        <div class="summary-row"><span>Seats</span><strong>${selected.join(', ')}</strong></div>
        <div class="summary-row"><span>Fare ${taka(quote.farePerSeat)} × ${selected.length}</span><span>${taka(quote.subtotal)}</span></div>
        <div class="summary-row"><span>Service charge</span><span>${taka(quote.serviceCharge)}</span></div>
        ${quote.discount ? `<div class="summary-row"><span>Coupon ${esc(quote.couponCode)}</span><span class="danger">−${taka(quote.discount)}</span></div>` : ''}
        <div class="summary-row total"><span>Total payable</span><span>${taka(quote.total)}</span></div>`;
      bookBtn.disabled = false;
      bookBtn.textContent = `Confirm booking · ${taka(quote.total)}`;
    } catch (err) {
      summary.innerHTML = `<p class="danger">${esc(err.message)}</p>`;
      bookBtn.disabled = true;
    }
  }
  root.querySelector('#apply-coupon').addEventListener('click', refreshQuote);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = formData(form);
    bookBtn.disabled = true;
    bookBtn.textContent = 'Booking…';
    try {
      const data = await api.post('/api/bookings', {
        tripId: trip.id, date: seatMap.journeyDate, seats: selected,
        passenger: { name: values.name, phone: values.phone, email: values.email },
        boardingPoint: values.boardingPoint, paymentMethod: values.paymentMethod,
        couponCode: values.couponCode.trim() || undefined,
      });
      const { root: modal } = openModal(`<h3>Booking confirmed</h3>${ticketHtml(data.booking)}
        <div class="row gap end" style="margin-top:1rem">
          <button class="btn btn-ghost" onclick="window.print()">${icon('print')} Print ticket</button>
          <a class="btn btn-primary" href="#/bookings" onclick="document.getElementById('modal-root').innerHTML=''">My bookings</a></div>`);
      modal.querySelector('.modal').classList.add('modal-wide');
      toast(`Booked! Your PNR is ${data.booking.pnr}`);
    } catch (err) {
      toast(err.message, 'error');
      bookBtn.disabled = false;
      refreshQuote();
    }
  });
  renderSeats();
}

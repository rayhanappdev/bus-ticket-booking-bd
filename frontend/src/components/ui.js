// Shared UI pieces: badges, trip cards, empty/loading states, ticket.
import { esc } from '../utils/dom.js';
import { icon } from './icons.js';
import { taka, time12, prettyDate, stars, statusLabel } from '../utils/format.js';

export const badge = (status) => `<span class="badge badge-${esc(status)}">${esc(statusLabel(status))}</span>`;
export const loading = (label = 'Loading…') => `<div class="state"><div class="spinner"></div><p>${esc(label)}</p></div>`;
export const emptyState = (title, message) => `<div class="state">${icon('bus', 40)}<h3>${esc(title)}</h3><p class="muted">${esc(message)}</p></div>`;
export const errorState = (message) => `<div class="state state-error"><h3>Something went wrong</h3><p class="muted">${esc(message)}</p></div>`;

export function operatorAvatar(operator, size = 44) {
  const initials = (operator?.name || 'JB').split(' ').slice(0, 2).map((w) => w[0]).join('');
  return `<span class="op-avatar" style="background:${esc(operator?.color || '#0e7a3d')};width:${size}px;height:${size}px">${esc(initials)}</span>`;
}
export function tripCard(trip) {
  const low = trip.seatsAvailable !== null && trip.seatsAvailable <= 6;
  return `<article class="trip-card">
    <div class="trip-op">${operatorAvatar(trip.operator)}
      <div><strong>${esc(trip.operator.name)}</strong>
      <div class="muted small"><span class="stars">${stars(trip.operator.rating)}</span> ${trip.operator.rating || 'New'} (${trip.operator.reviewCount}) · ${esc(trip.coachNo)}</div></div>
      <span class="chip chip-coach">${esc(trip.coachType)}</span>
    </div>
    <div class="trip-times">
      <div><strong>${time12(trip.departureTime)}</strong><span>${esc(trip.from)}</span><small>${esc(trip.boardingPoints[0] || '')}</small></div>
      <div class="trip-line"><span>${esc(trip.durationLabel)} · ${trip.distanceKm} km</span><i></i><small>${esc(trip.layout)} seats</small></div>
      <div class="right"><strong>${time12(trip.arrivalTime)}</strong><span>${esc(trip.to)}</span><small>${esc(trip.droppingPoints[0] || '')}</small></div>
    </div>
    <div class="trip-foot">
      <div class="amenities">${(trip.operator.amenities || []).slice(0, 3).map((a) => `<span class="chip">${esc(a)}</span>`).join('')}</div>
      <div class="trip-price"><span class="muted small">per seat</span><strong>${taka(trip.fare)}</strong>
      <span class="small ${low ? 'danger' : 'muted'}">${trip.seatsAvailable} seats left</span></div>
      <a class="btn btn-primary" href="#/trip/${esc(trip.id)}?date=${esc(trip.journeyDate)}">Select seats</a>
    </div>
  </article>`;
}
export function ticketHtml(booking) {
  const t = booking.trip || {};
  return `<div class="ticket" id="print-ticket">
    <div class="ticket-head"><div><strong>JatriBD</strong><span>Digital bus ticket (demo)</span></div>
      <div class="right"><small>PNR</small><strong class="pnr">${esc(booking.pnr)}</strong></div></div>
    <div class="ticket-route"><div><strong>${esc(t.from || '')}</strong><span>${time12(t.departureTime)}</span></div>
      <div class="ticket-arrow">${icon('bus', 22)}<span>${esc(t.durationLabel || '')}</span></div>
      <div class="right"><strong>${esc(t.to || '')}</strong><span>${time12(t.arrivalTime)}</span></div></div>
    <dl class="ticket-grid">
      <div><dt>Passenger</dt><dd>${esc(booking.passenger.name)}</dd></div>
      <div><dt>Phone</dt><dd>${esc(booking.passenger.phone)}</dd></div>
      <div><dt>Journey date</dt><dd>${prettyDate(booking.journeyDate)}</dd></div>
      <div><dt>Operator</dt><dd>${esc(t.operator?.name || '')}</dd></div>
      <div><dt>Coach</dt><dd>${esc(t.coachNo || '')} · ${esc(t.coachType || '')}</dd></div>
      <div><dt>Seats</dt><dd>${booking.seats.map(esc).join(', ')}</dd></div>
      <div><dt>Boarding point</dt><dd>${esc(booking.boardingPoint)}</dd></div>
      <div><dt>Payment</dt><dd>${esc(booking.paymentMethod)} · ${esc(booking.paymentStatus)}</dd></div>
      <div><dt>Total paid</dt><dd>${taka(booking.total)}</dd></div>
      <div><dt>Status</dt><dd>${esc(statusLabel(booking.status))}</dd></div>
    </dl>
    <p class="muted small">Please reach the boarding point 30 minutes before departure and show this PNR. Demo ticket — no real travel is booked.</p>
  </div>`;
}

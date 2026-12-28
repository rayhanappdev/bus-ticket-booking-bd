// Admin management sections: trips, bookings, operators, routes, coupons.
import { api } from '../services/api.js';
import { esc, toast, formData, openModal, confirmDialog } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { loading, errorState, badge } from '../components/ui.js';
import { taka, time12, prettyDate } from '../utils/format.js';

async function guard(body, fn) {
  body.innerHTML = loading();
  try { await fn(); } catch (err) { body.innerHTML = errorState(err.message); }
}
function modalForm(title, fieldsHtml, onSubmit) {
  const { root, close } = openModal(`<h3>${esc(title)}</h3><form id="modal-form">${fieldsHtml}
    <div class="row gap end"><button type="button" class="btn btn-ghost" data-close>Cancel</button>
    <button class="btn btn-primary" type="submit">Save</button></div></form>`);
  root.querySelector('[data-close]').addEventListener('click', close);
  root.querySelector('#modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await onSubmit(formData(e.target)); close(); }
    catch (err) { toast(err.message, 'error'); }
  });
}
const field = (label, name, value = '', type = 'text', extra = '') =>
  `<div class="field"><label>${label}</label><input class="input" name="${name}" type="${type}" value="${esc(value)}" ${extra} /></div>`;
const selectField = (label, name, options, value = '') =>
  `<div class="field"><label>${label}</label><select class="input" name="${name}">
   ${options.map((o) => `<option value="${esc(o.value ?? o)}" ${(o.value ?? o) === value ? 'selected' : ''}>${esc(o.label ?? o)}</option>`).join('')}</select></div>`;

async function tripsSection(body) {
  const [trips, meta, routes] = await Promise.all([api.get('/api/trips?limit=100'), api.get('/api/meta'), api.get('/api/routes')]);
  body.innerHTML = `<div class="toolbar"><h2 class="grow" style="margin:0">Trips</h2>
    <button class="btn btn-primary" id="add-trip">${icon('bus', 16)} Add trip</button></div>
    <div class="card table-wrap"><table class="table"><thead><tr>
      <th>Route</th><th>Operator</th><th>Departure</th><th>Coach</th><th>Fare</th><th>Seats left</th><th>Status</th><th></th></tr></thead>
    <tbody>${trips.items.map((t) => `<tr><td><strong>${esc(t.from)} → ${esc(t.to)}</strong><div class="muted small">${esc(t.coachNo)}</div></td>
      <td>${esc(t.operator.name)}</td><td>${time12(t.departureTime)}</td><td>${esc(t.coachType)} · ${esc(t.layout)}</td>
      <td>${taka(t.fare)}</td><td>${t.seatsAvailable}/${t.totalSeats}</td><td>${badge(t.status)}</td>
      <td class="row gap"><button class="btn btn-ghost btn-sm" data-edit="${esc(t.id)}">Edit</button>
      <button class="btn btn-danger btn-sm" data-del="${esc(t.id)}">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
  const tripForm = (trip = {}) => `
    ${selectField('Route', 'routeId', routes.routes.map((r) => ({ value: r.id, label: `${r.from} → ${r.to}` })), trip.routeId)}
    ${selectField('Operator', 'operatorId', meta.operators.map((o) => ({ value: o.id, label: o.name })), trip.operatorId)}
    <div class="form-grid">${field('Departure (HH:MM)', 'departureTime', trip.departureTime || '08:00', 'time', 'required')}
    ${field('Fare (৳)', 'fare', trip.fare || 700, 'number', 'min="50" required')}</div>
    <div class="form-grid">${selectField('Coach type', 'coachType', ['AC', 'Non-AC', 'Business'], trip.coachType)}
    ${selectField('Status', 'status', ['active', 'inactive'], trip.status || 'active')}</div>`;
  body.querySelector('#add-trip').addEventListener('click', () =>
    modalForm('Add trip', tripForm(), async (values) => {
      await api.post('/api/trips', { ...values, fare: Number(values.fare) });
      toast('Trip created'); tripsSection(body);
    }));
  body.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => {
    const trip = trips.items.find((t) => t.id === btn.dataset.edit);
    modalForm('Edit trip', tripForm(trip), async (values) => {
      await api.put(`/api/trips/${trip.id}`, { ...values, fare: Number(values.fare) });
      toast('Trip updated'); tripsSection(body);
    });
  }));
  body.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!await confirmDialog('Delete this trip?', 'Trips with active bookings cannot be deleted.')) return;
    try { await api.delete(`/api/trips/${btn.dataset.del}`); toast('Trip deleted'); tripsSection(body); }
    catch (err) { toast(err.message, 'error'); }
  }));
}

async function bookingsSection(body) {
  const data = await api.get('/api/admin/bookings?limit=100');
  body.innerHTML = `<h2>Bookings</h2><div class="card table-wrap"><table class="table"><thead><tr>
    <th>PNR</th><th>Passenger</th><th>Route</th><th>Journey</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead>
    <tbody>${data.items.map((b) => `<tr><td><strong>${esc(b.pnr)}</strong></td>
      <td>${esc(b.passenger.name)}<div class="muted small">${esc(b.passenger.phone)}</div></td>
      <td>${esc(b.trip?.from || '')} → ${esc(b.trip?.to || '')}<div class="muted small">${b.seats.map(esc).join(', ')}</div></td>
      <td>${prettyDate(b.journeyDate)}</td><td>${esc(b.paymentMethod)}<div class="muted small">${esc(b.paymentStatus)}</div></td>
      <td>${taka(b.total)}</td>
      <td><select class="input" data-status="${esc(b.id)}" style="min-width:140px">
        ${['confirmed', 'pending', 'cancelled', 'completed'].map((s) => `<option ${b.status === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select></td></tr>`).join('')}</tbody></table></div>`;
  body.querySelectorAll('[data-status]').forEach((sel) => sel.addEventListener('change', async () => {
    try {
      await api.patch(`/api/admin/bookings/${sel.dataset.status}/status`, { status: sel.value });
      toast('Booking status updated');
    } catch (err) { toast(err.message, 'error'); bookingsSection(body); }
  }));
}

async function operatorsSection(body) {
  const data = await api.get('/api/operators');
  body.innerHTML = `<div class="toolbar"><h2 class="grow" style="margin:0">Operators</h2>
    <button class="btn btn-primary" id="add-op">${icon('users', 16)} Add operator</button></div>
    <div class="card table-wrap"><table class="table"><thead><tr><th>Name</th><th>Tagline</th><th>Rating</th><th>Hotline</th><th></th></tr></thead>
    <tbody>${data.operators.map((o) => `<tr><td><strong>${esc(o.name)}</strong></td><td>${esc(o.tagline)}</td>
      <td>${o.rating || 'New'} (${o.reviewCount})</td><td>${esc(o.hotline)}</td>
      <td class="row gap"><button class="btn btn-ghost btn-sm" data-edit="${esc(o.id)}">Edit</button>
      <button class="btn btn-danger btn-sm" data-del="${esc(o.id)}">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
  const form = (o = {}) => `${field('Name', 'name', o.name || '', 'text', 'required')}
    ${field('Tagline', 'tagline', o.tagline || '')}${field('Hotline', 'hotline', o.hotline || '16000')}`;
  body.querySelector('#add-op').addEventListener('click', () =>
    modalForm('Add operator', form(), async (v) => { await api.post('/api/operators', v); toast('Operator created'); operatorsSection(body); }));
  body.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => {
    const op = data.operators.find((o) => o.id === btn.dataset.edit);
    modalForm('Edit operator', form(op), async (v) => { await api.put(`/api/operators/${op.id}`, v); toast('Operator updated'); operatorsSection(body); });
  }));
  body.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!await confirmDialog('Delete operator?', 'Operators with trips cannot be deleted.')) return;
    try { await api.delete(`/api/operators/${btn.dataset.del}`); toast('Operator deleted'); operatorsSection(body); }
    catch (err) { toast(err.message, 'error'); }
  }));
}

async function routesSection(body) {
  const [data, meta] = await Promise.all([api.get('/api/routes'), api.get('/api/meta')]);
  const cityOptions = meta.cities.map((c) => c.name);
  body.innerHTML = `<div class="toolbar"><h2 class="grow" style="margin:0">Routes</h2>
    <button class="btn btn-primary" id="add-route">${icon('route', 16)} Add route</button></div>
    <div class="card table-wrap"><table class="table"><thead><tr><th>Route</th><th>Distance</th><th>Duration</th><th>Daily trips</th><th></th></tr></thead>
    <tbody>${data.routes.map((r) => `<tr><td><strong>${esc(r.from)} → ${esc(r.to)}</strong></td>
      <td>${r.distanceKm} km</td><td>${Math.floor(r.durationMin / 60)}h ${r.durationMin % 60}m</td><td>${r.trips}</td>
      <td class="row gap"><button class="btn btn-ghost btn-sm" data-edit="${esc(r.id)}">Edit</button>
      <button class="btn btn-danger btn-sm" data-del="${esc(r.id)}">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
  const form = (r = {}) => `<div class="form-grid">${selectField('From', 'from', cityOptions, r.from)}
    ${selectField('To', 'to', cityOptions, r.to)}</div>
    <div class="form-grid">${field('Distance (km)', 'distanceKm', r.distanceKm || 200, 'number', 'min="1" required')}
    ${field('Duration (minutes)', 'durationMin', r.durationMin || 300, 'number', 'min="10" required')}</div>`;
  const numeric = (v) => ({ ...v, distanceKm: Number(v.distanceKm), durationMin: Number(v.durationMin) });
  body.querySelector('#add-route').addEventListener('click', () =>
    modalForm('Add route', form(), async (v) => { await api.post('/api/routes', numeric(v)); toast('Route created'); routesSection(body); }));
  body.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => {
    const route = data.routes.find((r) => r.id === btn.dataset.edit);
    modalForm('Edit route', form(route), async (v) => { await api.put(`/api/routes/${route.id}`, numeric(v)); toast('Route updated'); routesSection(body); });
  }));
  body.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!await confirmDialog('Delete route?', 'Routes with trips cannot be deleted.')) return;
    try { await api.delete(`/api/routes/${btn.dataset.del}`); toast('Route deleted'); routesSection(body); }
    catch (err) { toast(err.message, 'error'); }
  }));
}

async function couponsSection(body) {
  const data = await api.get('/api/coupons?all=1');
  body.innerHTML = `<div class="toolbar"><h2 class="grow" style="margin:0">Coupons & offers</h2>
    <button class="btn btn-primary" id="add-coupon">${icon('tag', 16)} Add coupon</button></div>
    <div class="card table-wrap"><table class="table"><thead><tr><th>Code</th><th>Discount</th><th>Min fare</th><th>Description</th><th>Active</th><th></th></tr></thead>
    <tbody>${data.coupons.map((c) => `<tr><td><strong>${esc(c.code)}</strong></td>
      <td>${c.type === 'percent' ? `${c.value}% (max ${taka(c.maxDiscount)})` : taka(c.value)}</td>
      <td>${taka(c.minFare)}</td><td>${esc(c.description)}</td>
      <td><input type="checkbox" data-active="${esc(c.id)}" ${c.active ? 'checked' : ''} /></td>
      <td><button class="btn btn-danger btn-sm" data-del="${esc(c.id)}">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
  body.querySelector('#add-coupon').addEventListener('click', () =>
    modalForm('Add coupon', `${field('Code', 'code', '', 'text', 'required')}
      <div class="form-grid">${selectField('Type', 'type', ['percent', 'flat'])}
      ${field('Value (% or ৳)', 'value', 10, 'number', 'min="1" required')}</div>
      <div class="form-grid">${field('Max discount (৳)', 'maxDiscount', 150, 'number', 'min="1"')}
      ${field('Minimum fare (৳)', 'minFare', 500, 'number', 'min="0"')}</div>
      ${field('Description', 'description', '')}`,
    async (v) => {
      await api.post('/api/coupons', { ...v, value: Number(v.value), maxDiscount: Number(v.maxDiscount), minFare: Number(v.minFare) });
      toast('Coupon created'); couponsSection(body);
    }));
  body.querySelectorAll('[data-active]').forEach((cb) => cb.addEventListener('change', async () => {
    try { await api.put(`/api/coupons/${cb.dataset.active}`, { active: cb.checked }); toast('Coupon updated'); }
    catch (err) { toast(err.message, 'error'); couponsSection(body); }
  }));
  body.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async () => {
    if (!await confirmDialog('Delete coupon?', 'Passengers will no longer be able to use this code.')) return;
    try { await api.delete(`/api/coupons/${btn.dataset.del}`); toast('Coupon deleted'); couponsSection(body); }
    catch (err) { toast(err.message, 'error'); }
  }));
}

export function adminSection(body, section) {
  const sections = { trips: tripsSection, bookings: bookingsSection, operators: operatorsSection, routes: routesSection, coupons: couponsSection };
  return guard(body, () => (sections[section] || tripsSection)(body));
}

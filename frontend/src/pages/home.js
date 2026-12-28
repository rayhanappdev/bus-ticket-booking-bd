// Home: hero search, popular routes, offers, operators, reviews.
import { api, queryString } from '../services/api.js';
import { state, saveState } from '../services/state.js';
import { esc, toast, formData } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { loading, errorState, operatorAvatar } from '../components/ui.js';
import { taka, todayInput, stars } from '../utils/format.js';

export function searchFormHtml(cities, values = {}) {
  const options = (selected) => cities.map((c) =>
    `<option ${c.name === selected ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  return `<form id="search-form" class="search-form">
    <div class="field"><label>From</label><select class="input" name="from">${options(values.from || 'Dhaka')}</select></div>
    <button type="button" class="icon-btn swap-btn" id="swap-cities" title="Swap cities">${icon('swap')}</button>
    <div class="field"><label>To</label><select class="input" name="to">${options(values.to || 'Chattogram')}</select></div>
    <div class="field"><label>Journey date</label><input class="input" type="date" name="date" min="${todayInput()}" value="${esc(values.date || todayInput())}" required /></div>
    <div class="field"><label>Coach type</label><select class="input" name="coachType">
      <option value="">Any</option>${['AC', 'Non-AC', 'Business'].map((t) => `<option ${values.coachType === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="field"><button class="btn btn-primary btn-block" type="submit">${icon('bus')} Search buses</button></div>
  </form>`;
}
export function bindSearchForm(root) {
  const form = root.querySelector('#search-form');
  if (!form) return;
  root.querySelector('#swap-cities')?.addEventListener('click', () => {
    const from = form.from.value;
    form.from.value = form.to.value;
    form.to.value = from;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const values = formData(form);
    if (values.from === values.to) return toast('Departure and destination cannot be the same city', 'error');
    state.lastSearch = values; saveState();
    location.hash = `#/search${queryString(values)}`;
  });
}
export async function homePage(root) {
  root.innerHTML = `<section class="hero"><div class="container">
      <h1>Bus tickets across Bangladesh,<br />booked in minutes.</h1>
      <p>Search intercity coaches from trusted operators, choose your exact seat, pay with bKash, Nagad or card — and travel with a digital ticket.</p>
      <div class="hero-stats">
        <div><strong>60+</strong><span>daily departures</span></div>
        <div><strong>12</strong><span>cities covered</span></div>
        <div><strong>8</strong><span>partner operators</span></div>
        <div><strong>24/7</strong><span>support hotline</span></div>
      </div></div></section>
    <div class="container"><div class="search-card" id="home-search">${loading('Loading routes…')}</div>
    <div id="home-body">${loading()}</div></div>`;
  try {
    const [meta, reviews] = await Promise.all([api.get('/api/meta'), api.get('/api/reviews')]);
    root.querySelector('#home-search').innerHTML = searchFormHtml(meta.cities, state.lastSearch || {});
    bindSearchForm(root);
    root.querySelector('#home-body').innerHTML = `
      <section class="section"><div class="section-head"><div><h2>Popular routes</h2><p class="muted">Most-booked journeys this week</p></div></div>
        <div class="grid grid-3">${meta.popularRoutes.map((r) => `
          <a class="card route-card" href="#/search${queryString({ from: r.from, to: r.to, date: todayInput() })}">
            <div><strong>${esc(r.from)} → ${esc(r.to)}</strong><div class="muted small">${r.distanceKm} km · ${r.trips} buses daily</div></div>
            ${icon('route', 26)}</a>`).join('')}</div></section>
      <section class="section"><div class="section-head"><div><h2>Offers for you</h2><p class="muted">Apply a coupon code at checkout</p></div></div>
        <div class="grid grid-4">${meta.offers.map((o) => `
          <div class="card offer-card"><span class="code">${esc(o.code)}</span><p>${esc(o.description)}</p>
          <button class="btn btn-sm" data-copy="${esc(o.code)}">Copy code</button></div>`).join('')}</div></section>
      <section class="section"><div class="section-head"><div><h2>Why JatriBD?</h2></div></div>
        <div class="grid grid-4">
          ${[['seat', 'Pick your seat', 'Live seat map with ladies-seat marking — no counter queues.'],
             ['wallet', 'Pay your way', 'bKash, Nagad, card or cash on delivery (demo checkout).'],
             ['ticket', 'Instant PNR', 'Digital ticket with PNR lookup by phone number, anytime.'],
             ['shield', 'Easy cancellation', 'Transparent refund policy: up to 90% back before departure.']]
            .map(([ic, t, d]) => `<div class="card feature-card"><div class="icon-wrap">${icon(ic, 24)}</div><h3>${t}</h3><p class="muted">${d}</p></div>`).join('')}
        </div></section>
      <section class="section"><div class="section-head"><div><h2>Partner operators</h2><p class="muted">Demo listings of familiar Bangladeshi bus brands</p></div></div>
        <div class="grid grid-4">${meta.operators.map((o) => `
          <div class="card"><div class="row gap">${operatorAvatar(o)}<div><strong>${esc(o.name)}</strong>
          <div class="muted small">${esc(o.tagline)}</div></div></div>
          <p class="small"><span class="stars">${stars(o.rating)}</span> ${o.rating || 'New'} (${o.reviewCount} reviews) · Hotline ${esc(o.hotline)}</p>
          <div class="amenities">${o.amenities.map((a) => `<span class="chip">${esc(a)}</span>`).join('')}</div></div>`).join('')}</div></section>
      <section class="section"><div class="section-head"><div><h2>Passenger reviews</h2></div></div>
        <div class="grid grid-3">${reviews.reviews.slice(0, 6).map((r) => `
          <div class="card review-card"><span class="stars">${stars(r.rating)}</span>
          <p>“${esc(r.comment)}”</p><strong>${esc(r.name)}</strong>
          <div class="muted small">${esc(r.operatorName)}</div></div>`).join('')}</div></section>`;
    root.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); toast(`Coupon ${btn.dataset.copy} copied`); }
      catch { toast(`Coupon code: ${btn.dataset.copy}`); }
    }));
  } catch (err) {
    root.querySelector('#home-body').innerHTML = errorState(err.message);
  }
}
